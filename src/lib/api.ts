import { createClient } from '@supabase/supabase-js';
import { AssetRecord, MaintenanceTask, SummaryStats, AssetType } from '../types';

// Initialize Supabase client
// Replace these with your actual Supabase URL and Anon Key
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-key';
export const supabase = createClient(supabaseUrl, supabaseKey);

// --- SUPABASE LOGIC IMPLEMENTATION ---

/**
 * 1. Dynamic Summary Stats (Top Cards)
 */
export async function getSummaryStats(): Promise<SummaryStats> {
  const tables: AssetType[] = ['vehicles', 'assets', 'land_records', 'trademark_records'];
  let assetsUnderMaintenance = 0;
  
  // Count Assets Under Maintenance across all 4 tables
  for (const table of tables) {
    const { count, error } = await supabase
      .from(table)
      .select('*', { count: 'exact', head: true })
      .in('status', ['Maintenance', 'Under Maintenance']);
    
    if (!error && count) {
      assetsUnderMaintenance += count;
    }
  }

  // Count Scheduled Tasks
  const { count: scheduledTasks } = await supabase
    .from('maintenance_tasks')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'Scheduled');

  // Count Overdue Tasks
  const today = new Date().toISOString().split('T')[0];
  const { count: overdueTasks } = await supabase
    .from('maintenance_tasks')
    .select('*', { count: 'exact', head: true })
    .lt('due_date', today)
    .neq('status', 'Completed');

  // Count Completed Tasks
  const { count: completedTasks } = await supabase
    .from('maintenance_tasks')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'Completed');

  return {
    assetsUnderMaintenance,
    scheduledTasks: scheduledTasks || 0,
    overdueTasks: overdueTasks || 0,
    completedTasks: completedTasks || 0
  };
}

/**
 * 2. Fetch Maintenance Tasks Table
 */
export async function getMaintenanceTasks(): Promise<MaintenanceTask[]> {
  const { data, error } = await supabase
    .from('maintenance_tasks')
    .select('*')
    .order('due_date', { ascending: true });

  if (error) {
    console.error('Error fetching tasks:', error);
    return [];
  }
  return data as MaintenanceTask[];
}

/**
 * 3. Fetch All Assets for Dropdown
 */
export async function getAllAssets(): Promise<AssetRecord[]> {
  const tables: AssetType[] = ['vehicles', 'assets', 'land_records', 'trademark_records'];
  let allAssets: AssetRecord[] = [];

  for (const table of tables) {
    const { data, error } = await supabase
      .from(table)
      .select('id, name, status');
    
    if (!error && data) {
      allAssets = [...allAssets, ...data.map(item => ({ ...item, type: table }))];
    }
  }
  return allAssets;
}

/**
 * 4. Create Task Functionality
 */
export async function createTask(taskData: Omit<MaintenanceTask, 'id' | 'status'>) {
  // Insert new row into maintenance_tasks
  const { data: newTask, error: insertError } = await supabase
    .from('maintenance_tasks')
    .insert([{ ...taskData, status: 'Scheduled' }])
    .select()
    .single();

  if (insertError) throw insertError;

  // Automatically update the status of the selected asset in its original table
  const { error: updateError } = await supabase
    .from(taskData.asset_type)
    .update({ status: 'Under Maintenance' })
    .eq('id', taskData.asset_id);

  if (updateError) throw updateError;

  return newTask;
}

/**
 * 5. Mark Task as Completed
 */
export async function completeTask(taskId: string, assetId: string, assetType: AssetType) {
  // Mark task as completed
  const { error: taskError } = await supabase
    .from('maintenance_tasks')
    .update({ status: 'Completed' })
    .eq('id', taskId);

  if (taskError) throw taskError;

  // Update asset status back to Active (or whatever your default is)
  const { error: assetError } = await supabase
    .from(assetType)
    .update({ status: 'Active' })
    .eq('id', assetId);

  if (assetError) throw assetError;
}

/**
 * 6. Automatic Status Sync (Alerts)
 * If an asset has status 'Maintenance' but no open task exists in maintenance_tasks
 */
export async function checkStatusSyncAlerts(): Promise<AssetRecord[]> {
  const allAssets = await getAllAssets();
  const maintenanceAssets = allAssets.filter(a => 
    a.status === 'Maintenance' || a.status === 'Under Maintenance'
  );

  const { data: openTasks, error } = await supabase
    .from('maintenance_tasks')
    .select('asset_id')
    .neq('status', 'Completed');

  if (error) return [];

  const openTaskAssetIds = new Set(openTasks.map(t => t.asset_id));
  
  // Return assets that are in maintenance but have no open task
  return maintenanceAssets.filter(asset => !openTaskAssetIds.has(asset.id));
}

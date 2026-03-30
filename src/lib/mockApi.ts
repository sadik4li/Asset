import { AssetRecord, MaintenanceTask, SummaryStats, AssetType } from '../types';

// Mock Data
let mockAssets: AssetRecord[] = [
  { id: 'V-101', name: 'Ford F-150', type: 'vehicles', status: 'Active' },
  { id: 'V-102', name: 'Caterpillar Excavator', type: 'vehicles', status: 'Under Maintenance' },
  { id: 'A-201', name: 'Generator Alpha', type: 'assets', status: 'Maintenance' },
  { id: 'A-202', name: 'HVAC System B', type: 'assets', status: 'Active' },
  { id: 'L-301', name: 'North Plot', type: 'land_records', status: 'Active' },
  { id: 'T-401', name: 'Brand Logo TM', type: 'trademark_records', status: 'Active' },
];

let mockTasks: MaintenanceTask[] = [
  {
    id: 'TSK-001',
    asset_id: 'V-102',
    asset_name: 'Caterpillar Excavator',
    asset_type: 'vehicles',
    type: 'Engine Overhaul',
    technician: 'Mike Johnson',
    priority: 'Critical',
    due_date: '2026-03-25', // Overdue based on today's date
    status: 'Scheduled'
  },
  {
    id: 'TSK-002',
    asset_id: 'A-201',
    asset_name: 'Generator Alpha',
    asset_type: 'assets',
    type: 'Routine Inspection',
    technician: 'Sarah Smith',
    priority: 'Medium',
    due_date: '2026-04-05',
    status: 'Scheduled'
  },
  {
    id: 'TSK-003',
    asset_id: 'V-101',
    asset_name: 'Ford F-150',
    asset_type: 'vehicles',
    type: 'Oil Change',
    technician: 'Dave Wilson',
    priority: 'Low',
    due_date: '2026-03-10',
    status: 'Completed'
  }
];

// Helper to determine actual status based on date
const getActualStatus = (task: MaintenanceTask) => {
  if (task.status === 'Completed') return 'Completed';
  const today = new Date().toISOString().split('T')[0];
  if (task.due_date < today) return 'Overdue';
  return task.status;
};

export async function getSummaryStats(): Promise<SummaryStats> {
  const assetsUnderMaintenance = mockAssets.filter(a => 
    a.status === 'Maintenance' || a.status === 'Under Maintenance'
  ).length;

  const scheduledTasks = mockTasks.filter(t => getActualStatus(t) === 'Scheduled').length;
  const overdueTasks = mockTasks.filter(t => getActualStatus(t) === 'Overdue').length;
  const completedTasks = mockTasks.filter(t => t.status === 'Completed').length;

  return {
    assetsUnderMaintenance,
    scheduledTasks,
    overdueTasks,
    completedTasks
  };
}

export async function getMaintenanceTasks(): Promise<MaintenanceTask[]> {
  return [...mockTasks].sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime());
}

export async function getAllAssets(): Promise<AssetRecord[]> {
  return [...mockAssets];
}

export async function createTask(taskData: Omit<MaintenanceTask, 'id' | 'status'>) {
  const newTask: MaintenanceTask = {
    ...taskData,
    id: `TSK-00${mockTasks.length + 1}`,
    status: 'Scheduled'
  };
  
  mockTasks.push(newTask);

  // Update asset status
  const assetIndex = mockAssets.findIndex(a => a.id === taskData.asset_id);
  if (assetIndex !== -1) {
    mockAssets[assetIndex].status = 'Under Maintenance';
  }

  return newTask;
}

export async function completeTask(taskId: string, assetId: string, assetType: AssetType) {
  const taskIndex = mockTasks.findIndex(t => t.id === taskId);
  if (taskIndex !== -1) {
    mockTasks[taskIndex].status = 'Completed';
  }

  const assetIndex = mockAssets.findIndex(a => a.id === assetId);
  if (assetIndex !== -1) {
    mockAssets[assetIndex].status = 'Active';
  }
}

export async function checkStatusSyncAlerts(): Promise<AssetRecord[]> {
  const maintenanceAssets = mockAssets.filter(a => 
    a.status === 'Maintenance' || a.status === 'Under Maintenance'
  );

  const openTaskAssetIds = new Set(mockTasks.filter(t => t.status !== 'Completed').map(t => t.asset_id));
  
  return maintenanceAssets.filter(asset => !openTaskAssetIds.has(asset.id));
}

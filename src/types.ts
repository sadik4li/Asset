export type AssetType = 'vehicles' | 'assets' | 'land_records' | 'trademark_records';

export interface AssetRecord {
  id: string;
  name: string;
  status: string;
  type: AssetType;
}

export interface MaintenanceTask {
  id: string;
  asset_id: string;
  asset_name: string;
  asset_type: AssetType;
  type: string;
  technician: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  due_date: string;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Overdue';
}

export interface SummaryStats {
  assetsUnderMaintenance: number;
  scheduledTasks: number;
  overdueTasks: number;
  completedTasks: number;
}

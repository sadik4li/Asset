import React, { useState, useEffect } from 'react';
import { 
  Wrench, 
  CalendarClock, 
  AlertCircle, 
  CheckCircle2, 
  Plus,
  Eye,
  Check,
  AlertTriangle
} from 'lucide-react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';
import * as api from '../lib/mockApi'; // Using mockApi for preview. Swap to '../lib/api' for real Supabase
import { MaintenanceTask, SummaryStats, AssetRecord, AssetType } from '../types';

function Maintenance() {
  const [stats, setStats] = useState<SummaryStats | null>(null);
  const [tasks, setTasks] = useState<MaintenanceTask[]>([]);
  const [alerts, setAlerts] = useState<AssetRecord[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [newStats, newTasks, newAlerts, allAssets] = await Promise.all([
        api.getSummaryStats(),
        api.getMaintenanceTasks(),
        api.checkStatusSyncAlerts(),
        api.getAllAssets()
      ]);
      setStats(newStats);
      setTasks(newTasks);
      setAlerts(newAlerts);
      setAssets(allAssets);
    } catch (error) {
      console.error("Failed to load data", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCompleteTask = async (taskId: string, assetId: string, assetType: AssetType) => {
    try {
      await api.completeTask(taskId, assetId, assetType);
      await loadData(); // Refresh data
    } catch (error) {
      console.error("Failed to complete task", error);
    }
  };

  const getActualStatus = (task: MaintenanceTask) => {
    if (task.status === 'Completed') return 'Completed';
    const today = new Date().toISOString().split('T')[0];
    if (task.due_date < today) return 'Overdue';
    return task.status;
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 p-6 font-sans pt-24">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-white">Maintenance Management</h1>
            <p className="text-sm text-gray-400 mt-1">Manage and track all asset maintenance tasks</p>
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create Task
          </button>
        </div>

        {/* Sync Alerts */}
        {alerts.length > 0 && (
          <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-orange-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-orange-500">Status Sync Alert</h3>
              <p className="text-sm text-orange-400/80 mt-1">
                The following assets are marked as 'Maintenance' but have no open tasks:
              </p>
              <ul className="mt-2 text-sm text-orange-400 list-disc list-inside">
                {alerts.map(a => (
                  <li key={a.id}>{a.name} ({a.id}) - {a.type}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            title="Assets Under Maintenance" 
            value={stats?.assetsUnderMaintenance ?? '-'} 
            icon={<Wrench className="w-5 h-5 text-purple-500" />} 
            trend="Across all asset tables"
          />
          <StatCard 
            title="Scheduled Tasks" 
            value={stats?.scheduledTasks ?? '-'} 
            icon={<CalendarClock className="w-5 h-5 text-blue-500" />} 
            trend="Upcoming maintenance"
          />
          <StatCard 
            title="Overdue Tasks" 
            value={stats?.overdueTasks ?? '-'} 
            icon={<AlertCircle className="w-5 h-5 text-red-500" />} 
            trend="Requires immediate action"
            valueClassName="text-red-500"
          />
          <StatCard 
            title="Completed Tasks" 
            value={stats?.completedTasks ?? '-'} 
            icon={<CheckCircle2 className="w-5 h-5 text-green-500" />} 
            trend="Successfully finished"
          />
        </div>

        {/* Tasks Table */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-800">
            <h2 className="text-lg font-medium text-white">Maintenance Tasks</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-gray-400 uppercase bg-gray-900/50 border-b border-gray-800">
                <tr>
                  <th className="px-6 py-3 font-medium">Task ID</th>
                  <th className="px-6 py-3 font-medium">Asset</th>
                  <th className="px-6 py-3 font-medium">Type</th>
                  <th className="px-6 py-3 font-medium">Technician</th>
                  <th className="px-6 py-3 font-medium">Priority</th>
                  <th className="px-6 py-3 font-medium">Due Date</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-8 text-center text-gray-500">Loading tasks...</td>
                  </tr>
                ) : tasks.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-8 text-center text-gray-500">No maintenance tasks found.</td>
                  </tr>
                ) : (
                  tasks.map((task) => {
                    const actualStatus = getActualStatus(task);
                    return (
                      <tr key={task.id} className="hover:bg-gray-800/50 transition-colors">
                        <td className="px-6 py-4 font-mono text-gray-300">{task.id}</td>
                        <td className="px-6 py-4">
                          <div className="font-medium text-gray-200">{task.asset_name}</div>
                          <div className="text-xs text-gray-500">{task.asset_id}</div>
                        </td>
                        <td className="px-6 py-4 text-gray-300">{task.type}</td>
                        <td className="px-6 py-4 text-gray-300">{task.technician}</td>
                        <td className="px-6 py-4">
                          <PriorityBadge priority={task.priority} />
                        </td>
                        <td className="px-6 py-4 text-gray-300">
                          {format(new Date(task.due_date), 'MMM d, yyyy')}
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge status={actualStatus} />
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded-md transition-colors" title="View Details">
                              <Eye className="w-4 h-4" />
                            </button>
                            {actualStatus !== 'Completed' && (
                              <button 
                                onClick={() => handleCompleteTask(task.id, task.asset_id, task.asset_type)}
                                className="p-1.5 text-green-500 hover:text-green-400 hover:bg-green-500/10 rounded-md transition-colors" 
                                title="Mark as Completed"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create Task Modal */}
      {isModalOpen && (
        <CreateTaskModal 
          assets={assets}
          onClose={() => setIsModalOpen(false)} 
          onSave={async (taskData) => {
            await api.createTask(taskData);
            await loadData();
            setIsModalOpen(false);
          }} 
        />
      )}
    </div>
  );
}

function StatCard({ title, value, icon, trend, valueClassName }: { title: string, value: number | string, icon: React.ReactNode, trend: string, valueClassName?: string }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 flex flex-col">
      <div className="flex items-start justify-between">
        <h3 className="text-sm font-medium text-gray-400">{title}</h3>
        <div className="p-2 bg-gray-800/50 rounded-lg">
          {icon}
        </div>
      </div>
      <div className="mt-4">
        <span className={cn("text-3xl font-semibold text-white", valueClassName)}>{value}</span>
      </div>
      <p className="text-xs text-gray-500 mt-2">{trend}</p>
    </div>
  );
}

function PriorityBadge({ priority }: { priority: MaintenanceTask['priority'] }) {
  const styles = {
    Low: 'bg-gray-500/10 text-gray-400 border-gray-500/20',
    Medium: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    High: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
    Critical: 'bg-red-500/10 text-red-400 border-red-500/20',
  };

  return (
    <span className={cn("px-2.5 py-1 rounded-full text-xs font-medium border", styles[priority])}>
      {priority}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Scheduled: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    'In Progress': 'bg-orange-500/10 text-orange-400 border-orange-500/20',
    Completed: 'bg-green-500/10 text-green-400 border-green-500/20',
    Overdue: 'bg-red-500/10 text-red-400 border-red-500/20',
  };

  return (
    <span className={cn("px-2.5 py-1 rounded-full text-xs font-medium border", styles[status] || styles.Scheduled)}>
      {status}
    </span>
  );
}

function CreateTaskModal({ 
  assets, 
  onClose, 
  onSave 
}: { 
  assets: AssetRecord[], 
  onClose: () => void, 
  onSave: (data: Omit<MaintenanceTask, 'id' | 'status'>) => Promise<void> 
}) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    asset_id: '',
    type: '',
    technician: '',
    priority: 'Medium' as MaintenanceTask['priority'],
    due_date: new Date().toISOString().split('T')[0]
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.asset_id) return;

    setLoading(true);
    const selectedAsset = assets.find(a => a.id === formData.asset_id);
    
    if (selectedAsset) {
      await onSave({
        asset_id: selectedAsset.id,
        asset_name: selectedAsset.name,
        asset_type: selectedAsset.type,
        type: formData.type,
        technician: formData.technician,
        priority: formData.priority,
        due_date: formData.due_date,
      });
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-xl w-full max-w-md overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-gray-800 flex items-center justify-between">
          <h2 className="text-lg font-medium text-white">Create Maintenance Task</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            &times;
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5">Asset</label>
            <select 
              required
              className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              value={formData.asset_id}
              onChange={e => setFormData({...formData, asset_id: e.target.value})}
            >
              <option value="">Select an asset...</option>
              {assets.map(asset => (
                <option key={asset.id} value={asset.id}>
                  {asset.name} ({asset.id}) - {asset.type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5">Task Type</label>
            <input 
              type="text" 
              required
              placeholder="e.g., Oil Change, Inspection"
              className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              value={formData.type}
              onChange={e => setFormData({...formData, type: e.target.value})}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5">Technician</label>
            <input 
              type="text" 
              required
              placeholder="Assigned technician name"
              className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              value={formData.technician}
              onChange={e => setFormData({...formData, technician: e.target.value})}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1.5">Priority</label>
              <select 
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                value={formData.priority}
                onChange={e => setFormData({...formData, priority: e.target.value as any})}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1.5">Due Date</label>
              <input 
                type="date" 
                required
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                value={formData.due_date}
                onChange={e => setFormData({...formData, due_date: e.target.value})}
              />
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3">
            <button 
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button 
              type="submit"
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Save Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Maintenance;

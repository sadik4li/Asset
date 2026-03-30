import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, Search, Filter, Wrench, AlertTriangle, CheckCircle2, 
  Eye, Clock, DollarSign, Calendar, X, Loader2, MapPin, User, Building2, Truck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '../lib/supabase';

type MaintenancePriority = 'High' | 'Medium' | 'Low';
type MaintenanceStatus = 'Scheduled' | 'In Progress' | 'Completed' | 'Overdue';

interface MaintenanceTask {
  id: string;
  task_id?: string;
  asset_id: string;
  task_name: string;
  technician: string;
  priority: MaintenancePriority;
  due_date: string;
  cost: number;
  status: MaintenanceStatus;
  created_at: string;
  asset_table?: string;
  // Joined asset data
  asset_name?: string;
  asset_location?: string;
  asset_category?: string;
}

interface PendingAsset {
  asset_id: string;
  asset_name: string;
  category: string;
  location: string;
  table: string;
}

export default function AssetMaintenance() {
  const [tasks, setTasks] = useState<MaintenanceTask[]>([]);
  const [assets, setAssets] = useState<any[]>([]);
  const [pendingAssets, setPendingAssets] = useState<PendingAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [prefilledAsset, setPrefilledAsset] = useState<PendingAsset | null>(null);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [selectedAssetHistory, setSelectedAssetHistory] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(amount);
  };

  const fetchMaintenanceData = async () => {
    console.log('--- fetchMaintenanceTasks: Starting Data Fetch ---');
    try {
      setLoading(true);
      
      // 1. Fetch all maintenance tasks
      console.log('Fetching maintenance_tasks from Supabase...');
      const { data: tasksData, error: tasksError } = await supabase
        .from('maintenance_tasks')
        .select('*')
        .order('created_at', { ascending: false });

      if (tasksError) {
        console.error('Supabase Error (Tasks):', tasksError);
        if (tasksError.code === 'PGRST116' || tasksError.message.includes('does not exist')) {
          setTasks([]);
        } else {
          throw tasksError;
        }
      } else {
        console.log('Maintenance tasks fetched successfully:', tasksData?.length || 0, 'records found.');
      }

      // 2. Fetch all assets from all 4 tables
      console.log('Fetching assets from multiple tables for synchronization...');
      const [assetsRes, vehiclesRes, landRes, trademarkRes] = await Promise.all([
        supabase.from('assets').select('asset_id, asset_name, location, category, status'),
        supabase.from('vehicles').select('asset_id, asset_name, location, status'),
        supabase.from('land_records').select('asset_id, owner_name, location_details, status'),
        supabase.from('trademark_records').select('asset_id, mark_name, status')
      ]);

      const allAssets = [
        ...(assetsRes.data || []).map(a => ({ ...a, table: 'assets' })),
        ...(vehiclesRes.data || []).map(v => ({ ...v, table: 'vehicles', category: 'Vehicle' })),
        ...(landRes.data || []).map(l => ({ 
          ...l, 
          table: 'land_records', 
          asset_name: l.owner_name, 
          location: l.location_details, 
          category: 'Land' 
        })),
        ...(trademarkRes.data || []).map(t => ({ 
          ...t, 
          table: 'trademark_records', 
          asset_name: t.mark_name, 
          location: 'N/A', 
          category: 'Trademark' 
        }))
      ];
      setAssets(allAssets);
      console.log('Total assets synchronized:', allAssets.length);

      // 3. Filter pending assets
      const assetsMarkedForMaintenance = allAssets.filter(a => a.status === 'Maintenance');
      const pending = assetsMarkedForMaintenance.filter(a => {
        const hasActiveTask = (tasksData || []).some(t => 
          t.asset_id === a.asset_id && t.status !== 'Completed'
        );
        return !hasActiveTask;
      }).map(a => ({
        asset_id: a.asset_id,
        asset_name: a.asset_name,
        category: a.category,
        location: a.location,
        table: a.table
      }));
      setPendingAssets(pending);
      console.log('Assets awaiting repair:', pending.length);

      // 4. Map asset data to tasks
      const enrichedTasks = (tasksData || []).map(task => {
        const asset = allAssets.find(a => a.asset_id === task.asset_id);
        const normalizedStatus = task.status === 'In-Progress' ? 'In Progress' : task.status;
        return {
          ...task,
          status: normalizedStatus,
          asset_name: asset?.asset_name || task.asset_name || 'Unknown Asset',
          asset_location: asset?.location || 'Unknown Location',
          asset_category: asset?.category || 'Unknown Category'
        };
      });

      setTasks(enrichedTasks);
      setError(null);
      console.log('--- fetchMaintenanceTasks: Completed Successfully ---');
    } catch (err: any) {
      console.error('Critical Fetch Error:', err);
      setError(err.message);
      alert('Error fetching data: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaintenanceData();
  }, []);

  // Summary Stats
  const stats = useMemo(() => {
    const now = new Date();
    const next30Days = new Date();
    next30Days.setDate(now.getDate() + 30);
    
    return {
      repairingNow: tasks.filter(t => t.status === 'In Progress').length,
      upcomingServices: tasks.filter(t => {
        const dueDate = new Date(t.due_date);
        return t.status === 'Scheduled' && dueDate >= now && dueDate <= next30Days;
      }).length,
      assetsUnderMaintenance: assets.filter(a => a.status === 'Maintenance' || a.status === 'Under Maintenance' || a.status === 'In Progress').length,
      totalSpend: tasks.reduce((sum, t) => sum + (t.cost || 0), 0)
    };
  }, [tasks, assets]);

  const filteredTasks = tasks.filter(t => {
    const matchesSearch = t.task_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         t.asset_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         t.asset_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCompleteTask = async (taskId: string, assetId: string, table?: string) => {
    try {
      const { error: updateError } = await supabase
        .from('maintenance_tasks')
        .update({ status: 'Completed' })
        .eq('id', taskId);

      if (updateError) throw updateError;

      // Update asset status back to Active/Available
      if (table && assetId) {
        // Determine correct status based on table or default to 'Available'
        const statusToSet = (table === 'assets' || table === 'vehicles') ? 'Available' : 'Active';
        
        await supabase
          .from(table)
          .update({ status: statusToSet })
          .eq('asset_id', assetId);
      }

      fetchMaintenanceData();
    } catch (err: any) {
      alert('Failed to complete task: ' + err.message);
    }
  };

  const handleCreateTask = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    
    try {
      const formData = new FormData(e.currentTarget);
      
      // 1. Dropdown Splitting Logic
      const rawAssetValue = formData.get('asset_id') as string;
      let assetId = rawAssetValue;
      let assetName = '';

      if (rawAssetValue.includes(' - ')) {
        const parts = rawAssetValue.split(' - ');
        assetId = parts[0].trim();
        assetName = parts[1].split('(')[0].trim();
      } else {
        const selectedAsset = assets.find(a => a.asset_id === rawAssetValue);
        assetId = rawAssetValue;
        assetName = selectedAsset?.asset_name || 'Unknown Asset';
      }

      // 2. Date Conversion (Ensure YYYY-MM-DD)
      let dueDate = formData.get('due_date') as string;
      if (dueDate.includes('-') && dueDate.split('-')[0].length === 2) {
        const [d, m, y] = dueDate.split('-');
        dueDate = `${y}-${m}-${d}`;
      }

      // 3. Explicit Mapping with Unique Task ID
      const newTask = {
        task_id: 'MT-' + Date.now(), // Unique Task ID to prevent duplicates
        asset_id: assetId,
        asset_name: assetName,
        task_name: formData.get('task_name'),
        technician: formData.get('technician'),
        priority: formData.get('priority'),
        due_date: dueDate,
        cost: Number(formData.get('cost')) || 0,
        status: 'Scheduled'
      };

      // 4. Supabase Insert
      const { error: insertError } = await supabase
        .from('maintenance_tasks')
        .insert([newTask]);

      if (insertError) {
        alert('Error: ' + insertError.message);
        throw insertError;
      }

      // 5. Asset Status Update
      const selectedAsset = assets.find(a => a.asset_id === assetId);
      if (selectedAsset) {
        await supabase
          .from(selectedAsset.table)
          .update({ status: 'In Progress' })
          .eq('asset_id', assetId);
      }

      // 6. Success Confirmation & Refresh UI
      alert('Maintenance Scheduled Permanently!');
      await fetchMaintenanceData();
      
      setIsCreateModalOpen(false);
      setPrefilledAsset(null);
      
    } catch (err: any) {
      console.error('Maintenance Error:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const getPriorityColor = (priority: MaintenancePriority) => {
    switch (priority) {
      case 'High': return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'Medium': return 'bg-orange-500/10 text-orange-400 border-orange-500/20';
      case 'Low': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      default: return 'bg-secondary/10 text-secondary';
    }
  };

  const getStatusColor = (status: MaintenanceStatus) => {
    switch (status) {
      case 'Scheduled': return 'text-blue-400';
      case 'In Progress': return 'text-orange-400';
      case 'Completed': return 'text-emerald-400';
      case 'Overdue': return 'text-red-400';
      default: return 'text-secondary';
    }
  };

  return (
    <div className="space-y-8">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Assets Under Maintenance', value: stats.assetsUnderMaintenance, icon: <AlertTriangle className="w-5 h-5 text-red-400" />, color: 'red' },
          { label: 'Repairing Now', value: stats.repairingNow, icon: <Wrench className="w-5 h-5 text-orange-400" />, color: 'orange' },
          { label: 'Upcoming Services (30d)', value: stats.upcomingServices, icon: <Calendar className="w-5 h-5 text-blue-400" />, color: 'blue' },
          { label: 'Total Maintenance Spend', value: formatCurrency(stats.totalSpend), icon: <DollarSign className="w-5 h-5 text-emerald-400" />, color: 'emerald' },
        ].map((stat, i) => (
          <div key={i} className="p-6 rounded-2xl bg-surface border border-border flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl bg-${stat.color}-500/10 flex items-center justify-center`}>
              {stat.icon}
            </div>
            <div>
              <div className="text-sm text-secondary mb-1">{stat.label}</div>
              <div className="text-2xl font-bold">{stat.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Assets Awaiting Repair Section */}
      {pendingAssets.length > 0 && (
        <div className="p-6 rounded-2xl border border-red-500/20 bg-red-500/5">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-400 animate-pulse" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Assets Awaiting Repair</h3>
                <p className="text-xs text-secondary">These assets are marked for maintenance but have no scheduled tasks.</p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pendingAssets.map((asset) => (
              <div key={asset.asset_id} className="p-4 rounded-xl bg-surface border border-red-500/20 flex flex-col gap-3 group hover:border-red-500/40 transition-colors relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-red-500/40"></div>
                <div className="flex justify-between items-start">
                  <div>
                    <div className="text-xs font-mono text-red-400 mb-1">{asset.asset_id}</div>
                    <div className="font-bold text-white">{asset.asset_name}</div>
                  </div>
                  <div className="text-[10px] px-2 py-0.5 rounded-full bg-surface-hover border border-border text-secondary">
                    {asset.category}
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-secondary">
                  <MapPin className="w-3 h-3" />
                  {asset.location}
                </div>
                <button 
                  onClick={() => {
                    setPrefilledAsset(asset);
                    setIsCreateModalOpen(true);
                  }}
                  className="mt-2 w-full py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <Calendar className="w-3 h-3" /> Schedule Task
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Table View */}
      <div className="p-6 rounded-2xl border border-border bg-surface">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold">Maintenance Schedule</h2>
            <p className="text-secondary text-sm mt-1">Manage and track the health of your assets.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-secondary" />
              <input 
                type="text" 
                placeholder="Search tasks or assets..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-background border border-border rounded-lg py-2 pl-9 pr-4 text-sm focus:outline-none focus:border-blue-500 w-full md:w-64"
              />
            </div>
            <select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
            >
              <option value="All">All Statuses</option>
              <option value="Scheduled">Scheduled</option>
              <option value="In-Progress">In-Progress</option>
              <option value="Completed">Completed</option>
              <option value="Overdue">Overdue</option>
            </select>
            <button 
              onClick={() => {
                setPrefilledAsset(null);
                setIsCreateModalOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
            >
              <Plus className="w-4 h-4" /> Create Task
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
            <p className="text-secondary">Loading maintenance records...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center bg-red-500/5 border border-red-500/20 rounded-xl">
            <AlertTriangle className="w-10 h-10 text-red-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-red-400">Database Error</h3>
            <p className="text-secondary mt-2">{error}</p>
            <p className="text-xs text-secondary mt-4">Make sure the 'maintenance_tasks' table exists in Supabase.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-secondary text-sm">
                  <th className="pb-4 font-medium">Task ID</th>
                  <th className="pb-4 font-medium">Asset Details</th>
                  <th className="pb-4 font-medium">Task Name</th>
                  <th className="pb-4 font-medium">Technician</th>
                  <th className="pb-4 font-medium">Priority</th>
                  <th className="pb-4 font-medium">Due Date</th>
                  <th className="pb-4 font-medium">Cost</th>
                  <th className="pb-4 font-medium">Status</th>
                  <th className="pb-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {filteredTasks.map((task) => (
                  <tr key={task.id} className="border-b border-border hover:bg-surface-hover transition-colors group">
                    <td className="py-4 font-mono text-xs text-secondary">{task.task_id || 'N/A'}</td>
                    <td className="py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                          {task.asset_category === 'Vehicle' ? <Truck className="w-5 h-5 text-blue-400" /> : <Building2 className="w-5 h-5 text-blue-400" />}
                        </div>
                        <div>
                          <div className="font-medium text-white">{task.asset_name}</div>
                          <div className="flex items-center gap-2 text-xs text-secondary mt-0.5">
                            <span className="text-blue-400 font-mono">{task.asset_id}</span>
                            <span>•</span>
                            <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {task.asset_location}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 font-medium">{task.task_name}</td>
                    <td className="py-4">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-secondary" />
                        {task.technician}
                      </div>
                    </td>
                    <td className="py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${getPriorityColor(task.priority)}`}>
                        {task.priority}
                      </span>
                    </td>
                    <td className="py-4">
                      <div className="flex items-center gap-2 text-secondary">
                        <Clock className="w-4 h-4" />
                        {new Date(task.due_date).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="py-4 font-medium">
                      {task.cost.toLocaleString('en-IN', {
                        style: 'currency',
                        currency: 'INR'
                      })}
                    </td>
                    <td className="py-4">
                      <div className={`flex items-center gap-2 font-medium ${getStatusColor(task.status)}`}>
                        <span className={`w-2 h-2 rounded-full bg-current ${task.status === 'In Progress' ? 'animate-pulse' : ''}`}></span>
                        {task.status}
                      </div>
                    </td>
                    <td className="py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => {
                            setSelectedAssetHistory(task);
                            setIsHistoryModalOpen(true);
                          }}
                          className="p-2 text-secondary hover:text-blue-400 hover:bg-blue-400/10 rounded-lg transition-colors"
                          title="View History"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {task.status !== 'Completed' && (
                          <button 
                            onClick={() => handleCompleteTask(task.id, task.asset_id, task.asset_table)}
                            className="p-2 text-secondary hover:text-emerald-400 hover:bg-emerald-400/10 rounded-lg transition-colors"
                            title="Mark as Completed"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredTasks.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-secondary">
                      No maintenance tasks found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Task Modal */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-surface border border-border rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl"
            >
              <div className="flex items-center justify-between p-6 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                    <Wrench className="w-5 h-5 text-blue-400" />
                  </div>
                  <h3 className="text-xl font-bold text-white">Schedule Maintenance</h3>
                </div>
                <button 
                  onClick={() => setIsCreateModalOpen(false)}
                  className="p-2 text-secondary hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <form onSubmit={handleCreateTask} className="p-6 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-secondary">Select Asset *</label>
                    <select 
                      required 
                      name="asset_id"
                      defaultValue={prefilledAsset?.asset_id || ""}
                      className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 text-white"
                    >
                      <option value="">-- Choose Asset --</option>
                      {assets.map(a => (
                        <option key={a.asset_id} value={a.asset_id}>
                          {a.asset_id} - {a.asset_name} ({a.category || 'Vehicle'})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-secondary">Task Name *</label>
                    <input 
                      required 
                      name="task_name"
                      type="text"
                      placeholder="e.g. Engine Oil Change"
                      className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-secondary">Technician *</label>
                    <input 
                      required 
                      name="technician"
                      type="text"
                      placeholder="Name of technician"
                      className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 text-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-secondary">Priority *</label>
                    <select 
                      required 
                      name="priority"
                      className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 text-white"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-secondary">Due Date *</label>
                    <input 
                      required 
                      name="due_date"
                      type="date"
                      className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 text-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-secondary">Estimated Cost (₹) *</label>
                    <input 
                      required 
                      name="cost"
                      type="number"
                      placeholder="0.00"
                      className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 text-white"
                    />
                  </div>
                </div>

                <div className="pt-6 flex justify-end gap-3">
                  <button 
                    type="button" 
                    onClick={() => setIsCreateModalOpen(false)}
                    className="px-6 py-2.5 rounded-lg border border-border text-sm font-medium hover:bg-surface-hover transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    disabled={isSaving}
                    className="px-6 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Scheduling...
                      </>
                    ) : 'Schedule Task'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* History Modal (Placeholder) */}
      <AnimatePresence>
        {isHistoryModalOpen && selectedAssetHistory && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-surface border border-border rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl"
            >
              <div className="flex items-center justify-between p-6 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                    <Eye className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Maintenance History</h3>
                    <p className="text-xs text-secondary">{selectedAssetHistory.asset_name} ({selectedAssetHistory.asset_id})</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsHistoryModalOpen(false)}
                  className="p-2 text-secondary hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-6">
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-background border border-border">
                    <div className="flex justify-between items-start mb-2">
                      <div className="font-medium text-white">{selectedAssetHistory.task_name}</div>
                      <span className={`text-xs font-medium ${getStatusColor(selectedAssetHistory.status)}`}>{selectedAssetHistory.status}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm text-secondary">
                      <div>Technician: <span className="text-primary">{selectedAssetHistory.technician}</span></div>
                      <div>Date: <span className="text-primary">{new Date(selectedAssetHistory.due_date).toLocaleDateString()}</span></div>
                      <div>Cost: <span className="text-primary">{formatCurrency(selectedAssetHistory.cost)}</span></div>
                      <div>Priority: <span className="text-primary">{selectedAssetHistory.priority}</span></div>
                    </div>
                  </div>
                  
                  <div className="text-center py-8">
                    <p className="text-secondary text-sm italic">Previous history records for this asset will appear here.</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ClipboardList, Plus, Search, Filter, Clock, CheckCircle2, AlertCircle, Wrench, ArrowLeft, UserCircle, Package } from 'lucide-react';
import { useAssets } from '../context/AssetContext';
import { MaintenanceRecord, MaintenanceStatus, UsedPart } from '../types/asset';

const WorkOrders = () => {
  const { assets, setAssets, spareParts, setSpareParts } = useAssets();
  const [view, setView] = useState<'dashboard' | 'create' | 'details' | 'technician' | 'edit'>('dashboard');
  const [selectedWO, setSelectedWO] = useState<MaintenanceRecord & { assetName: string, assetCategory: string, assetLocation: string, assignedDepartment: string } | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'info' | 'error'} | null>(null);

  const showNotification = (message: string, type: 'success' | 'info' | 'error' = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const allWorkOrders = assets.flatMap(asset => 
    asset.maintenanceRecords?.map(record => ({
      ...record,
      assetName: asset.name,
      assetCategory: asset.category,
      assetLocation: asset.location,
      assignedDepartment: asset.assignedDepartment,
      assetId: asset.id
    })) || []
  );

  const openWorkOrders = allWorkOrders.filter(wo => wo.status === 'Open');
  const inProgressWorkOrders = allWorkOrders.filter(wo => wo.status === 'In Progress');
  const completedWorkOrders = allWorkOrders.filter(wo => wo.status === 'Completed');
  const overdueWorkOrders = allWorkOrders.filter(wo => new Date(wo.dueDate) < new Date() && wo.status !== 'Completed' && wo.status !== 'Closed');

  const filteredWorkOrders = allWorkOrders.filter(wo => {
    const matchesSearch = wo.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          wo.assetName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          wo.technician.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'All' || wo.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const handleCreateWorkOrder = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const assetId = formData.get('assetId') as string;
    
    const newRecord: MaintenanceRecord = {
      id: `WO-${Math.floor(1000 + Math.random() * 9000)}`,
      assetId,
      type: formData.get('type') as any,
      description: formData.get('description') as string,
      technician: formData.get('technician') as string,
      priority: formData.get('priority') as any,
      startDate: formData.get('startDate') as string,
      dueDate: formData.get('dueDate') as string,
      status: 'Open',
      estimatedCost: Number(formData.get('estimatedCost')),
      notes: formData.get('notes') as string,
      usedParts: []
    };

    setAssets(assets.map(asset => {
      if (asset.id === assetId) {
        return {
          ...asset,
          maintenanceRecords: [newRecord, ...(asset.maintenanceRecords || [])]
        };
      }
      return asset;
    }));
    
    showNotification(`New work order ${newRecord.id} assigned to ${newRecord.technician}`, 'success');
    setView('dashboard');
  };

  const handleUpdateStatus = (id: string, assetId: string, newStatus: MaintenanceStatus) => {
    setAssets(assets.map(asset => {
      if (asset.id === assetId) {
        return {
          ...asset,
          maintenanceRecords: asset.maintenanceRecords.map(record => 
            record.id === id ? { ...record, status: newStatus, completedDate: newStatus === 'Completed' || newStatus === 'Closed' ? new Date().toISOString().split('T')[0] : record.completedDate } : record
          )
        };
      }
      return asset;
    }));
    if (selectedWO && selectedWO.id === id) {
      setSelectedWO({ ...selectedWO, status: newStatus });
    }
    showNotification(`Work order ${id} marked as ${newStatus}.`, 'success');
  };

  const handleAddPart = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedWO) return;
    
    const formData = new FormData(e.currentTarget);
    const partId = formData.get('partId') as string;
    const quantity = Number(formData.get('quantity'));
    
    const part = spareParts.find(p => p.id === partId);
    if (!part) return;

    if (part.quantity < quantity) {
      showNotification('Not enough parts in inventory!', 'error');
      return;
    }

    const usedPart: UsedPart = {
      partId: part.id,
      name: part.name,
      quantity,
      cost: part.unitPrice * quantity
    };

    // Reduce inventory
    setSpareParts(spareParts.map(p => p.id === partId ? { ...p, quantity: p.quantity - quantity } : p));

    // Add to work order
    setAssets(assets.map(asset => {
      if (asset.id === selectedWO.assetId) {
        return {
          ...asset,
          maintenanceRecords: asset.maintenanceRecords.map(record => {
            if (record.id === selectedWO.id) {
              const updatedParts = [...(record.usedParts || []), usedPart];
              const newActualCost = (record.actualCost || 0) + usedPart.cost;
              const updatedRecord = { ...record, usedParts: updatedParts, actualCost: newActualCost };
              setSelectedWO({ ...selectedWO, ...updatedRecord });
              return updatedRecord;
            }
            return record;
          })
        };
      }
      return asset;
    }));
    
    (e.target as HTMLFormElement).reset();
    showNotification(`Added ${quantity}x ${part.name} to work order.`, 'success');
  };

  const handleEditWorkOrder = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedWO) return;
    const formData = new FormData(e.currentTarget);
    
    const updatedRecord: Partial<MaintenanceRecord> = {
      type: formData.get('type') as any,
      description: formData.get('description') as string,
      technician: formData.get('technician') as string,
      priority: formData.get('priority') as any,
      startDate: formData.get('startDate') as string,
      dueDate: formData.get('dueDate') as string,
      estimatedCost: Number(formData.get('estimatedCost')),
      notes: formData.get('notes') as string,
    };

    setAssets(assets.map(asset => {
      if (asset.id === selectedWO.assetId) {
        return {
          ...asset,
          maintenanceRecords: asset.maintenanceRecords.map(record => 
            record.id === selectedWO.id ? { ...record, ...updatedRecord } : record
          )
        };
      }
      return asset;
    }));
    
    setSelectedWO({ ...selectedWO, ...updatedRecord } as any);
    showNotification(`Work order ${selectedWO.id} updated successfully.`, 'success');
    setView('details');
  };

  const handleUpdateNotes = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedWO) return;
    
    const formData = new FormData(e.currentTarget);
    const notes = formData.get('notes') as string;
    const timeSpent = Number(formData.get('timeSpent'));

    setAssets(assets.map(asset => {
      if (asset.id === selectedWO.assetId) {
        return {
          ...asset,
          maintenanceRecords: asset.maintenanceRecords.map(record => {
            if (record.id === selectedWO.id) {
              const updatedRecord = { ...record, notes, timeSpent };
              setSelectedWO({ ...selectedWO, ...updatedRecord });
              return updatedRecord;
            }
            return record;
          })
        };
      }
      return asset;
    }));
    showNotification('Notes and time spent updated.', 'success');
  };

  return (
    <div className="space-y-6 relative">
      {notification && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-lg border ${
          notification.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
          notification.type === 'error' ? 'bg-red-500/10 border-red-500/20 text-red-400' :
          'bg-blue-500/10 border-blue-500/20 text-blue-400'
        }`}>
          {notification.message}
        </div>
      )}

      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Work Orders</h2>
          <p className="text-secondary">Manage and track maintenance work orders.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setView('technician')}
            className="flex items-center gap-2 px-4 py-2 bg-surface border border-border hover:bg-surface-hover text-white rounded-lg transition-colors"
          >
            <UserCircle className="w-4 h-4" />
            Technician View
          </button>
          <button
            onClick={() => setView('create')}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create Work Order
          </button>
        </div>
      </div>

      {view === 'dashboard' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
            <div className="p-4 rounded-2xl border border-border bg-surface">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  <ClipboardList className="w-4 h-4 text-blue-400" />
                </div>
                <div className="text-sm text-secondary">Total</div>
              </div>
              <div className="text-2xl font-bold text-white">{allWorkOrders.length}</div>
            </div>
            <div className="p-4 rounded-2xl border border-border bg-surface">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-lg bg-gray-500/10 flex items-center justify-center">
                  <Clock className="w-4 h-4 text-gray-400" />
                </div>
                <div className="text-sm text-secondary">Open</div>
              </div>
              <div className="text-2xl font-bold text-white">{openWorkOrders.length}</div>
            </div>
            <div className="p-4 rounded-2xl border border-border bg-surface">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  <Wrench className="w-4 h-4 text-blue-400" />
                </div>
                <div className="text-sm text-secondary">In Progress</div>
              </div>
              <div className="text-2xl font-bold text-white">{inProgressWorkOrders.length}</div>
            </div>
            <div className="p-4 rounded-2xl border border-border bg-surface">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-sm text-secondary">Completed</div>
              </div>
              <div className="text-2xl font-bold text-white">{completedWorkOrders.length}</div>
            </div>
            <div className="p-4 rounded-2xl border border-border bg-surface">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center">
                  <AlertCircle className="w-4 h-4 text-red-400" />
                </div>
                <div className="text-sm text-secondary">Overdue</div>
              </div>
              <div className="text-2xl font-bold text-white">{overdueWorkOrders.length}</div>
            </div>
          </div>

          <div className="p-6 rounded-2xl border border-border bg-surface">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <h3 className="text-lg font-semibold text-white">All Work Orders</h3>
              <div className="flex items-center gap-4 w-full sm:w-auto">
                <select 
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="bg-background border border-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="All">All Statuses</option>
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Closed">Closed</option>
                </select>
                <div className="relative flex-1 sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary" />
                  <input
                    type="text"
                    placeholder="Search work orders..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-lg text-white focus:outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-secondary text-sm">
                    <th className="pb-4 font-medium">Work Order ID</th>
                    <th className="pb-4 font-medium">Asset</th>
                    <th className="pb-4 font-medium">Technician</th>
                    <th className="pb-4 font-medium">Priority</th>
                    <th className="pb-4 font-medium">Start Date</th>
                    <th className="pb-4 font-medium">Due Date</th>
                    <th className="pb-4 font-medium">Status</th>
                    <th className="pb-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {filteredWorkOrders.map((wo) => (
                    <tr key={wo.id} className="border-b border-border hover:bg-surface-hover transition-colors">
                      <td className="py-4 font-medium text-white">{wo.id}</td>
                      <td className="py-4 text-secondary">{wo.assetName}</td>
                      <td className="py-4 text-secondary">{wo.technician}</td>
                      <td className="py-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          wo.priority === 'Critical' ? 'bg-red-500/10 text-red-400' :
                          wo.priority === 'High' ? 'bg-orange-500/10 text-orange-400' :
                          wo.priority === 'Medium' ? 'bg-yellow-500/10 text-yellow-400' :
                          'bg-blue-500/10 text-blue-400'
                        }`}>
                          {wo.priority}
                        </span>
                      </td>
                      <td className="py-4 text-secondary">{wo.startDate}</td>
                      <td className="py-4 text-secondary">{wo.dueDate}</td>
                      <td className="py-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          wo.status === 'Completed' || wo.status === 'Closed' ? 'bg-emerald-500/10 text-emerald-400' :
                          wo.status === 'In Progress' ? 'bg-blue-500/10 text-blue-400' :
                          'bg-gray-500/10 text-gray-400'
                        }`}>
                          {wo.status}
                        </span>
                      </td>
                      <td className="py-4">
                        <button 
                          onClick={() => { setSelectedWO(wo); setView('details'); }}
                          className="text-blue-400 hover:text-blue-300 font-medium"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredWorkOrders.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-secondary">
                        No work orders found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {view === 'create' && (
        <div className="p-6 rounded-2xl border border-border bg-surface max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Create New Work Order</h3>
            <button
              onClick={() => setView('dashboard')}
              className="text-secondary hover:text-white transition-colors"
            >
              Cancel
            </button>
          </div>
          
          <form onSubmit={handleCreateWorkOrder} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Asset *</label>
                <select required name="assetId" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white">
                  <option value="">Select Asset</option>
                  {assets.map(a => (
                    <option key={a.id} value={a.id}>{a.name} ({a.id})</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Maintenance Type *</label>
                <select required name="type" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white">
                  <option value="Preventive">Preventive</option>
                  <option value="Corrective">Corrective</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Priority *</label>
                <select required name="priority" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white">
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Assigned Technician *</label>
                <input required name="technician" type="text" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="Technician Name" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Start Date *</label>
                <input required name="startDate" type="date" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Expected Completion Date *</label>
                <input required name="dueDate" type="date" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Estimated Cost ($)</label>
                <input name="estimatedCost" type="number" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="0.00" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Description *</label>
              <textarea required name="description" rows={3} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="Describe the work to be done..."></textarea>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Additional Notes / Instructions</label>
              <textarea name="notes" rows={2} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="Any other details..."></textarea>
            </div>
            <div className="flex justify-end gap-4 pt-4 border-t border-border">
              <button
                type="button"
                onClick={() => setView('dashboard')}
                className="px-6 py-2.5 rounded-lg border border-border text-white hover:bg-surface-hover transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors font-medium"
              >
                Create Work Order
              </button>
            </div>
          </form>
        </div>
      )}

      {view === 'details' && selectedWO && (
        <div className="space-y-6">
          <button 
            onClick={() => setView('dashboard')}
            className="flex items-center gap-2 text-secondary hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Work Orders
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="p-6 rounded-2xl border border-border bg-surface">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="text-xl font-bold text-white">{selectedWO.id}</h3>
                      <button 
                        onClick={() => setView('edit')}
                        className="text-xs px-2 py-1 bg-surface-hover border border-border rounded text-secondary hover:text-white transition-colors"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="text-secondary">{selectedWO.description}</p>
                  </div>
                  <span className={`px-3 py-1.5 rounded-full text-sm font-medium ${
                    selectedWO.status === 'Completed' || selectedWO.status === 'Closed' ? 'bg-emerald-500/10 text-emerald-400' :
                    selectedWO.status === 'In Progress' ? 'bg-blue-500/10 text-blue-400' :
                    'bg-gray-500/10 text-gray-400'
                  }`}>
                    {selectedWO.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                  <div>
                    <div className="text-xs text-secondary mb-1">Type</div>
                    <div className="text-sm text-white font-medium">{selectedWO.type}</div>
                  </div>
                  <div>
                    <div className="text-xs text-secondary mb-1">Priority</div>
                    <div className="text-sm text-white font-medium">{selectedWO.priority}</div>
                  </div>
                  <div>
                    <div className="text-xs text-secondary mb-1">Start Date</div>
                    <div className="text-sm text-white font-medium">{selectedWO.startDate}</div>
                  </div>
                  <div>
                    <div className="text-xs text-secondary mb-1">Due Date</div>
                    <div className="text-sm text-white font-medium">{selectedWO.dueDate}</div>
                  </div>
                </div>

                <div className="border-t border-border pt-6">
                  <h4 className="text-sm font-semibold text-white mb-4">Update Progress</h4>
                  <form onSubmit={handleUpdateNotes} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-xs text-secondary">Time Spent (Hours)</label>
                        <input name="timeSpent" type="number" step="0.5" defaultValue={selectedWO.timeSpent || ''} className="w-full bg-background border border-border rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs text-secondary">Repair Notes</label>
                      <textarea name="notes" rows={3} defaultValue={selectedWO.notes} className="w-full bg-background border border-border rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"></textarea>
                    </div>
                    <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm font-medium">
                      Save Notes
                    </button>
                  </form>
                </div>
              </div>

              <div className="p-6 rounded-2xl border border-border bg-surface">
                <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  Spare Parts Used
                </h4>
                
                {selectedWO.usedParts && selectedWO.usedParts.length > 0 ? (
                  <div className="mb-6">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-border text-secondary text-xs">
                          <th className="pb-2 font-medium">Part Name</th>
                          <th className="pb-2 font-medium">Qty</th>
                          <th className="pb-2 font-medium">Cost</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm">
                        {selectedWO.usedParts.map((part, idx) => (
                          <tr key={idx} className="border-b border-border">
                            <td className="py-2 text-white">{part.name}</td>
                            <td className="py-2 text-secondary">{part.quantity}</td>
                            <td className="py-2 text-secondary">${part.cost.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-sm text-secondary mb-6">No parts recorded yet.</p>
                )}

                <form onSubmit={handleAddPart} className="flex items-end gap-4 border-t border-border pt-4">
                  <div className="flex-1 space-y-2">
                    <label className="text-xs text-secondary">Select Part</label>
                    <select required name="partId" className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
                      <option value="">Choose a part...</option>
                      {spareParts.map(p => (
                        <option key={p.id} value={p.id}>{p.name} (Stock: {p.quantity})</option>
                      ))}
                    </select>
                  </div>
                  <div className="w-24 space-y-2">
                    <label className="text-xs text-secondary">Qty</label>
                    <input required name="quantity" type="number" min="1" defaultValue="1" className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500" />
                  </div>
                  <button type="submit" className="px-4 py-2 bg-surface-hover border border-border hover:bg-blue-600 hover:border-blue-600 text-white rounded-lg transition-colors text-sm font-medium">
                    Add Part
                  </button>
                </form>
              </div>
            </div>

            <div className="space-y-6">
              <div className="p-6 rounded-2xl border border-border bg-surface">
                <h4 className="text-sm font-semibold text-white mb-4">Asset Information</h4>
                <div className="space-y-3 text-sm">
                  <div>
                    <div className="text-secondary text-xs">Asset Name</div>
                    <div className="text-white font-medium">{selectedWO.assetName} ({selectedWO.assetId})</div>
                  </div>
                  <div>
                    <div className="text-secondary text-xs">Category</div>
                    <div className="text-white">{selectedWO.assetCategory}</div>
                  </div>
                  <div>
                    <div className="text-secondary text-xs">Location</div>
                    <div className="text-white">{selectedWO.assetLocation}</div>
                  </div>
                  <div>
                    <div className="text-secondary text-xs">Department</div>
                    <div className="text-white">{selectedWO.assignedDepartment}</div>
                  </div>
                </div>
              </div>

              <div className="p-6 rounded-2xl border border-border bg-surface">
                <h4 className="text-sm font-semibold text-white mb-4">Workflow Actions</h4>
                <div className="space-y-3">
                  {selectedWO.status === 'Open' && (
                    <button onClick={() => handleUpdateStatus(selectedWO.id, selectedWO.assetId, 'In Progress')} className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm font-medium">
                      Start Work (In Progress)
                    </button>
                  )}
                  {selectedWO.status === 'In Progress' && (
                    <button onClick={() => handleUpdateStatus(selectedWO.id, selectedWO.assetId, 'Completed')} className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors text-sm font-medium">
                      Mark as Completed
                    </button>
                  )}
                  {selectedWO.status === 'Completed' && (
                    <button onClick={() => handleUpdateStatus(selectedWO.id, selectedWO.assetId, 'Closed')} className="w-full py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors text-sm font-medium">
                      Close Work Order
                    </button>
                  )}
                  <div className="pt-4 border-t border-border">
                    <div className="text-xs text-secondary mb-1">Assigned Technician</div>
                    <div className="text-sm text-white font-medium flex items-center gap-2">
                      <UserCircle className="w-4 h-4" />
                      {selectedWO.technician}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {view === 'edit' && selectedWO && (
        <div className="p-6 rounded-2xl border border-border bg-surface max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Edit Work Order {selectedWO.id}</h3>
            <button
              onClick={() => setView('details')}
              className="text-secondary hover:text-white transition-colors"
            >
              Cancel
            </button>
          </div>
          
          <form onSubmit={handleEditWorkOrder} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Asset</label>
                <input disabled type="text" value={`${selectedWO.assetName} (${selectedWO.assetId})`} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 text-secondary cursor-not-allowed" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Maintenance Type *</label>
                <select required name="type" defaultValue={selectedWO.type} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white">
                  <option value="Preventive">Preventive</option>
                  <option value="Corrective">Corrective</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Priority *</label>
                <select required name="priority" defaultValue={selectedWO.priority} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white">
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Assigned Technician *</label>
                <input required name="technician" type="text" defaultValue={selectedWO.technician} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Start Date *</label>
                <input required name="startDate" type="date" defaultValue={selectedWO.startDate} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Expected Completion Date *</label>
                <input required name="dueDate" type="date" defaultValue={selectedWO.dueDate} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Estimated Cost ($)</label>
                <input name="estimatedCost" type="number" defaultValue={selectedWO.estimatedCost} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Description *</label>
              <textarea required name="description" rows={3} defaultValue={selectedWO.description} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white"></textarea>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Additional Notes / Instructions</label>
              <textarea name="notes" rows={2} defaultValue={selectedWO.notes} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white"></textarea>
            </div>
            <div className="flex justify-end gap-4 pt-4 border-t border-border">
              <button
                type="button"
                onClick={() => setView('details')}
                className="px-6 py-2.5 rounded-lg border border-border text-white hover:bg-surface-hover transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors font-medium"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {view === 'technician' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Technician Task View</h3>
            <button
              onClick={() => setView('dashboard')}
              className="text-secondary hover:text-white transition-colors flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="p-6 rounded-2xl border border-border bg-surface">
              <h4 className="text-md font-semibold text-white mb-4 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-400" />
                Overdue Tasks
              </h4>
              <div className="space-y-3">
                {overdueWorkOrders.map(wo => (
                  <div key={wo.id} className="p-3 rounded-lg border border-red-500/20 bg-red-500/5 hover:border-red-500/50 cursor-pointer transition-colors" onClick={() => { setSelectedWO(wo); setView('details'); }}>
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-sm font-medium text-white">{wo.id}</span>
                      <span className="text-xs text-red-400">{wo.priority}</span>
                    </div>
                    <div className="text-xs text-secondary">{wo.assetName}</div>
                    <div className="text-xs text-red-400 mt-1">Due: {wo.dueDate}</div>
                  </div>
                ))}
                {overdueWorkOrders.length === 0 && <div className="text-sm text-secondary">No overdue tasks.</div>}
              </div>
            </div>

            <div className="p-6 rounded-2xl border border-border bg-surface">
              <h4 className="text-md font-semibold text-white mb-4 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-yellow-400" />
                Pending Tasks
              </h4>
              <div className="space-y-3">
                {openWorkOrders.map(wo => (
                  <div key={wo.id} className="p-3 rounded-lg border border-border bg-background hover:border-blue-500/50 cursor-pointer transition-colors" onClick={() => { setSelectedWO(wo); setView('details'); }}>
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-sm font-medium text-white">{wo.id}</span>
                      <span className="text-xs text-yellow-400">{wo.priority}</span>
                    </div>
                    <div className="text-xs text-secondary">{wo.assetName}</div>
                  </div>
                ))}
                {openWorkOrders.length === 0 && <div className="text-sm text-secondary">No pending tasks.</div>}
              </div>
            </div>

            <div className="p-6 rounded-2xl border border-border bg-surface">
              <h4 className="text-md font-semibold text-white mb-4 flex items-center gap-2">
                <Wrench className="w-4 h-4 text-blue-400" />
                In Progress
              </h4>
              <div className="space-y-3">
                {inProgressWorkOrders.map(wo => (
                  <div key={wo.id} className="p-3 rounded-lg border border-border bg-background hover:border-blue-500/50 cursor-pointer transition-colors" onClick={() => { setSelectedWO(wo); setView('details'); }}>
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-sm font-medium text-white">{wo.id}</span>
                      <span className="text-xs text-blue-400">{wo.priority}</span>
                    </div>
                    <div className="text-xs text-secondary">{wo.assetName}</div>
                  </div>
                ))}
                {inProgressWorkOrders.length === 0 && <div className="text-sm text-secondary">No tasks in progress.</div>}
              </div>
            </div>

            <div className="p-6 rounded-2xl border border-border bg-surface">
              <h4 className="text-md font-semibold text-white mb-4 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Recently Completed
              </h4>
              <div className="space-y-3">
                {completedWorkOrders.slice(0, 5).map(wo => (
                  <div key={wo.id} className="p-3 rounded-lg border border-border bg-background hover:border-blue-500/50 cursor-pointer transition-colors" onClick={() => { setSelectedWO(wo); setView('details'); }}>
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-sm font-medium text-white">{wo.id}</span>
                      <span className="text-xs text-emerald-400">{wo.completedDate}</span>
                    </div>
                    <div className="text-xs text-secondary">{wo.assetName}</div>
                  </div>
                ))}
                {completedWorkOrders.length === 0 && <div className="text-sm text-secondary">No completed tasks.</div>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkOrders;

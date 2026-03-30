import React, { useState } from 'react';
import { Package, Plus, Search, Filter, AlertTriangle, CheckCircle2, AlertCircle, History, Download, Edit2, Trash2, ArrowLeft, ShoppingCart } from 'lucide-react';
import { useAssets } from '../context/AssetContext';
import { SparePart, PartPurchase, UsedPart } from '../types/asset';

const SpareParts = () => {
  const { spareParts: parts, setSpareParts: setParts, partPurchases, setPartPurchases, assets } = useAssets();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterSupplier, setFilterSupplier] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  
  const [view, setView] = useState<'dashboard' | 'create' | 'edit' | 'refill' | 'usage' | 'purchases'>('dashboard');
  const [selectedPart, setSelectedPart] = useState<SparePart | null>(null);
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'info' | 'error'} | null>(null);

  const showNotification = (message: string, type: 'success' | 'info' | 'error' = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // Derived metrics
  const totalQuantity = parts.reduce((sum, p) => sum + p.quantity, 0);
  const lowStockParts = parts.filter(p => p.quantity <= p.minQuantity && p.quantity > 0);
  const outOfStockParts = parts.filter(p => p.quantity === 0);
  const totalValue = parts.reduce((sum, p) => sum + (p.quantity * p.unitPrice), 0);

  // Extract unique categories and suppliers for filters
  const categories = ['All', ...Array.from(new Set(parts.map(p => p.category)))];
  const suppliers = ['All', ...Array.from(new Set(parts.map(p => p.supplier)))];

  // Derive usage history from work orders
  const usageHistory = assets.flatMap(asset => 
    asset.maintenanceRecords?.flatMap(record => 
      record.usedParts?.map(up => ({
        ...up,
        workOrderId: record.id,
        technician: record.technician,
        dateUsed: record.completedDate || record.startDate
      })) || []
    ) || []
  ).sort((a, b) => new Date(b.dateUsed).getTime() - new Date(a.dateUsed).getTime());

  const getStockStatus = (part: SparePart) => {
    if (part.quantity === 0) return 'Out of Stock';
    if (part.quantity <= part.minQuantity) return 'Low Stock';
    return 'In Stock';
  };

  const filteredParts = parts.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          p.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (p.sku && p.sku.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = filterCategory === 'All' || p.category === filterCategory;
    const matchesSupplier = filterSupplier === 'All' || p.supplier === filterSupplier;
    const status = getStockStatus(p);
    const matchesStatus = filterStatus === 'All' || status === filterStatus;
    
    return matchesSearch && matchesCategory && matchesSupplier && matchesStatus;
  });

  const handleCreatePart = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newPart: SparePart = {
      id: `SP-${Math.floor(1000 + Math.random() * 9000)}`,
      name: formData.get('name') as string,
      category: formData.get('category') as string,
      sku: formData.get('sku') as string,
      quantity: Number(formData.get('quantity')),
      minQuantity: Number(formData.get('minQuantity')),
      unitPrice: Number(formData.get('unitPrice')),
      sellingPrice: Number(formData.get('sellingPrice')) || undefined,
      location: formData.get('location') as string,
      supplier: formData.get('supplier') as string,
      uom: formData.get('uom') as string,
      notes: formData.get('notes') as string,
    };

    setParts([newPart, ...parts]);
    showNotification(`Spare part ${newPart.name} added successfully.`, 'success');
    setView('dashboard');
  };

  const handleEditPart = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedPart) return;
    const formData = new FormData(e.currentTarget);
    
    const updatedPart: SparePart = {
      ...selectedPart,
      name: formData.get('name') as string,
      category: formData.get('category') as string,
      sku: formData.get('sku') as string,
      minQuantity: Number(formData.get('minQuantity')),
      unitPrice: Number(formData.get('unitPrice')),
      sellingPrice: Number(formData.get('sellingPrice')) || undefined,
      location: formData.get('location') as string,
      supplier: formData.get('supplier') as string,
      uom: formData.get('uom') as string,
      notes: formData.get('notes') as string,
    };

    setParts(parts.map(p => p.id === selectedPart.id ? updatedPart : p));
    showNotification(`Spare part ${updatedPart.name} updated successfully.`, 'success');
    setView('dashboard');
  };

  const handleDeletePart = (id: string) => {
    if (confirm('Are you sure you want to delete this spare part?')) {
      setParts(parts.filter(p => p.id !== id));
      showNotification('Spare part deleted.', 'success');
    }
  };

  const handleRefillStock = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedPart) return;
    
    const formData = new FormData(e.currentTarget);
    const quantityAdded = Number(formData.get('quantityAdded'));
    const cost = Number(formData.get('cost'));
    const purchaseDate = formData.get('purchaseDate') as string;
    const supplier = formData.get('supplier') as string;

    const newPurchase: PartPurchase = {
      id: `PUR-${Math.floor(1000 + Math.random() * 9000)}`,
      partId: selectedPart.id,
      partName: selectedPart.name,
      quantityAdded,
      supplier,
      purchaseDate,
      cost
    };

    setPartPurchases([newPurchase, ...partPurchases]);
    setParts(parts.map(p => p.id === selectedPart.id ? { 
      ...p, 
      quantity: p.quantity + quantityAdded,
      lastPurchaseDate: purchaseDate
    } : p));
    
    showNotification(`Added ${quantityAdded} units to ${selectedPart.name}.`, 'success');
    setView('dashboard');
  };

  const exportToCSV = () => {
    const headers = ['Part ID', 'Name', 'Category', 'SKU', 'Quantity', 'Min Quantity', 'Unit Price', 'Location', 'Supplier', 'Status'];
    const csvContent = [
      headers.join(','),
      ...filteredParts.map(p => [
        p.id,
        `"${p.name}"`,
        p.category,
        p.sku || '',
        p.quantity,
        p.minQuantity,
        p.unitPrice,
        `"${p.location}"`,
        `"${p.supplier}"`,
        getStockStatus(p)
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'spare_parts_inventory.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
          <h2 className="text-2xl font-bold text-white mb-2">Spare Parts Inventory</h2>
          <p className="text-secondary">Manage stock levels, tracking, and purchases.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setView('usage')}
            className="flex items-center gap-2 px-4 py-2 bg-surface border border-border hover:bg-surface-hover text-white rounded-lg transition-colors"
          >
            <History className="w-4 h-4" />
            Usage History
          </button>
          <button 
            onClick={() => setView('purchases')}
            className="flex items-center gap-2 px-4 py-2 bg-surface border border-border hover:bg-surface-hover text-white rounded-lg transition-colors"
          >
            <ShoppingCart className="w-4 h-4" />
            Purchases
          </button>
          <button 
            onClick={() => { setSelectedPart(null); setView('create'); }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Part
          </button>
        </div>
      </div>

      {view === 'dashboard' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="p-6 rounded-2xl border border-border bg-surface">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  <Package className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">{parts.length}</div>
                  <div className="text-sm text-secondary">Total Parts</div>
                </div>
              </div>
            </div>
            <div className="p-6 rounded-2xl border border-border bg-surface">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">{totalQuantity}</div>
                  <div className="text-sm text-secondary">Total Stock Qty</div>
                </div>
              </div>
            </div>
            <div className="p-6 rounded-2xl border border-border bg-surface">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-yellow-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">{lowStockParts.length}</div>
                  <div className="text-sm text-secondary">Low Stock Items</div>
                </div>
              </div>
            </div>
            <div className="p-6 rounded-2xl border border-border bg-surface">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5 text-red-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">{outOfStockParts.length}</div>
                  <div className="text-sm text-secondary">Out of Stock</div>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-2xl border border-border bg-surface">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
              <h3 className="text-lg font-semibold text-white">Inventory List</h3>
              <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                <select 
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="bg-background border border-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  {categories.map(c => <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>)}
                </select>
                <select 
                  value={filterSupplier}
                  onChange={(e) => setFilterSupplier(e.target.value)}
                  className="bg-background border border-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  {suppliers.map(s => <option key={s} value={s}>{s === 'All' ? 'All Suppliers' : s}</option>)}
                </select>
                <select 
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="bg-background border border-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="All">All Statuses</option>
                  <option value="In Stock">In Stock</option>
                  <option value="Low Stock">Low Stock</option>
                  <option value="Out of Stock">Out of Stock</option>
                </select>
                <div className="relative flex-1 sm:w-48">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary" />
                  <input
                    type="text"
                    placeholder="Search parts..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-lg text-white focus:outline-none focus:border-blue-500 transition-colors text-sm"
                  />
                </div>
                <button onClick={exportToCSV} className="flex items-center gap-2 px-3 py-2 bg-surface-hover border border-border rounded-lg text-white hover:bg-blue-600 hover:border-blue-600 transition-colors text-sm">
                  <Download className="w-4 h-4" />
                  Export
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-secondary text-sm">
                    <th className="pb-4 font-medium">Part ID</th>
                    <th className="pb-4 font-medium">Name & SKU</th>
                    <th className="pb-4 font-medium">Category</th>
                    <th className="pb-4 font-medium">Supplier</th>
                    <th className="pb-4 font-medium">Stock Qty</th>
                    <th className="pb-4 font-medium">Min Level</th>
                    <th className="pb-4 font-medium">Location</th>
                    <th className="pb-4 font-medium">Status</th>
                    <th className="pb-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {filteredParts.map((part) => {
                    const status = getStockStatus(part);
                    return (
                      <tr key={part.id} className="border-b border-border hover:bg-surface-hover transition-colors">
                        <td className="py-4 font-medium text-white">{part.id}</td>
                        <td className="py-4">
                          <div className="text-white">{part.name}</div>
                          <div className="text-xs text-secondary">{part.sku}</div>
                        </td>
                        <td className="py-4 text-secondary">{part.category}</td>
                        <td className="py-4 text-secondary">{part.supplier}</td>
                        <td className="py-4 text-white font-medium">{part.quantity} {part.uom}</td>
                        <td className="py-4 text-secondary">{part.minQuantity}</td>
                        <td className="py-4 text-secondary">{part.location}</td>
                        <td className="py-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            status === 'Out of Stock' ? 'bg-red-500/10 text-red-400' :
                            status === 'Low Stock' ? 'bg-yellow-500/10 text-yellow-400' :
                            'bg-emerald-500/10 text-emerald-400'
                          }`}>
                            {status}
                          </span>
                        </td>
                        <td className="py-4">
                          <div className="flex items-center gap-2">
                            <button onClick={() => { setSelectedPart(part); setView('refill'); }} className="text-emerald-400 hover:text-emerald-300" title="Refill Stock">
                              <Plus className="w-4 h-4" />
                            </button>
                            <button onClick={() => { setSelectedPart(part); setView('edit'); }} className="text-blue-400 hover:text-blue-300" title="Edit">
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleDeletePart(part.id)} className="text-red-400 hover:text-red-300" title="Delete">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredParts.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-secondary">
                        No spare parts found matching criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {(view === 'create' || view === 'edit') && (
        <div className="p-6 rounded-2xl border border-border bg-surface max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">{view === 'create' ? 'Add New Spare Part' : `Edit Spare Part: ${selectedPart?.name}`}</h3>
            <button
              onClick={() => setView('dashboard')}
              className="text-secondary hover:text-white transition-colors"
            >
              Cancel
            </button>
          </div>
          
          <form onSubmit={view === 'create' ? handleCreatePart : handleEditPart} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Part Name *</label>
                <input required name="name" type="text" defaultValue={selectedPart?.name} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="e.g. Hydraulic Filter" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Part Number / SKU</label>
                <input name="sku" type="text" defaultValue={selectedPart?.sku} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="e.g. HF-100" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Category *</label>
                <input required name="category" type="text" defaultValue={selectedPart?.category} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="e.g. Filters" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Supplier / Vendor *</label>
                <input required name="supplier" type="text" defaultValue={selectedPart?.supplier} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="Supplier Name" />
              </div>
              
              {view === 'create' && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-secondary">Initial Quantity *</label>
                  <input required name="quantity" type="number" min="0" defaultValue={selectedPart?.quantity || 0} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="0" />
                </div>
              )}
              
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Minimum Quantity (Alert) *</label>
                <input required name="minQuantity" type="number" min="0" defaultValue={selectedPart?.minQuantity} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="0" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Unit of Measurement</label>
                <input name="uom" type="text" defaultValue={selectedPart?.uom} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="e.g. Nos, Kg, Liters" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Purchase Cost ($) *</label>
                <input required name="unitPrice" type="number" step="0.01" min="0" defaultValue={selectedPart?.unitPrice} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="0.00" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Selling Cost ($) (Optional)</label>
                <input name="sellingPrice" type="number" step="0.01" min="0" defaultValue={selectedPart?.sellingPrice} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="0.00" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Storage Location *</label>
                <input required name="location" type="text" defaultValue={selectedPart?.location} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="e.g. Warehouse A" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Notes / Description</label>
              <textarea name="notes" rows={3} defaultValue={selectedPart?.notes} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="Additional details..."></textarea>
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
                {view === 'create' ? 'Add Part' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {view === 'refill' && selectedPart && (
        <div className="p-6 rounded-2xl border border-border bg-surface max-w-xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Refill Stock: {selectedPart.name}</h3>
            <button onClick={() => setView('dashboard')} className="text-secondary hover:text-white transition-colors">
              Cancel
            </button>
          </div>
          
          <div className="mb-6 p-4 bg-background rounded-lg border border-border">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-secondary">Current Stock:</span>
              <span className="text-white font-medium">{selectedPart.quantity} {selectedPart.uom}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-secondary">Minimum Level:</span>
              <span className="text-white font-medium">{selectedPart.minQuantity} {selectedPart.uom}</span>
            </div>
          </div>

          <form onSubmit={handleRefillStock} className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Quantity Added *</label>
              <input required name="quantityAdded" type="number" min="1" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="0" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Total Cost ($) *</label>
              <input required name="cost" type="number" step="0.01" min="0" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="0.00" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Supplier *</label>
              <input required name="supplier" type="text" defaultValue={selectedPart.supplier} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Purchase Date *</label>
              <input required name="purchaseDate" type="date" defaultValue={new Date().toISOString().split('T')[0]} className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" />
            </div>
            <div className="flex justify-end gap-4 pt-4 border-t border-border">
              <button type="button" onClick={() => setView('dashboard')} className="px-6 py-2.5 rounded-lg border border-border text-white hover:bg-surface-hover transition-colors font-medium">
                Cancel
              </button>
              <button type="submit" className="px-6 py-2.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors font-medium">
                Confirm Refill
              </button>
            </div>
          </form>
        </div>
      )}

      {view === 'usage' && (
        <div className="p-6 rounded-2xl border border-border bg-surface">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Spare Parts Usage History</h3>
            <button onClick={() => setView('dashboard')} className="flex items-center gap-2 text-secondary hover:text-white transition-colors">
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-secondary text-sm">
                  <th className="pb-4 font-medium">Date Used</th>
                  <th className="pb-4 font-medium">Part Name</th>
                  <th className="pb-4 font-medium">Work Order ID</th>
                  <th className="pb-4 font-medium">Quantity Used</th>
                  <th className="pb-4 font-medium">Technician</th>
                  <th className="pb-4 font-medium">Cost</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {usageHistory.map((usage, idx) => (
                  <tr key={idx} className="border-b border-border hover:bg-surface-hover transition-colors">
                    <td className="py-4 text-secondary">{usage.dateUsed}</td>
                    <td className="py-4 font-medium text-white">{usage.name}</td>
                    <td className="py-4 text-blue-400">{usage.workOrderId}</td>
                    <td className="py-4 text-white">{usage.quantity}</td>
                    <td className="py-4 text-secondary">{usage.technician}</td>
                    <td className="py-4 text-secondary">${usage.cost.toFixed(2)}</td>
                  </tr>
                ))}
                {usageHistory.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-secondary">
                      No usage history found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {view === 'purchases' && (
        <div className="p-6 rounded-2xl border border-border bg-surface">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Purchase History</h3>
            <button onClick={() => setView('dashboard')} className="flex items-center gap-2 text-secondary hover:text-white transition-colors">
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-secondary text-sm">
                  <th className="pb-4 font-medium">Purchase Date</th>
                  <th className="pb-4 font-medium">Purchase ID</th>
                  <th className="pb-4 font-medium">Part Name</th>
                  <th className="pb-4 font-medium">Supplier</th>
                  <th className="pb-4 font-medium">Quantity Added</th>
                  <th className="pb-4 font-medium">Total Cost</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {partPurchases.map((purchase) => (
                  <tr key={purchase.id} className="border-b border-border hover:bg-surface-hover transition-colors">
                    <td className="py-4 text-secondary">{purchase.purchaseDate}</td>
                    <td className="py-4 font-medium text-white">{purchase.id}</td>
                    <td className="py-4 text-white">{purchase.partName}</td>
                    <td className="py-4 text-secondary">{purchase.supplier}</td>
                    <td className="py-4 text-emerald-400">+{purchase.quantityAdded}</td>
                    <td className="py-4 text-secondary">${purchase.cost.toFixed(2)}</td>
                  </tr>
                ))}
                {partPurchases.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-secondary">
                      No purchase history found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default SpareParts;

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, Filter, ArrowLeft, ArrowRightLeft, 
  MapPin, Building2, Truck, Users, Wrench, AlertTriangle, Eye, Bell, X
} from 'lucide-react';

type ViewState = 'dashboard' | 'detail';

export default function AssetTracking() {
  const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://msfmieuejonswhvjieyu.supabase.co';
  const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_GPsjW-1Zrsy9Wtg69nFRwA_IjYpJrYn';

  const [supabaseAssets, setSupabaseAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [view, setView] = useState<ViewState>('dashboard');
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  // Transfer Modal State
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferringAssetId, setTransferringAssetId] = useState<string>('');
  const [transferLocation, setTransferLocation] = useState('');
  const [transferEmployee, setTransferEmployee] = useState('');
  const [isTransferring, setIsTransferring] = useState(false);

  const fetchTrackingData = async () => {
    try {
      setLoading(true);
      const headers = {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      };

      const [assetsResponse, vehicleResponse] = await Promise.all([
        fetch(`${SUPABASE_URL}/rest/v1/assets`, { headers }),
        fetch(`${SUPABASE_URL}/rest/v1/vehicles`, { headers }).catch(() => null)
      ]);

      if (!assetsResponse.ok) throw new Error('Failed to fetch assets');
      
      const assetsData = await assetsResponse.json();
      let vehicleData = [];
      if (vehicleResponse && vehicleResponse.ok) {
        vehicleData = await vehicleResponse.json();
      }

      const mappedAssets = Array.isArray(assetsData) ? assetsData.map((a, index) => ({
        ...a,
        tracking_id: a.asset_id ? (String(a.asset_id).startsWith('AST-') ? a.asset_id : `AST-${String(a.asset_id).padStart(4, '0')}`) : `AST-${String(index + 1).padStart(4, '0')}`,
        tracking_name: a.asset_name || '-',
        tracking_category: a.category || 'IT Equipment',
        tracking_location: a.location || '-',
        tracking_employee: a.assigned_employee || null,
        tracking_status: a.status || 'Available',
        tracking_date: a.created_at ? new Date(a.created_at).toLocaleDateString('en-GB').replace(/\//g, '-') : '-',
        table_source: 'assets',
        db_id: a.id
      })) : [];

      const mappedVehicles = Array.isArray(vehicleData) ? vehicleData.map((v, index) => ({
        ...v,
        tracking_id: `AST-${String(index + 43).padStart(4, '0')}`,
        tracking_name: v.asset_name || v['Asset Name'] || 'Unknown Vehicle',
        tracking_category: 'Vehicle',
        tracking_location: v.location || v['Location'] || '-',
        tracking_employee: v.assigned_employee || v['Assigned Employee'] || null,
        tracking_status: v.status || v['Status'] || 'Available',
        tracking_date: v.created_at ? new Date(v.created_at).toLocaleDateString('en-GB').replace(/\//g, '-') : '-',
        table_source: 'vehicles',
        db_id: v.id
      })) : [];

      setSupabaseAssets([...mappedAssets, ...mappedVehicles]);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrackingData();
  }, []);

  useEffect(() => {
    if (transferringAssetId) {
      const asset = supabaseAssets.find(a => a.tracking_id === transferringAssetId);
      if (asset) {
        setTransferLocation(asset.tracking_location !== '-' ? asset.tracking_location : '');
        setTransferEmployee(asset.tracking_employee && asset.tracking_employee !== 'Unassigned' && asset.tracking_employee !== 'N/A' ? asset.tracking_employee : '');
      }
    } else {
      setTransferLocation('');
      setTransferEmployee('');
    }
  }, [transferringAssetId, supabaseAssets]);

  // Computed Stats
  const inWarehouse = supabaseAssets.filter(a => a.tracking_location && (a.tracking_location.toLowerCase().includes('warehouse') || a.tracking_location.toLowerCase().includes('center'))).length;
  const inBranches = supabaseAssets.filter(a => a.tracking_location && !a.tracking_location.toLowerCase().includes('warehouse') && !a.tracking_location.toLowerCase().includes('center') && !['In Transit', '-', 'N/A'].includes(a.tracking_location)).length;
  const assignedToEmployees = supabaseAssets.filter(a => a.tracking_employee && a.tracking_employee !== 'Unassigned' && a.tracking_employee !== 'N/A' && a.tracking_employee.trim() !== '').length;
  const inTransit = supabaseAssets.filter(a => a.tracking_location === 'In Transit' || a.tracking_status === 'In Transit').length;
  const underMaintenance = supabaseAssets.filter(a => a.tracking_status === 'Under Maintenance' || a.tracking_status === 'Expired').length;

  const uniqueLocations = Array.from(new Set(supabaseAssets.map(a => a.tracking_location).filter(l => l && l !== '-'))).sort();

  const filteredAssets = supabaseAssets.filter(a => {
    const matchesSearch = a.tracking_name.toLowerCase().includes(searchQuery.toLowerCase()) || a.tracking_id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLocation = locationFilter === 'All' || a.tracking_location === locationFilter;
    const matchesStatus = statusFilter === 'All' || a.tracking_status === statusFilter;
    return matchesSearch && matchesLocation && matchesStatus;
  });

  const selectedAsset = supabaseAssets.find(a => a.tracking_id === selectedAssetId);

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferringAssetId) return;

    const assetToUpdate = supabaseAssets.find(a => a.tracking_id === transferringAssetId);
    if (!assetToUpdate) return;

    setIsTransferring(true);
    try {
      const headers = {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      };

      const endpoint = assetToUpdate.table_source === 'vehicles' 
        ? `${SUPABASE_URL}/rest/v1/vehicles` 
        : `${SUPABASE_URL}/rest/v1/assets`;

      const updateData: any = {
        location: transferLocation,
        assigned_employee: transferEmployee || null
      };

      const response = await fetch(`${endpoint}?id=eq.${assetToUpdate.db_id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(updateData)
      });

      if (!response.ok) {
        throw new Error('Failed to update asset');
      }

      // Refresh data
      await fetchTrackingData();
      setIsTransferModalOpen(false);
      setTransferLocation('');
      setTransferEmployee('');
      setTransferringAssetId('');
    } catch (err) {
      console.error('Transfer error:', err);
      alert('Failed to transfer asset. Please try again.');
    } finally {
      setIsTransferring(false);
    }
  };

  const renderDashboard = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Asset Tracking</h2>
        <div className="flex gap-4 items-center">
          <button className="flex items-center gap-2 px-4 py-2 bg-surface border border-border rounded-lg hover:bg-surface-hover transition-colors text-sm font-medium">
            <Bell className="w-4 h-4" /> Alerts (2)
          </button>
          <button 
            onClick={() => setIsTransferModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
          >
            <ArrowRightLeft className="w-4 h-4" /> Transfer Asset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        <div className="p-4 rounded-2xl border border-border bg-surface">
          <div className="flex justify-between items-start mb-2">
            <div className="text-secondary text-xs">In Warehouse</div>
            <div className="w-6 h-6 rounded-md bg-blue-500/10 flex items-center justify-center"><Building2 className="w-3 h-3 text-blue-400" /></div>
          </div>
          <div className="text-2xl font-bold">{inWarehouse}</div>
        </div>
        <div className="p-4 rounded-2xl border border-border bg-surface">
          <div className="flex justify-between items-start mb-2">
            <div className="text-secondary text-xs">In Branches</div>
            <div className="w-6 h-6 rounded-md bg-emerald-500/10 flex items-center justify-center"><MapPin className="w-3 h-3 text-emerald-400" /></div>
          </div>
          <div className="text-2xl font-bold">{inBranches}</div>
        </div>
        <div className="p-4 rounded-2xl border border-border bg-surface">
          <div className="flex justify-between items-start mb-2">
            <div className="text-secondary text-xs">With Employees</div>
            <div className="w-6 h-6 rounded-md bg-purple-500/10 flex items-center justify-center"><Users className="w-3 h-3 text-purple-400" /></div>
          </div>
          <div className="text-2xl font-bold">{assignedToEmployees}</div>
        </div>
        <div className="p-4 rounded-2xl border border-border bg-surface">
          <div className="flex justify-between items-start mb-2">
            <div className="text-secondary text-xs">In Transit</div>
            <div className="w-6 h-6 rounded-md bg-yellow-500/10 flex items-center justify-center"><Truck className="w-3 h-3 text-yellow-400" /></div>
          </div>
          <div className="text-2xl font-bold text-yellow-400">{inTransit}</div>
        </div>
        <div className="p-4 rounded-2xl border border-border bg-surface">
          <div className="flex justify-between items-start mb-2">
            <div className="text-secondary text-xs">Maintenance</div>
            <div className="w-6 h-6 rounded-md bg-red-500/10 flex items-center justify-center"><Wrench className="w-3 h-3 text-red-400" /></div>
          </div>
          <div className="text-2xl font-bold text-red-400">{underMaintenance}</div>
        </div>
      </div>

      <div className="p-6 rounded-2xl border border-border bg-surface">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <h3 className="text-lg font-semibold">Live Tracking</h3>
          <div className="flex flex-wrap gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-secondary" />
              <input 
                type="text" 
                placeholder="Search assets..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-background border border-border rounded-lg py-2 pl-9 pr-4 text-sm focus:outline-none focus:border-blue-500 w-full md:w-48"
              />
            </div>
            <select value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} className="bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
              <option value="All">All Locations</option>
              {uniqueLocations.map(loc => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
              <option value="All">All Statuses</option>
              <option value="Available">Available</option>
              <option value="Active">Active</option>
              <option value="Assigned">Assigned</option>
              <option value="Under Maintenance">Under Maintenance</option>
              <option value="In Transit">In Transit</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          </div>
        ) : error ? (
          <div className="text-center py-8 text-red-400 bg-red-500/10 rounded-lg border border-red-500/20">
            <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-80" />
            <p>{error}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-secondary text-sm">
                  <th className="pb-4 font-medium">Asset</th>
                  <th className="pb-4 font-medium">Category</th>
                  <th className="pb-4 font-medium">Current Location</th>
                  <th className="pb-4 font-medium">Assigned To</th>
                  <th className="pb-4 font-medium">Status</th>
                  <th className="pb-4 font-medium">Last Moved</th>
                  <th className="pb-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {filteredAssets.map((asset) => (
                  <tr key={asset.tracking_id} className="border-b border-border hover:bg-surface-hover transition-colors">
                    <td className="py-2.5">
                      <div className="font-medium text-white">{asset.tracking_name}</div>
                      <div className="text-xs text-blue-400 font-mono mt-0.5">{asset.tracking_id}</div>
                    </td>
                    <td className="py-2.5 text-secondary">{asset.tracking_category}</td>
                    <td className="py-2.5">
                      <div className="flex items-center gap-2">
                        {asset.tracking_location === 'In Transit' ? <Truck className="w-4 h-4 text-yellow-400" /> : <MapPin className="w-4 h-4 text-secondary" />}
                        {asset.tracking_location}
                      </div>
                    </td>
                    <td className="py-2.5">
                      {asset.tracking_employee && asset.tracking_employee !== 'Unassigned' && asset.tracking_employee !== 'N/A' ? (
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-secondary" />
                          <span>{asset.tracking_employee}</span>
                        </div>
                      ) : (
                        <span className="text-secondary italic">Unassigned</span>
                      )}
                    </td>
                    <td className="py-2.5">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        asset.tracking_status === 'Active' || asset.tracking_status === 'Available' || asset.tracking_status === 'Assigned' ? 'bg-emerald-500/10 text-emerald-400' : 
                        asset.tracking_status === 'In Transit' ? 'bg-yellow-500/10 text-yellow-400' : 
                        asset.tracking_status === 'Under Maintenance' || asset.tracking_status === 'Expired' ? 'bg-red-500/10 text-red-400' :
                        'bg-secondary/10 text-secondary'
                      }`}>
                        {asset.tracking_status}
                      </span>
                    </td>
                    <td className="py-2.5 text-secondary">{asset.tracking_date}</td>
                    <td className="py-2.5 text-right">
                      <button 
                        onClick={() => { setSelectedAssetId(asset.tracking_id); setView('detail'); }} 
                        className="p-1.5 text-secondary hover:text-blue-400 hover:bg-blue-400/10 rounded-lg transition-colors" 
                        title="View Tracking Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredAssets.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-secondary">No assets found matching your criteria.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Transfer Modal */}
      {isTransferModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-surface border border-border rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h3 className="text-lg font-semibold text-white">Transfer Asset</h3>
              <button 
                onClick={() => {
                  setIsTransferModalOpen(false);
                  setTransferringAssetId('');
                }}
                className="p-1.5 text-secondary hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleTransferSubmit} className="p-4 space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-secondary">Select Asset *</label>
                <select 
                  required 
                  value={transferringAssetId}
                  onChange={(e) => setTransferringAssetId(e.target.value)}
                  className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 text-white"
                >
                  <option value="">-- Select Asset --</option>
                  {supabaseAssets.map(a => (
                    <option key={a.tracking_id} value={a.tracking_id}>
                      {a.tracking_id} - {a.tracking_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-secondary">New Location *</label>
                <input 
                  required 
                  type="text"
                  value={transferLocation}
                  onChange={(e) => setTransferLocation(e.target.value)}
                  placeholder="e.g. Wayanad Branch"
                  className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-secondary">New Assigned Employee</label>
                <input 
                  type="text"
                  value={transferEmployee}
                  onChange={(e) => setTransferEmployee(e.target.value)}
                  placeholder="Leave blank if unassigned"
                  className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 text-white"
                />
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button 
                  type="button" 
                  onClick={() => {
                    setIsTransferModalOpen(false);
                    setTransferringAssetId('');
                  }}
                  className="px-4 py-2 rounded-lg border border-border text-sm font-medium hover:bg-surface-hover transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={isTransferring}
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {isTransferring ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Transferring...
                    </>
                  ) : 'Confirm Transfer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  const renderAssetDetail = () => {
    if (!selectedAsset) return null;

    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <button onClick={() => setView('dashboard')} className="p-2 rounded-lg bg-surface border border-border hover:bg-surface-hover transition-colors">
              <ArrowLeft className="w-5 h-5 text-secondary" />
            </button>
            <h2 className="text-2xl font-bold">Tracking: {selectedAsset.tracking_name}</h2>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              selectedAsset.tracking_status === 'Active' || selectedAsset.tracking_status === 'Available' ? 'bg-emerald-500/10 text-emerald-400' : 
              selectedAsset.tracking_status === 'In Transit' ? 'bg-yellow-500/10 text-yellow-400' : 
              selectedAsset.tracking_status === 'Under Maintenance' ? 'bg-red-500/10 text-red-400' :
              'bg-secondary/10 text-secondary'
            }`}>
              {selectedAsset.tracking_status}
            </span>
          </div>
          <button 
            onClick={() => {
              setTransferringAssetId(selectedAsset.tracking_id);
              setIsTransferModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
          >
            <ArrowRightLeft className="w-4 h-4" /> Transfer
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* GPS Map Mock for Vehicles */}
            {selectedAsset.tracking_category === 'Vehicle' && (
              <div className="bg-surface border border-border rounded-2xl p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold">Live GPS Tracking</h3>
                  <span className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-full">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> Live
                  </span>
                </div>
                <div className="h-64 bg-background rounded-xl border border-border flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(#3b82f6 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
                  <div className="relative z-10 flex flex-col items-center">
                    <div className="w-12 h-12 bg-blue-500/20 rounded-full flex items-center justify-center animate-ping absolute"></div>
                    <div className="w-8 h-8 bg-blue-500 rounded-full border-2 border-white flex items-center justify-center z-10 shadow-lg">
                      <Truck className="w-4 h-4 text-white" />
                    </div>
                    <div className="mt-4 bg-surface px-3 py-1 rounded border border-border text-sm shadow-lg">
                      Current: {selectedAsset.tracking_location}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4 mt-4 text-sm">
                  <div className="bg-background p-3 rounded-lg border border-border">
                    <div className="text-secondary mb-1">Speed</div>
                    <div className="font-semibold">45 km/h</div>
                  </div>
                  <div className="bg-background p-3 rounded-lg border border-border">
                    <div className="text-secondary mb-1">Distance Today</div>
                    <div className="font-semibold">124 km</div>
                  </div>
                  <div className="bg-background p-3 rounded-lg border border-border">
                    <div className="text-secondary mb-1">Engine Status</div>
                    <div className="font-semibold text-emerald-400">Running</div>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-surface border border-border rounded-2xl p-6">
              <h3 className="text-lg font-semibold mb-4 border-b border-border pb-4">Movement History</h3>
              <div className="text-center py-8 text-secondary">
                Movement history will be available once the tracking log table is implemented.
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-surface border border-border rounded-2xl p-6">
              <h3 className="text-lg font-semibold mb-4 border-b border-border pb-4">Current Status</h3>
              <div className="space-y-4">
                <div><div className="text-sm text-secondary mb-1">Location</div><div className="font-medium flex items-center gap-2"><MapPin className="w-4 h-4 text-secondary" /> {selectedAsset.tracking_location}</div></div>
                <div><div className="text-sm text-secondary mb-1">Assigned Employee</div><div className="font-medium">{selectedAsset.tracking_employee || 'Unassigned'}</div></div>
                <div><div className="text-sm text-secondary mb-1">Last Moved</div><div className="font-medium">{selectedAsset.tracking_date}</div></div>
              </div>
            </div>

            <div className="bg-surface border border-border rounded-2xl p-6">
              <h3 className="text-lg font-semibold mb-4 border-b border-border pb-4">Recent Alerts</h3>
              <div className="space-y-3">
                {selectedAsset.tracking_status === 'In Transit' && (
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-sm">
                    <AlertTriangle className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-medium text-yellow-400">Asset in transit</div>
                      <div className="text-yellow-400/80 mt-1">Expected arrival in 2 hours.</div>
                    </div>
                  </div>
                )}
                {selectedAsset.tracking_status === 'Under Maintenance' && (
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-sm">
                    <Wrench className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-medium text-red-400">Maintenance Active</div>
                      <div className="text-red-400/80 mt-1">Work order is currently in progress.</div>
                    </div>
                  </div>
                )}
                {(selectedAsset.tracking_status === 'Active' || selectedAsset.tracking_status === 'Available') && (
                  <div className="text-sm text-secondary text-center py-4">No active alerts for this asset.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full">
      {view === 'dashboard' && renderDashboard()}
      {view === 'detail' && renderAssetDetail()}
    </div>
  );
}

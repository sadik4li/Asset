import React, { useState } from 'react';
import { Users, Plus, Search, Filter, Star, Phone, Mail, Globe, MapPin } from 'lucide-react';

interface Vendor {
  id: string;
  name: string;
  category: string;
  contactPerson: string;
  email: string;
  phone: string;
  rating: number;
  activeContracts: number;
  status: 'Active' | 'Inactive';
}

const mockVendors: Vendor[] = [
  { id: 'V-001', name: 'TechSolutions Inc.', category: 'IT Equipment', contactPerson: 'Alice Smith', email: 'alice@techsolutions.com', phone: '+1 234-567-8900', rating: 4.8, activeContracts: 3, status: 'Active' },
  { id: 'V-002', name: 'HeavyMachinery Corp', category: 'Industrial', contactPerson: 'Bob Johnson', email: 'bob@heavymachinery.com', phone: '+1 345-678-9012', rating: 4.5, activeContracts: 1, status: 'Active' },
  { id: 'V-003', name: 'OfficeSupplies Co.', category: 'Office Furniture', contactPerson: 'Charlie Davis', email: 'charlie@officesupplies.com', phone: '+1 456-789-0123', rating: 4.2, activeContracts: 5, status: 'Active' },
  { id: 'V-004', name: 'AutoFleet Services', category: 'Vehicles', contactPerson: 'Diana Evans', email: 'diana@autofleet.com', phone: '+1 567-890-1234', rating: 4.9, activeContracts: 2, status: 'Active' },
  { id: 'V-005', name: 'BuildRight Construction', category: 'Facilities', contactPerson: 'Evan Wright', email: 'evan@buildright.com', phone: '+1 678-901-2345', rating: 3.8, activeContracts: 0, status: 'Inactive' },
];

const VendorManagement = () => {
  const [vendors, setVendors] = useState<Vendor[]>(mockVendors);
  const [searchTerm, setSearchTerm] = useState('');
  const [view, setView] = useState<'dashboard' | 'create'>('dashboard');

  const activeVendors = vendors.filter(v => v.status === 'Active');
  const totalContracts = vendors.reduce((sum, v) => sum + v.activeContracts, 0);
  const avgRating = vendors.reduce((sum, v) => sum + v.rating, 0) / vendors.length;

  const filteredVendors = vendors.filter(v => 
    v.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.contactPerson.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Vendor Management</h2>
          <p className="text-secondary">Manage suppliers, service providers, and contracts.</p>
        </div>
        <button 
          onClick={() => setView('create')}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Vendor
        </button>
      </div>

      {view === 'dashboard' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="p-6 rounded-2xl border border-border bg-surface">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-white">{activeVendors.length}</div>
              <div className="text-sm text-secondary">Active Vendors</div>
            </div>
          </div>
        </div>
        <div className="p-6 rounded-2xl border border-border bg-surface">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
              <Globe className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-white">{totalContracts}</div>
              <div className="text-sm text-secondary">Active Contracts</div>
            </div>
          </div>
        </div>
        <div className="p-6 rounded-2xl border border-border bg-surface">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center">
              <Star className="w-5 h-5 text-yellow-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-white">{avgRating.toFixed(1)}</div>
              <div className="text-sm text-secondary">Average Rating</div>
            </div>
          </div>
        </div>
      </div>

      <div className="p-6 rounded-2xl border border-border bg-surface">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h3 className="text-lg font-semibold text-white">Vendor Directory</h3>
          <div className="flex items-center gap-4 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary" />
              <input
                type="text"
                placeholder="Search vendors..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-lg text-white focus:outline-none focus:border-blue-500 transition-colors"
              />
            </div>
            <button className="flex items-center gap-2 px-4 py-2 bg-background border border-border rounded-lg text-white hover:bg-surface-hover transition-colors">
              <Filter className="w-4 h-4" />
              Filter
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredVendors.map((vendor) => (
            <div key={vendor.id} className="p-6 rounded-2xl border border-border bg-background hover:border-blue-500/50 transition-colors">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="text-lg font-semibold text-white">{vendor.name}</h4>
                  <div className="text-sm text-secondary">{vendor.category}</div>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  vendor.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                }`}>
                  {vendor.status}
                </span>
              </div>
              
              <div className="space-y-3 text-sm text-secondary mb-4">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  <span>{vendor.contactPerson}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  <span>{vendor.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  <span>{vendor.phone}</span>
                </div>
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-border">
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                  <span className="text-white font-medium">{vendor.rating}</span>
                </div>
                <div className="text-sm text-secondary">
                  <span className="text-white font-medium">{vendor.activeContracts}</span> Contracts
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {filteredVendors.length === 0 && (
          <div className="py-8 text-center text-secondary">
            No vendors found matching your criteria.
          </div>
        )}
      </div>
      </>
      )}

      {view === 'create' && (
        <div className="p-6 rounded-2xl border border-border bg-surface max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Add New Vendor</h3>
            <button
              onClick={() => setView('dashboard')}
              className="text-secondary hover:text-white transition-colors"
            >
              Cancel
            </button>
          </div>
          
          <form onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            const newVendor: Vendor = {
              id: `V-00${vendors.length + 1}`,
              name: formData.get('name') as string,
              category: formData.get('category') as string,
              contactPerson: formData.get('contactPerson') as string,
              email: formData.get('email') as string,
              phone: formData.get('phone') as string,
              rating: 0,
              activeContracts: 0,
              status: 'Active',
            };

            setVendors([newVendor, ...vendors]);
            setView('dashboard');
          }} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Vendor Name *</label>
                <input required name="name" type="text" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="e.g. TechSolutions Inc." />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Category *</label>
                <input required name="category" type="text" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="e.g. IT Equipment" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Contact Person *</label>
                <input required name="contactPerson" type="text" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="e.g. Alice Smith" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Email *</label>
                <input required name="email" type="email" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="alice@example.com" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary">Phone *</label>
                <input required name="phone" type="tel" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="+1 234-567-8900" />
              </div>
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
                Add Vendor
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default VendorManagement;

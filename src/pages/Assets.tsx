import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Building2, FileText, Share2, MapPin, Wrench, ClipboardList, Package, Users, DollarSign, BarChart3, Search, Filter, ArrowLeft } from 'lucide-react';
import AssetRegister from '../components/AssetRegister';
import AssetTracking from '../components/AssetTracking';
import AssetMaintenance from '../components/AssetMaintenance';
import WorkOrders from '../components/WorkOrders';
import SpareParts from '../components/SpareParts';
import VendorManagement from '../components/VendorManagement';
import FinancialDepreciation from '../components/FinancialDepreciation';
import ReportsAnalytics from '../components/ReportsAnalytics';

const Assets = () => {
  const [activeTab, setActiveTab] = useState('physical');
  const [selectedPhysicalAsset, setSelectedPhysicalAsset] = useState<string | null>(null);

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    setSelectedPhysicalAsset(null);
  };

  const tabs = [
    { id: 'physical', label: 'Physical Assets', icon: <Building2 className="w-4 h-4" /> },
    { id: 'register', label: 'Asset Register', icon: <FileText className="w-4 h-4" /> },
    { id: 'tracking', label: 'Asset Tracking', icon: <MapPin className="w-4 h-4" /> },
    { id: 'maintenance', label: 'Maintenance', icon: <Wrench className="w-4 h-4" /> },
    { id: 'work_orders', label: 'Work Orders', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'spare_parts', label: 'Spare Parts', icon: <Package className="w-4 h-4" /> },
    { id: 'vendor', label: 'Vendor Mgmt', icon: <Users className="w-4 h-4" /> },
    { id: 'financial', label: 'Financial', icon: <DollarSign className="w-4 h-4" /> },
    { id: 'reports', label: 'Reports', icon: <BarChart3 className="w-4 h-4" /> },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'physical':
        if (selectedPhysicalAsset === 'Central Warehouse') {
          const branches = [
            { code: '1', name: 'ENGAPUZHA BRANCH', location: 'ENGAPUZHA BRANCH', capacity: '50,000 sq ft', type: 'Branch' },
            { code: '2', name: 'WAYANAD BRANCH', location: 'WAYANAD BRANCH', capacity: '50,000 sq ft', type: 'Branch' },
            { code: '3', name: 'THRISSUR BRANCH', location: 'THRISSUR BRANCH', capacity: '50,000 sq ft', type: 'Branch' },
            { code: '4', name: 'KASARAGOD BRANCH', location: 'KASARAGOD BRANCH', capacity: '50,000 sq ft', type: 'Branch' },
            { code: '6', name: 'TRIVANDRUM BRANCH', location: 'TRIVANDRUM BRANCH', capacity: '50,000 sq ft', type: 'Branch' },
            { code: 'ARY', name: 'PERAMBRA BRANCH', location: 'PERAMBRA BRANCH', capacity: '50,000 sq ft', type: 'Branch' },
            { code: 'NLK', name: 'GUDALUR BRANCH', location: 'GUDALUR BRANCH', capacity: '50,000 sq ft', type: 'Branch' },
            { code: 'LMT', name: 'LIMAR TRADING MALAPPURAM', location: 'LIMAR TRADING MALAPPURAM', capacity: '50,000 sq ft', type: 'Branch' },
            { code: 'KNR', name: 'MATTANNUR BRANCH', location: 'MATTANNUR BRANCH', capacity: '50,000 sq ft', type: 'Branch' },
            { code: 'KT', name: 'KOLLAM BRANCH', location: 'KOLLAM BRANCH', capacity: '50,000 sq ft', type: 'Branch' },
            { code: 'KYM', name: 'KOTTAYAM BRANCH', location: 'KOTTAYAM BRANCH', capacity: '50,000 sq ft', type: 'Branch' },
            { code: 'ERN', name: 'ERNAKULAM BRANCH', location: 'ERNAKULAM BRANCH', capacity: '50,000 sq ft', type: 'Branch' },
            { code: 'PLD', name: 'PALAKKAD BRANCH', location: 'PALAKKAD BRANCH', capacity: '50,000 sq ft', type: 'Branch' },
            { code: 'NBR', name: 'WANDOOR BRANCH', location: 'WANDOOR BRANCH', capacity: '50,000 sq ft', type: 'Branch' },
            { code: 'VRJ', name: 'VIRAJPET BRANCH', location: 'VIRAJPET BRANCH', capacity: '50,000 sq ft', type: 'Branch' },
            { code: 'THD', name: 'KANNUR BRANCH', location: 'KANNUR BRANCH', capacity: '50,000 sq ft', type: 'Branch' },
            { code: 'MPK', name: 'LIMAR TRADING KEY OUTLETS', location: 'LIMAR TRADING KEY OUTLETS', capacity: '50,000 sq ft', type: 'Branch' }
          ];

          return (
            <div className="space-y-6">
              <div className="flex items-center gap-4 mb-6">
                <button 
                  onClick={() => setSelectedPhysicalAsset(null)} 
                  className="p-2 rounded-lg bg-surface border border-border hover:bg-surface-hover transition-colors"
                >
                  <ArrowLeft className="w-5 h-5 text-secondary" />
                </button>
                <h2 className="text-2xl font-bold">Central Warehouse Branches</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {branches.map((branch, i) => (
                  <div key={i} className="p-6 rounded-2xl border border-border bg-surface hover:border-blue-500/50 transition-colors">
                    <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center mb-4">
                      <Building2 className="w-6 h-6 text-blue-400" />
                    </div>
                    <h3 className="text-lg font-semibold mb-2">{branch.name}</h3>
                    <div className="space-y-2 text-sm text-secondary">
                      <div className="flex justify-between"><span>Location:</span> <span className="text-primary">{branch.location}</span></div>
                      <div className="flex justify-between"><span>BranchCode:</span> <span className="text-primary">{branch.code}</span></div>
                      <div className="flex justify-between"><span>Capacity:</span> <span className="text-primary">{branch.capacity}</span></div>
                      <div className="flex justify-between"><span>Type:</span> <span className="text-primary">{branch.type}</span></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        }

        if (selectedPhysicalAsset === 'Distribution Center') {
          const centers = [
            { name: 'Tamil Nadu Distribution Center', location: 'Tamil Nadu', capacity: '50,000 sq ft', type: 'Distribution Center' },
            { name: 'Bangalore Distribution Center', location: 'Bangalore', capacity: '50,000 sq ft', type: 'Distribution Center' }
          ];

          return (
            <div className="space-y-6">
              <div className="flex items-center gap-4 mb-6">
                <button 
                  onClick={() => setSelectedPhysicalAsset(null)} 
                  className="p-2 rounded-lg bg-surface border border-border hover:bg-surface-hover transition-colors"
                >
                  <ArrowLeft className="w-5 h-5 text-secondary" />
                </button>
                <h2 className="text-2xl font-bold">Distribution Centers</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {centers.map((center, i) => (
                  <div key={i} className="p-6 rounded-2xl border border-border bg-surface hover:border-blue-500/50 transition-colors">
                    <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center mb-4">
                      <Building2 className="w-6 h-6 text-blue-400" />
                    </div>
                    <h3 className="text-lg font-semibold mb-2">{center.name}</h3>
                    <div className="space-y-2 text-sm text-secondary">
                      <div className="flex justify-between"><span>Location:</span> <span className="text-primary">{center.location}</span></div>
                      <div className="flex justify-between"><span>Capacity:</span> <span className="text-primary">{center.capacity}</span></div>
                      <div className="flex justify-between"><span>Type:</span> <span className="text-primary">{center.type}</span></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        }

        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold mb-6">Physical Assets</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Central Warehouse Card */}
              <div 
                onClick={() => setSelectedPhysicalAsset('Central Warehouse')}
                className="p-6 rounded-2xl border border-border bg-surface hover:border-blue-500/50 transition-colors cursor-pointer flex flex-col items-center justify-center text-center min-h-[200px]"
              >
                <div className="w-16 h-16 rounded-2xl bg-blue-500/10 flex items-center justify-center mb-4">
                  <Building2 className="w-8 h-8 text-blue-400" />
                </div>
                <h3 className="text-xl font-bold">Central Warehouse</h3>
                <p className="text-sm text-secondary mt-2">Click to view 17 branches</p>
              </div>

              {/* Distribution Center Card */}
              <div 
                onClick={() => setSelectedPhysicalAsset('Distribution Center')}
                className="p-6 rounded-2xl border border-border bg-surface hover:border-blue-500/50 transition-colors cursor-pointer flex flex-col items-center justify-center text-center min-h-[200px]"
              >
                <div className="w-16 h-16 rounded-2xl bg-blue-500/10 flex items-center justify-center mb-4">
                  <Building2 className="w-8 h-8 text-blue-400" />
                </div>
                <h3 className="text-xl font-bold">Distribution Center</h3>
                <p className="text-sm text-secondary mt-2">Click to view 2 centers</p>
              </div>

              {/* Other Physical Assets */}
              {[
                { name: 'Head Office', location: 'Engapuzha, Kozhikode', capacity: '5,000 sq ft', type: 'Office' },
              ].map((asset, i) => (
                <div key={i} className="p-6 rounded-2xl border border-border bg-surface hover:border-blue-500/50 transition-colors">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center mb-4">
                    <Building2 className="w-6 h-6 text-blue-400" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">{asset.name}</h3>
                  <div className="space-y-2 text-sm text-secondary">
                    <div className="flex justify-between"><span>Location:</span> <span className="text-primary">{asset.location}</span></div>
                    <div className="flex justify-between"><span>Capacity:</span> <span className="text-primary">{asset.capacity}</span></div>
                    <div className="flex justify-between"><span>Type:</span> <span className="text-primary">{asset.type}</span></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      case 'register':
        return <AssetRegister />;
      case 'tracking':
        return <AssetTracking />;
      case 'maintenance':
        return <AssetMaintenance />;
      case 'work_orders':
        return <WorkOrders />;
      case 'spare_parts':
        return <SpareParts />;
      case 'vendor':
        return <VendorManagement />;
      case 'financial':
        return <FinancialDepreciation />;
      case 'reports':
        return <ReportsAnalytics />;
      default:
        return null;
    }
  };

  return (
    <div className="w-full pt-12 pb-24">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight mb-4">Asset Directory</h1>
            <p className="text-secondary text-lg max-w-2xl">
              Browse and manage KABANI's complete asset portfolio across all operational categories.
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-secondary" />
              <input 
                type="text" 
                placeholder="Search assets..." 
                className="bg-surface border border-border rounded-full py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-blue-500 transition-colors w-full md:w-64"
              />
            </div>
            <button className="p-2 rounded-full bg-surface border border-border hover:bg-surface-hover transition-colors">
              <Filter className="w-5 h-5 text-secondary" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex overflow-x-auto pb-4 mb-8 gap-2 no-scrollbar border-b border-border">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`flex items-center gap-2 px-6 py-3 rounded-t-xl font-medium text-sm transition-colors whitespace-nowrap ${
                activeTab === tab.id 
                  ? 'bg-surface border-t border-l border-r border-border text-primary' 
                  : 'text-secondary hover:text-primary hover:bg-surface/50'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="min-h-[400px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default Assets;

import React, { useState } from 'react';
import { DollarSign, TrendingDown, TrendingUp, Search, Filter, BarChart3, PieChart } from 'lucide-react';
import { useAssets } from '../context/AssetContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';

const FinancialDepreciation = () => {
  const { assets } = useAssets();
  const [searchTerm, setSearchTerm] = useState('');

  // Calculate financial metrics
  const totalPurchaseValue = assets.reduce((sum, asset) => sum + asset.purchaseCost, 0);
  
  // Simple straight-line depreciation calculation (assuming 5 years useful life for all assets for demo purposes)
  const calculateDepreciation = (asset: any) => {
    const purchaseDate = new Date(asset.purchaseDate);
    const currentDate = new Date();
    const yearsElapsed = (currentDate.getTime() - purchaseDate.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
    const usefulLife = 5; // years
    const salvageValue = asset.purchaseCost * 0.1; // 10% salvage value
    
    if (yearsElapsed >= usefulLife) return asset.purchaseCost - salvageValue;
    
    const annualDepreciation = (asset.purchaseCost - salvageValue) / usefulLife;
    return annualDepreciation * yearsElapsed;
  };

  const totalDepreciation = assets.reduce((sum, asset) => sum + calculateDepreciation(asset), 0);
  const currentNetBookValue = totalPurchaseValue - totalDepreciation;

  const filteredAssets = assets.filter(a => 
    a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Prepare chart data
  const categoryData = assets.reduce((acc, asset) => {
    const existing = acc.find(item => item.name === asset.category);
    if (existing) {
      existing.value += asset.purchaseCost;
    } else {
      acc.push({ name: asset.category, value: asset.purchaseCost });
    }
    return acc;
  }, [] as { name: string, value: number }[]);

  const depreciationData = [
    { year: '2020', value: 120000 },
    { year: '2021', value: 150000 },
    { year: '2022', value: 180000 },
    { year: '2023', value: 210000 },
    { year: '2024', value: totalDepreciation },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Financial & Depreciation</h2>
          <p className="text-secondary">Track asset values, depreciation, and financial metrics.</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
          <BarChart3 className="w-4 h-4" />
          Generate Report
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="p-6 rounded-2xl border border-border bg-surface">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-white">${totalPurchaseValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
              <div className="text-sm text-secondary">Total Purchase Value</div>
            </div>
          </div>
        </div>
        <div className="p-6 rounded-2xl border border-border bg-surface">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center">
              <TrendingDown className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-white">${totalDepreciation.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
              <div className="text-sm text-secondary">Accumulated Depreciation</div>
            </div>
          </div>
        </div>
        <div className="p-6 rounded-2xl border border-border bg-surface">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="text-2xl font-bold text-white">${currentNetBookValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
              <div className="text-sm text-secondary">Current Net Book Value</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="p-6 rounded-2xl border border-border bg-surface">
          <h3 className="text-lg font-semibold text-white mb-6">Asset Value by Category</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="name" stroke="#888" />
                <YAxis stroke="#888" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }}
                  formatter={(value: number) => [`$${value.toLocaleString()}`, 'Value']}
                />
                <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="p-6 rounded-2xl border border-border bg-surface">
          <h3 className="text-lg font-semibold text-white mb-6">Depreciation Trend</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={depreciationData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="year" stroke="#888" />
                <YAxis stroke="#888" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }}
                  formatter={(value: number) => [`$${value.toLocaleString()}`, 'Depreciation']}
                />
                <Line type="monotone" dataKey="value" stroke="#ef4444" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="p-6 rounded-2xl border border-border bg-surface">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h3 className="text-lg font-semibold text-white">Asset Financial Details</h3>
          <div className="flex items-center gap-4 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary" />
              <input
                type="text"
                placeholder="Search assets..."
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

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-secondary text-sm">
                <th className="pb-4 font-medium">Asset ID</th>
                <th className="pb-4 font-medium">Name</th>
                <th className="pb-4 font-medium">Category</th>
                <th className="pb-4 font-medium">Purchase Date</th>
                <th className="pb-4 font-medium">Purchase Cost</th>
                <th className="pb-4 font-medium">Accumulated Dep.</th>
                <th className="pb-4 font-medium">Net Book Value</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {filteredAssets.map((asset) => {
                const dep = calculateDepreciation(asset);
                const nbv = asset.purchaseCost - dep;
                return (
                  <tr key={asset.id} className="border-b border-border hover:bg-surface-hover transition-colors">
                    <td className="py-4 font-medium text-white">{asset.id}</td>
                    <td className="py-4 text-secondary">{asset.name}</td>
                    <td className="py-4 text-secondary">{asset.category}</td>
                    <td className="py-4 text-secondary">{asset.purchaseDate}</td>
                    <td className="py-4 text-white">${asset.purchaseCost.toLocaleString()}</td>
                    <td className="py-4 text-red-400">${dep.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                    <td className="py-4 text-emerald-400">${nbv.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                  </tr>
                );
              })}
              {filteredAssets.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-secondary">
                    No assets found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default FinancialDepreciation;

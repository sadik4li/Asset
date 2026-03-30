import React, { useState } from 'react';
import { BarChart3, Download, FileText, PieChart, TrendingUp, Users, Calendar, AlertTriangle, DollarSign, Plus } from 'lucide-react';
import { useAssets } from '../context/AssetContext';

const ReportsAnalytics = () => {
  const { assets } = useAssets();
  const [view, setView] = useState<'dashboard' | 'create'>('dashboard');

  const reports = [
    { id: 'RPT-001', name: 'Asset Utilization Report', description: 'Detailed analysis of asset usage rates across departments.', icon: <TrendingUp className="w-5 h-5 text-blue-400" />, lastGenerated: '2 days ago' },
    { id: 'RPT-002', name: 'Maintenance Cost Analysis', description: 'Breakdown of maintenance expenses by asset category and type.', icon: <DollarSign className="w-5 h-5 text-emerald-400" />, lastGenerated: '1 week ago' },
    { id: 'RPT-003', name: 'Depreciation Schedule', description: 'Current and projected depreciation values for all active assets.', icon: <BarChart3 className="w-5 h-5 text-purple-400" />, lastGenerated: '1 month ago' },
    { id: 'RPT-004', name: 'Asset Allocation Summary', description: 'Overview of assets assigned to employees and departments.', icon: <Users className="w-5 h-5 text-orange-400" />, lastGenerated: '3 days ago' },
    { id: 'RPT-005', name: 'Upcoming Maintenance', description: 'Schedule of preventive maintenance tasks for the next 30 days.', icon: <Calendar className="w-5 h-5 text-yellow-400" />, lastGenerated: 'Today' },
    { id: 'RPT-006', name: 'Asset Risk Assessment', description: 'Identification of assets with high failure rates or critical status.', icon: <AlertTriangle className="w-5 h-5 text-red-400" />, lastGenerated: '2 weeks ago' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Reports & Analytics</h2>
          <p className="text-secondary">Generate and view comprehensive asset reports.</p>
        </div>
        <button 
          onClick={() => setView('create')}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Custom Report
        </button>
      </div>

      {view === 'dashboard' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {reports.map((report) => (
              <div key={report.id} className="p-6 rounded-2xl border border-border bg-surface hover:border-blue-500/50 transition-colors flex flex-col h-full">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-background border border-border flex items-center justify-center">
                    {report.icon}
                  </div>
                  <button className="p-2 text-secondary hover:text-blue-400 hover:bg-blue-400/10 rounded-lg transition-colors" title="Download Report">
                    <Download className="w-4 h-4" />
                  </button>
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{report.name}</h3>
                <p className="text-sm text-secondary mb-6 flex-grow">{report.description}</p>
                <div className="flex justify-between items-center pt-4 border-t border-border">
                  <span className="text-xs text-secondary">Last generated: {report.lastGenerated}</span>
                  <button className="text-sm text-blue-400 hover:text-blue-300 font-medium">Generate Now</button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 p-6 rounded-2xl border border-border bg-surface">
            <h3 className="text-lg font-semibold text-white mb-6">Scheduled Reports</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-secondary text-sm">
                    <th className="pb-4 font-medium">Report Name</th>
                    <th className="pb-4 font-medium">Frequency</th>
                    <th className="pb-4 font-medium">Recipients</th>
                    <th className="pb-4 font-medium">Next Run</th>
                    <th className="pb-4 font-medium">Status</th>
                    <th className="pb-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  <tr className="border-b border-border hover:bg-surface-hover transition-colors">
                    <td className="py-4 font-medium text-white">Monthly Asset Summary</td>
                    <td className="py-4 text-secondary">Monthly (1st)</td>
                    <td className="py-4 text-secondary">management@example.com</td>
                    <td className="py-4 text-secondary">Nov 1, 2024</td>
                    <td className="py-4">
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400">Active</span>
                    </td>
                    <td className="py-4">
                      <button className="text-blue-400 hover:text-blue-300">Edit</button>
                    </td>
                  </tr>
                  <tr className="border-b border-border hover:bg-surface-hover transition-colors">
                    <td className="py-4 font-medium text-white">Weekly Maintenance Log</td>
                    <td className="py-4 text-secondary">Weekly (Mon)</td>
                    <td className="py-4 text-secondary">maintenance@example.com</td>
                    <td className="py-4 text-secondary">Oct 28, 2024</td>
                    <td className="py-4">
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400">Active</span>
                    </td>
                    <td className="py-4">
                      <button className="text-blue-400 hover:text-blue-300">Edit</button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {view === 'create' && (
        <div className="p-6 rounded-2xl border border-border bg-surface max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Create Custom Report</h3>
            <button
              onClick={() => setView('dashboard')}
              className="text-secondary hover:text-white transition-colors"
            >
              Cancel
            </button>
          </div>
          
          <form onSubmit={(e) => {
            e.preventDefault();
            // Handle custom report creation logic here
            setView('dashboard');
          }} className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Report Name *</label>
              <input required name="name" type="text" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" placeholder="e.g. Q3 Asset Depreciation" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Data Source *</label>
              <select required name="source" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white">
                <option value="assets">Asset Register</option>
                <option value="maintenance">Maintenance Records</option>
                <option value="financial">Financial Data</option>
                <option value="vendors">Vendor Information</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Date Range</label>
              <div className="grid grid-cols-2 gap-4">
                <input name="startDate" type="date" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" />
                <input name="endDate" type="date" className="w-full bg-background border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500 text-white" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary">Include Fields</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {['ID', 'Name', 'Category', 'Location', 'Status', 'Purchase Date', 'Cost', 'Vendor'].map(field => (
                  <label key={field} className="flex items-center gap-2 text-sm text-white">
                    <input type="checkbox" defaultChecked className="rounded border-border bg-background text-blue-600 focus:ring-blue-500" />
                    {field}
                  </label>
                ))}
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
                Generate Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default ReportsAnalytics;

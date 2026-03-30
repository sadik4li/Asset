import React, { useState } from 'react';
import { motion } from 'motion/react';
import { FileText, Download, Filter, Calendar, FileSpreadsheet, FileIcon } from 'lucide-react';

const Reports = () => {
  const [reportType, setReportType] = useState('register');

  const reportsList = [
    { id: 'register', label: 'Asset Register', desc: 'Complete list of all assets with current status and location.' },
    { id: 'maintenance', label: 'Maintenance Report', desc: 'History of repairs, costs, and upcoming service schedules.' },
    { id: 'depreciation', label: 'Depreciation Report', desc: 'Financial overview of asset value loss over time.' },
    { id: 'movement', label: 'Asset Movement', desc: 'Log of all asset transfers between locations and employees.' },
    { id: 'scrap', label: 'Scrap Report', desc: 'Details of assets marked for disposal or already scrapped.' },
  ];

  return (
    <div className="w-full pt-12 pb-24 min-h-screen">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight mb-4">Reports & Analytics</h1>
            <p className="text-secondary text-lg max-w-2xl">
              Generate, view, and export comprehensive reports for all KABANI assets.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-2">
            <h3 className="font-semibold text-lg mb-4 px-4">Report Types</h3>
            {reportsList.map((report) => (
              <button
                key={report.id}
                onClick={() => setReportType(report.id)}
                className={`w-full text-left px-4 py-3 rounded-xl transition-colors flex flex-col gap-1 ${
                  reportType === report.id 
                    ? 'bg-blue-600/10 border border-blue-500/30 text-blue-400' 
                    : 'hover:bg-surface border border-transparent text-secondary hover:text-primary'
                }`}
              >
                <span className="font-medium">{report.label}</span>
                <span className="text-xs opacity-70 line-clamp-1">{report.desc}</span>
              </button>
            ))}
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <motion.div 
              key={reportType}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="p-8 rounded-3xl bg-surface border border-border min-h-[500px] flex flex-col"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 pb-8 border-b border-border">
                <div>
                  <h2 className="text-2xl font-bold mb-2">{reportsList.find(r => r.id === reportType)?.label}</h2>
                  <p className="text-secondary">{reportsList.find(r => r.id === reportType)?.desc}</p>
                </div>
                
                <div className="flex items-center gap-3">
                  <button className="p-2 rounded-lg bg-background border border-border hover:bg-surface-hover transition-colors" title="Filter">
                    <Filter className="w-5 h-5 text-secondary" />
                  </button>
                  <button className="p-2 rounded-lg bg-background border border-border hover:bg-surface-hover transition-colors" title="Date Range">
                    <Calendar className="w-5 h-5 text-secondary" />
                  </button>
                  <div className="h-8 w-px bg-border mx-2" />
                  <button className="px-4 py-2 rounded-lg bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30 transition-colors flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4" /> Excel
                  </button>
                  <button className="px-4 py-2 rounded-lg bg-red-600/20 text-red-400 border border-red-500/30 hover:bg-red-600/30 transition-colors flex items-center gap-2">
                    <FileIcon className="w-4 h-4" /> PDF
                  </button>
                </div>
              </div>

              {/* Mock Report Preview */}
              <div className="flex-grow flex flex-col items-center justify-center text-center p-12 border-2 border-dashed border-border rounded-2xl bg-background/50">
                <FileText className="w-16 h-16 text-secondary/50 mb-6" />
                <h3 className="text-xl font-medium mb-2">Report Preview Ready</h3>
                <p className="text-secondary max-w-md mb-8">
                  Select your filters and date range above, then click export to download the full {reportsList.find(r => r.id === reportType)?.label.toLowerCase()} in your preferred format.
                </p>
                <button className="bg-blue-600 text-white px-6 py-3 rounded-full font-medium hover:bg-blue-700 transition-colors flex items-center gap-2">
                  <Download className="w-5 h-5" /> Generate Preview
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;

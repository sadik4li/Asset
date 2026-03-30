import React from 'react';
import { motion } from 'motion/react';
import { 
  QrCode, 
  Wrench, 
  ArrowRightLeft, 
  Calculator, 
  FileText, 
  Smartphone,
  CheckCircle2
} from 'lucide-react';

const Services = () => {
  const services = [
    {
      icon: <QrCode className="w-8 h-8 text-blue-400" />,
      title: 'Asset Tracking System',
      description: 'Powerful QR code-based tracking for real-time location and condition monitoring.',
      features: ['Unique Asset ID generation', 'Location tracking via GPS/RFID', 'Condition status updates', 'Warranty expiry alerts']
    },
    {
      icon: <Wrench className="w-8 h-8 text-emerald-400" />,
      title: 'Maintenance Management',
      description: 'Proactive maintenance scheduling to minimize downtime and repair costs.',
      features: ['Preventive maintenance schedules', 'Service history logs', 'Vendor management', 'Automated maintenance alerts']
    },
    {
      icon: <ArrowRightLeft className="w-8 h-8 text-purple-400" />,
      title: 'Asset Allocation Module',
      description: 'Streamlined assignment of assets to employees, departments, or locations.',
      features: ['Role-based assignment', 'Track return dates', 'Transfer history logging', 'Digital sign-offs']
    },
    {
      icon: <Calculator className="w-8 h-8 text-yellow-400" />,
      title: 'Financial Management',
      description: 'Comprehensive financial tracking from purchase to depreciation and scrap.',
      features: ['Purchase cost tracking', 'Automated depreciation calculation', 'Current book value updates', 'ROI tracking for large assets']
    },
    {
      icon: <FileText className="w-8 h-8 text-red-400" />,
      title: 'Advanced Reporting',
      description: 'Customizable reports exportable to Excel and PDF for management review.',
      features: ['Asset register generation', 'Maintenance cost reports', 'Depreciation summaries', 'Asset movement logs']
    },
    {
      icon: <Smartphone className="w-8 h-8 text-indigo-400" />,
      title: 'Mobile App Integration',
      description: 'On-the-go access for warehouse staff and sales teams via our dedicated app.',
      features: ['In-app QR scanning', 'Field issue reporting', 'Offline mode support', 'Push notifications']
    }
  ];

  return (
    <div className="w-full pt-12 pb-24">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-bold tracking-tight mb-6"
          >
            Our <span className="text-blue-500">Services</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-secondary"
          >
            A complete suite of tools designed specifically for FMCG asset management, built on robust technology.
          </motion.p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {services.map((service, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="p-8 rounded-3xl bg-surface border border-border hover:border-blue-500/50 transition-colors group"
            >
              <div className="w-16 h-16 rounded-2xl bg-background border border-border flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                {service.icon}
              </div>
              <h3 className="text-2xl font-semibold mb-4">{service.title}</h3>
              <p className="text-secondary mb-6">{service.description}</p>
              
              <ul className="space-y-3">
                {service.features.map((feature, j) => (
                  <li key={j} className="flex items-start gap-3 text-sm text-primary/80">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>

        {/* Advanced Features Banner */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-24 p-10 rounded-3xl bg-gradient-to-br from-blue-900/40 to-emerald-900/40 border border-blue-500/30 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl" />
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold mb-4">Advanced Analytics & ERP Integration</h2>
              <p className="text-lg text-secondary mb-6">
                Leverage predictive maintenance based on historical data, identify idle assets instantly, and seamlessly integrate with your existing ERP systems (SAP, Oracle, etc.) via our robust API.
              </p>
              <button className="bg-blue-600 text-white px-6 py-3 rounded-full font-medium hover:bg-blue-700 transition-colors">
                Learn about Integrations
              </button>
            </div>
            <div className="w-full md:w-1/3 grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-background/50 border border-border text-center">
                <div className="text-2xl font-bold text-blue-400 mb-1">99.9%</div>
                <div className="text-xs text-secondary uppercase tracking-wider">Uptime</div>
              </div>
              <div className="p-4 rounded-xl bg-background/50 border border-border text-center">
                <div className="text-2xl font-bold text-emerald-400 mb-1">Real-time</div>
                <div className="text-xs text-secondary uppercase tracking-wider">Sync</div>
              </div>
              <div className="p-4 rounded-xl bg-background/50 border border-border text-center col-span-2">
                <div className="text-xl font-bold text-purple-400 mb-1">Role-Based Access</div>
                <div className="text-xs text-secondary uppercase tracking-wider">Admin • Ops • Viewer</div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Services;

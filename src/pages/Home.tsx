import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Building2, Truck, Users, Package, ShieldCheck, BarChart3 } from 'lucide-react';
import { Link } from 'react-router-dom';

const Home = () => {
  return (
    <div className="w-full">
      {/* Hero Section */}
      <section className="relative pt-24 pb-20 md:pt-32 md:pb-24 overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />
        
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="flex flex-col items-center text-center max-w-4xl mx-auto">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface border border-border text-sm font-medium text-blue-400 mb-8"
            >
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
              KABANI Asset Management
            </motion.div>
            
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-5xl md:text-7xl font-bold tracking-tighter leading-[1.1] mb-6"
            >
              Smart Asset Management for <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">Operational Excellence</span>
            </motion.h1>
            
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-lg md:text-xl text-secondary max-w-2xl mb-10"
            >
              Empowering KABANI's FMCG operations with real-time tracking, predictive maintenance, and data-driven insights across warehouses, fleets, and retail networks.
            </motion.p>
            
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto"
            >
              <Link to="/assets" className="w-full sm:w-auto bg-blue-600 text-white px-8 py-4 rounded-full text-base font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2">
                View Assets <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/services" className="w-full sm:w-auto bg-surface border border-border text-primary px-8 py-4 rounded-full text-base font-medium hover:bg-surface-hover transition-colors">
                Our Services
              </Link>
              <Link to="/contact" className="w-full sm:w-auto bg-transparent text-secondary px-8 py-4 rounded-full text-base font-medium hover:text-primary transition-colors">
                Contact
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Key Highlights */}
      <section className="py-16 border-y border-border bg-surface/30">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="flex flex-col items-center text-center p-6 rounded-2xl bg-background border border-border"
            >
              <div className="w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center mb-4">
                <Building2 className="w-8 h-8 text-blue-400" />
              </div>
              <h3 className="text-4xl font-bold mb-2">5</h3>
              <p className="text-secondary font-medium">Regional Warehouses</p>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="flex flex-col items-center text-center p-6 rounded-2xl bg-background border border-border"
            >
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center mb-4">
                <Truck className="w-8 h-8 text-emerald-400" />
              </div>
              <h3 className="text-4xl font-bold mb-2">120+</h3>
              <p className="text-secondary font-medium">Delivery Vehicles</p>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="flex flex-col items-center text-center p-6 rounded-2xl bg-background border border-border"
            >
              <div className="w-16 h-16 rounded-full bg-purple-500/10 flex items-center justify-center mb-4">
                <Users className="w-8 h-8 text-purple-400" />
              </div>
              <h3 className="text-4xl font-bold mb-2">3000+</h3>
              <p className="text-secondary font-medium">Retailers Served</p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Overview */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-6">Comprehensive FMCG Asset Control</h2>
            <p className="text-lg text-secondary">
              From the warehouse floor to the retail shelf, KABANI ensures every asset is tracked, maintained, and optimized for maximum ROI.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: <Package className="w-6 h-6 text-blue-400" />,
                title: 'Inventory & Warehousing',
                desc: 'Real-time tracking of finished goods, raw materials, and high-value SKUs across all distribution centers.'
              },
              {
                icon: <ShieldCheck className="w-6 h-6 text-emerald-400" />,
                title: 'Preventive Maintenance',
                desc: 'Automated service schedules for fleet vehicles and machinery to minimize downtime and repair costs.'
              },
              {
                icon: <BarChart3 className="w-6 h-6 text-purple-400" />,
                title: 'Financial Analytics',
                desc: 'Track purchase costs, calculate depreciation, and monitor ROI for major infrastructure investments.'
              }
            ].map((feature, i) => (
              <div key={i} className="p-8 rounded-2xl border border-border bg-surface hover:bg-surface-hover transition-colors">
                <div className="w-12 h-12 rounded-xl bg-background border border-border flex items-center justify-center mb-6">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                <p className="text-secondary leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;

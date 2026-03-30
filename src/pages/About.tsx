import React from 'react';
import { motion } from 'motion/react';
import { Target, Eye, TrendingUp, ShieldCheck } from 'lucide-react';

const About = () => {
  return (
    <div className="w-full pt-12 pb-24">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-bold tracking-tight mb-6"
          >
            About <span className="text-blue-500">KABANI</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-secondary"
          >
            Driving operational excellence in the FMCG sector through intelligent asset management and data-driven logistics.
          </motion.p>
        </div>

        {/* Vision & Mission */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-24">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="p-10 rounded-3xl bg-surface border border-border relative overflow-hidden"
          >
            <div className="absolute -right-10 -top-10 w-40 h-40 bg-blue-500/10 rounded-full blur-3xl" />
            <div className="w-14 h-14 rounded-2xl bg-blue-500/20 flex items-center justify-center mb-6 border border-blue-500/30">
              <Eye className="w-7 h-7 text-blue-400" />
            </div>
            <h2 className="text-2xl font-bold mb-4">Our Vision</h2>
            <p className="text-secondary leading-relaxed text-lg">
              To be the most efficient and reliable FMCG distribution network, leveraging technology to ensure seamless supply chains from production to retail shelves.
            </p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="p-10 rounded-3xl bg-surface border border-border relative overflow-hidden"
          >
            <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-emerald-500/10 rounded-full blur-3xl" />
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 flex items-center justify-center mb-6 border border-emerald-500/30">
              <Target className="w-7 h-7 text-emerald-400" />
            </div>
            <h2 className="text-2xl font-bold mb-4">Our Mission</h2>
            <p className="text-secondary leading-relaxed text-lg">
              To optimize asset utilization, reduce operational costs, and deliver superior value to our 3000+ retail partners through smart logistics and predictive maintenance.
            </p>
          </motion.div>
        </div>

        {/* Why Asset Management Matters */}
        <div className="mb-24">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Why Asset Management is Critical for FMCG</h2>
            <p className="text-secondary max-w-2xl mx-auto">
              In the fast-moving consumer goods industry, margins are tight and efficiency is everything. Here is how KABANI stays ahead.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: <TrendingUp className="w-6 h-6 text-blue-400" />,
                title: "Cost Optimization",
                desc: "Tracking vehicle cost per km and warehouse operational costs helps identify inefficiencies and reduce overhead."
              },
              {
                icon: <ShieldCheck className="w-6 h-6 text-emerald-400" />,
                title: "Preventive Maintenance",
                desc: "Avoiding sudden breakdowns in our 120+ delivery fleet ensures uninterrupted supply to our retail partners."
              },
              {
                icon: <Target className="w-6 h-6 text-purple-400" />,
                title: "Asset Utilization",
                desc: "Identifying idle assets, from retail display racks to freezers, ensures maximum ROI on capital investments."
              }
            ].map((item, i) => (
              <div key={i} className="p-8 rounded-2xl border border-border bg-background">
                <div className="w-12 h-12 rounded-xl bg-surface border border-border flex items-center justify-center mb-6">
                  {item.icon}
                </div>
                <h3 className="text-xl font-semibold mb-3">{item.title}</h3>
                <p className="text-secondary">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Growth Timeline */}
        <div>
          <h2 className="text-3xl font-bold mb-12 text-center">Our Journey</h2>
          <div className="max-w-4xl mx-auto relative">
            {/* Timeline Line */}
            <div className="absolute left-4 md:left-1/2 top-0 bottom-0 w-px bg-border -translate-x-1/2" />
            
            {[
              { year: "1985", title: "The Beginning", desc: "Mohammed Seethi founded the first Kabani unit in Engapuzha, Calicut, laying the foundation for a business focused on manufacturing and distributing biological hygienic products across Kerala." },
              { year: "1990s", title: "Building the Distribution Network", desc: "Kabani steadily expanded its manufacturing and distribution network, building strong relationships with retailers and partners across the state." },
              { year: "2000s", title: "Growth Across Kerala", desc: "The company strengthened its presence throughout Kerala, establishing a reliable supply chain and becoming a trusted name in hygienic product distribution." },
              { year: "2015", title: "Modern Logistics Foundation", desc: "Kabani introduced structured logistics operations with a dedicated warehouse system and delivery fleet to ensure faster and more efficient distribution." },
              { year: "2021", title: "Digital Transformation", desc: "Implementation of centralized ERP systems and digital asset tracking improved operational efficiency, inventory management, and supply chain transparency." },
              { year: "2024", title: "Smart Logistics Era", desc: "The fleet expanded to 120+ vehicles, integrating predictive maintenance and real-time routing to optimize delivery performance and service quality." }
            ].map((event, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className={`relative flex items-center justify-between mb-12 ${i % 2 === 0 ? 'md:flex-row-reverse' : ''}`}
              >
                <div className="hidden md:block w-5/12" />
                
                {/* Timeline Dot */}
                <div className="absolute left-4 md:left-1/2 w-4 h-4 rounded-full bg-blue-500 border-4 border-background -translate-x-1/2 z-10" />
                
                <div className="w-full md:w-5/12 pl-12 md:pl-0">
                  <div className={`p-6 rounded-2xl bg-surface border border-border ${i % 2 === 0 ? 'md:text-left' : 'md:text-right'}`}>
                    <div className="text-blue-400 font-bold text-xl mb-2">{event.year}</div>
                    <h3 className="text-lg font-semibold mb-2">{event.title}</h3>
                    <p className="text-secondary text-sm">{event.desc}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default About;

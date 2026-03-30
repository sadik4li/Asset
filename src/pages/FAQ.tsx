import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';

const FAQ = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      question: "How does KABANI track its 120+ delivery vehicles?",
      answer: "We use a combination of GPS tracking and our proprietary Asset Tracking System. Each vehicle is assigned a unique Asset ID and QR code. Our mobile app allows drivers to log trips, report issues, and update condition status in real-time, feeding data directly into our central dashboard."
    },
    {
      question: "What kind of assets are managed in the 5 regional warehouses?",
      answer: "Our warehouses manage a mix of physical infrastructure (racking systems, cold storage units, forklifts), IT assets (scanners, tablets, computers), and inventory (finished goods, raw materials, high-value SKUs). Everything is tracked via our centralized inventory module."
    },
    {
      question: "How does the predictive maintenance system work?",
      answer: "Our system analyzes historical service data, usage patterns (like cost per km for vehicles), and manufacturer recommendations to predict when an asset is likely to fail or need service. This allows us to schedule preventive maintenance before a breakdown occurs, minimizing downtime."
    },
    {
      question: "Can retail partners access the asset dashboard?",
      answer: "We offer role-based access. While full dashboard access is restricted to internal KABANI staff (Admin, Ops, Warehouse Managers), we can provide 'Viewer' access or specific reports to key retail partners regarding the status of assets deployed at their locations (like freezers or display racks)."
    },
    {
      question: "How do you handle asset depreciation?",
      answer: "Our Financial Management module automatically calculates depreciation based on the purchase cost, expected lifespan, and selected depreciation method (e.g., straight-line). This data is updated in real-time to show the current book value of all assets."
    },
    {
      question: "Is there a mobile app for warehouse staff?",
      answer: "Yes, we have a dedicated mobile application for warehouse staff and sales teams. It allows for quick QR scanning, asset allocation updates, issue reporting, and inventory checks directly from the warehouse floor or retail locations."
    },
    {
      question: "How do you identify idle assets?",
      answer: "Our system tracks asset utilization percentages. If an asset (like a delivery van or a specialized packing machine) falls below a certain usage threshold over a specific period, it is flagged on the dashboard as 'Idle', allowing management to reallocate or sell it."
    }
  ];

  const toggleFaq = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="w-full pt-12 pb-24 min-h-screen">
      <div className="max-w-4xl mx-auto px-6">
        <div className="text-center mb-16">
          <div className="w-16 h-16 rounded-2xl bg-blue-500/10 flex items-center justify-center mx-auto mb-6">
            <HelpCircle className="w-8 h-8 text-blue-400" />
          </div>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold tracking-tight mb-6"
          >
            Frequently Asked <span className="text-blue-500">Questions</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-secondary"
          >
            Everything you need to know about KABANI's asset management operations.
          </motion.p>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <motion.div 
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="border border-border rounded-2xl bg-surface overflow-hidden"
            >
              <button
                onClick={() => toggleFaq(index)}
                className="w-full px-6 py-5 flex items-center justify-between text-left focus:outline-none hover:bg-surface-hover transition-colors"
              >
                <span className="font-semibold text-lg pr-8">{faq.question}</span>
                {openIndex === index ? (
                  <ChevronUp className="w-5 h-5 text-blue-400 shrink-0" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-secondary shrink-0" />
                )}
              </button>
              
              <AnimatePresence>
                {openIndex === index && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                  >
                    <div className="px-6 pb-6 text-secondary leading-relaxed border-t border-border pt-4">
                      {faq.answer}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>

        <div className="mt-16 p-8 rounded-3xl bg-blue-900/20 border border-blue-500/30 text-center">
          <h3 className="text-2xl font-bold mb-4">Still have questions?</h3>
          <p className="text-secondary mb-6">Can't find the answer you're looking for? Please chat to our friendly team.</p>
          <a href="/contact" className="inline-block bg-blue-600 text-white px-8 py-3 rounded-full font-medium hover:bg-blue-700 transition-colors">
            Get in touch
          </a>
        </div>
      </div>
    </div>
  );
};

export default FAQ;

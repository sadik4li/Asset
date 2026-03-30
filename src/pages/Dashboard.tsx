import React from 'react';
import { motion } from 'motion/react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell 
} from 'recharts';
import { TrendingUp, DollarSign, Activity, AlertTriangle, Settings, FileText } from 'lucide-react';

const Dashboard = () => {
  // Mock Data
  const categoryData = [
    { name: 'Physical', value: 4000000 },
    { name: 'Fleet', value: 2500000 },
    { name: 'Inventory', value: 1500000 },
    { name: 'IT & Digital', value: 500000 },
    { name: 'Machinery', value: 1000000 },
  ];
  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'];

  const maintenanceData = [
    { month: 'Jan', cost: 4000 },
    { month: 'Feb', cost: 3000 },
    { month: 'Mar', cost: 2000 },
    { month: 'Apr', cost: 2780 },
    { month: 'May', cost: 1890 },
    { month: 'Jun', cost: 2390 },
    { month: 'Jul', cost: 3490 },
  ];

  const depreciationData = [
    { year: '2020', value: 10000000 },
    { year: '2021', value: 9200000 },
    { year: '2022', value: 8500000 },
    { year: '2023', value: 7900000 },
    { year: '2024', value: 7400000 },
  ];

  return (
    <div className="w-full min-h-screen bg-background pt-8 pb-24">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Executive Dashboard</h1>
            <p className="text-secondary text-sm mt-1">Welcome back, Admin. Here is what's happening with KABANI assets today.</p>
          </div>
          <div className="flex items-center gap-3">
            <button className="px-4 py-2 rounded-lg bg-surface border border-border text-sm font-medium hover:bg-surface-hover transition-colors flex items-center gap-2">
              <FileText className="w-4 h-4" /> Export Report
            </button>
            <button className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors flex items-center gap-2">
              <Settings className="w-4 h-4" /> Settings
            </button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[
            { title: 'Total Assets Value', value: '$9.5M', trend: '+2.4%', icon: <DollarSign className="w-5 h-5 text-blue-400" />, color: 'blue' },
            { title: 'Active Assets', value: '4,205', trend: '+12', icon: <Activity className="w-5 h-5 text-emerald-400" />, color: 'emerald' },
            { title: 'Under Maintenance', value: '34', trend: '-5', icon: <AlertTriangle className="w-5 h-5 text-yellow-400" />, color: 'yellow' },
            { title: 'Asset Utilization', value: '87%', trend: '+4%', icon: <TrendingUp className="w-5 h-5 text-purple-400" />, color: 'purple' },
          ].map((kpi, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="p-6 rounded-2xl bg-surface border border-border"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-10 h-10 rounded-lg bg-${kpi.color}-500/10 flex items-center justify-center`}>
                  {kpi.icon}
                </div>
                <span className={`text-sm font-medium ${kpi.trend.startsWith('+') ? 'text-emerald-400' : 'text-red-400'}`}>
                  {kpi.trend}
                </span>
              </div>
              <div className="text-secondary text-sm mb-1">{kpi.title}</div>
              <div className="text-3xl font-bold">{kpi.value}</div>
            </motion.div>
          ))}
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Category Value */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="p-6 rounded-2xl bg-surface border border-border"
          >
            <h3 className="text-lg font-semibold mb-6">Asset Value by Category</h3>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={110}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#111', borderColor: '#222', borderRadius: '8px' }}
                    itemStyle={{ color: '#fff' }}
                    formatter={(value) => `$${(Number(value) / 1000000).toFixed(1)}M`}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap justify-center gap-4 mt-4">
              {categoryData.map((entry, index) => (
                <div key={index} className="flex items-center gap-2 text-sm text-secondary">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index] }} />
                  {entry.name}
                </div>
              ))}
            </div>
          </motion.div>

          {/* Maintenance Cost */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="p-6 rounded-2xl bg-surface border border-border"
          >
            <h3 className="text-lg font-semibold mb-6">Monthly Maintenance Expense</h3>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={maintenanceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                  <XAxis dataKey="month" stroke="#888" axisLine={false} tickLine={false} />
                  <YAxis stroke="#888" axisLine={false} tickLine={false} tickFormatter={(value) => `$${value}`} />
                  <Tooltip 
                    cursor={{ fill: '#222' }}
                    contentStyle={{ backgroundColor: '#111', borderColor: '#222', borderRadius: '8px' }}
                  />
                  <Bar dataKey="cost" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </div>

        {/* Depreciation Trend */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="p-6 rounded-2xl bg-surface border border-border"
        >
          <h3 className="text-lg font-semibold mb-6">Total Asset Depreciation Trend (5 Years)</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={depreciationData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                <XAxis dataKey="year" stroke="#888" axisLine={false} tickLine={false} />
                <YAxis stroke="#888" axisLine={false} tickLine={false} tickFormatter={(value) => `$${(value / 1000000).toFixed(1)}M`} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111', borderColor: '#222', borderRadius: '8px' }}
                  formatter={(value) => `$${(Number(value) / 1000000).toFixed(2)}M`}
                />
                <Line type="monotone" dataKey="value" stroke="#10b981" strokeWidth={3} dot={{ r: 6, fill: '#10b981', strokeWidth: 2, stroke: '#111' }} activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Dashboard;

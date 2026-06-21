import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Users, 
  Star, 
  CalendarDays, 
  Plus, 
  ArrowRight,
  TrendingUp
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend
} from 'recharts';
import useContacts from '../hooks/useContacts';
import { SkeletonStats } from '../components/SkeletonLoader';
import ActivityTimeline from '../components/ActivityTimeline';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#3b82f6'];

export const Dashboard = () => {
  const { fetchStats, fetchGlobalActivities } = useContacts();
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const statsData = await fetchStats();
        const activityData = await fetchGlobalActivities();
        setStats(statsData);
        setActivities(activityData);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    loadDashboardData();
  }, [fetchStats, fetchGlobalActivities]);

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-3xl font-display font-bold tracking-tight">Dashboard</h2>
            <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded w-48 animate-pulse" />
          </div>
        </div>
        <SkeletonStats />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 bg-neutral-100 dark:bg-neutral-900 rounded-2xl animate-pulse" />
          <div className="h-80 bg-neutral-100 dark:bg-neutral-900 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  // Preformat pie chart data
  const pieData = stats?.category_distribution 
    ? Object.entries(stats.category_distribution).map(([name, value]) => ({ name, value }))
    : [];

  const totalContacts = stats?.total_contacts || 0;
  const favContacts = stats?.favorite_contacts || 0;
  const monthAdditions = stats?.added_this_month || 0;
  const barData = stats?.monthly_additions || [];

  return (
    <div className="space-y-8">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
            Dashboard
          </h2>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Real-time contacts statistics and activity updates.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/contacts/new"
            className="px-4 py-2.5 bg-brand-600 hover:bg-brand-500 text-white font-medium rounded-xl text-sm transition-all shadow-md shadow-brand-600/10 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Contact
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Contacts */}
        <div className="glass-card p-6 border border-neutral-200/40 dark:border-neutral-800/40 flex items-center gap-5 hover:translate-y-[-2px] transition-transform">
          <div className="w-12 h-12 bg-indigo-500/10 text-indigo-500 rounded-2xl flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="block text-xs font-semibold text-neutral-400 uppercase tracking-wider">Total Contacts</span>
            <span className="text-3xl font-display font-bold text-neutral-900 dark:text-neutral-50">{totalContacts}</span>
          </div>
        </div>

        {/* Favorite Contacts */}
        <div className="glass-card p-6 border border-neutral-200/40 dark:border-neutral-800/40 flex items-center gap-5 hover:translate-y-[-2px] transition-transform">
          <div className="w-12 h-12 bg-amber-500/10 text-amber-500 rounded-2xl flex items-center justify-center">
            <Star className="w-6 h-6" />
          </div>
          <div>
            <span className="block text-xs font-semibold text-neutral-400 uppercase tracking-wider">Favorites</span>
            <span className="text-3xl font-display font-bold text-neutral-900 dark:text-neutral-50">{favContacts}</span>
          </div>
        </div>

        {/* Added This Month */}
        <div className="glass-card p-6 border border-neutral-200/40 dark:border-neutral-800/40 flex items-center gap-5 hover:translate-y-[-2px] transition-transform">
          <div className="w-12 h-12 bg-emerald-500/10 text-emerald-500 rounded-2xl flex items-center justify-center">
            <CalendarDays className="w-6 h-6" />
          </div>
          <div>
            <span className="block text-xs font-semibold text-neutral-400 uppercase tracking-wider">Added This Month</span>
            <span className="text-3xl font-display font-bold text-neutral-900 dark:text-neutral-50">{monthAdditions}</span>
          </div>
        </div>
      </div>

      {/* Main Charts & Feed Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Additions Bar Chart */}
        <div className="lg:col-span-2 glass-card p-6 border border-neutral-200/40 dark:border-neutral-800/40 flex flex-col justify-between min-h-[350px]">
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp className="w-5 h-5 text-neutral-400" />
            <h3 className="text-base font-semibold font-display text-neutral-900 dark:text-neutral-100">
              Monthly Growth
            </h3>
          </div>
          <div className="flex-1 w-full h-[260px]">
            {barData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128,128,128,0.1)" />
                  <XAxis dataKey="month" stroke="#888888" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888888" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                  <RechartsTooltip 
                    contentStyle={{ 
                      background: '#1f2937', 
                      border: 'none', 
                      borderRadius: '8px', 
                      color: '#fff', 
                      fontSize: '12px' 
                    }} 
                  />
                  <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={45} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-sm text-neutral-400">
                No data available.
              </div>
            )}
          </div>
        </div>

        {/* Categories Pie Chart */}
        <div className="glass-card p-6 border border-neutral-200/40 dark:border-neutral-800/40 flex flex-col justify-between">
          <h3 className="text-base font-semibold font-display text-neutral-900 dark:text-neutral-100 mb-6">
            Category Split
          </h3>
          <div className="flex-1 w-full h-[220px] relative">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    contentStyle={{ 
                      background: '#1f2937', 
                      border: 'none', 
                      borderRadius: '8px', 
                      color: '#fff', 
                      fontSize: '12px' 
                    }} 
                  />
                  <Legend 
                    verticalAlign="bottom" 
                    iconSize={8} 
                    iconType="circle"
                    formatter={(value) => <span className="text-xs text-neutral-500 dark:text-neutral-450">{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-sm text-neutral-400">
                No contacts categorized.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity Feed */}
      <div className="glass-card p-6 border border-neutral-200/40 dark:border-neutral-800/40">
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-neutral-150 dark:border-neutral-850">
          <h3 className="text-base font-semibold font-display text-neutral-900 dark:text-neutral-100">
            Recent Activities
          </h3>
          <Link 
            to="/contacts" 
            className="text-xs font-semibold text-indigo-500 hover:text-indigo-400 flex items-center gap-1 group transition-colors"
          >
            View Contacts
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
        
        {/* Global Timeline */}
        <div className="max-w-2xl">
          <ActivityTimeline activities={activities} loading={false} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

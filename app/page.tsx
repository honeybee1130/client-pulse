'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Client, Project, Activity, AppData } from '@/lib/types';
import { loadData, saveData, updateStreak } from '@/lib/storage';
import { playPop, playDing, playChaChing, playChord, vibrate } from '@/lib/sounds';
import {
  getClientHealth,
  getClientRevenue,
  getClientProjectCount,
  getTotalRevenue,
  getRevenueThisMonth,
  getPipelineValueByStatus,
  getFollowUpClients,
  getFollowUpEmailBody,
  getRevenueByMonth,
  getDailyInsight,
} from '@/lib/utils';
import Paywall from '@/components/Paywall';
import ProgressBar from '@/components/ProgressBar';
import CountUp from '@/components/CountUp';

export default function Home() {
  const [data, setData] = useState<AppData | null>(null);
  const [view, setView] = useState<'dashboard' | 'clients' | 'projects' | 'activity'>('dashboard');
  const [showAddClient, setShowAddClient] = useState(false);
  const [showAddProject, setShowAddProject] = useState(false);
  const [showAddActivity, setShowAddActivity] = useState(false);
  const [selectedClient, setSelectedClient] = useState<string>('');

  useEffect(() => {
    let loaded = loadData();
    loaded = updateStreak(loaded);
    setData(loaded);
    saveData(loaded);
  }, []);

  if (!data) return null;

  const handleAddClient = (client: Omit<Client, 'id' | 'createdAt' | 'lastContact'>) => {
    const newClient: Client = {
      ...client,
      id: Date.now().toString(),
      createdAt: Date.now(),
      lastContact: Date.now(),
    };

    const updatedData = { ...data, clients: [...data.clients, newClient] };
    
    // Check for milestone
    if (data.clients.length === 0 && !data.progress.milestones.includes('first_client')) {
      confetti({ particleCount: 100, spread: 70 });
      if (data.settings.soundEnabled) playChord();
      vibrate([10, 30, 10, 30, 10]);
      updatedData.progress.milestones.push('first_client');
    }
    
    if (data.settings.soundEnabled) playDing();
    vibrate(10);
    
    setData(updatedData);
    saveData(updatedData);
    setShowAddClient(false);
  };

  const handleAddProject = (project: Omit<Project, 'id' | 'createdAt'>) => {
    const newProject: Project = {
      ...project,
      id: Date.now().toString(),
      createdAt: Date.now(),
    };

    const updatedData = { ...data, projects: [...data.projects, newProject] };
    if (data.settings.soundEnabled) playDing();
    vibrate(10);
    
    setData(updatedData);
    saveData(updatedData);
    setShowAddProject(false);
  };

  const handleAddActivity = (activity: Omit<Activity, 'id' | 'timestamp'>) => {
    const newActivity: Activity = {
      ...activity,
      id: Date.now().toString(),
      timestamp: Date.now(),
    };

    // Update last contact for client
    const clientIndex = data.clients.findIndex(c => c.id === activity.clientId);
    const updatedClients = [...data.clients];
    if (clientIndex >= 0) {
      updatedClients[clientIndex] = {
        ...updatedClients[clientIndex],
        lastContact: Date.now(),
      };
    }

    const updatedData = {
      ...data,
      activities: [...data.activities, newActivity],
      clients: updatedClients,
    };

    // Check for milestones
    if (activity.type === 'Got paid' && activity.value) {
      const totalRevenue = getTotalRevenue([...data.activities, newActivity]);
      
      if (totalRevenue >= 1000 && !data.progress.milestones.includes('1k')) {
        confetti({ particleCount: 150, spread: 80 });
        if (data.settings.soundEnabled) playChord();
        vibrate([10, 30, 10, 30, 10]);
        updatedData.progress.milestones.push('1k');
      } else if (totalRevenue >= 5000 && !data.progress.milestones.includes('5k')) {
        confetti({ particleCount: 200, spread: 90 });
        if (data.settings.soundEnabled) playChord();
        vibrate([10, 30, 10, 30, 10]);
        updatedData.progress.milestones.push('5k');
      }
      
      if (data.settings.soundEnabled) playChaChing();
    } else {
      // Random celebration (1 in 5)
      if (Math.random() < 0.2) {
        confetti({ particleCount: 30, spread: 40 });
      }
      if (data.settings.soundEnabled) playDing();
    }
    
    vibrate(10);
    
    setData(updatedData);
    saveData(updatedData);
    setShowAddActivity(false);
    setSelectedClient('');
  };

  const totalRevenue = getTotalRevenue(data.activities);
  const revenueThisMonth = getRevenueThisMonth(data.activities);
  const activeProjects = data.projects.filter(p => p.status === 'Active');
  const activePipelineValue = activeProjects.reduce((sum, p) => sum + p.value, 0);
  const followUpClients = getFollowUpClients(data.clients, data.projects);
  const revenueChart = getRevenueByMonth(data.activities);
  const insight = getDailyInsight(data.clients, data.activities, data.projects);

  const progressValue = data.clients.length + data.projects.length + Math.floor(totalRevenue / 100);

  return (
    <Paywall appName="client-pulse" stripeLink="https://buy.stripe.com/3cI9ASboO2dH1TS6Ir5AQ00" bookingUrl="https://cal.com/honeyb/30min">
      <div className="min-h-screen bg-gray-950">
        {/* Header */}
        <header className="border-b border-gray-800 bg-gray-900/50 backdrop-blur">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-2xl font-bold text-white">ClientPulse</h1>
              <div className="flex items-center gap-4">
                <div className="text-sm text-gray-400">
                  🔥 <span className="font-semibold text-white">{data.progress.streak}</span> day streak
                </div>
                <button
                  onClick={() => {
                    const updated = { ...data, settings: { soundEnabled: !data.settings.soundEnabled } };
                    setData(updated);
                    saveData(updated);
                    if (data.settings.soundEnabled) playPop();
                  }}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  {data.settings.soundEnabled ? '🔊' : '🔇'}
                </button>
              </div>
            </div>
            <ProgressBar current={progressValue} max={100} />
          </div>
        </header>

        {/* Navigation */}
        <nav className="border-b border-gray-800 bg-gray-900/30">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex gap-6">
              {['dashboard', 'clients', 'projects', 'activity'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => { setView(tab as any); if (data.settings.soundEnabled) playPop(); }}
                  className={`py-3 px-1 border-b-2 transition-colors capitalize ${
                    view === tab
                      ? 'border-indigo-600 text-white'
                      : 'border-transparent text-gray-400 hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 py-8">
          <AnimatePresence mode="wait">
            {view === 'dashboard' && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                {/* Insight Card */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="bg-gradient-to-br from-indigo-600/20 to-indigo-600/5 border border-indigo-600/20 rounded-xl p-6"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">💡</span>
                    <p className="text-white font-medium">{insight}</p>
                  </div>
                </motion.div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard icon="💰" label="Total Revenue" value={totalRevenue} prefix="$" delay={0.2} />
                  <StatCard icon="📈" label="This Month" value={revenueThisMonth} prefix="$" delay={0.3} />
                  <StatCard icon="🎯" label="Active Projects" value={activeProjects.length} delay={0.4} />
                  <StatCard icon="💵" label="Pipeline Value" value={activePipelineValue} prefix="$" delay={0.5} />
                </div>

                {/* Revenue Chart */}
                {revenueChart.some(d => d.revenue > 0) && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 }}
                    className="bg-gray-900 border border-gray-800 rounded-xl p-6"
                  >
                    <h3 className="text-lg font-semibold text-white mb-4">Revenue (Last 6 Months)</h3>
                    <ResponsiveContainer width="100%" height={200}>
                      <AreaChart data={revenueChart}>
                        <defs>
                          <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="month" stroke="#6b7280" />
                        <YAxis stroke="#6b7280" />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '8px' }}
                          labelStyle={{ color: '#fff' }}
                        />
                        <Area type="monotone" dataKey="revenue" stroke="#4f46e5" fillOpacity={1} fill="url(#colorRevenue)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </motion.div>
                )}

                {/* Follow-up Section */}
                {followUpClients.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.7 }}
                    className="bg-gray-900 border border-gray-800 rounded-xl p-6"
                  >
                    <h3 className="text-lg font-semibold text-white mb-4">Follow Up Today</h3>
                    <div className="space-y-3">
                      {followUpClients.map((client, i) => (
                        <motion.div
                          key={client.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.8 + i * 0.1 }}
                          className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg hover:bg-gray-800 transition-colors"
                        >
                          <div>
                            <p className="font-medium text-white">{client.name}</p>
                            <p className="text-sm text-gray-400">{client.daysSince} days since last contact</p>
                          </div>
                          <a
                            href={`mailto:${client.email}?subject=Checking in&body=${encodeURIComponent(getFollowUpEmailBody(client, client.daysSince))}`}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-lg transition-all hover:scale-105 active:scale-95"
                            onClick={() => { if (data.settings.soundEnabled) playPop(); vibrate(10); }}
                          >
                            Reach out
                          </a>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* Pipeline Overview */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.9 }}
                  className="bg-gray-900 border border-gray-800 rounded-xl p-6"
                >
                  <h3 className="text-lg font-semibold text-white mb-4">Pipeline by Stage</h3>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    {(['Lead', 'Proposal', 'Active', 'Completed', 'Cancelled'] as const).map((status, i) => {
                      const count = data.projects.filter(p => p.status === status).length;
                      const value = getPipelineValueByStatus(data.projects, status);
                      return (
                        <motion.div
                          key={status}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 1.0 + i * 0.1 }}
                          className="bg-gray-800/50 rounded-lg p-4"
                        >
                          <p className="text-sm text-gray-400 mb-1">{status}</p>
                          <p className="text-2xl font-bold text-white">{count}</p>
                          {value > 0 && <p className="text-xs text-emerald-400">${value.toLocaleString()}</p>}
                        </motion.div>
                      );
                    })}
                  </div>
                </motion.div>
              </motion.div>
            )}

            {view === 'clients' && (
              <motion.div
                key="clients"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-white">Clients</h2>
                  <button
                    onClick={() => { setShowAddClient(true); if (data.settings.soundEnabled) playPop(); }}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg transition-all hover:scale-105 active:scale-95"
                  >
                    + Add Client
                  </button>
                </div>

                {data.clients.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <p className="text-lg mb-2">No clients yet</p>
                    <p className="text-sm">Add your first client to start tracking!</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {data.clients.map((client, i) => {
                      const health = getClientHealth(client, data.projects);
                      const revenue = getClientRevenue(client.id, data.activities);
                      const projectCount = getClientProjectCount(client.id, data.projects);
                      const healthColors = { green: 'bg-emerald-500', yellow: 'bg-amber-500', red: 'bg-red-500' };

                      return (
                        <motion.div
                          key={client.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.1 }}
                          whileHover={{ y: -4, transition: { duration: 0.2 } }}
                          className="bg-gray-900 border border-gray-800 rounded-xl p-6 cursor-pointer hover:border-gray-700 transition-all"
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <h3 className="font-semibold text-white">{client.name}</h3>
                              <p className="text-sm text-gray-400">{client.company}</p>
                            </div>
                            <div className={`w-3 h-3 rounded-full ${healthColors[health]}`} />
                          </div>
                          <div className="space-y-2 text-sm">
                            <p className="text-gray-400">
                              <span className="text-white font-medium">${revenue.toLocaleString()}</span> revenue
                            </p>
                            <p className="text-gray-400">
                              <span className="text-white font-medium">{projectCount}</span> projects completed
                            </p>
                            <p className="text-gray-400">
                              Last contact: <span className="text-white">{new Date(client.lastContact).toLocaleDateString()}</span>
                            </p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}

                {/* Add Client Modal */}
                <AnimatePresence>
                  {showAddClient && (
                    <ClientForm
                      onSubmit={handleAddClient}
                      onClose={() => setShowAddClient(false)}
                      soundEnabled={data.settings.soundEnabled}
                    />
                  )}
                </AnimatePresence>
              </motion.div>
            )}

            {view === 'projects' && (
              <motion.div
                key="projects"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-white">Projects</h2>
                  <button
                    onClick={() => { setShowAddProject(true); if (data.settings.soundEnabled) playPop(); }}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg transition-all hover:scale-105 active:scale-95"
                  >
                    + Add Project
                  </button>
                </div>

                {data.projects.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <p className="text-lg mb-2">No projects yet</p>
                    <p className="text-sm">Add your first project to start tracking!</p>
                  </div>
                ) : (
                  <div className="space-y-8">
                    {(['Lead', 'Proposal', 'Active', 'Completed', 'Cancelled'] as const).map((status) => {
                      const statusProjects = data.projects.filter(p => p.status === status);
                      if (statusProjects.length === 0) return null;

                      return (
                        <div key={status}>
                          <h3 className="text-lg font-semibold text-white mb-4">{status}</h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {statusProjects.map((project, i) => {
                              const client = data.clients.find(c => c.id === project.clientId);
                              return (
                                <motion.div
                                  key={project.id}
                                  initial={{ opacity: 0, y: 20 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{ delay: i * 0.1 }}
                                  whileHover={{ y: -4, transition: { duration: 0.2 } }}
                                  className="bg-gray-900 border border-gray-800 rounded-xl p-6 hover:border-gray-700 transition-all"
                                >
                                  <h4 className="font-semibold text-white mb-2">{project.name}</h4>
                                  <p className="text-sm text-gray-400 mb-3">{client?.name || 'Unknown Client'}</p>
                                  <div className="space-y-2 text-sm">
                                    <p className="text-emerald-400 font-medium">${project.value.toLocaleString()}</p>
                                    <p className="text-gray-400">
                                      Start: {new Date(project.startDate).toLocaleDateString()}
                                    </p>
                                    {project.endDate && (
                                      <p className="text-gray-400">
                                        End: {new Date(project.endDate).toLocaleDateString()}
                                      </p>
                                    )}
                                  </div>
                                </motion.div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Add Project Modal */}
                <AnimatePresence>
                  {showAddProject && (
                    <ProjectForm
                      clients={data.clients}
                      onSubmit={handleAddProject}
                      onClose={() => setShowAddProject(false)}
                      soundEnabled={data.settings.soundEnabled}
                    />
                  )}
                </AnimatePresence>
              </motion.div>
            )}

            {view === 'activity' && (
              <motion.div
                key="activity"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-white">Activity Log</h2>
                  <button
                    onClick={() => { setShowAddActivity(true); if (data.settings.soundEnabled) playPop(); }}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg transition-all hover:scale-105 active:scale-95"
                  >
                    + Log Activity
                  </button>
                </div>

                {data.activities.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <p className="text-lg mb-2">No activities logged yet</p>
                    <p className="text-sm">Start logging your client interactions!</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {[...data.activities].reverse().map((activity, i) => {
                      const client = data.clients.find(c => c.id === activity.clientId);
                      const activityIcons = {
                        'Sent proposal': '📄',
                        'Had call': '📞',
                        'Delivered work': '✅',
                        'Sent invoice': '💵',
                        'Got paid': '💰',
                      };

                      return (
                        <motion.div
                          key={activity.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.05 }}
                          className="bg-gray-900 border border-gray-800 rounded-lg p-4 flex items-center justify-between hover:bg-gray-800/50 transition-colors"
                        >
                          <div className="flex items-center gap-4">
                            <span className="text-2xl">{activityIcons[activity.type]}</span>
                            <div>
                              <p className="font-medium text-white">{activity.type}</p>
                              <p className="text-sm text-gray-400">
                                {client?.name || 'Unknown Client'} · {new Date(activity.timestamp).toLocaleString()}
                              </p>
                            </div>
                          </div>
                          {activity.value && (
                            <p className="text-emerald-400 font-semibold">${activity.value.toLocaleString()}</p>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>
                )}

                {/* Add Activity Modal */}
                <AnimatePresence>
                  {showAddActivity && (
                    <ActivityForm
                      clients={data.clients}
                      projects={data.projects}
                      selectedClient={selectedClient}
                      onSubmit={handleAddActivity}
                      onClose={() => { setShowAddActivity(false); setSelectedClient(''); }}
                      soundEnabled={data.settings.soundEnabled}
                    />
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Footer */}
        <footer className="border-t border-gray-800 mt-12 py-6 text-center text-gray-400 text-sm">
          Need something more custom?{' '}
          <a href="https://cal.com/honeyb/30min" className="text-indigo-400 hover:text-indigo-300 font-medium transition-colors">
            Book a free call →
          </a>
        </footer>
      </div>
    </Paywall>
  );
}

// Stat Card Component
function StatCard({ icon, label, value, prefix = '', delay }: { icon: string; label: string; value: number; prefix?: string; delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className="bg-gray-900 border border-gray-800 rounded-xl p-6 hover:border-gray-700 transition-all"
    >
      <div className="flex items-center gap-3 mb-2">
        <span className="text-2xl">{icon}</span>
        <p className="text-sm text-gray-400">{label}</p>
      </div>
      <p className="text-3xl font-bold text-white">
        <CountUp value={value} prefix={prefix} />
      </p>
    </motion.div>
  );
}

// Client Form Component
function ClientForm({ onSubmit, onClose, soundEnabled }: { onSubmit: (client: Omit<Client, 'id' | 'createdAt' | 'lastContact'>) => void; onClose: () => void; soundEnabled: boolean }) {
  const [formData, setFormData] = useState({ name: '', email: '', company: '', notes: '', howMet: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-gray-900 border border-gray-800 rounded-xl p-6 w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-xl font-bold text-white mb-4">Add Client</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            placeholder="Name *"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-indigo-600"
          />
          <input
            type="email"
            placeholder="Email *"
            required
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-indigo-600"
          />
          <input
            type="text"
            placeholder="Company"
            value={formData.company}
            onChange={(e) => setFormData({ ...formData, company: e.target.value })}
            className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-indigo-600"
          />
          <input
            type="text"
            placeholder="How you met"
            value={formData.howMet}
            onChange={(e) => setFormData({ ...formData, howMet: e.target.value })}
            className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-indigo-600"
          />
          <textarea
            placeholder="Notes"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-indigo-600 h-24 resize-none"
          />
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => { onClose(); if (soundEnabled) playPop(); }}
              className="flex-1 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg transition-all hover:scale-105 active:scale-95"
            >
              Add Client
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

// Project Form Component
function ProjectForm({ clients, onSubmit, onClose, soundEnabled }: { clients: Client[]; onSubmit: (project: Omit<Project, 'id' | 'createdAt'>) => void; onClose: () => void; soundEnabled: boolean }) {
  const [formData, setFormData] = useState({
    clientId: '',
    name: '',
    status: 'Lead' as Project['status'],
    value: 0,
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      startDate: new Date(formData.startDate).getTime(),
      endDate: formData.endDate ? new Date(formData.endDate).getTime() : null,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-gray-900 border border-gray-800 rounded-xl p-6 w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-xl font-bold text-white mb-4">Add Project</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <select
            required
            value={formData.clientId}
            onChange={(e) => setFormData({ ...formData, clientId: e.target.value })}
            className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-indigo-600"
          >
            <option value="">Select Client *</option>
            {clients.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Project Name *"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-indigo-600"
          />
          <select
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value as Project['status'] })}
            className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-indigo-600"
          >
            <option value="Lead">Lead</option>
            <option value="Proposal">Proposal</option>
            <option value="Active">Active</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <input
            type="number"
            placeholder="Project Value *"
            required
            value={formData.value || ''}
            onChange={(e) => setFormData({ ...formData, value: parseInt(e.target.value) || 0 })}
            className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-indigo-600"
          />
          <input
            type="date"
            value={formData.startDate}
            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
            className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-indigo-600"
          />
          <input
            type="date"
            placeholder="End Date"
            value={formData.endDate}
            onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
            className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-indigo-600"
          />
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => { onClose(); if (soundEnabled) playPop(); }}
              className="flex-1 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg transition-all hover:scale-105 active:scale-95"
            >
              Add Project
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

// Activity Form Component
function ActivityForm({ clients, projects, selectedClient, onSubmit, onClose, soundEnabled }: {
  clients: Client[];
  projects: Project[];
  selectedClient: string;
  onSubmit: (activity: Omit<Activity, 'id' | 'timestamp'>) => void;
  onClose: () => void;
  soundEnabled: boolean;
}) {
  const [formData, setFormData] = useState({
    clientId: selectedClient,
    projectId: '',
    type: 'Had call' as Activity['type'],
    value: 0,
  });

  const clientProjects = projects.filter(p => p.clientId === formData.clientId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      projectId: formData.projectId || undefined,
      value: formData.value || undefined,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-gray-900 border border-gray-800 rounded-xl p-6 w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-xl font-bold text-white mb-4">Log Activity</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <select
            required
            value={formData.clientId}
            onChange={(e) => setFormData({ ...formData, clientId: e.target.value, projectId: '' })}
            className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-indigo-600"
          >
            <option value="">Select Client *</option>
            {clients.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          {clientProjects.length > 0 && (
            <select
              value={formData.projectId}
              onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
              className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-indigo-600"
            >
              <option value="">Project (optional)</option>
              {clientProjects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          )}

          <select
            value={formData.type}
            onChange={(e) => setFormData({ ...formData, type: e.target.value as Activity['type'] })}
            className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-indigo-600"
          >
            <option value="Sent proposal">Sent proposal</option>
            <option value="Had call">Had call</option>
            <option value="Delivered work">Delivered work</option>
            <option value="Sent invoice">Sent invoice</option>
            <option value="Got paid">Got paid</option>
          </select>

          {(formData.type === 'Got paid' || formData.type === 'Sent invoice') && (
            <input
              type="number"
              placeholder="Amount"
              value={formData.value || ''}
              onChange={(e) => setFormData({ ...formData, value: parseInt(e.target.value) || 0 })}
              className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-indigo-600"
            />
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => { onClose(); if (soundEnabled) playPop(); }}
              className="flex-1 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg transition-all hover:scale-105 active:scale-95"
            >
              Log Activity
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

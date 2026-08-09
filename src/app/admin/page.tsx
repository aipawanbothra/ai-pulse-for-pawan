"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { getFeedbacksAsync, isAdminAuthenticated, setAdminAuth, exportToCSV, exportToExcel } from '@/lib/feedback-store';
import { computeAnalytics, AnalyticsData } from '@/lib/analytics';
import { motion } from 'framer-motion';
import { 
  BarChart3, Users, Star, ThumbsUp, Download, FileSpreadsheet, 
  LogOut, QrCode, Search, MessageSquare, TrendingUp 
} from 'lucide-react';
import { 
  PieChart, Pie, Cell, BarChart, Bar, LineChart, Line, XAxis, YAxis, 
  CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { QRCodeSVG } from 'qrcode.react';

const CHART_COLORS = ['#7c3aed', '#06b6d4', '#3b82f6', '#10b981', '#f59e0b'];

export default function AdminDashboard() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    // Check authentication
    if (!isAdminAuthenticated()) {
      router.push('/master-login');
      return;
    }
    setIsAuthenticated(true);
    
    // Set origin for QR code
    setOrigin(window.location.origin);

    // Load data (tries Supabase first, falls back to localStorage)
    getFeedbacksAsync().then((loadedFeedbacks) => {
      setFeedbacks(loadedFeedbacks);
      setAnalytics(computeAnalytics(loadedFeedbacks));
    });
  }, [router]);

  const handleLogout = () => {
    setAdminAuth(false);
    router.push('/master-login');
  };

  const filteredFeedbacks = useMemo(() => {
    if (!searchQuery) return feedbacks;
    const lowerQuery = searchQuery.toLowerCase();
    return feedbacks.filter((fb) => 
      (fb.name && fb.name.toLowerCase().includes(lowerQuery)) ||
      (fb.email && fb.email.toLowerCase().includes(lowerQuery)) ||
      (fb.role && fb.role.toLowerCase().includes(lowerQuery))
    );
  }, [feedbacks, searchQuery]);

  // Handle unauthenticated state
  if (!isAuthenticated) return null;

  // Stagger variants for motion
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  const tooltipStyle = {
    backgroundColor: 'var(--card)',
    borderColor: 'var(--border)',
    color: 'var(--fg)',
    borderRadius: '0.5rem',
    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)'
  };

  if (feedbacks.length === 0) {
    return (
      <div className="min-h-screen bg-bg text-fg p-4 md:p-8 flex flex-col items-center justify-center">
        <div className="card p-8 text-center max-w-md w-full flex flex-col items-center glass">
          <MessageSquare className="w-16 h-16 text-cyan-400 mb-6" />
          <h2 className="text-2xl font-bold mb-2">No responses yet</h2>
          <p className="text-muted-fg mb-8">
            Share the feedback link to get started and see analytics here.
          </p>
          <div className="bg-white p-4 rounded-xl mb-6">
            <QRCodeSVG value={`${origin}/feedback`} size={150} />
          </div>
          <button onClick={handleLogout} className="btn-secondary w-full flex items-center justify-center gap-2">
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-fg p-4 md:p-8 pb-20">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* 1. Header Bar */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass card p-4 md:p-6">
          <h1 className="text-2xl md:text-3xl font-bold gradient-text">Analytics Dashboard</h1>
          <div className="flex flex-wrap items-center gap-3">
            <button onClick={() => exportToCSV(feedbacks)} className="btn-secondary flex items-center gap-2 text-sm">
              <Download className="w-4 h-4" /> CSV
            </button>
            <button onClick={() => exportToExcel(feedbacks)} className="btn-secondary flex items-center gap-2 text-sm">
              <FileSpreadsheet className="w-4 h-4" /> Excel
            </button>
            <button onClick={handleLogout} className="btn-secondary flex items-center gap-2 text-sm text-red-500 hover:text-red-400 hover:border-red-500">
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </header>

        {/* 2. Stat Cards Row */}
        {analytics && (
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6"
          >
            <motion.div variants={itemVariants} className="card p-6 flex flex-col items-center justify-center text-center">
              <div className="p-3 bg-purple-500/20 rounded-full mb-4">
                <Users className="w-6 h-6 text-purple-400" />
              </div>
              <h3 className="text-muted-fg text-sm font-medium mb-1">Total Responses</h3>
              <p className="text-3xl font-bold text-fg">{analytics.totalResponses}</p>
            </motion.div>

            <motion.div variants={itemVariants} className="card p-6 flex flex-col items-center justify-center text-center">
              <div className="p-3 bg-amber-500/20 rounded-full mb-4">
                <Star className="w-6 h-6 text-amber-400" />
              </div>
              <h3 className="text-muted-fg text-sm font-medium mb-1">Average Rating</h3>
              <p className="text-3xl font-bold text-fg">{analytics.averageRating.toFixed(1)} / 5</p>
            </motion.div>

            <motion.div variants={itemVariants} className="card p-6 flex flex-col items-center justify-center text-center">
              <div className="p-3 bg-green-500/20 rounded-full mb-4">
                <ThumbsUp className="w-6 h-6 text-green-400" />
              </div>
              <h3 className="text-muted-fg text-sm font-medium mb-1">Recommendation %</h3>
              <p className="text-3xl font-bold text-fg">{analytics.recommendationPercent}%</p>
            </motion.div>

            <motion.div variants={itemVariants} className="card p-6 flex flex-col items-center justify-center text-center">
              <div className="p-3 bg-cyan-500/20 rounded-full mb-4">
                <TrendingUp className="w-6 h-6 text-cyan-400" />
              </div>
              <h3 className="text-muted-fg text-sm font-medium mb-1">Overall Satisfaction</h3>
              <p className="text-3xl font-bold text-fg">{analytics.overallSatisfaction}%</p>
            </motion.div>
          </motion.div>
        )}

        {/* 3. Charts Grid */}
        {analytics && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
            
            {/* Pie Chart */}
            <div className="card p-6 min-h-[400px] flex flex-col">
              <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <PieChart className="w-5 h-5 text-purple-400" /> Overall Ratings
              </h3>
              <div className="flex-1 w-full h-full min-h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.ratingDistribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      label={({ name, percent }: { name?: string; percent?: number }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                    >
                      {analytics.ratingDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill || CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Role Distribution Bar Chart */}
            <div className="card p-6 min-h-[400px] flex flex-col">
              <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-400" /> Role Distribution
              </h3>
              <div className="flex-1 w-full h-full min-h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.roleDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="role" stroke="var(--muted-fg)" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--muted-fg)" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--muted)' }} />
                    <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Favorite Topics Bar Chart */}
            <div className="card p-6 min-h-[400px] flex flex-col">
              <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-cyan-400" /> Favorite Topics
              </h3>
              <div className="flex-1 w-full h-full min-h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.topicFrequency} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                    <XAxis type="number" stroke="var(--muted-fg)" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                    <YAxis dataKey="topic" type="category" stroke="var(--muted-fg)" fontSize={12} tickLine={false} axisLine={false} width={100} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--muted)' }} />
                    <Bar dataKey="count" fill="#a855f7" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Responses by Date Line Chart */}
            <div className="card p-6 min-h-[400px] flex flex-col">
              <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-pink-400" /> Responses Over Time
              </h3>
              <div className="flex-1 w-full h-full min-h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.responsesByDate}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="date" stroke="var(--muted-fg)" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--muted-fg)" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Line type="monotone" dataKey="count" stroke="#d946ef" strokeWidth={3} dot={{ r: 4, fill: '#d946ef', strokeWidth: 0 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
            
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
          {/* 4. Suggestions Section */}
          <div className="card p-6 lg:col-span-2">
            <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-amber-400" /> Recent Suggestions
            </h3>
            {analytics?.suggestions && analytics.suggestions.length > 0 ? (
              <div className="flex flex-wrap gap-3">
                {analytics.suggestions.map((suggestion, idx) => (
                  <div key={idx} className="bg-card-bg/50 border border-border px-4 py-3 rounded-lg text-sm text-fg shadow-sm flex-1 min-w-[250px] max-w-full glass">
                    "{suggestion}"
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-fg italic text-center py-8">No suggestions yet.</p>
            )}
          </div>

          {/* 5. QR Code Section */}
          <div className="card p-6 flex flex-col items-center justify-center text-center">
            <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
              <QrCode className="w-5 h-5 text-cyan-400" /> Quick Access QR Code
            </h3>
            <p className="text-muted-fg text-sm mb-6">Scan to open the feedback form</p>
            <div className="bg-white p-4 rounded-xl shadow-lg inline-block">
              <QRCodeSVG value={`${origin}/feedback`} size={180} />
            </div>
            <div className="mt-6 text-sm text-muted-fg break-all font-mono bg-bg/50 p-2 rounded w-full">
              {`${origin}/feedback`}
            </div>
          </div>
        </div>

        {/* 6. Search & Filter Responses List */}
        <div className="card p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Search className="w-5 h-5 text-purple-400" /> Filter Responses
            </h3>
            <div className="relative max-w-sm w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-fg" />
              <input
                type="text"
                placeholder="Search by name, email, or role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input pl-10 w-full"
              />
            </div>
          </div>
          
          <div className="mb-4 text-sm text-muted-fg">
            Showing {filteredFeedbacks.length} {filteredFeedbacks.length === 1 ? 'response' : 'responses'}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead>
                <tr className="border-b border-border text-muted-fg">
                  <th className="py-3 px-4 font-medium">Name</th>
                  <th className="py-3 px-4 font-medium">Role</th>
                  <th className="py-3 px-4 font-medium">Rating</th>
                  <th className="py-3 px-4 font-medium">Recommend</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {filteredFeedbacks.length > 0 ? (
                  filteredFeedbacks.map((fb) => (
                    <tr key={fb.id} className="border-b border-border/50 hover:bg-card-bg/50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-fg">{fb.name || 'Anonymous'}</div>
                        {fb.email && <div className="text-xs text-muted-fg">{fb.email}</div>}
                      </td>
                      <td className="py-3 px-4">{fb.role}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                          <span>{fb.overallRating}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {fb.wouldRecommend ? (
                          <span className="inline-flex items-center gap-1 text-green-400 bg-green-400/10 px-2 py-0.5 rounded-full text-xs">
                            <ThumbsUp className="w-3 h-3" /> Yes
                          </span>
                        ) : (
                          <span className="text-muted-fg">No</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-muted-fg text-xs">
                        {new Date(fb.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-muted-fg">
                      No matching responses found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}

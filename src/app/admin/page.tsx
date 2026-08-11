"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  getFeedbacksAsync, isAdminAuthenticated, setAdminAuth,
  exportToCSV, exportToExcel, deleteFeedback, deleteFeedbacks,
  getWorkshopConfig, setWorkshopConfig, type WorkshopConfig
} from '@/lib/feedback-store';
import { isSupabaseConfigured } from '@/lib/supabase';
import { computeAnalytics, AnalyticsData } from '@/lib/analytics';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart3, Users, Star, ThumbsUp, Download, FileSpreadsheet,
  LogOut, QrCode, Search, MessageSquare, TrendingUp, Trash2,
  Filter, X, CheckSquare, Square, AlertTriangle, RefreshCw,
  Settings, Save, Pencil
} from 'lucide-react';
import {
  PieChart, Pie, Cell, BarChart, Bar, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { QRCodeSVG } from 'qrcode.react';
import { ROLE_OPTIONS } from '@/lib/constants';
import type { FeedbackEntry } from '@/lib/schema';

const CHART_COLORS = ['#7c3aed', '#06b6d4', '#3b82f6', '#10b981', '#f59e0b'];

// ─── Delete Confirmation Modal ────────────────────────────────────────────────
function DeleteModal({
  count,
  onConfirm,
  onCancel,
  isDeleting,
}: {
  count: number;
  onConfirm: () => void;
  onCancel: () => void;
  isDeleting: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="card glass p-6 max-w-sm w-full shadow-2xl"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-red-500/20 rounded-full">
            <AlertTriangle className="w-5 h-5 text-red-400" />
          </div>
          <h3 className="text-lg font-semibold text-fg">Confirm Delete</h3>
        </div>
        <p className="text-muted-fg mb-6 text-sm">
          Are you sure you want to delete{' '}
          <span className="text-fg font-medium">
            {count === 1 ? 'this response' : `${count} responses`}
          </span>
          ? This action cannot be undone.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            disabled={isDeleting}
            className="btn-secondary flex-1"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isDeleting}
            className="flex-1 px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white font-medium transition-colors flex items-center justify-center gap-2 text-sm disabled:opacity-50"
          >
            {isDeleting ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4" />
            )}
            {isDeleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Main Dashboard ────────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [feedbacks, setFeedbacks] = useState<FeedbackEntry[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [origin, setOrigin] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Workshop settings
  const [workshop, setWorkshop] = useState<WorkshopConfig>({ title: 'AI Pulse Workshop', date: '', venue: '' });
  const [editingWorkshop, setEditingWorkshop] = useState(false);
  const [workshopDraft, setWorkshopDraft] = useState<WorkshopConfig>({ title: '', date: '', venue: '' });
  const [workshopSaved, setWorkshopSaved] = useState(false);

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');

  // Selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Supabase connection status (baked in at build time)
  const supabaseOk = isSupabaseConfigured();

  const loadData = useCallback(() => {
    setIsLoading(true);
    getFeedbacksAsync().then((loaded) => {
      setFeedbacks(loaded);
      setAnalytics(computeAnalytics(loaded));
      setIsLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!isAdminAuthenticated()) {
      router.push('/master-login');
      return;
    }
    setIsAuthenticated(true);
    setOrigin(window.location.origin);
    // Load workshop config
    const cfg = getWorkshopConfig();
    setWorkshop(cfg);
    setWorkshopDraft(cfg);
    loadData();
  }, [router, loadData]);

  const handleLogout = () => {
    setAdminAuth(false);
    router.push('/master-login');
  };

  const handleSaveWorkshop = () => {
    setWorkshopConfig(workshopDraft);
    setWorkshop(workshopDraft);
    setEditingWorkshop(false);
    setWorkshopSaved(true);
    setTimeout(() => setWorkshopSaved(false), 2500);
  };

  // ─── Filtered results ────────────────────────────────────────────────────────
  const filteredFeedbacks = useMemo(() => {
    return feedbacks.filter((fb) => {
      // Text search
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matches =
          (fb.name && fb.name.toLowerCase().includes(q)) ||
          (fb.email && fb.email.toLowerCase().includes(q)) ||
          (fb.role && fb.role.toLowerCase().includes(q));
        if (!matches) return false;
      }
      // Role filter
      if (filterRole && fb.role !== filterRole) return false;
      // Date from
      if (filterDateFrom) {
        const fbDate = new Date(fb.submittedAt).setHours(0, 0, 0, 0);
        const fromDate = new Date(filterDateFrom).setHours(0, 0, 0, 0);
        if (fbDate < fromDate) return false;
      }
      // Date to
      if (filterDateTo) {
        const fbDate = new Date(fb.submittedAt).setHours(0, 0, 0, 0);
        const toDate = new Date(filterDateTo).setHours(23, 59, 59, 999);
        if (fbDate > toDate) return false;
      }
      return true;
    });
  }, [feedbacks, searchQuery, filterRole, filterDateFrom, filterDateTo]);

  const hasActiveFilters = searchQuery || filterRole || filterDateFrom || filterDateTo;

  const clearFilters = () => {
    setSearchQuery('');
    setFilterRole('');
    setFilterDateFrom('');
    setFilterDateTo('');
  };

  // ─── Selection logic ──────────────────────────────────────────────────────────
  const allSelected =
    filteredFeedbacks.length > 0 &&
    filteredFeedbacks.every((fb) => selectedIds.has(fb.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredFeedbacks.map((fb) => fb.id)));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  // ─── Delete handlers ──────────────────────────────────────────────────────────
  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    if (deleteTarget === 'bulk') {
      await deleteFeedbacks(Array.from(selectedIds));
      setSelectedIds(new Set());
    } else if (deleteTarget) {
      await deleteFeedback(deleteTarget);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(deleteTarget);
        return next;
      });
    }
    setDeleteTarget(null);
    setIsDeleting(false);
    loadData(); // refresh
  };

  const deleteCount =
    deleteTarget === 'bulk' ? selectedIds.size : deleteTarget ? 1 : 0;

  // ─── Chart tooltip style ─────────────────────────────────────────────────────
  const tooltipStyle = {
    backgroundColor: 'var(--card)',
    borderColor: 'var(--border)',
    color: 'var(--fg)',
    borderRadius: '0.5rem',
    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.08 } },
  };
  const itemVariants = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-bg text-fg p-4 md:p-8 pb-20">
      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteTarget && (
          <DeleteModal
            count={deleteCount}
            onConfirm={handleDeleteConfirm}
            onCancel={() => setDeleteTarget(null)}
            isDeleting={isDeleting}
          />
        )}
      </AnimatePresence>

      <div className="max-w-7xl mx-auto space-y-8">

        {/* ── Header ────────────────────────────────────────────────────────── */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass card p-4 md:p-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold gradient-text">Analytics Dashboard</h1>
            <div className="flex items-center gap-3 mt-1">
              <p className="text-muted-fg text-sm">{feedbacks.length} total response{feedbacks.length !== 1 ? 's' : ''}</p>
              {/* Supabase connection badge */}
              <span className={cn(
                "inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full border font-medium",
                supabaseOk
                  ? "bg-green-500/10 text-green-400 border-green-500/20"
                  : "bg-red-500/10 text-red-400 border-red-500/20"
              )}>
                <span className={cn("w-1.5 h-1.5 rounded-full", supabaseOk ? "bg-green-400" : "bg-red-400 animate-pulse")} />
                {supabaseOk ? 'Supabase connected' : 'Supabase not connected'}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={loadData}
              className="btn-secondary flex items-center gap-2 text-sm"
              title="Refresh data"
            >
              <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
            </button>
            <button onClick={() => exportToCSV(feedbacks)} className="btn-secondary flex items-center gap-2 text-sm">
              <Download className="w-4 h-4" /> CSV
            </button>
            <button onClick={() => exportToExcel(feedbacks)} className="btn-secondary flex items-center gap-2 text-sm">
              <FileSpreadsheet className="w-4 h-4" /> Excel
            </button>
            <button
              onClick={handleLogout}
              className="btn-secondary flex items-center gap-2 text-sm text-red-400 hover:text-red-300 hover:border-red-500"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </header>

        {/* ── Supabase not-connected warning ────────────────────────────── */}
        {!supabaseOk && (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Supabase not connected — data saved to local browser only</p>
              <p className="text-amber-400/80 text-xs mt-1">
                Add <code className="bg-black/30 px-1 rounded">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
                <code className="bg-black/30 px-1 rounded">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> in{' '}
                Netlify → Site Settings → Environment Variables, then trigger a new deploy.
              </p>
            </div>
          </div>
        )}

        <div className="card glass p-5 border border-purple-500/20">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <Settings className="w-4 h-4 text-purple-400" />
              </div>
              <div>
                <h2 className="font-semibold text-fg text-sm">Workshop Settings</h2>
                <p className="text-xs text-muted-fg">Update before each workshop</p>
              </div>
            </div>
            {!editingWorkshop && (
              <button
                onClick={() => { setWorkshopDraft(workshop); setEditingWorkshop(true); }}
                className="btn-secondary flex items-center gap-2 text-xs px-3 py-1.5"
              >
                <Pencil className="w-3.5 h-3.5" /> Edit
              </button>
            )}
          </div>

          <AnimatePresence mode="wait">
            {editingWorkshop ? (
              <motion.div
                key="edit"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3"
              >
                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-muted-fg mb-1">Workshop Title <span className="text-purple-400">*</span></label>
                  <input
                    type="text"
                    value={workshopDraft.title}
                    onChange={(e) => setWorkshopDraft(d => ({ ...d, title: e.target.value }))}
                    placeholder="e.g. Generative AI for Leaders"
                    className="input w-full text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-fg mb-1">Workshop Date</label>
                  <input
                    type="date"
                    value={workshopDraft.date}
                    onChange={(e) => setWorkshopDraft(d => ({ ...d, date: e.target.value }))}
                    className="input w-full text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-muted-fg mb-1">Venue / Location</label>
                  <input
                    type="text"
                    value={workshopDraft.venue}
                    onChange={(e) => setWorkshopDraft(d => ({ ...d, venue: e.target.value }))}
                    placeholder="e.g. Online / Pune Tech Park"
                    className="input w-full text-sm"
                  />
                </div>
                <div className="sm:col-span-3 flex gap-3 pt-1">
                  <button
                    onClick={handleSaveWorkshop}
                    disabled={!workshopDraft.title.trim()}
                    className="btn-primary flex items-center gap-2 text-sm px-4 py-2 disabled:opacity-40"
                  >
                    <Save className="w-4 h-4" /> Save Workshop
                  </button>
                  <button
                    onClick={() => setEditingWorkshop(false)}
                    className="btn-secondary text-sm px-4 py-2"
                  >
                    Cancel
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="view"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-4 flex flex-wrap gap-4 text-sm"
              >
                <div>
                  <span className="text-muted-fg text-xs">Title</span>
                  <p className="font-semibold text-fg mt-0.5">{workshop.title}</p>
                </div>
                {workshop.date && (
                  <div>
                    <span className="text-muted-fg text-xs">Date</span>
                    <p className="font-medium text-fg mt-0.5">
                      {new Date(workshop.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </p>
                  </div>
                )}
                {workshop.venue && (
                  <div>
                    <span className="text-muted-fg text-xs">Venue</span>
                    <p className="font-medium text-fg mt-0.5">{workshop.venue}</p>
                  </div>
                )}
                {workshopSaved && (
                  <motion.span
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="self-center text-xs text-green-400 bg-green-400/10 px-3 py-1 rounded-full border border-green-400/20"
                  >
                    ✓ Saved!
                  </motion.span>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {!isLoading && feedbacks.length === 0 && (
          <div className="card p-12 text-center flex flex-col items-center glass">
            <MessageSquare className="w-16 h-16 text-cyan-400 mb-6" />
            <h2 className="text-2xl font-bold mb-2">No responses yet</h2>
            <p className="text-muted-fg mb-8">Share the feedback link to get started.</p>
            <div className="bg-white p-4 rounded-xl mb-4">
              <QRCodeSVG value={`${origin}/feedback`} size={150} />
            </div>
          </div>
        )}

        {/* ── Stat Cards ────────────────────────────────────────────────────── */}
        {analytics && feedbacks.length > 0 && (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6"
          >
            {[
              { icon: <Users className="w-6 h-6 text-purple-400" />, bg: 'bg-purple-500/20', label: 'Total Responses', value: analytics.totalResponses },
              { icon: <Star className="w-6 h-6 text-amber-400" />, bg: 'bg-amber-500/20', label: 'Average Rating', value: `${analytics.averageRating.toFixed(1)} / 5` },
              { icon: <ThumbsUp className="w-6 h-6 text-green-400" />, bg: 'bg-green-500/20', label: 'Recommendation %', value: `${analytics.recommendationPercent}%` },
              { icon: <TrendingUp className="w-6 h-6 text-cyan-400" />, bg: 'bg-cyan-500/20', label: 'Overall Satisfaction', value: `${analytics.overallSatisfaction}%` },
            ].map((card) => (
              <motion.div key={card.label} variants={itemVariants} className="card p-6 flex flex-col items-center justify-center text-center">
                <div className={cn("p-3 rounded-full mb-4", card.bg)}>{card.icon}</div>
                <h3 className="text-muted-fg text-sm font-medium mb-1">{card.label}</h3>
                <p className="text-3xl font-bold text-fg">{card.value}</p>
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* ── Charts ────────────────────────────────────────────────────────── */}
        {analytics && feedbacks.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
            {/* Pie - Rating Distribution */}
            <div className="card p-6 min-h-[400px] flex flex-col">
              <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <PieChart className="w-5 h-5 text-purple-400" /> Overall Ratings
              </h3>
              <div className="flex-1 min-h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={analytics.ratingDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100}
                      label={({ name, percent }: { name?: string; percent?: number }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}>
                      {analytics.ratingDistribution.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Bar - Role Distribution */}
            <div className="card p-6 min-h-[400px] flex flex-col">
              <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-400" /> Role Distribution
              </h3>
              <div className="flex-1 min-h-[300px]">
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

            {/* Bar - Favorite Topics */}
            <div className="card p-6 min-h-[400px] flex flex-col">
              <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-cyan-400" /> Favorite Topics
              </h3>
              <div className="flex-1 min-h-[300px]">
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

            {/* Line - Responses Over Time */}
            <div className="card p-6 min-h-[400px] flex flex-col">
              <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-pink-400" /> Responses Over Time
              </h3>
              <div className="flex-1 min-h-[300px]">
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

        {/* ── Suggestions + QR ──────────────────────────────────────────────── */}
        {feedbacks.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
            <div className="card p-6 lg:col-span-2">
              <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-amber-400" /> Recent Suggestions
              </h3>
              {analytics?.suggestions && analytics.suggestions.length > 0 ? (
                <div className="flex flex-wrap gap-3">
                  {analytics.suggestions.map((suggestion, idx) => (
                    <div key={idx} className="bg-card-bg/50 border border-border px-4 py-3 rounded-lg text-sm text-fg shadow-sm flex-1 min-w-[250px] glass">
                      &ldquo;{suggestion}&rdquo;
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-fg italic text-center py-8">No suggestions yet.</p>
              )}
            </div>
            <div className="card p-6 flex flex-col items-center justify-center text-center">
              <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                <QrCode className="w-5 h-5 text-cyan-400" /> Quick Access
              </h3>
              <p className="text-muted-fg text-sm mb-6">Scan to open the feedback form</p>
              <div className="bg-white p-4 rounded-xl shadow-lg inline-block">
                <QRCodeSVG value={`${origin}/feedback`} size={160} />
              </div>
              <div className="mt-4 text-xs text-muted-fg break-all font-mono bg-bg/50 p-2 rounded w-full">
                {`${origin}/feedback`}
              </div>
            </div>
          </div>
        )}

        {/* ── Responses Table with Filter & Delete ─────────────────────────── */}
        <div className="card p-6">
          <div className="flex flex-col gap-4 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Filter className="w-5 h-5 text-purple-400" /> Responses
                <span className="text-sm font-normal text-muted-fg ml-1">
                  ({filteredFeedbacks.length} of {feedbacks.length})
                </span>
              </h3>
              {selectedIds.size > 0 && (
                <button
                  onClick={() => setDeleteTarget('bulk')}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 transition-colors text-sm font-medium"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Selected ({selectedIds.size})
                </button>
              )}
            </div>

            {/* Filter Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Text search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-fg" />
                <input
                  type="text"
                  placeholder="Search name, email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input pl-10 w-full text-sm"
                />
              </div>

              {/* Role filter */}
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                className="select text-sm"
              >
                <option value="">All Roles</option>
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>

              {/* Date from */}
              <div className="relative">
                <input
                  type="date"
                  value={filterDateFrom}
                  onChange={(e) => setFilterDateFrom(e.target.value)}
                  className="input text-sm w-full"
                  placeholder="From date"
                  title="From date"
                />
                {!filterDateFrom && (
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-fg text-sm pointer-events-none">
                    From date
                  </span>
                )}
              </div>

              {/* Date to */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="date"
                    value={filterDateTo}
                    onChange={(e) => setFilterDateTo(e.target.value)}
                    className="input text-sm w-full"
                    title="To date"
                  />
                  {!filterDateTo && (
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-fg text-sm pointer-events-none">
                      To date
                    </span>
                  )}
                </div>
                {hasActiveFilters && (
                  <button
                    onClick={clearFilters}
                    title="Clear all filters"
                    className="btn-secondary px-3 shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead>
                <tr className="border-b border-border text-muted-fg">
                  <th className="py-3 px-3 font-medium w-10">
                    <button
                      onClick={toggleSelectAll}
                      title={allSelected ? 'Deselect all' : 'Select all'}
                      className="text-muted-fg hover:text-fg transition-colors"
                    >
                      {allSelected ? (
                        <CheckSquare className="w-4 h-4 text-purple-400" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-4 font-medium">Name / Email</th>
                  <th className="py-3 px-4 font-medium">Role</th>
                  <th className="py-3 px-4 font-medium">Rating</th>
                  <th className="py-3 px-4 font-medium">Recommend</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium w-16">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredFeedbacks.length > 0 ? (
                  filteredFeedbacks.map((fb) => (
                    <tr
                      key={fb.id}
                      className={cn(
                        "border-b border-border/50 hover:bg-card-bg/40 transition-colors",
                        selectedIds.has(fb.id) && "bg-purple-500/5"
                      )}
                    >
                      <td className="py-3 px-3">
                        <button
                          onClick={() => toggleSelect(fb.id)}
                          className="text-muted-fg hover:text-fg transition-colors"
                        >
                          {selectedIds.has(fb.id) ? (
                            <CheckSquare className="w-4 h-4 text-purple-400" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-fg">{fb.name || 'Anonymous'}</div>
                        {fb.email && <div className="text-xs text-muted-fg">{fb.email}</div>}
                      </td>
                      <td className="py-3 px-4">
                        <span className="capitalize px-2 py-0.5 rounded-full text-xs bg-blue-500/10 text-blue-400 border border-blue-500/20">
                          {fb.role}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                          <span>{fb.overallRating}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={cn(
                          "text-xs px-2 py-0.5 rounded-full",
                          fb.wouldRecommend === 'definitely'
                            ? "bg-green-500/10 text-green-400 border border-green-500/20"
                            : fb.wouldRecommend === 'maybe'
                            ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                            : "bg-red-500/10 text-red-400 border border-red-500/20"
                        )}>
                          {fb.wouldRecommend === 'definitely' ? '✓ Definitely' : fb.wouldRecommend === 'maybe' ? '~ Maybe' : '✕ No'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-muted-fg text-xs">
                        {new Date(fb.submittedAt).toLocaleDateString('en-IN', {
                          day: 'numeric', month: 'short', year: 'numeric'
                        })}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => setDeleteTarget(fb.id)}
                          title="Delete this response"
                          className="p-1.5 rounded-lg text-muted-fg hover:text-red-400 hover:bg-red-500/10 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-muted-fg">
                      {hasActiveFilters ? (
                        <div className="flex flex-col items-center gap-2">
                          <Filter className="w-8 h-8 opacity-30" />
                          <p>No responses match your filters.</p>
                          <button onClick={clearFilters} className="text-purple-400 hover:underline text-sm">
                            Clear filters
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2">
                          <MessageSquare className="w-8 h-8 opacity-30" />
                          <p>No responses yet.</p>
                        </div>
                      )}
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

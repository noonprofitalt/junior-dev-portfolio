'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { LogOut, Settings, Download, RefreshCw, AlertCircle, LayoutDashboard, Users, BarChart2, Search, Menu, X, ArrowLeft, MessageSquare, Plus, Upload, ClipboardList } from 'lucide-react';
import type { LeadSubmission } from '@/lib/supabase';
import { supabase } from '@/lib/supabase';
import { useAdminDashboard } from '@/hooks/useAdminDashboard';
import { LeadService, TemplateService } from '@/services/api';
import { useToast } from '@/components/ui/Toast';
import { exportLeadsToCSV } from '@/utils/exportUtils';
import { generateBulkCandidateReport } from '@/utils/reportUtils';
import { CandidateMetricsBar } from '@/components/dashboard/CandidateMetricsBar';
import { LeadTable } from '@/components/dashboard/LeadTable';
import { StatusFilter } from '@/components/dashboard/StatusFilter';
import { DashboardOverview } from '@/components/dashboard/DashboardOverview';
import { AdvancedAnalytics } from '@/components/dashboard/AdvancedAnalytics';
import { CommandPalette } from '@/components/dashboard/CommandPalette';
import { NotificationCenter } from '@/components/dashboard/NotificationCenter';
import { useNotifications } from '@/hooks/useNotifications';
import { SettingsPage } from './SettingsPage';

import { clearAdminSession, type UserRole, PERMISSIONS } from '@/utils/permissions';
import { computeCandidateMetrics, isPracticeRecord, isLeadCompleted, isLeadClientReady } from '@/lib/metrics';

// Modals
import { TemplateManagerModal } from '@/components/dashboard/modals/TemplateManagerModal';
import { BulkWhatsAppModal } from '@/components/dashboard/modals/BulkWhatsAppModal';
import { BulkStatusModal } from '@/components/dashboard/modals/BulkStatusModal';
import { LeadDetailPane } from '@/components/dashboard/LeadDetailPane';
import { QuickGenerateModal } from '@/components/dashboard/QuickGenerateModal';
import { BulkImportModal } from '@/components/dashboard/BulkImportModal';
import { TestsHubView } from '@/components/dashboard/TestsHubView';

export default function AdminDashboard({ 
  userEmail,
  userRole = 'Admin',
  userName
}: { 
  userEmail: string;
  userRole?: UserRole;
  userName?: string;
}) {
  const isAdmin = userRole === 'Admin';
  const isStaff = userRole === 'Staff';
  const displayName = userName || (isAdmin ? 'Anu Madam' : 'Staff Officer');
  const roleLabel = isAdmin ? 'Executive Admin' : 'Staff Member';
  const userInitial = isAdmin ? 'AM' : displayName.charAt(0).toUpperCase();

  const { leads, setLeads, templates, loading, refreshLeads, refreshTemplates, error } = useAdminDashboard();
  const { showToast } = useToast();
  
  // Selection & UI State
  const [selectedLeadIds, setSelectedLeadIds] = useState<Set<string | number>>(new Set());
  const [viewedLeadState, setViewedLead] = useState<LeadSubmission | null>(null);
  const [referenceNow] = useState<number>(() => Date.now());
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [isBulkWAModalOpen, setIsBulkWAModalOpen] = useState(false);
  const [isBulkStatusModalOpen, setIsBulkStatusModalOpen] = useState(false);
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [generateInitialTrack, setGenerateInitialTrack] = useState<string>('DULSCO_L2');
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications(leads);

  // Derive synced viewedLead without synchronous setState in useEffect
  const viewedLead = useMemo(() => {
    if (!viewedLeadState) return null;
    const fresh = leads.find(
      (l) =>
        String(l.id) === String(viewedLeadState.id) ||
        (viewedLeadState.token && l.token === viewedLeadState.token)
    );
    return fresh || viewedLeadState;
  }, [leads, viewedLeadState]);

  // Keyboard shortcut for Command Palette
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsCommandPaletteOpen((open) => !open);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  // Assessment metrics for Candidate Registry top cards (unified with Dashboard & Analytics, excluding practice checks)
  const metrics = useMemo(
    () => computeCandidateMetrics(leads, { excludePractice: true }),
    [leads]
  );

  const candidateMetrics = useMemo(
    () => ({
      total: metrics.total,
      completed: metrics.completed,
      clientReady: metrics.clientReady,
      pending: metrics.waiting,
      overdue: metrics.overdue,
    }),
    [metrics]
  );

  // Filter leads by assessment status (Practice tab isolates staff desk/QA runs; All shows real applicants)
  const filteredLeads = useMemo(() => {
    if (statusFilter === 'Practice') {
      return leads.filter(isPracticeRecord);
    }
    let result = leads.filter((l) => !isPracticeRecord(l));
    const oneDayAgo = referenceNow - 24 * 60 * 60 * 1000;
    if (statusFilter === 'Pending') {
      result = result.filter(
        (l) =>
          (l.status === 'Pending' ||
            l.status === 'New' ||
            (!l.cefrLevel && l.scorePercentage === undefined)) &&
          l.status !== 'Retest' &&
          l.status !== 'Rejected' &&
          l.status !== 'In Progress' &&
          l.status !== 'IN_PROGRESS'
      );
    } else if (statusFilter === 'InProgress') {
      result = result.filter((l) => l.status === 'In Progress' || l.status === 'IN_PROGRESS');
    } else if (statusFilter === 'Completed') {
      result = result.filter(isLeadCompleted);
    } else if (statusFilter === 'ClientReady') {
      result = result.filter(isLeadClientReady);
    } else if (statusFilter === 'Flagged') {
      result = result.filter((l) => l.status === 'Flagged' || (l.tabSwitchCount && l.tabSwitchCount > 0));
    } else if (statusFilter === 'Overdue') {
      result = result.filter(
        (l) =>
          (l.status === 'Pending' || l.status === 'New') &&
          new Date(l.created_at).getTime() < oneDayAgo
      );
    } else if (statusFilter === 'Retest') {
      result = result.filter(
        (l) =>
          l.status === 'Retest' ||
          l.status === 'RETEST' ||
          l.status === 'Requires Retest' ||
          l.status === 'Rejected' ||
          l.status === 'REJECTED'
      );
    }
    return result;
  }, [leads, statusFilter]);

  // Status counts for filter tabs
  const statusCounts = useMemo(
    () => ({
      All: metrics.total,
      Pending: metrics.pendingOnly,
      InProgress: metrics.inProgressOnly,
      Completed: metrics.completed,
      ClientReady: metrics.clientReady,
      Flagged: metrics.flagged,
      Overdue: metrics.overdue,
      Retest: metrics.retest,
      Practice: metrics.practiceCount,
    }),
    [metrics]
  );

  const selectedLeads = leads.filter(l => selectedLeadIds.has(l.id));

  const replacePlaceholders = (message: string, lead: LeadSubmission) => {
    const fName = lead.first_name || 'Candidate';
    const lName = lead.last_name || '';
    const fullName = `${fName} ${lName}`.trim();
    const jobCat = lead.job_category || 'General Application';
    const st = lead.status || 'New';
    const location = lead.city || lead.district || 'Sri Lanka';
    const targetCountry = lead.target_country || (lead.preferred_countries && lead.preferred_countries.length > 0 ? lead.preferred_countries.join(', ') : 'Europe / Middle East');
    const interviewDateStr = lead.interview_date ? new Date(lead.interview_date).toLocaleDateString('en-GB') : '';

    return message
      .replace(/{first_name}/g, fName)
      .replace(/{full_name}/g, fullName)
      .replace(/{last_name}/g, lName)
      .replace(/{job_category}/g, jobCat)
      .replace(/{role}/g, jobCat)
      .replace(/{trade}/g, jobCat)
      .replace(/{ref}/g, `Ref: #${lead.id}`)
      .replace(/{ref_id}/g, `#${lead.id}`)
      .replace(/{ref_number}/g, `#${lead.id}`)
      .replace(/{id}/g, String(lead.id))
      .replace(/{target_country}/g, targetCountry)
      .replace(/{preferred_countries}/g, targetCountry)
      .replace(/{interview_date}/g, interviewDateStr)
      .replace(/{status}/g, st)
      .replace(/{city}/g, location)
      .replace(/{phone}/g, lead.phone || '')
      .replace(/{whatsapp}/g, lead.whatsapp || lead.phone || '')
      .replace(/{name}/g, fName);
  };

  // Handlers
  const handleUpdateStatus = async (id: string | number, status: string) => {
    try {
      setLeads((prev) =>
        prev.map((l) =>
          String(l.id) === String(id) || (l.token && String(l.token) === String(id))
            ? { ...l, status }
            : l
        )
      );
      if (viewedLead && (String(viewedLead.id) === String(id) || (viewedLead.token && String(viewedLead.token) === String(id)))) {
        setViewedLead({ ...viewedLead, status });
      }
      await LeadService.updateStatus(id, status);
      showToast(`Status updated to "${status}"`, 'success');
      refreshLeads();
    } catch {
      showToast('Failed to update status', 'error');
    }
  };

  const handleBulkStatusUpdate = async (status: string) => {
    try {
      const selectedArr = Array.from(selectedLeadIds);
      setLeads((prev) =>
        prev.map((l) => (selectedLeadIds.has(l.id) ? { ...l, status } : l))
      );
      if (viewedLead && selectedLeadIds.has(viewedLead.id)) {
        setViewedLead({ ...viewedLead, status });
      }
      await LeadService.updateBulkStatus(selectedArr, status);
      showToast(`${selectedLeadIds.size} leads updated to "${status}"`, 'success');
      setSelectedLeadIds(new Set());
      setIsBulkStatusModalOpen(false);
      refreshLeads();
    } catch {
      showToast('Failed to update statuses', 'error');
    }
  };

  const handleDeleteLead = async (lead: LeadSubmission) => {
    if (window.confirm(`Delete application for ${lead.first_name} ${lead.last_name}? This cannot be undone.`)) {
      try {
        await LeadService.deleteLead(lead.id);
        showToast(`Deleted ${lead.first_name} ${lead.last_name}`, 'info');
        if (viewedLead && String(viewedLead.id) === String(lead.id)) setViewedLead(null);
        refreshLeads();
      } catch {
        showToast('Failed to delete lead', 'error');
      }
    }
  };

  const handleBulkDelete = async () => {
    if (window.confirm(`Delete ${selectedLeadIds.size} selected leads? This cannot be undone.`)) {
      try {
        await LeadService.deleteBulkLeads(Array.from(selectedLeadIds));
        showToast(`Deleted ${selectedLeadIds.size} leads`, 'info');
        if (viewedLead && selectedLeadIds.has(viewedLead.id)) setViewedLead(null);
        setSelectedLeadIds(new Set());
        refreshLeads();
      } catch {
        showToast('Failed to delete leads', 'error');
      }
    }
  };

  const handleBulkWA = async (templateId: string | number) => {
    const template = templates.find(t => String(t.id) === String(templateId));
    if (!template) return;

    const selectedLeadsList = leads.filter(l => selectedLeadIds.has(l.id));
    
    for (const lead of selectedLeadsList) {
      await LeadService.trackView(lead.id, {
        last_contacted_at: new Date().toISOString(),
        last_message_sent: replacePlaceholders(template.message, lead)
      });
    }
    
    const firstLead = selectedLeadsList[0];
    setSelectedLeadIds(new Set());
    setIsBulkWAModalOpen(false);
    refreshLeads();
    showToast(`Prepared WhatsApp messages for ${selectedLeadsList.length} leads`, 'success');
    
    if (firstLead?.whatsapp) {
      const personalizedMessage = replacePlaceholders(template.message, firstLead);
      const url = `https://wa.me/${firstLead.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(personalizedMessage)}`;
      window.open(url, '_blank');
    }
  };

  const handleToggleSelection = (id: string | number) => {
    setSelectedLeadIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleAllLeads = (currentLeads: LeadSubmission[]) => {
    const allSelected = currentLeads.every(l => selectedLeadIds.has(l.id));
    setSelectedLeadIds(prev => {
      const next = new Set(prev);
      currentLeads.forEach(l => {
        if (allSelected) next.delete(l.id);
        else next.add(l.id);
      });
      return next;
    });
  };

  const handleExportCSV = () => {
    const toExport = selectedLeadIds.size > 0 ? selectedLeads : filteredLeads;
    exportLeadsToCSV(toExport);
    showToast(`Exported ${toExport.length} leads to CSV`, 'success');
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshLeads();
    setIsRefreshing(false);
    showToast('Data synchronized from Supabase', 'info');
  };

  // Pure RBAC tab navigation guard - staff cannot navigate to restricted sections
  const restrictedForStaff = useMemo(() => ['settings'], []);
  const effectiveTab = isStaff && restrictedForStaff.includes(activeTab) ? 'dashboard' : activeTab;

  const handleSelectTab = useCallback((tab: string) => {
    if (isStaff && restrictedForStaff.includes(tab)) {
      showToast('This section is restricted to Administrator (Anu Madam)', 'error');
      return;
    }
    setActiveTab(tab);
  }, [isStaff, restrictedForStaff, showToast]);

  const handleSignOut = async () => {
    clearAdminSession();
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // non-fatal
    }
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('Sign out error:', err);
    }
    window.location.href = '/admin';
  };

  const NAV_ITEMS = useMemo(() => {
    const items = [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'tests', label: 'Tests', icon: ClipboardList },
      { id: 'candidates', label: 'Candidates', icon: Users, count: metrics.total },
      { id: 'analytics', label: 'Analytics', icon: BarChart2 },
    ];
    if (isAdmin) {
      items.push({ id: 'settings', label: 'Settings', icon: Settings });
    }
    return items;
  }, [metrics.total, isAdmin]);

  return (
    <div className="flex h-screen bg-[#f7f7f7] font-sans overflow-hidden text-[#4b4b4b] selection:bg-[#d7ffb8] selection:text-[#58a700]">
      {/* Sidebar */}
      <aside className="hidden md:flex w-60 bg-white border-r border-slate-200 flex-col shrink-0 text-slate-800 select-none relative z-30">
        {/* Logo & Agency Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200 bg-white shrink-0">
          <img
            src="/logo.png"
            alt="Suhara Foreign Employment Agency - License L.L. 2185"
            className="h-10 w-auto max-w-[145px] object-contain shrink-0"
          />
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 border border-slate-200/80">
            Portal
          </span>
        </div>

        {/* Quick Action Trigger Buttons */}
        <div className="p-3 border-b border-slate-200 space-y-2">
          <button
            onClick={() => { setGenerateInitialTrack('DULSCO_L2'); setIsGenerateOpen(true); }}
            className="duo-btn duo-btn-green w-full h-8.5 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Send Test Link</span>
          </button>

          <button
            onClick={() => setIsBulkImportOpen(true)}
            className="duo-btn duo-btn-outline w-full h-7.5 text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-slate-500" />
            <span>Upload Candidates (CSV)</span>
          </button>
        </div>
        
        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-2.5 hide-scrollbar space-y-1">
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              onClick={() => handleSelectTab(item.id)}
              className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs transition-all cursor-pointer outline-none focus:outline-none ${
                effectiveTab === item.id
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/90 font-bold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-medium border border-transparent'
              }`}
            >
              <item.icon className={`w-4 h-4 shrink-0 ${effectiveTab === item.id ? 'text-emerald-600' : 'text-slate-400'}`} />
              <span className="whitespace-nowrap flex-1 text-left">{item.label}</span>
              {item.count !== undefined && item.count > 0 && (
                <span className={`ml-auto text-[10px] font-semibold rounded-full px-2 py-0.5 min-w-[18px] text-center ${
                  effectiveTab === item.id ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'
                }`}>
                  {item.count}
                </span>
              )}
            </button>
          ))}
        </nav>
        
        {/* User Profile Footer */}
        <div className="p-2.5 border-t border-slate-200 shrink-0 bg-slate-50/70">
          <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white border border-slate-200/80 shadow-xs">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-7 h-7 rounded-lg bg-slate-800 text-white flex items-center justify-center text-[11px] font-semibold shrink-0">
                {userInitial}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-800 truncate">
                  {displayName}
                </div>
                <div className="text-[10px] text-slate-500 truncate flex items-center gap-1.5 font-medium">
                  <span className="relative flex h-1.5 w-1.5 shrink-0">
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                  </span>
                  <span>{roleLabel}</span>
                </div>
              </div>
            </div>
            <button 
              onClick={handleSignOut}
              className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer shrink-0"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile sidebar overlay with Anu Madam bottom card */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div 
            className="fixed inset-0 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200" 
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          
          <aside className="relative w-68 max-w-[85vw] bg-white h-full flex flex-col z-10 animate-in slide-in-from-left duration-200 shadow-2xl border-r border-[#e5e5e5]">
            <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200 shrink-0">
              <img
                src="/logo.png"
                alt="Suhara Foreign Employment Agency - License L.L. 2185"
                className="h-10 w-auto max-w-[145px] object-contain shrink-0"
              />
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 border border-slate-200/80">
                  Portal
                </span>
                <button 
                  onClick={() => setMobileMenuOpen(false)} 
                  className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition"
                  aria-label="Close menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick Action Trigger Buttons */}
            <div className="p-3 border-b border-slate-200 space-y-2">
              <button
                onClick={() => { setGenerateInitialTrack('DULSCO_L2'); setIsGenerateOpen(true); setMobileMenuOpen(false); }}
                className="duo-btn duo-btn-green w-full h-8.5 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Send Test Link</span>
              </button>

              <button
                onClick={() => { setIsBulkImportOpen(true); setMobileMenuOpen(false); }}
                className="duo-btn duo-btn-outline w-full h-7.5 text-[11px] font-semibold flex items-center justify-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5 text-slate-500" />
                <span>Upload Candidates (CSV)</span>
              </button>
            </div>
            
            <nav className="flex-1 overflow-y-auto py-3 px-2.5 hide-scrollbar space-y-1">
              {NAV_ITEMS.map(item => (
                <button
                  key={item.id}
                  onClick={() => { handleSelectTab(item.id); setMobileMenuOpen(false); }}
                  className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs transition-all outline-none focus:outline-none ${
                    effectiveTab === item.id 
                      ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-200/90 shadow-2xs' 
                      : 'text-slate-600 hover:bg-slate-50 font-medium border border-transparent'
                  }`}
                >
                  <item.icon className={`w-4 h-4 shrink-0 ${effectiveTab === item.id ? 'text-emerald-600' : 'text-slate-400'}`} />
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.count !== undefined && item.count > 0 && (
                    <span className={`text-[10px] font-semibold rounded-full px-2 py-0.5 min-w-[18px] text-center ${
                      effectiveTab === item.id ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {item.count}
                    </span>
                  )}
                </button>
              ))}
            </nav>

            {/* Mobile Footer */}
            <div className="p-2.5 border-t border-slate-200 shrink-0 bg-slate-50/70">
              <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white border border-slate-200/80 shadow-xs">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="w-7 h-7 rounded-lg bg-slate-800 text-white flex items-center justify-center text-[11px] font-semibold shrink-0">
                    {userInitial}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-800 truncate">
                      {displayName}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate flex items-center gap-1.5 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                      <span>{roleLabel}</span>
                    </div>
                  </div>
                </div>
                <button 
                  onClick={handleSignOut}
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer shrink-0"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Container */}
      <div className="flex-1 flex flex-col h-screen min-w-0">
        {/* Topbar */}
        <header className="h-14 bg-white border-b-2 border-[#e5e5e5] px-4 md:px-6 flex items-center justify-between shrink-0 relative z-40">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileMenuOpen(true)} className="md:hidden text-[#777777] hover:text-[#4b4b4b] transition p-2 rounded-lg hover:bg-[#f7f7f7]">
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-black text-[#4b4b4b] hidden md:block capitalize tracking-tight">
              {effectiveTab}
            </div>
          </div>
          
          {/* Search trigger */}
          <div className="flex-1 max-w-sm mx-4 hidden sm:block">
            <button 
              onClick={() => setIsCommandPaletteOpen(true)}
              className="w-full flex items-center bg-[#f7f7f7] border-2 border-[#e5e5e5] rounded-xl h-8.5 pl-3 pr-2.5 text-xs text-[#afafaf] hover:border-[#d4d4d8] hover:bg-white transition-all cursor-pointer font-bold"
            >
              <Search className="w-3.5 h-3.5 mr-2 text-[#afafaf]" />
              <span className="flex-1 text-left text-xs text-[#777777] font-bold">Search candidates...</span>
              <kbd className="text-[10px] text-[#777777] bg-white border border-[#e5e5e5] rounded-md px-1.5 py-0.5 font-mono font-bold">⌘K</kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button 
              onClick={handleRefresh} 
              className={`w-8.5 h-8.5 flex items-center justify-center text-[#777777] hover:text-[#4b4b4b] rounded-xl hover:bg-[#f7f7f7] border-2 border-[#e5e5e5] transition cursor-pointer ${isRefreshing ? 'animate-spin' : ''}`} 
              title="Sync Database"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            
            <div className="relative">
              <NotificationCenter
                notifications={notifications}
                unreadCount={unreadCount}
                isOpen={isNotificationsOpen}
                setIsOpen={setIsNotificationsOpen}
                onMarkRead={markAsRead}
                onMarkAllRead={markAllAsRead}
                onNavigateAction={(action) => {
                  handleSelectTab(action.tab);
                  if (action.id && action.tab === 'candidates') {
                    const l = leads.find(lead => String(lead.id) === String(action.id));
                    if (l) setViewedLead(l);
                  }
                }}
              />
            </div>
          </div>
        </header>

        {/* Scrollable Main Area */}
        <main className="flex-1 flex flex-col min-h-0 p-3 sm:p-4 md:p-5 overflow-y-auto">
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3.5 py-2.5 rounded-xl flex items-center gap-2 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
              <p>{error}</p>
            </div>
          )}

          {effectiveTab === 'dashboard' && (
            <DashboardOverview 
              leads={leads} 
              loading={loading}
              onSelectCandidate={(l) => { setViewedLead(l); setActiveTab('candidates'); }}
              onNavigateToRegistry={() => setActiveTab('candidates')}
              onOpenGenerate={() => { setGenerateInitialTrack('DULSCO_L2'); setIsGenerateOpen(true); }}
              onBrowseTests={() => handleSelectTab('tests')}
            />
          )}

          {effectiveTab === 'tests' && (
            <TestsHubView
              staffName={displayName}
              onOpenGenerateForTrack={(t) => { setGenerateInitialTrack(t); setIsGenerateOpen(true); }}
              onCandidateCreated={() => {
                refreshLeads();
              }}
            />
          )}

          {effectiveTab === 'candidates' && (
            <>
              {/* Minimal Style Bar: Candidates */}
              <div className="duo-card px-4 sm:px-5 py-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3 shrink-0">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="text-sm font-bold tracking-tight text-slate-800">
                      Candidate English Tests &amp; Registry
                    </h1>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                      License L.L. 2185
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate">
                    Track test scores, listen to voice recordings, and review candidates for European jobs.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setIsGenerateOpen(true)}
                    className="duo-btn duo-btn-green h-8 px-3.5 text-xs flex items-center gap-1.5"
                    title="Send candidate test link"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Send Test Link</span>
                  </button>
                  <button
                    onClick={() => setIsBulkImportOpen(true)}
                    className="duo-btn duo-btn-outline h-8 px-3 text-xs flex items-center gap-1.5"
                    title="Upload candidates from CSV"
                  >
                    <Upload className="w-3.5 h-3.5 text-blue-600" />
                    <span>Upload CSV</span>
                  </button>
                </div>
              </div>

              <div className="flex-none mb-3">
                <CandidateMetricsBar metrics={candidateMetrics} loading={loading} />
                
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2 mt-2.5">
                  <StatusFilter 
                    activeFilter={statusFilter}
                    onFilterChange={setStatusFilter}
                    counts={statusCounts}
                  />
                  
                  <div className="flex items-center gap-1.5 flex-wrap xl:justify-end">
                    <button 
                      onClick={() => setIsTemplateModalOpen(true)}
                      className="duo-btn duo-btn-outline h-8 px-2.5 text-xs flex items-center gap-1.5"
                      title="Manage WhatsApp Message Templates"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                      <span>WhatsApp Templates</span>
                    </button>
                    {PERMISSIONS.canExportCandidatesCSV(userRole) && (
                      <button 
                        onClick={handleExportCSV}
                        className="duo-btn duo-btn-outline h-8 px-2.5 text-xs flex items-center gap-1.5"
                        title="Export candidates to CSV spreadsheet"
                      >
                        <Download className="w-3.5 h-3.5 text-slate-500" />
                        <span>Export CSV</span>
                      </button>
                    )}
                    {PERMISSIONS.canExportBulkPDF(userRole) && (
                      <button 
                        onClick={() => { generateBulkCandidateReport(filteredLeads); showToast('PDF Report generated', 'success'); }}
                        className="duo-btn duo-btn-outline h-8 px-2.5 text-xs flex items-center gap-1.5"
                        title="Export bulk candidate roster report"
                      >
                        <Download className="w-3.5 h-3.5 text-slate-500" />
                        <span>Export PDF</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="flex-1 duo-card p-0 flex min-h-[460px] overflow-hidden bg-white">
                <div className={`flex-1 flex flex-col h-full min-h-0 min-w-0 ${viewedLead ? 'hidden lg:flex border-r border-slate-200' : 'flex'}`}>
                  <LeadTable 
                    leads={filteredLeads} 
                    loading={loading}
                    userRole={userRole}
                    selectedIds={selectedLeadIds}
                    activeLeadId={viewedLead?.id}
                    onToggleSelection={handleToggleSelection}
                    onToggleAll={handleToggleAllLeads}
                    onBulkWhatsApp={() => setIsBulkWAModalOpen(true)}
                    onBulkStatus={() => setIsBulkStatusModalOpen(true)}
                    onBulkDelete={PERMISSIONS.canBulkDeleteCandidates(userRole) ? handleBulkDelete : undefined}
                    onClearSelection={() => setSelectedLeadIds(new Set())}
                    onView={(lead) => setViewedLead(lead)}
                    onDelete={PERMISSIONS.canDeleteCandidate(userRole) ? handleDeleteLead : undefined}
                    onUpdateStatus={handleUpdateStatus}
                    isCompact={!!viewedLead}
                  />
                </div>

                {/* Desktop Side Pane */}
                {viewedLead && (
                  <div className="hidden lg:flex flex-1 lg:max-w-xl h-full min-h-0 flex-col min-w-0">
                    <LeadDetailPane 
                      lead={viewedLead}
                      templates={templates}
                      onUpdateStatus={handleUpdateStatus}
                      onRetestCreated={refreshLeads}
                      onLeadUpdated={(updated) => {
                        setViewedLead(updated);
                        setLeads((prev) =>
                          prev.map((l) =>
                            String(l.id) === String(updated.id) ||
                            (l.token && String(l.token) === String(updated.token))
                              ? { ...l, ...updated }
                              : l
                          )
                        );
                        refreshLeads();
                      }}
                      onClose={() => setViewedLead(null)}
                      onSendMessage={async (lead: LeadSubmission, tid: string | number) => {
                        const t = templates.find(tem => String(tem.id) === String(tid));
                        if (t) {
                          const personalizedMessage = replacePlaceholders(t.message, lead);
                          await LeadService.trackView(lead.id, {
                            last_contacted_at: new Date().toISOString(),
                            last_message_sent: personalizedMessage
                          });
                          const url = `https://wa.me/${lead.whatsapp?.replace(/\D/g, '')}?text=${encodeURIComponent(personalizedMessage)}`;
                          window.open(url, '_blank');
                          showToast(`WhatsApp sent to ${lead.first_name}`, 'success');
                          refreshLeads();
                        }
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Mobile Full-Screen Candidate View & Edit Overlay */}
              {viewedLead && (
                <div className="fixed inset-0 z-50 lg:hidden bg-white flex flex-col animate-in slide-in-from-right duration-200">
                  <div className="h-13 bg-[#0c2044] text-white px-4 flex items-center justify-between shrink-0 shadow-md">
                    <button 
                      onClick={() => setViewedLead(null)}
                      className="flex items-center gap-2 text-xs font-semibold text-sky-200 hover:text-white transition-colors cursor-pointer py-2"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back to Candidates</span>
                    </button>
                    <button 
                      onClick={() => setViewedLead(null)}
                      className="w-8 h-8 flex items-center justify-center text-slate-300 hover:text-white rounded-lg hover:bg-[#163360]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex-1 min-h-0 overflow-y-auto">
                    <LeadDetailPane 
                      lead={viewedLead}
                      templates={templates}
                      onUpdateStatus={handleUpdateStatus}
                      onRetestCreated={refreshLeads}
                      onLeadUpdated={(updated) => {
                        setViewedLead(updated);
                        setLeads((prev) =>
                          prev.map((l) =>
                            String(l.id) === String(updated.id) ||
                            (l.token && String(l.token) === String(updated.token))
                              ? { ...l, ...updated }
                              : l
                          )
                        );
                        refreshLeads();
                      }}
                      onClose={() => setViewedLead(null)}
                      onSendMessage={async (lead: LeadSubmission, tid: string | number) => {
                        const t = templates.find(tem => String(tem.id) === String(tid));
                        if (t) {
                          const personalizedMessage = replacePlaceholders(t.message, lead);
                          await LeadService.trackView(lead.id, {
                            last_contacted_at: new Date().toISOString(),
                            last_message_sent: personalizedMessage
                          });
                          const url = `https://wa.me/${lead.whatsapp?.replace(/\D/g, '')}?text=${encodeURIComponent(personalizedMessage)}`;
                          window.open(url, '_blank');
                          showToast(`WhatsApp sent to ${lead.first_name}`, 'success');
                          refreshLeads();
                        }
                      }}
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {effectiveTab === 'analytics' && (
            <AdvancedAnalytics leads={leads} />
          )}

          {effectiveTab === 'settings' && isAdmin && (
            <SettingsPage 
              userEmail={userEmail}
              userRole={userRole}
              onOpenTemplates={() => setIsTemplateModalOpen(true)}
              onRefreshData={refreshLeads}
            />
          )}
        </main>

      <TemplateManagerModal 
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        templates={templates}
        onSave={async (t) => { 
          await TemplateService.saveTemplate(t); 
          showToast(t.id ? 'Template updated' : 'Template created', 'success');
          refreshTemplates(); 
        }}
        onDelete={async (id) => { 
          await TemplateService.deleteTemplate(id); 
          showToast('Template removed', 'info');
          refreshTemplates(); 
        }}
      />

      <BulkWhatsAppModal 
        isOpen={isBulkWAModalOpen}
        onClose={() => setIsBulkWAModalOpen(false)}
        selectedLeads={selectedLeads}
        templates={templates}
        onSend={handleBulkWA}
        onManageTemplates={() => { setIsBulkWAModalOpen(false); setIsTemplateModalOpen(true); }}
        onRefreshLeads={refreshLeads}
      />

      <BulkStatusModal 
        isOpen={isBulkStatusModalOpen}
        onClose={() => setIsBulkStatusModalOpen(false)}
        selectedLeads={selectedLeads}
        onUpdate={handleBulkStatusUpdate}
      />

      <QuickGenerateModal
        isOpen={isGenerateOpen}
        initialTrack={generateInitialTrack}
        onClose={() => setIsGenerateOpen(false)}
        onCandidateCreated={() => {
          refreshLeads();
          showToast('Candidate test link created successfully', 'success');
        }}
        branches={['Kurunegala Head Office']}
      />

      <BulkImportModal
        isOpen={isBulkImportOpen}
        onClose={() => setIsBulkImportOpen(false)}
        onBulkImportSuccess={() => {
          refreshLeads();
          showToast('Candidates imported from CSV successfully', 'success');
        }}
      />

      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        leads={leads}
        userRole={userRole}
        onNavigate={(tab) => {
          handleSelectTab(tab);
        }}
        onViewLead={(l) => {
          if (statusFilter !== 'All' && (l.status || 'New') !== statusFilter) {
            setStatusFilter('All');
          }
          handleSelectTab('candidates');
          setViewedLead(l);
        }}
      />
      </div>
    </div>
  );
}

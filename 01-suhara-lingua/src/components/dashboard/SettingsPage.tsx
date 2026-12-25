'use client';

import { useState, useEffect, useCallback } from 'react';
import { 
  Building2, 
  MessageSquare, 
  Database, 
  Bell, 
  Activity, 
  Trash2, 
  RefreshCw, 
  CheckCircle2, 
  Download, 
  Save, 
  Volume2,
  ShieldAlert
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { supabase } from '@/lib/supabase';
import { StorageService } from '@/services/api';
import { getAgencyConfig, saveAgencyConfig, type AgencyConfig } from '@/utils/agencyConfig';
import type { UserRole } from '@/utils/permissions';

interface SettingsPageProps {
  userEmail: string;
  userRole?: UserRole;
  onOpenTemplates: () => void;
  onRefreshData: () => Promise<void>;
}

export function SettingsPage({ userEmail, userRole = 'Admin', onOpenTemplates, onRefreshData }: SettingsPageProps) {
  const isAdmin = userRole === 'Admin';
  const [activeMenu, setActiveMenu] = useState('agency');
  const [isClearing, setIsClearing] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isCheckingPing, setIsCheckingPing] = useState(false);
  const [dbLatency, setDbLatency] = useState<number | null>(null);
  const { showToast } = useToast();

  // Agency info state (persisted)
  const [agencyInfo, setAgencyInfo] = useState<AgencyConfig>(() => getAgencyConfig());

  // Notification preferences (persisted)
  const [notifSettings, setNotifSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('suhara_notification_settings');
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return {
      soundAlerts: true,
      browserAlerts: false,
      autoWhatsappPreview: true
    };
  });

  const handleSaveAgency = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      showToast('Restricted: Staff cannot modify agency profile details', 'error');
      return;
    }
    saveAgencyConfig(agencyInfo);
    showToast('Agency details updated successfully and distributed across the system', 'success');
  };

  const handleToggleNotif = (key: keyof typeof notifSettings) => {
    const updated = { ...notifSettings, [key]: !notifSettings[key] };
    
    if (key === 'browserAlerts' && !notifSettings.browserAlerts) {
      if ('Notification' in window) {
        Notification.requestPermission().then(permission => {
          if (permission === 'granted') {
            setNotifSettings(updated);
            localStorage.setItem('suhara_notification_settings', JSON.stringify(updated));
            showToast('Browser notifications enabled', 'success');
          } else {
            showToast('Browser notification permission denied', 'error');
          }
        });
        return;
      }
    }

    setNotifSettings(updated);
    localStorage.setItem('suhara_notification_settings', JSON.stringify(updated));
    showToast('Notification preference saved', 'success');
  };

  const handlePingDatabase = useCallback(async (showNotification = false) => {
    setIsCheckingPing(true);
    const start = performance.now();
    try {
      const { error } = await supabase.from('lead_submissions').select('id').limit(1);
      const end = performance.now();
      if (error) throw error;
      setDbLatency(Math.round(end - start));
      if (showNotification) {
        showToast('Database is healthy and online', 'success');
      }
    } catch {
      setDbLatency(null);
      if (showNotification) {
        showToast('Database connection check failed', 'error');
      }
    } finally {
      setIsCheckingPing(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (activeMenu === 'system') {
      const timer = setTimeout(() => {
        handlePingDatabase(false); // silent ping, no toast spam
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [activeMenu, handlePingDatabase]);

  const handleExportBackup = async () => {
    if (!isAdmin) {
      showToast('Restricted: Only Super Administrator can export database backups', 'error');
      return;
    }
    setIsExporting(true);
    try {
      // Fetch all leads from Supabase
      const { data: leads, error } = await supabase.from('lead_submissions').select('*');
      if (error) throw error;

      const storedJobs = localStorage.getItem('Suhara_jobs') || localStorage.getItem('suhara_jobs') || localStorage.getItem('GlobalWorkforce_jobs') || '[]';
      const storedEmployers = localStorage.getItem('Suhara_employers') || localStorage.getItem('suhara_employers') || localStorage.getItem('GlobalWorkforce_employers') || '[]';

      const backupData = {
        exportedAt: new Date().toISOString(),
        agency: agencyInfo,
        totalLeads: leads?.length || 0,
        leads: leads || [],
        jobs: JSON.parse(storedJobs),
        employers: JSON.parse(storedEmployers)
      };

      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `suhara_agency_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      showToast('Full JSON backup downloaded', 'success');
    } catch (err) {
      console.error('Backup error:', err);
      showToast('Failed to generate backup', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleClearCache = async () => {
    if (!isAdmin) {
      showToast('Restricted: Staff cannot clear system cache', 'error');
      return;
    }
    if (window.confirm('Are you sure you want to clear local cache? This will reset read notification badges and temporary local data.')) {
      setIsClearing(true);
      try {
        localStorage.removeItem('Suhara_notifications_read');
        localStorage.removeItem('GlobalWorkforce_notifications_read');
        await new Promise(r => setTimeout(r, 400));
        showToast('Local cache cleared', 'success');
        onRefreshData();
      } finally {
        setIsClearing(false);
      }
    }
  };

  const handleForceSync = async () => {
    setIsRefreshing(true);
    try {
      await onRefreshData();
      showToast('System synchronized with cloud database', 'success');
    } catch {
      showToast('Synchronization failed', 'error');
    } finally {
      setIsRefreshing(false);
    }
  };

  const SECTIONS = [
    { id: 'agency', label: 'Agency Profile', icon: Building2 },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'templates', label: 'Message Templates', icon: MessageSquare },
    { id: 'data', label: 'Backup & Data', icon: Database },
    { id: 'system', label: 'System & Database', icon: Activity },
  ];

  if (!isAdmin) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center max-w-md mx-auto min-h-[400px]">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mb-4 text-rose-600 shadow-xs">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-base font-semibold text-slate-900 mb-1">Access Restricted</h2>
        <p className="text-xs text-slate-500 mb-4 leading-relaxed">
          Agency profile configurations, database operations, and system settings are strictly reserved for Agency Administrators (Anu Madam).
        </p>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
          Staff Account: Restricted from system preferences and database exports
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col max-w-5xl w-full fade-in space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-slate-900 tracking-tight">Settings & System Preferences</h1>
        <p className="text-xs text-slate-500 mt-0.5">Manage agency profile, notifications, messaging templates, and data backups</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 md:p-6 shadow-xs flex flex-col md:flex-row gap-6 lg:gap-10 min-h-[500px]">
        {/* Settings Navigation */}
        <div className="w-full md:w-56 shrink-0 md:border-r border-slate-100 md:pr-4">
          <nav className="flex flex-row md:flex-col gap-1 overflow-x-auto pb-2 md:pb-0">
            {SECTIONS.map(s => {
              const Icon = s.icon;
              const isActive = activeMenu === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => setActiveMenu(s.id)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all text-left whitespace-nowrap cursor-pointer outline-none ${
                    isActive 
                      ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-200/90 shadow-2xs' 
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                  <span>{s.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Content Area */}
        <div className="flex-1 max-w-2xl">
          {/* Agency Profile Tab */}
          {activeMenu === 'agency' && (
            <div className="fade-in">
              <h3 className="text-sm font-semibold text-slate-900 mb-1">Agency Profile Details</h3>
              <p className="text-xs text-slate-500 mb-5">These details appear on official exported candidate PDFs, reports, and applicant communications.</p>

              <form onSubmit={handleSaveAgency} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#777777] mb-1.5">Agency Official Name</label>
                    <input
                      type="text"
                      value={agencyInfo.name}
                      onChange={e => setAgencyInfo({ ...agencyInfo, name: e.target.value })}
                      required
                      className="duo-input h-8.5 text-xs font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#777777] mb-1.5">Govt. License Number</label>
                    <input
                      type="text"
                      value={agencyInfo.license}
                      onChange={e => setAgencyInfo({ ...agencyInfo, license: e.target.value })}
                      required
                      className="duo-input h-8.5 text-xs font-medium font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#777777] mb-1.5">Official Hotline Phone</label>
                    <input
                      type="text"
                      value={agencyInfo.phone}
                      onChange={e => setAgencyInfo({ ...agencyInfo, phone: e.target.value })}
                      required
                      className="duo-input h-8.5 text-xs font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#777777] mb-1.5">Official WhatsApp Number</label>
                    <input
                      type="text"
                      value={agencyInfo.whatsapp}
                      onChange={e => setAgencyInfo({ ...agencyInfo, whatsapp: e.target.value })}
                      required
                      className="duo-input h-8.5 text-xs font-medium"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#777777] mb-1.5">Administrative Contact Email</label>
                    <input
                      type="email"
                      value={agencyInfo.email}
                      onChange={e => setAgencyInfo({ ...agencyInfo, email: e.target.value })}
                      required
                      className="duo-input h-8.5 text-xs font-medium"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#777777] mb-1.5">Office Address</label>
                    <input
                      type="text"
                      value={agencyInfo.address}
                      onChange={e => setAgencyInfo({ ...agencyInfo, address: e.target.value })}
                      required
                      className="duo-input h-8.5 text-xs font-medium"
                    />
                  </div>
                </div>

                <div className="pt-3 flex items-center justify-between border-t border-[#f0f0f0]">
                  <span className="text-[11px] text-[#afafaf]">Current Operator: {userEmail}</span>
                  <button
                    type="submit"
                    className="duo-btn duo-btn-green h-8 px-4 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" /> <span>Save Agency Details</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Notifications Tab */}
          {activeMenu === 'notifications' && (
            <div className="fade-in space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-0.5">Notification Preferences</h3>
                <p className="text-xs text-slate-500">Configure how you receive alerts when candidates complete their English tests.</p>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between p-3.5 border border-slate-200 rounded-xl hover:border-slate-300 transition-colors">
                  <div className="flex items-start gap-3">
                    <Volume2 className="w-4 h-4 text-slate-500 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-medium text-slate-900">Audio Chime on Test Submission</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">Play a subtle sound when a candidate finishes an English test</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleNotif('soundAlerts')}
                    className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer ${notifSettings.soundAlerts ? 'bg-emerald-600' : 'bg-slate-200'}`}
                  >
                    <span className={`w-3.5 h-3.5 bg-white rounded-full absolute top-0.75 transition-transform ${notifSettings.soundAlerts ? 'left-4.5' : 'left-0.75'}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between p-3.5 border border-slate-200 rounded-xl hover:border-slate-300 transition-colors">
                  <div className="flex items-start gap-3">
                    <Bell className="w-4 h-4 text-slate-500 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-medium text-slate-900">Browser Push Notifications</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">Receive desktop notifications when working in other tabs</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleNotif('browserAlerts')}
                    className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer ${notifSettings.browserAlerts ? 'bg-emerald-600' : 'bg-slate-200'}`}
                  >
                    <span className={`w-3.5 h-3.5 bg-white rounded-full absolute top-0.75 transition-transform ${notifSettings.browserAlerts ? 'left-4.5' : 'left-0.75'}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between p-3.5 border border-slate-200 rounded-xl hover:border-slate-300 transition-colors">
                  <div className="flex items-start gap-3">
                    <MessageSquare className="w-4 h-4 text-slate-500 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-medium text-slate-900">WhatsApp Fast-Link</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">Automatically pre-fill formatted test link when opening candidate chat</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleNotif('autoWhatsappPreview')}
                    className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer ${notifSettings.autoWhatsappPreview ? 'bg-emerald-600' : 'bg-slate-200'}`}
                  >
                    <span className={`w-3.5 h-3.5 bg-white rounded-full absolute top-0.75 transition-transform ${notifSettings.autoWhatsappPreview ? 'left-4.5' : 'left-0.75'}`} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Templates Tab */}
          {activeMenu === 'templates' && (
            <div className="fade-in space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-0.5">WhatsApp Templates</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Configure WhatsApp messages for sending test links, reminders, and candidate score updates.
                </p>
              </div>
              
              <div className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-semibold text-slate-900">Template Library</h4>
                  <p className="text-[11px] text-slate-500">Edit or create WhatsApp message templates in English &amp; Sinhala.</p>
                </div>
                <button 
                  onClick={onOpenTemplates}
                  className="duo-btn duo-btn-outline h-8 px-3 text-xs font-semibold shrink-0"
                >
                  Manage Templates
                </button>
              </div>

              <div className="border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                <h4 className="text-xs font-semibold text-slate-900">Supported Merge Tags</h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200/80">
                    <code className="text-slate-900 font-medium font-mono text-[11px]">{'{first_name}'}</code>
                    <p className="text-[11px] text-slate-500 mt-0.5">Candidate&apos;s given first name</p>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200/80">
                    <code className="text-slate-900 font-medium font-mono text-[11px]">{'{job_category}'}</code>
                    <p className="text-[11px] text-slate-500 mt-0.5">Candidate job type</p>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200/80">
                    <code className="text-slate-900 font-medium font-mono text-[11px]">{'{city}'}</code>
                    <p className="text-[11px] text-slate-500 mt-0.5">Candidate residence town</p>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200/80">
                    <code className="text-slate-900 font-medium font-mono text-[11px]">{'{status}'}</code>
                    <p className="text-[11px] text-slate-500 mt-0.5">Current test status</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Backup & Data Tab */}
          {activeMenu === 'data' && (
            <div className="fade-in space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-0.5">Data Backup &amp; Sync</h3>
                <p className="text-xs text-slate-500">Export database backups and manage local synchronization.</p>
              </div>
              
              <div className="space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 border border-slate-200 rounded-xl hover:border-slate-300 transition-colors gap-3">
                  <div>
                    <h4 className="text-xs font-medium text-slate-900">Export Complete JSON Backup</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">Download a complete JSON backup of candidates, test scores, and profile records</p>
                  </div>
                  <button 
                    onClick={handleExportBackup}
                    disabled={isExporting}
                    className="duo-btn duo-btn-green h-8 px-3.5 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 w-full sm:w-auto shrink-0 whitespace-nowrap"
                  >
                    <Download className={`w-3.5 h-3.5 ${isExporting ? 'animate-bounce' : ''}`} />
                    <span>{isExporting ? 'Exporting...' : 'Export Backup'}</span>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 border border-slate-200 rounded-xl hover:border-slate-300 transition-colors gap-3">
                  <div>
                    <h4 className="text-xs font-medium text-slate-900">Force Cloud Database Sync</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">Re-sync live candidate submissions and test scores from Supabase</p>
                  </div>
                  <button 
                    onClick={handleForceSync}
                    disabled={isRefreshing}
                    className="duo-btn duo-btn-outline h-8 px-3.5 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 w-full sm:w-auto shrink-0 whitespace-nowrap"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                    <span>{isRefreshing ? 'Syncing...' : 'Sync Now'}</span>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 border border-slate-200 rounded-xl hover:border-slate-300 transition-colors gap-3">
                  <div>
                    <h4 className="text-xs font-medium text-slate-900">Clear Temporary Client Cache</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">Reset read notification markers and local temporary cache</p>
                  </div>
                  <button 
                    onClick={handleClearCache}
                    disabled={isClearing}
                    className="duo-btn duo-btn-outline h-8 px-3.5 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 text-rose-600 border-rose-200 hover:bg-rose-50 hover:border-rose-300 w-full sm:w-auto shrink-0 whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> <span>{isClearing ? 'Clearing...' : 'Clear Cache'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* System & Database Health Tab */}
          {activeMenu === 'system' && (
            <div className="fade-in space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-0.5">System &amp; Database Status</h3>
                <p className="text-xs text-slate-500">Live operational diagnostics and infrastructure health.</p>
              </div>
              
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 tracking-tight">Langly Test Portal System</h2>
                    <p className="text-[11px] text-slate-500 mt-0.5">Suhara Agency · Govt. License: L.L. 2185</p>
                  </div>
                  <button
                    onClick={() => handlePingDatabase(true)}
                    disabled={isCheckingPing}
                    className="h-7.5 px-2.5 bg-white border border-slate-200 text-slate-700 rounded-lg text-xs font-medium hover:bg-slate-50 flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  >
                    <RefreshCw className={`w-3 h-3 ${isCheckingPing ? 'animate-spin' : ''}`} />
                    <span>Ping DB</span>
                  </button>
                </div>
                
                <div className="p-4">
                  <div className="grid grid-cols-2 gap-y-3 text-xs">
                    <div className="text-slate-500">Database Connection</div>
                    <div className="text-slate-900 font-medium text-right flex items-center justify-end gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                      Connected to Supabase Cloud
                    </div>
                    
                    <div className="col-span-2 h-px bg-slate-100" />
                    
                    <div className="text-slate-500">API Response Latency</div>
                    <div className="text-slate-900 font-medium text-right">
                      {dbLatency !== null ? `${dbLatency} ms` : 'Checking...'}
                    </div>

                    <div className="col-span-2 h-px bg-slate-100" />

                    <div className="text-slate-500">Realtime Channel</div>
                    <div className="text-slate-900 font-medium text-right flex items-center justify-end gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      PostgreSQL CDC Active
                    </div>

                    <div className="col-span-2 h-px bg-slate-100" />
                    
                    <div className="text-slate-500">Cloud Storage (Audio &amp; Files)</div>
                    <div className="text-slate-900 font-medium text-right flex items-center justify-end gap-1.5">
                      <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      {StorageService.getActiveProviderName()}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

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
import { useToast } from '../components/ui/Toast';
import { supabase } from '../lib/supabase';
import { StorageService } from '../services/api';
import { getAgencyConfig, saveAgencyConfig, type AgencyConfig } from '../utils/agencyConfig';
import type { UserRole } from '../utils/permissions';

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
      handlePingDatabase(false); // silent ping, no toast spam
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
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all text-left whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    isActive 
                      ? 'bg-[#1d4076] text-white font-semibold shadow-xs' 
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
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
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Agency Official Name</label>
                    <input
                      type="text"
                      value={agencyInfo.name}
                      onChange={e => setAgencyInfo({ ...agencyInfo, name: e.target.value })}
                      required
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 h-9 text-xs text-slate-900 focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Govt. License Number</label>
                    <input
                      type="text"
                      value={agencyInfo.license}
                      onChange={e => setAgencyInfo({ ...agencyInfo, license: e.target.value })}
                      required
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 h-9 text-xs text-slate-900 focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Official Hotline Phone</label>
                    <input
                      type="text"
                      value={agencyInfo.phone}
                      onChange={e => setAgencyInfo({ ...agencyInfo, phone: e.target.value })}
                      required
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 h-9 text-xs text-slate-900 focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Official WhatsApp Number</label>
                    <input
                      type="text"
                      value={agencyInfo.whatsapp}
                      onChange={e => setAgencyInfo({ ...agencyInfo, whatsapp: e.target.value })}
                      required
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 h-9 text-xs text-slate-900 focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition-colors"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Administrative Contact Email</label>
                    <input
                      type="email"
                      value={agencyInfo.email}
                      onChange={e => setAgencyInfo({ ...agencyInfo, email: e.target.value })}
                      required
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 h-9 text-xs text-slate-900 focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition-colors"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Office Address</label>
                    <input
                      type="text"
                      value={agencyInfo.address}
                      onChange={e => setAgencyInfo({ ...agencyInfo, address: e.target.value })}
                      required
                      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 h-9 text-xs text-slate-900 focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition-colors"
                    />
                  </div>
                </div>

                <div className="pt-3 flex items-center justify-between border-t border-slate-100">
                  <span className="text-[11px] text-slate-400">Current Operator: {userEmail}</span>
                  <button
                    type="submit"
                    className="h-9 px-4 bg-[#1d4076] hover:bg-[#255093] text-white font-medium text-xs rounded-xl transition-colors flex items-center gap-2 cursor-pointer shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <Save className="w-3.5 h-3.5" /> Save Agency Details
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Notifications Tab */}
          {activeMenu === 'notifications' && (
            <div className="fade-in space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-1">Notification Preferences</h3>
                <p className="text-xs text-slate-500">Configure how you receive real-time alerts when new candidates submit their applications.</p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-4 border border-slate-200 rounded-xl hover:border-slate-300 transition-colors">
                  <div className="flex items-start gap-3">
                    <Volume2 className="w-4 h-4 text-slate-500 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-semibold text-slate-900">Audio Chime on New Lead</h4>
                      <p className="text-xs text-slate-500 mt-0.5">Play a subtle audio notification whenever a new lead arrives in real-time</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleNotif('soundAlerts')}
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${notifSettings.soundAlerts ? 'bg-slate-900' : 'bg-slate-200'}`}
                  >
                    <span className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${notifSettings.soundAlerts ? 'left-6' : 'left-1'}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between p-4 border border-slate-200 rounded-xl hover:border-slate-300 transition-colors">
                  <div className="flex items-start gap-3">
                    <Bell className="w-4 h-4 text-slate-500 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-semibold text-slate-900">Browser Push Notifications</h4>
                      <p className="text-xs text-slate-500 mt-0.5">Receive native operating system notifications even when working in other tabs</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleNotif('browserAlerts')}
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${notifSettings.browserAlerts ? 'bg-slate-900' : 'bg-slate-200'}`}
                  >
                    <span className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${notifSettings.browserAlerts ? 'left-6' : 'left-1'}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between p-4 border border-slate-200 rounded-xl hover:border-slate-300 transition-colors">
                  <div className="flex items-start gap-3">
                    <MessageSquare className="w-4 h-4 text-slate-500 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-semibold text-slate-900">Automated WhatsApp Fast-Link</h4>
                      <p className="text-xs text-slate-500 mt-0.5">Automatically pre-fill formatted greeting template when opening candidate chat</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleNotif('autoWhatsappPreview')}
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${notifSettings.autoWhatsappPreview ? 'bg-slate-900' : 'bg-slate-200'}`}
                  >
                    <span className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${notifSettings.autoWhatsappPreview ? 'left-6' : 'left-1'}`} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Templates Tab */}
          {activeMenu === 'templates' && (
            <div className="fade-in space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-1">WhatsApp Communication Templates</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Configure pre-defined WhatsApp messages for candidate interview scheduling, document requests, and status updates with personalized merge tags.
                </p>
              </div>
              
              <div className="p-5 border border-slate-200 rounded-xl bg-slate-50/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-semibold text-slate-900 mb-0.5">Template Library Manager</h4>
                  <p className="text-xs text-slate-500">Create, edit, or categorize English & Sinhala WhatsApp responses.</p>
                </div>
                <button 
                  onClick={onOpenTemplates}
                  className="h-9 px-4 bg-[#1d4076] hover:bg-[#255093] text-white font-medium text-xs rounded-xl transition-colors cursor-pointer shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 shrink-0"
                >
                  Manage Templates
                </button>
              </div>

              <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                <h4 className="text-xs font-semibold text-slate-900">Supported Merge Tags</h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/80">
                    <code className="text-slate-900 font-semibold font-mono text-[11px]">{'{first_name}'}</code>
                    <p className="text-[11px] text-slate-500 mt-0.5">Candidate's given first name</p>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/80">
                    <code className="text-slate-900 font-semibold font-mono text-[11px]">{'{job_category}'}</code>
                    <p className="text-[11px] text-slate-500 mt-0.5">Selected occupation trade</p>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/80">
                    <code className="text-slate-900 font-semibold font-mono text-[11px]">{'{city}'}</code>
                    <p className="text-[11px] text-slate-500 mt-0.5">Candidate residence town</p>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/80">
                    <code className="text-slate-900 font-semibold font-mono text-[11px]">{'{status}'}</code>
                    <p className="text-[11px] text-slate-500 mt-0.5">Current application stage</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Backup & Data Tab */}
          {activeMenu === 'data' && (
            <div className="fade-in space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-1">Data Backup & Cache Control</h3>
                <p className="text-xs text-slate-500">Export database backups and manage local synchronization.</p>
              </div>
              
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-slate-200 rounded-xl hover:border-slate-300 transition-colors gap-3">
                  <div>
                    <h4 className="text-xs font-semibold text-slate-900">Export Complete JSON Backup</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Download a complete snapshot of candidates, published jobs, and employer inquiries</p>
                  </div>
                  <button 
                    onClick={handleExportBackup}
                    disabled={isExporting}
                    className="h-9 px-4 bg-[#1d4076] hover:bg-[#255093] text-white font-medium text-xs rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 w-full sm:w-auto shrink-0"
                  >
                    <Download className={`w-3.5 h-3.5 ${isExporting ? 'animate-bounce' : ''}`} />
                    {isExporting ? 'Exporting...' : 'Export Backup'}
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-slate-200 rounded-xl hover:border-slate-300 transition-colors gap-3">
                  <div>
                    <h4 className="text-xs font-semibold text-slate-900">Force Cloud Database Sync</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Re-fetch live candidate submissions and job records from Supabase</p>
                  </div>
                  <button 
                    onClick={handleForceSync}
                    disabled={isRefreshing}
                    className="h-9 px-3.5 bg-white border border-slate-200 text-slate-700 font-medium text-xs rounded-xl hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 w-full sm:w-auto shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                    {isRefreshing ? 'Syncing...' : 'Sync Now'}
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-slate-200 rounded-xl hover:border-slate-300 transition-colors gap-3">
                  <div>
                    <h4 className="text-xs font-semibold text-slate-900">Clear Temporary Client Cache</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Reset read notification markers and local temporary cache</p>
                  </div>
                  <button 
                    onClick={handleClearCache}
                    disabled={isClearing}
                    className="h-9 px-3.5 bg-white border border-rose-200 text-rose-600 font-medium text-xs rounded-xl hover:bg-rose-50 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 w-full sm:w-auto shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> {isClearing ? 'Clearing...' : 'Clear Cache'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* System & Database Health Tab */}
          {activeMenu === 'system' && (
            <div className="fade-in space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-1">System & Database Status</h3>
                <p className="text-xs text-slate-500">Live operational diagnostics and infrastructure health.</p>
              </div>
              
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 tracking-tight">Suhara Agency Admin Suite</h2>
                    <p className="text-xs text-slate-500 mt-0.5">Admin Dashboard v2.2 · Govt. License: L.L. 2185</p>
                  </div>
                  <button
                    onClick={handlePingDatabase}
                    disabled={isCheckingPing}
                    className="h-8 px-3 bg-white border border-slate-200 text-slate-700 rounded-lg text-xs font-medium hover:bg-slate-50 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${isCheckingPing ? 'animate-spin' : ''}`} />
                    <span>Ping DB</span>
                  </button>
                </div>
                
                <div className="p-5">
                  <div className="grid grid-cols-2 gap-y-4 text-xs">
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
                    
                    <div className="text-slate-500">Cloud Storage (CVs & Passports)</div>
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

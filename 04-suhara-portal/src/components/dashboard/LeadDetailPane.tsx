import { 
  User, 
  FileText, 
  MessageSquare, 
  Send, 
  PlusCircle, 
  Briefcase, 
  MapPin, 
  GraduationCap, 
  Phone, 
  X, 
  Calendar, 
  Download, 
  History,
  ShieldCheck,
  Smartphone,
  CheckCircle2,
  Clock,
  ChevronDown,
  Loader2,
  Mail,
  Home,
  Edit3,
  RotateCcw,
  Globe,
  Copy
} from 'lucide-react';
import type { LeadSubmission, WhatsAppTemplate } from '../../lib/supabase';
import { LeadService } from '../../services/api';
import { useToast } from '../ui/Toast';
import { Badge } from '../ui/Badge';
import { DetailItem } from './modals/DetailItem';
import { useState, useEffect, useMemo } from 'react';
import { generateLeadPDF, generateEuropassPDF } from '../../utils/pdfUtils';
import { DocumentViewerModal } from './modals/DocumentViewerModal';
import { normalizeLeadSource } from '../../utils/trafficTracker';

interface LeadDetailPaneProps {
  lead: LeadSubmission;
  templates: WhatsAppTemplate[];
  onUpdateStatus: (id: string | number, status: string) => Promise<void>;
  onSendMessage: (lead: LeadSubmission, templateId: string | number) => Promise<void>;
  onClose: () => void;
  onLeadUpdated?: (updatedLead: LeadSubmission) => void;
}

type TabType = 'overview' | 'schedule' | 'documents' | 'history';

export function LeadDetailPane({ lead, templates, onUpdateStatus, onSendMessage, onClose, onLeadUpdated }: LeadDetailPaneProps) {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | number | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewStatus, setInterviewStatus] = useState<string>('Pending');
  const [isScheduling, setIsScheduling] = useState(false);
  const [notifyCandidate, setNotifyCandidate] = useState(true);
  const [docViewerOpen, setDocViewerOpen] = useState(false);
  const [docViewerDocs, setDocViewerDocs] = useState<{label: string; url: string; type: 'pdf' | 'image' | 'word'}[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState<Partial<LeadSubmission>>({});
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (lead) {
      setAdminNotes(lead.admin_notes || '');
      setInterviewDate(lead.interview_date ? new Date(lead.interview_date).toISOString().slice(0, 16) : '');
      setInterviewStatus(lead.interview_status || 'Pending');
      setEditFormData({
        first_name: lead.first_name || '',
        last_name: lead.last_name || '',
        phone: lead.phone || '',
        whatsapp: lead.whatsapp || '',
        email: lead.email || '',
        address: lead.address || '',
        city: lead.city || lead.district || '',
        district: lead.district || lead.city || '',
        job_category: lead.job_category || '',
        education: lead.education || '',
        age: lead.age || undefined,
        gender: lead.gender || 'Male',
        has_passport: !!lead.has_passport,
        has_experience: !!lead.has_experience,
        status: lead.status || 'New',
        admin_notes: lead.admin_notes || '',
        preferred_countries: lead.preferred_countries || [],
        target_country: lead.target_country || ''
      });
      setIsEditing(false);
    }
  }, [lead]);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingEdit(true);
    try {
      const updated = await LeadService.updateLead(lead.id, editFormData);
      showToast('Candidate details updated successfully', 'success');
      setIsEditing(false);
      if (onLeadUpdated) onLeadUpdated(updated);
    } catch {
      showToast('Failed to update candidate details', 'error');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleOpenDoc = async (path: string | null, bucket: 'passports' | 'cvs' = 'passports') => {
    if (!path) return;
    try {
      const url = await LeadService.getSecureDocumentUrl(bucket, path);
      window.open(url, '_blank');
    } catch {
      window.open(path, '_blank');
    }
  };

  const handlePreviewDoc = async (path: string | null, bucket: 'passports' | 'cvs' = 'passports', label: string) => {
    if (!path) return;
    try {
      const url = await LeadService.getSecureDocumentUrl(bucket, path);
      const cleanPath = path.split('?')[0];
      const ext = cleanPath.split('.').pop()?.toLowerCase() || '';
      const isPdf = ext === 'pdf';
      const isWord = ext === 'doc' || ext === 'docx';
      const type: 'pdf' | 'image' | 'word' = isPdf ? 'pdf' : isWord ? 'word' : 'image';
      setDocViewerDocs([{ label, url, type }]);
      setDocViewerOpen(true);
    } catch {
      showToast('Error loading document preview', 'error');
    }
  };

  const handlePreviewAll = async () => {
    const docs: {label: string; url: string; type: 'pdf' | 'image' | 'word'}[] = [];
    try {
      if (lead.cv_path) {
        const url = await LeadService.getSecureDocumentUrl('cvs', lead.cv_path);
        const cleanCv = lead.cv_path.split('?')[0];
        const cvExt = cleanCv.split('.').pop()?.toLowerCase() || '';
        const isPdf = cvExt === 'pdf';
        const isWord = cvExt === 'doc' || cvExt === 'docx';
        const type: 'pdf' | 'image' | 'word' = isPdf ? 'pdf' : isWord ? 'word' : 'image';
        docs.push({ label: 'Curriculum Vitae', url, type });
      }
      if (lead.passport_path) {
        const url = await LeadService.getSecureDocumentUrl('passports', lead.passport_path);
        const cleanPass = lead.passport_path.split('?')[0];
        const passExt = cleanPass.split('.').pop()?.toLowerCase() || '';
        const isPdf = passExt === 'pdf';
        const isWord = passExt === 'doc' || passExt === 'docx';
        const type: 'pdf' | 'image' | 'word' = isPdf ? 'pdf' : isWord ? 'word' : 'image';
        docs.push({ label: 'Passport Bio-Page', url, type });
      }
      if (docs.length > 0) {
        setDocViewerDocs(docs);
        setDocViewerOpen(true);
      } else {
        showToast('No documents available', 'info');
      }
    } catch {
      showToast('Error loading documents', 'error');
    }
  };

  const getPreviewMessage = (message: string) => {
    if (!lead) return '';
    return message
      .replace(/{first_name}/g, lead.first_name)
      .replace(/{full_name}/g, `${lead.first_name} ${lead.last_name}`)
      .replace(/{job_category}/g, lead.job_category || 'N/A')
      .replace(/{ref}/g, `Ref: #${lead.id}`)
      .replace(/{ref_id}/g, `#${lead.id}`)
      .replace(/{ref_number}/g, `#${lead.id}`)
      .replace(/{id}/g, String(lead.id))
      .replace(/{target_country}/g, lead.target_country || (lead.preferred_countries && lead.preferred_countries.length > 0 ? lead.preferred_countries.join(', ') : 'N/A'))
      .replace(/{preferred_countries}/g, lead.target_country || (lead.preferred_countries && lead.preferred_countries.length > 0 ? lead.preferred_countries.join(', ') : 'N/A'))
      .replace(/{status}/g, lead.status)
      .replace(/{city}/g, lead.city || 'N/A')
      .replace(/{name}/g, lead.first_name);
  };

  const selectedTemplate = templates.find(t => String(t.id) === String(selectedTemplateId));

  const activityTimeline = useMemo(() => {
    const events = [];
    if (lead.created_at) {
      events.push({ id: 'created', type: 'created', date: lead.created_at, title: 'Lead Registered', desc: `Application received via ${lead.traffic_source || 'Online Form'}.`, icon: PlusCircle, color: 'text-slate-500' });
    }
    if (lead.interview_date) {
      events.push({ id: 'interview', type: 'interview', date: lead.interview_date, title: `Interview ${lead.interview_status}`, desc: `Scheduled for ${new Date(lead.interview_date).toLocaleString()}`, icon: Calendar, color: 'text-slate-500' });
    }
    if (lead.status !== 'New' && lead.updated_at && lead.updated_at !== lead.created_at) {
      events.push({ id: 'status_update', type: 'status', date: lead.updated_at, title: `Status: ${lead.status}`, desc: 'Status modified by admin.', icon: CheckCircle2, color: 'text-slate-500' });
    }
    if (lead.last_contacted_at) {
      events.push({ id: 'contact', type: 'message', date: lead.last_contacted_at, title: 'WhatsApp Sent', desc: lead.last_message_sent, icon: MessageSquare, color: 'text-emerald-500' });
    }
    return events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [lead]);

  const handleScheduleInterview = async () => {
    if (!interviewDate) {
      showToast('Please select a date', 'error');
      return;
    }
    setIsScheduling(true);
    try {
      await LeadService.scheduleInterview(lead.id, interviewDate, interviewStatus);
      if (['New', 'Shortlisted', 'Contacted'].includes(lead.status)) {
        await onUpdateStatus(lead.id, 'Interviewed');
      }
      if (notifyCandidate) {
        const dateStr = new Date(interviewDate).toLocaleDateString();
        const timeStr = new Date(interviewDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const message = `Hello ${lead.first_name}, your interview is scheduled with Suhara Foreign Employment Agency (L.L. 2185) on ${dateStr} at ${timeStr}. Please confirm your availability.`;
        window.open(`https://wa.me/${lead.whatsapp?.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`, '_blank');
      }
      showToast('Interview scheduled', 'success');
    } catch {
      showToast('Scheduling failed', 'error');
    } finally {
      setIsScheduling(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Shortlisted': return 'indigo';
      case 'Rejected': return 'red';
      case 'Hired': return 'emerald';
      case 'Contacted': return 'indigo';
      case 'Interviewed': return 'orange';
      case 'Pending Docs': return 'zinc';
      default: return 'blue';
    }
  };

  const TABS = [
    { id: 'overview', label: 'Info', icon: User },
    { id: 'schedule', label: 'Interview', icon: Calendar },
    { id: 'documents', label: 'Files', icon: FileText },
    { id: 'history', label: 'Activity', icon: History },
  ];

  return (
    <div className="flex flex-col h-full bg-white font-sans overflow-hidden">
      {/* Header */}
      <div className="p-5 pb-4 border-b border-slate-100">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 text-sm font-medium">
              {(lead.first_name || 'U')[0]}{(lead.last_name || '')[0] || ''}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-slate-900">
                  {lead.first_name} {lead.last_name}
                </h2>
                <Badge variant={getStatusColor(lead.status || 'New')} size="sm">
                  {lead.status}
                </Badge>
              </div>
              <div className="flex items-center gap-2.5 mt-1 flex-wrap">
                <span 
                  onClick={() => {
                    navigator.clipboard.writeText(`Ref: #${lead.id}`);
                    showToast(`Copied Ref: #${lead.id} to clipboard`, 'success');
                  }}
                  className="font-mono text-xs font-bold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2 py-0.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  title="Click to copy Ref #"
                >
                  <span>Ref: #{lead.id}</span>
                  <Copy className="w-3 h-3 text-blue-600" />
                </span>
                <p className="text-[11px] text-slate-400">
                  Applied {new Date(lead.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsEditing(!isEditing)}
              className={`h-9 px-3.5 flex items-center gap-1.5 rounded-xl text-xs font-semibold transition-all shadow-2xs cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                isEditing 
                  ? 'bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200' 
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {isEditing ? <RotateCcw className="w-3.5 h-3.5 text-amber-700" /> : <Edit3 className="w-3.5 h-3.5 text-blue-600" />}
              <span>{isEditing ? 'Cancel Edit' : 'Edit Candidate'}</span>
            </button>
            <button onClick={onClose} className="w-9 h-9 flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <select 
              value={lead.status}
              onChange={(e) => onUpdateStatus(lead.id, e.target.value)}
              className="h-9 text-xs font-medium bg-white border border-slate-200 text-slate-800 pl-3.5 pr-8 rounded-xl hover:border-slate-300 transition-colors cursor-pointer appearance-none outline-none focus:border-blue-500 shadow-2xs"
            >
              <option value="New">New Lead</option>
              <option value="Contacted">Contacted</option>
              <option value="Shortlisted">Shortlisted</option>
              <option value="Interviewed">Interviewed</option>
              <option value="Pending Docs">Pending Docs</option>
              <option value="Hired">Hired</option>
              <option value="Rejected">Rejected</option>
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <a href={`tel:${lead.phone}`} className="h-9 px-3.5 flex items-center gap-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-xl transition-colors shadow-2xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
              <Phone className="w-3.5 h-3.5 text-slate-500" /> Call
            </a>
            <a href={`https://wa.me/${lead.whatsapp?.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="h-9 px-3.5 flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-medium rounded-xl transition-colors shadow-2xs focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
              <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
            </a>
            <button 
              onClick={() => generateLeadPDF(lead)}
              className="h-9 px-3.5 flex items-center gap-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-xl transition-colors shadow-2xs cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" /> Report
            </button>
            <button 
              onClick={() => generateEuropassPDF(lead)}
              className="h-9 px-3.5 flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-medium rounded-xl transition-colors shadow-2xs cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              title="Export official European Union & SLBFE Dual Candidate Dossier"
            >
              <Globe className="w-3.5 h-3.5 text-blue-600" /> Europass CV
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 mt-4 border-b border-slate-200 -mx-5 px-5 overflow-x-auto hide-scrollbar">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id as TabType); if (isEditing) setIsEditing(false); }}
              className={`flex items-center gap-2 py-2.5 px-3 text-xs font-medium border-b-2 transition-all -mb-px cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap ${
                activeTab === tab.id 
                  ? 'border-slate-900 text-slate-900 font-semibold' 
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              <tab.icon className="w-4 h-4 shrink-0" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="p-4 sm:p-5">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* EDIT MODE */}
              {isEditing ? (
                <form onSubmit={handleSaveEdit} className="space-y-4 bg-slate-50/70 p-4 sm:p-5 rounded-2xl border border-slate-200 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                    <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
                      <Edit3 className="w-4 h-4 text-blue-600" /> Edit Candidate Details
                    </h4>
                    <span className="font-mono text-xs text-blue-800 bg-blue-50 px-2 py-0.5 rounded-md font-bold border border-blue-200">Ref: #{lead.id}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">First Name *</label>
                      <input
                        type="text"
                        required
                        value={editFormData.first_name || ''}
                        onChange={(e) => setEditFormData({ ...editFormData, first_name: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Last Name *</label>
                      <input
                        type="text"
                        required
                        value={editFormData.last_name || ''}
                        onChange={(e) => setEditFormData({ ...editFormData, last_name: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Phone *</label>
                      <input
                        type="tel"
                        required
                        value={editFormData.phone || ''}
                        onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">WhatsApp</label>
                      <input
                        type="tel"
                        value={editFormData.whatsapp || ''}
                        onChange={(e) => setEditFormData({ ...editFormData, whatsapp: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Email</label>
                      <input
                        type="email"
                        value={editFormData.email || ''}
                        onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Address</label>
                      <input
                        type="text"
                        value={editFormData.address || ''}
                        onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">District / City</label>
                      <input
                        type="text"
                        value={editFormData.district || editFormData.city || ''}
                        onChange={(e) => setEditFormData({ ...editFormData, district: e.target.value, city: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Role / Job Category</label>
                      <input
                        type="text"
                        value={editFormData.job_category || ''}
                        onChange={(e) => setEditFormData({ ...editFormData, job_category: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Preferred Countries</label>
                      <input
                        type="text"
                        placeholder="e.g. Romania, Poland, Dubai"
                        value={editFormData.target_country || (Array.isArray(editFormData.preferred_countries) ? editFormData.preferred_countries.join(', ') : '')}
                        onChange={(e) => {
                          const val = e.target.value;
                          const arr = val.split(',').map(s => s.trim()).filter(Boolean);
                          setEditFormData({ ...editFormData, target_country: val, preferred_countries: arr });
                        }}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Highest Education</label>
                      <input
                        type="text"
                        value={editFormData.education || ''}
                        onChange={(e) => setEditFormData({ ...editFormData, education: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Status</label>
                      <select
                        value={editFormData.status || 'New'}
                        onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 cursor-pointer"
                      >
                        <option value="New">New</option>
                        <option value="Contacted">Contacted</option>
                        <option value="Shortlisted">Shortlisted</option>
                        <option value="Interviewed">Interviewed</option>
                        <option value="Pending Docs">Pending Docs</option>
                        <option value="Hired">Hired</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Age</label>
                      <input
                        type="number"
                        value={editFormData.age || ''}
                        onChange={(e) => setEditFormData({ ...editFormData, age: parseInt(e.target.value) || undefined })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Gender</label>
                      <select
                        value={editFormData.gender || 'Male'}
                        onChange={(e) => setEditFormData({ ...editFormData, gender: e.target.value as 'Male' | 'Female' })}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 cursor-pointer"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={!!editFormData.has_passport}
                        onChange={(e) => setEditFormData({ ...editFormData, has_passport: e.target.checked })}
                        className="w-4 h-4 text-blue-600 rounded"
                      />
                      <span>Valid Passport Ready</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={!!editFormData.has_experience}
                        onChange={(e) => setEditFormData({ ...editFormData, has_experience: e.target.checked })}
                        className="w-4 h-4 text-blue-600 rounded"
                      />
                      <span>Has Work Experience</span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Admin Notes</label>
                    <textarea
                      rows={2}
                      value={editFormData.admin_notes || ''}
                      onChange={(e) => setEditFormData({ ...editFormData, admin_notes: e.target.value })}
                      placeholder="Add internal candidate notes..."
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingEdit}
                      className="h-9 px-5 rounded-xl bg-[#1d4076] hover:bg-[#255093] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs disabled:opacity-60"
                    >
                      {isSavingEdit ? (
                        <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...</>
                      ) : (
                        <><CheckCircle2 className="w-3.5 h-3.5" /> Save Changes</>
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  {/* Verified Details Grid */}
                  <section>
                    <div className="flex items-center justify-between mb-3.5">
                      <h4 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-blue-600" /> Verified Background
                      </h4>
                      <button
                        onClick={() => setIsEditing(true)}
                        className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-200/80">
                      <DetailItem label="Full Name" value={`${lead.first_name} ${lead.last_name}`} />
                      <DetailItem label="Role" value={lead.job_category || 'N/A'} icon={<Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0"/>} />
                      <DetailItem label="Age / Gender" value={`${lead.age || 'N/A'} yrs • ${lead.gender || 'N/A'}`} />
                      <DetailItem label="Location" value={lead.city || lead.district || 'N/A'} icon={<MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0"/>} />
                      <DetailItem label="Phone" value={lead.phone || 'N/A'} icon={<Phone className="w-3.5 h-3.5 text-slate-400 shrink-0"/>} />
                      <DetailItem label="WhatsApp" value={lead.whatsapp || lead.phone || 'N/A'} icon={<MessageSquare className="w-3.5 h-3.5 text-slate-400 shrink-0"/>} />
                      <DetailItem label="Education" value={lead.education || 'N/A'} icon={<GraduationCap className="w-3.5 h-3.5 text-slate-400 shrink-0"/>} />
                      <DetailItem label="Experience" value={lead.has_experience ? 'Prior Experience' : 'First-time Applicant'} />
                      <div className="col-span-1 sm:col-span-2">
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5 text-blue-500 shrink-0" /> Target / Preferred Countries
                          </span>
                          {lead.preferred_countries && lead.preferred_countries.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5 mt-0.5">
                              {lead.preferred_countries.map((c: string) => (
                                <span key={c} className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200 shadow-2xs">
                                  {c}
                                </span>
                              ))}
                            </div>
                          ) : lead.target_country ? (
                            <span className="text-xs text-slate-700 font-semibold">{lead.target_country}</span>
                          ) : (
                            <span className="text-xs text-slate-400 font-medium italic">Any Destination / Open to All</span>
                          )}
                        </div>
                      </div>
                      <div className="col-span-1 sm:col-span-2">
                        <DetailItem label="Email Address" value={lead.email || 'N/A'} icon={<Mail className="w-3.5 h-3.5 text-slate-400 shrink-0"/>} />
                      </div>
                      <div className="col-span-1 sm:col-span-2">
                        <DetailItem label="Residential Address" value={lead.address ? `${lead.address}${lead.city || lead.district ? ', ' + (lead.city || lead.district) : ''}` : (lead.city || lead.district || 'N/A')} icon={<Home className="w-3.5 h-3.5 text-slate-400 shrink-0"/>} />
                      </div>
                      <DetailItem label="Passport Status" value={lead.has_passport ? 'Ready' : 'No Passport'} />
                      <DetailItem label="Traffic Source" value={(() => {
                        const norm = normalizeLeadSource(lead);
                        return norm.platform === 'Other' && norm.platformName && norm.platformName !== 'Other' ? norm.platformName : norm.displayName || norm.platform;
                      })()} />
                      {lead.utm_campaign && (
                        <DetailItem label="Ad Campaign" value={lead.utm_campaign} />
                      )}
                    </div>
                  </section>
                </>
              )}

              {/* Insights */}
              <section className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80">
                <h4 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-3">Candidate Insights</h4>
                <div className="flex flex-wrap gap-2">
                  {lead.has_passport && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200/80 rounded-xl text-slate-700 text-xs font-semibold shadow-2xs">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Passport Ready
                    </div>
                  )}
                  {lead.has_experience && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200/80 rounded-xl text-slate-700 text-xs font-semibold shadow-2xs">
                      <CheckCircle2 className="w-3.5 h-3.5 text-blue-500" /> Experienced
                    </div>
                  )}
                  {!lead.has_passport && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200/80 rounded-xl text-slate-700 text-xs font-semibold shadow-2xs">
                      <Clock className="w-3.5 h-3.5 text-amber-500" /> Pending Documents
                    </div>
                  )}
                </div>
              </section>

              {/* Admin Notes */}
              <section className="border border-slate-200/80 rounded-2xl p-4 bg-white">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-slate-400" /> Admin Internal Notes
                  </h4>
                  <button 
                    onClick={async () => {
                      setSavingNotes(true);
                      try {
                        await LeadService.saveNotes(lead.id, adminNotes);
                        showToast('Notes saved successfully', 'success');
                      } catch {
                        showToast('Failed to save notes', 'error');
                      }
                      setSavingNotes(false);
                    }}
                    disabled={savingNotes || adminNotes === (lead.admin_notes || '')}
                    className="px-3 py-1 bg-blue-600 text-white text-xs font-semibold rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-40 cursor-pointer shadow-2xs"
                  >
                    {savingNotes ? 'Saving...' : 'Save Notes'}
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Type internal candidate interview notes, remarks, documents needed..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white transition-all"
                />
              </section>

              {/* WhatsApp */}
              <section className="border border-slate-200/80 rounded-2xl p-4 bg-white">
                <h4 className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-slate-400" /> WhatsApp Quick Message
                </h4>
                <select 
                  value={selectedTemplateId ? String(selectedTemplateId) : ''} 
                  onChange={(e) => setSelectedTemplateId(e.target.value || null)}
                  className="w-full bg-slate-50 border border-slate-200 px-3 h-9 rounded-xl text-xs text-slate-700 outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="">Select a template...</option>
                  {templates.map(t => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </select>

                {selectedTemplate && (
                  <div className="space-y-3 mt-3">
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs text-slate-600 italic">
                      "{getPreviewMessage(selectedTemplate.message)}"
                    </div>
                    <button 
                      onClick={() => {
                        if (selectedTemplate) {
                          onSendMessage(lead, selectedTemplate.id);
                          setSelectedTemplateId(null);
                        }
                      }}
                      className="w-full h-9 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                    >
                      <Send className="w-3.5 h-3.5" /> Send Message
                    </button>
                  </div>
                )}
              </section>
            </div>
          )}

          {activeTab === 'schedule' && (
            <div className="space-y-5">
              <div className="border border-slate-200/80 rounded-lg p-5">
                <div className="flex items-center gap-2 mb-5">
                  <Calendar className="w-4 h-4 text-slate-500" />
                  <h4 className="text-sm font-medium text-slate-900">Interview Scheduling</h4>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="text-[11px] font-medium text-slate-400 mb-1 block">Date & Time</label>
                    <input 
                      type="datetime-local" 
                      value={interviewDate}
                      onChange={(e) => setInterviewDate(e.target.value)}
                      className="w-full px-3 h-9 bg-slate-50 border border-slate-200/80 rounded-md text-sm text-slate-700 outline-none focus:border-blue-500"
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-medium text-slate-400 mb-1 block">Status</label>
                      <select 
                        value={interviewStatus}
                        onChange={(e) => setInterviewStatus(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200/80 px-3 h-9 rounded-md text-sm text-slate-700 outline-none focus:border-blue-500 cursor-pointer"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Scheduled">Scheduled</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </div>
                    <div className="flex items-end">
                      <label className="flex items-center gap-2 h-9 px-3 bg-slate-50 border border-slate-200/80 rounded-md cursor-pointer hover:bg-slate-100 transition-colors w-full text-sm text-slate-600">
                        <input 
                          type="checkbox" 
                          checked={notifyCandidate} 
                          onChange={(e) => setNotifyCandidate(e.target.checked)}
                          className="w-3.5 h-3.5 rounded border-slate-300"
                        />
                        <span className="text-xs">Notify</span>
                      </label>
                    </div>
                  </div>

                  <button 
                    onClick={handleScheduleInterview}
                    disabled={isScheduling}
                    className="w-full h-9 bg-blue-600 text-white text-xs font-medium rounded-md flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    {isScheduling ? <Loader2 className="w-4 h-4 animate-spin" /> : <><CheckCircle2 className="w-3.5 h-3.5" /> Schedule</>}
                  </button>
                </div>
              </div>

              {lead.interview_date && (
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-lg flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-slate-500 border border-slate-200/80">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {new Date(lead.interview_date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {new Date(lead.interview_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  <Badge variant={lead.interview_status === 'Scheduled' ? 'blue' : 'zinc'} size="sm">
                    {lead.interview_status}
                  </Badge>
                </div>
              )}
            </div>
          )}

          {activeTab === 'documents' && (
            <div className="space-y-4">
              {(lead.cv_path || lead.passport_path) && (
                <button
                  onClick={handlePreviewAll}
                  className="w-full h-9 bg-blue-600 text-white rounded-md text-xs font-medium flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" /> Preview All Documents
                </button>
              )}

              <div className="space-y-3">
                {/* CV */}
                <div className={`flex items-center justify-between p-4 rounded-lg border transition-colors ${
                  lead.cv_path ? 'bg-white border-slate-200/80 hover:border-slate-300' : 'bg-slate-50 border-slate-100 opacity-50'
                }`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-md flex items-center justify-center ${lead.cv_path ? 'bg-slate-100 text-slate-600' : 'bg-slate-100 text-slate-400'}`}>
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">Curriculum Vitae</p>
                      <p className="text-[11px] text-slate-400">{lead.cv_path ? 'Uploaded' : 'Missing'}</p>
                    </div>
                  </div>
                  {lead.cv_path && (
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => handlePreviewDoc(lead.cv_path, 'cvs', 'CV')} className="h-7 px-2.5 bg-slate-50 text-slate-600 rounded-md text-[11px] font-medium hover:bg-slate-100 transition-colors">Preview</button>
                      <button onClick={() => handleOpenDoc(lead.cv_path, 'cvs')} className="h-7 px-2.5 bg-slate-50 text-slate-600 rounded-md text-[11px] font-medium hover:bg-slate-100 transition-colors">Download</button>
                    </div>
                  )}
                </div>

                {/* Passport */}
                <div className={`flex items-center justify-between p-4 rounded-lg border transition-colors ${
                  lead.passport_path ? 'bg-white border-slate-200/80 hover:border-slate-300' : 'bg-slate-50 border-slate-100 opacity-50'
                }`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-md flex items-center justify-center ${lead.passport_path ? 'bg-slate-100 text-slate-600' : 'bg-slate-100 text-slate-400'}`}>
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">Passport Bio-Page</p>
                      <p className="text-[11px] text-slate-400">{lead.passport_path ? 'Verified' : 'Not provided'}</p>
                    </div>
                  </div>
                  {lead.passport_path && (
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => handlePreviewDoc(lead.passport_path, 'passports', 'Passport')} className="h-7 px-2.5 bg-slate-50 text-slate-600 rounded-md text-[11px] font-medium hover:bg-slate-100 transition-colors">Preview</button>
                      <button onClick={() => handleOpenDoc(lead.passport_path, 'passports')} className="h-7 px-2.5 bg-slate-50 text-slate-600 rounded-md text-[11px] font-medium hover:bg-slate-100 transition-colors">Download</button>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-3 bg-amber-50 rounded-lg border border-amber-100 text-xs text-amber-700">
                <strong>Note:</strong> For foreign deployment, passport validity must exceed 18 months from departure date.
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-4">
              <h4 className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" /> Activity Log
              </h4>
              <div className="space-y-3">
                {activityTimeline.length > 0 ? activityTimeline.map((event) => {
                  const Icon = event.icon;
                  return (
                    <div key={event.id} className="flex items-start gap-3 p-3 rounded-lg border border-slate-100 bg-white hover:border-slate-200/80 transition-colors">
                      <div className="w-8 h-8 rounded-md bg-slate-50 border border-slate-200/80 flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className={`w-3.5 h-3.5 ${event.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-0.5">
                          <h5 className="text-sm font-medium text-slate-900">{event.title}</h5>
                          <span className="text-[10px] text-slate-400 shrink-0 ml-2">
                            {new Date(event.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          </span>
                        </div>
                        {event.desc && <p className="text-xs text-slate-500 leading-relaxed">{event.desc}</p>}
                      </div>
                    </div>
                  );
                }) : (
                  <p className="text-sm text-slate-400">No activity recorded.</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <DocumentViewerModal
        isOpen={docViewerOpen}
        onClose={() => setDocViewerOpen(false)}
        documents={docViewerDocs}
        candidateName={`${lead.first_name} ${lead.last_name}`}
      />
    </div>
  );
}

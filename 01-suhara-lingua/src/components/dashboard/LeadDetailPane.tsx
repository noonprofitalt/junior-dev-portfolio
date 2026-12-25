import React, { useState } from 'react';
import { 
  Award,
  Mic,
  Copy,
  MessageSquare,
  FileText,
  RotateCcw,
  CheckCircle2,
  ShieldAlert,
  Clock,
  ChevronDown,
  Edit3,
  X,
  User,
  ShieldCheck,
  Send,
  Loader2,
  Globe,
  Share2,
  Download
} from 'lucide-react';
import type { LeadSubmission, WhatsAppTemplate } from '../../lib/supabase';
import type { CandidateRecord, CandidateStatus, CEFRLevel } from '../../types/assessment';
import { LeadService } from '../../services/api';
import { useToast } from '../ui/Toast';
import { Badge } from '../ui/Badge';
import { EuropeanDossierModal } from './EuropeanDossierModal';
import { CandidateVoicePlayer } from './CandidateVoicePlayer';
import { generateLeadPDF, generateEuropassPDF } from '../../utils/pdfUtils';
import { computeSkillBreakdown } from '../../lib/scoring';
import { formatTrackLabel } from '../../lib/questions-dulsco';
import { getRetestTrack } from '../../lib/metrics';

interface LeadDetailPaneProps {
  lead: LeadSubmission;
  templates: WhatsAppTemplate[];
  onUpdateStatus: (id: string | number, status: string) => Promise<void>;
  onSendMessage: (lead: LeadSubmission, templateId: string | number) => Promise<void>;
  onClose: () => void;
  onLeadUpdated?: (updatedLead: LeadSubmission) => void;
  onRetestCreated?: () => void;
}

type TabType = 'evaluation' | 'candidate' | 'dossier' | 'notes';

function getCandidateWhatsAppUrl(lead: LeadSubmission): string {
  const raw = (lead.whatsapp || lead.phone || '').replace(/\D/g, '');
  if (!raw) return '';
  let phone = raw;
  if (phone.startsWith('0')) {
    phone = '94' + phone.slice(1);
  } else if (!phone.startsWith('94') && phone.length === 9) {
    phone = '94' + phone;
  }
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const testUrl = lead.token ? `${origin}/t/${lead.token}` : '';
  const isDulsco = (lead.testTrack || '').toUpperCase().includes('DULSCO');
  const text = isDulsco
    ? `Hello ${lead.first_name || 'Candidate'}, please complete your DULSCO English Level 2 Assessment (35 Questions · 50 Marks · 45 Mins) for Suhara Foreign Employment Agency (License L.L. 2185):\n\n${testUrl}\n\nPosition: ${lead.job_category || 'DULSCO Level 2'}\nPlease complete in a quiet room with good internet.`
    : `Hello ${lead.first_name || 'Candidate'}, please complete your English Proficiency & CEFR Assessment for Suhara Foreign Employment Agency (License L.L. 2185):\n\n${testUrl}\n\nPosition: ${lead.job_category || 'General Workplace'}\nPlease complete in a quiet room with good internet.`;
  return `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(text)}`;
}

export function LeadDetailPane(props: LeadDetailPaneProps) {
  return <LeadDetailPaneInner key={props.lead.id} {...props} />;
}

function LeadDetailPaneInner({ 
  lead, 
  templates, 
  onUpdateStatus, 
  onSendMessage, 
  onClose, 
  onLeadUpdated,
  onRetestCreated
}: LeadDetailPaneProps) {
  const [activeTab, setActiveTab] = useState<TabType>('evaluation');
  const [staffNotes, setStaffNotes] = useState(lead.admin_notes || '');
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesSaved, setNotesSaved] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | number | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState<Partial<LeadSubmission>>({
    first_name: lead.first_name || '',
    last_name: lead.last_name || '',
    phone: lead.phone || '',
    whatsapp: lead.whatsapp || '',
    job_category: lead.job_category || '',
    target_country: lead.target_country || '',
    status: lead.status || 'Pending',
    admin_notes: lead.admin_notes || ''
  });
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [showDossierModal, setShowDossierModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [issuingRetest, setIssuingRetest] = useState(false);
  const { showToast } = useToast();

  const getNormalizedStatus = (statusStr?: string | null) => {
    const raw = (statusStr || '').toUpperCase();
    if (raw === 'COMPLETED') return 'Completed';
    if (raw === 'RETEST' || raw.includes('RETEST') || raw.includes('RE-TEST')) return 'Retest';
    if (raw === 'FLAGGED') return 'Flagged';
    if (raw === 'SHORTLISTED' || raw === 'CLIENT-READY' || raw.includes('READY')) return 'Client-Ready';
    if (raw === 'REJECTED' || raw.includes('DISQUALIF')) return 'Rejected';
    return 'Pending';
  };

  const [currentStatus, setCurrentStatus] = useState<string>(() => getNormalizedStatus(lead.status));

  const handleStatusSelect = async (newStatus: string) => {
    const prev = currentStatus;
    setCurrentStatus(newStatus); // Instant optimistic update
    try {
      await onUpdateStatus(lead.id, newStatus);
    } catch {
      setCurrentStatus(prev); // Revert on failure
    }
  };

  const testUrl = typeof window !== 'undefined' && lead.token 
    ? `${window.location.origin}/t/${lead.token}` 
    : '';

  const handleCopyLink = () => {
    if (!testUrl) return;
    navigator.clipboard.writeText(testUrl);
    setCopiedLink(true);
    showToast('Candidate assessment link copied to clipboard', 'success');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyRef = () => {
    navigator.clipboard.writeText(`Ref: #${lead.id}`);
    setCopiedRef(true);
    showToast(`Copied Ref: #${lead.id}`, 'success');
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const handleIssueRetest = async () => {
    if (issuingRetest) return;
    setIssuingRetest(true);
    try {
      const nextTrack = getRetestTrack(lead.testTrack, lead.token);
      const fullName = `${lead.first_name || ''} ${lead.last_name || ''}`.trim() || 'Candidate';
      const res = await fetch('/api/candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          targetRole: lead.job_category || formatTrackLabel(nextTrack),
          branchName: lead.city || 'Kurunegala Head Office',
          phone: lead.whatsapp || lead.phone || '',
          testTrack: nextTrack,
          isPractice: Boolean(lead.isPractice || (lead.token || '').startsWith('qa-selftest-')),
        }),
      });
      const data = await res.json();
      if (!data.success || !data.candidate) {
        showToast(data.error || 'Failed to issue re-test link', 'error');
        return;
      }

      const freshUrl =
        typeof window !== 'undefined'
          ? `${window.location.origin}/t/${data.candidate.token}`
          : `/t/${data.candidate.token}`;

      navigator.clipboard?.writeText(freshUrl).catch(() => {});

      // Mark previous completed/flagged attempt as Retest so applicant tracking stays accurate
      if (currentStatus !== 'Retest') {
        await onUpdateStatus(lead.id, 'Retest').catch(() => {});
      }

      showToast(
        `Fresh re-test (${formatTrackLabel(nextTrack)}) created & copied`,
        'success'
      );

      if (lead.whatsapp || lead.phone) {
        const rawPhone = (lead.whatsapp || lead.phone || '').replace(/\D/g, '');
        const normPhone = rawPhone.startsWith('0')
          ? `94${rawPhone.slice(1)}`
          : rawPhone.length === 9 && !rawPhone.startsWith('94')
          ? `94${rawPhone}`
          : rawPhone;
        const msg = `Hello ${lead.first_name || 'Candidate'}, a fresh re-test link (${formatTrackLabel(nextTrack)}) has been issued for you by Suhara Foreign Employment Agency (License L.L. 2185):\n\n${freshUrl}\n\nPlease complete it in a quiet room without switching tabs.`;
        window.open(`https://wa.me/${normPhone}?text=${encodeURIComponent(msg)}`, '_blank');
      }

      onRetestCreated?.();
    } catch {
      showToast('Failed to issue re-test', 'error');
    } finally {
      setIssuingRetest(false);
    }
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      const updated = await LeadService.updateLead(lead.id, { admin_notes: staffNotes });
      setNotesSaved(true);
      showToast('Staff evaluation notes saved', 'success');
      if (onLeadUpdated) onLeadUpdated(updated);
      setTimeout(() => setNotesSaved(false), 2500);
    } catch {
      showToast('Failed to save staff notes', 'error');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingEdit(true);
    try {
      const updated = await LeadService.updateLead(lead.id, editFormData);
      showToast('Candidate details updated', 'success');
      setIsEditing(false);
      if (onLeadUpdated) onLeadUpdated(updated);
    } catch {
      showToast('Failed to update candidate details', 'error');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const att = lead.candidateRecord?.attempt;
  const spokenAudioUrl = lead.spokenAudio || att?.spokenAudio;
  const skillSummary = computeSkillBreakdown(att);
  const cefrScore = lead.scorePercentage ?? att?.scorePercentage ?? att?.earnedMarks;
  const cefrLevel = lead.cefrLevel || att?.cefrLevel || (cefrScore !== undefined ? (cefrScore >= 80 ? 'C1' : cefrScore >= 60 ? 'B2' : cefrScore >= 45 ? 'B1' : cefrScore >= 30 ? 'A2' : 'A1') : null);
  const tabSwitches = lead.tabSwitchCount ?? att?.tabSwitchCount ?? 0;

  const TABS: { id: TabType; label: string; icon: React.ElementType }[] = [
    { id: 'evaluation', label: 'Evaluation', icon: Award },
    { id: 'candidate', label: 'Candidate', icon: User },
    { id: 'dossier', label: 'Report', icon: Globe },
    { id: 'notes', label: 'Notes', icon: FileText },
  ];

  const rawStatus = (lead.status || '').toUpperCase();
  const normalizedStatus = 
    rawStatus === 'COMPLETED' ? 'Completed' :
    rawStatus === 'RETEST' || lead.status === 'Retest' || lead.status === 'Requires Re-test' ? 'Retest' :
    rawStatus === 'FLAGGED' || lead.status === 'Flagged' ? 'Flagged' :
    rawStatus === 'SHORTLISTED' || rawStatus === 'CLIENT-READY' || lead.status === 'Client-Ready' ? 'Client-Ready' :
    rawStatus === 'REJECTED' || lead.status === 'Rejected' ? 'Rejected' :
    'Pending';

  return (
    <div className="flex flex-col h-full min-h-0 bg-white font-sans overflow-hidden border-l border-slate-200">
      {/* Clean Compact Header */}
      <div className="p-4 border-b border-slate-100 bg-white shrink-0 space-y-3">
        {/* Row 1: Candidate Identity & Core Actions */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center text-xs font-bold shrink-0">
              {(lead.first_name || 'U')[0]}{(lead.last_name || '')[0] || ''}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-800 truncate leading-tight">
                {lead.first_name} {lead.last_name}
              </h2>
              <p className="text-[11px] text-slate-500 truncate mt-0.5 font-medium">
                {lead.job_category || formatTrackLabel(lead.testTrack)}{lead.target_country ? ` · ${lead.target_country}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Status Selector with Instant Optimistic UI Sync */}
            <div className="relative">
              <select 
                value={currentStatus}
                onChange={(e) => handleStatusSelect(e.target.value)}
                style={{ WebkitAppearance: 'none', MozAppearance: 'none', appearance: 'none' }}
                className="h-8 text-xs font-semibold bg-slate-50 border border-slate-200 text-slate-800 pl-2.5 pr-6 rounded-xl hover:border-slate-300 transition-colors cursor-pointer appearance-none outline-none focus:border-blue-500 shadow-2xs"
              >
                <option value="Pending">Pending Test</option>
                <option value="Completed">Completed</option>
                <option value="Client-Ready">Client-Ready (B1–C2)</option>
                <option value="Flagged">⚠️ Flagged</option>
                <option value="Retest">Requires Re-test</option>
                <option value="Rejected">Disqualified</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none" />
            </div>

            <button
              onClick={() => setIsEditing(!isEditing)}
              className={`w-8 h-8 flex items-center justify-center rounded-xl transition-all cursor-pointer outline-none focus:outline-none ${
                isEditing 
                  ? 'bg-slate-100 text-slate-800 border border-slate-300 shadow-2xs' 
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
              title={isEditing ? 'Cancel Edit' : 'Edit Candidate'}
            >
              {isEditing ? <RotateCcw className="w-3.5 h-3.5 text-slate-700" /> : <Edit3 className="w-3.5 h-3.5 text-blue-600" />}
            </button>

            <button 
              type="button"
              onClick={onClose} 
              aria-label="Close"
              className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer outline-none focus:outline-none"
              title="Close Panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Row 2: Action Button Strip (Test Link | WhatsApp | Re-test | PDF) */}
        <div className="grid grid-cols-4 gap-1.5">
          {testUrl ? (
            <button 
              type="button"
              onClick={handleCopyLink}
              className="duo-btn duo-btn-outline h-8 px-2 text-xs flex items-center justify-center gap-1 font-semibold"
              title="Copy Assessment URL"
            >
              {copiedLink ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
              <span className="truncate">{copiedLink ? 'Copied' : 'Test Link'}</span>
            </button>
          ) : (
            <div />
          )}

          {(lead.whatsapp || lead.phone) ? (
            <a 
              href={getCandidateWhatsAppUrl(lead)} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="duo-btn duo-btn-outline h-8 px-2 text-xs flex items-center justify-center gap-1 font-semibold"
              title="Open WhatsApp chat with assessment invite"
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
              <span className="truncate">WhatsApp</span>
            </a>
          ) : (
            <div />
          )}

          <button 
            type="button"
            onClick={handleIssueRetest}
            disabled={issuingRetest}
            className="duo-btn duo-btn-outline h-8 px-2 text-xs flex items-center justify-center gap-1 font-semibold cursor-pointer disabled:opacity-60"
            title="Issue a fresh re-test link (auto-swaps DULSCO QB1/QB2)"
          >
            {issuingRetest ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />
            ) : (
              <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
            )}
            <span className="truncate">Re-test</span>
          </button>

          <button 
            type="button"
            onClick={() => generateLeadPDF(lead)}
            className="duo-btn duo-btn-outline h-8 px-2 text-xs flex items-center justify-center gap-1 font-semibold"
            title="Download PDF Score Slip"
          >
            <FileText className="w-3.5 h-3.5 text-slate-500" />
            <span className="truncate">PDF</span>
          </button>
        </div>

        {/* Row 3: Modern 4-Segment Tab Control */}
        <div className="grid grid-cols-4 p-1 bg-slate-100 rounded-xl select-none">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setActiveTab(tab.id);
                }}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs transition-all cursor-pointer outline-none focus:outline-none ${
                  isActive
                    ? 'bg-white text-emerald-800 shadow-2xs font-bold border border-slate-200/80'
                    : 'text-slate-500 hover:text-slate-800 font-medium'
                }`}
              >
                <tab.icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Scrollable Content Container (Smooth vertical scrolling) */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 min-h-0 space-y-4 custom-scrollbar">
        {isEditing ? (
          <form onSubmit={handleSaveEdit} className="space-y-4 bg-slate-50/70 p-4 rounded-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Edit3 className="w-3.5 h-3.5 text-blue-600" /> Edit Candidate Record
              </h4>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="h-7 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 text-xs font-semibold cursor-pointer shadow-2xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="duo-btn duo-btn-green h-7 px-3 text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-60 shadow-xs"
                >
                  {isSavingEdit ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
                  <span>Save</span>
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">First Name</label>
                <input
                  type="text"
                  required
                  value={editFormData.first_name || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, first_name: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Last Name</label>
                <input
                  type="text"
                  required
                  value={editFormData.last_name || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, last_name: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Phone</label>
                <input
                  type="tel"
                  required
                  value={editFormData.phone || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">WhatsApp</label>
                <input
                  type="tel"
                  value={editFormData.whatsapp || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, whatsapp: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-blue-500"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Target Role / Trade</label>
                <input
                  type="text"
                  value={editFormData.job_category || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, job_category: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-blue-500"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Target European Destination</label>
                <input
                  type="text"
                  placeholder="e.g. Romania, Poland, Malta"
                  value={editFormData.target_country || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, target_country: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="sticky bottom-0 bg-slate-50/95 py-2.5 z-10 flex items-center justify-end gap-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="h-8 px-3 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-slate-900 text-xs font-semibold cursor-pointer shadow-2xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingEdit}
                className="duo-btn duo-btn-green h-8 px-4 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-xs"
              >
                {isSavingEdit ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>Save</span>
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* TAB 1: EVALUATION & VOICE */}
            {activeTab === 'evaluation' && (
              <div className="space-y-3">
                {/* CEFR Grade Card (Clean Minimal Card) */}
                <div className="duo-card p-4 bg-white border border-slate-200 text-slate-800">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                        <Award className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 tracking-tight">English Test Result</h4>
                        <p className="text-[10px] text-slate-500 font-medium">International CEFR Level</p>
                      </div>
                    </div>

                    {cefrLevel ? (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                        Level {cefrLevel}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-50 text-slate-500 border border-slate-200">
                        Test Pending
                      </span>
                    )}
                  </div>

                  {/* Score Progress */}
                  {cefrScore !== undefined && (
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-1.5 mb-2.5">
                      <div className="flex justify-between items-center text-xs font-semibold">
                        <span className="text-slate-500">
                          {att?.dulscoMeta ? `DULSCO Level 2 (${att.dulscoMeta.bank})` : 'Standardized Score'}
                        </span>
                        <span className="text-slate-800 font-mono font-bold">
                          {att?.earnedMarks ?? cefrScore}{' '}
                          <span className="text-slate-500 text-[11px] font-normal">
                            / {att?.totalMarks ?? 100} Marks
                          </span>{' '}
                          ({cefrScore}%)
                        </span>
                      </div>
                      {att?.dulscoMeta && (
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-slate-500">Pass Criterion (&gt; 70%)</span>
                          <span
                            className={`px-2 py-0.5 rounded-full border ${
                              att.dulscoMeta.passedLevel2
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {att.dulscoMeta.passedLevel2 ? 'Level 2 Pass' : 'Level 1 (< 70%)'}
                          </span>
                        </div>
                      )}
                      <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                        <div 
                          className="bg-emerald-600 h-full rounded-full transition-all duration-500" 
                          style={{ width: `${Math.min(100, Math.max(0, cefrScore))}%` }} 
                        />
                      </div>
                    </div>
                  )}

                  {/* 4 Skills Breakdown */}
                  {att ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-2.5">
                      {skillSummary.skills.map((sk) => (
                        <div key={sk.key} className="bg-slate-50 p-2 rounded-xl text-center border border-slate-200">
                          <span className="block text-[10px] text-slate-500 font-medium truncate">{sk.label}</span>
                          <span className="text-xs font-bold text-slate-800 font-mono">
                            {sk.earned}/{sk.max}
                          </span>
                          <span className="block text-[9px] text-slate-400 font-mono">({sk.pct}%)</span>
                        </div>
                      ))}
                    </div>
                  ) : cefrScore !== undefined ? (
                    <div className="grid grid-cols-4 gap-1.5 mb-2.5">
                      <div className="bg-slate-50 p-2 rounded-xl text-center border border-slate-200">
                        <span className="block text-[10px] text-slate-500 font-medium">Grammar</span>
                        <span className="text-xs font-bold text-slate-800 font-mono">
                          {Math.round((cefrScore * 25) / 100)}/25
                        </span>
                        <span className="block text-[9px] text-slate-400 font-mono">({Math.round(cefrScore)}%)</span>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-xl text-center border border-slate-200">
                        <span className="block text-[10px] text-slate-500 font-medium">Vocab</span>
                        <span className="text-xs font-bold text-slate-800 font-mono">
                          {Math.round((cefrScore * 25) / 100)}/25
                        </span>
                        <span className="block text-[9px] text-slate-400 font-mono">({Math.round(cefrScore)}%)</span>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-xl text-center border border-slate-200">
                        <span className="block text-[10px] text-slate-500 font-medium">Reading</span>
                        <span className="text-xs font-bold text-slate-800 font-mono">
                          {Math.round((cefrScore * 25) / 100)}/25
                        </span>
                        <span className="block text-[9px] text-slate-400 font-mono">({Math.round(cefrScore)}%)</span>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-xl text-center border border-slate-200">
                        <span className="block text-[10px] text-slate-500 font-medium">Listening</span>
                        <span className="text-xs font-bold text-slate-800 font-mono">
                          {Math.round((cefrScore * 25) / 100)}/25
                        </span>
                        <span className="block text-[9px] text-slate-400 font-mono">({Math.round(cefrScore)}%)</span>
                      </div>
                    </div>
                  ) : null}

                  {/* Examiner Remarks */}
                  {att?.candidateRemarks && (
                    <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">
                        <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                        <span>Official Examiner Remarks</span>
                      </div>
                      <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200/80 p-2.5 rounded-lg leading-relaxed font-medium italic">
                        &ldquo;{att.candidateRemarks}&rdquo;
                      </p>
                    </div>
                  )}

                  {/* Strengths & Weaknesses */}
                  {((att?.strengths && att.strengths.length > 0) || (att?.weaknesses && att.weaknesses.length > 0)) && (
                    <div className="mt-2.5 pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px]">
                      {att?.strengths && att.strengths.length > 0 && (
                        <div className="bg-emerald-50/60 border border-emerald-200/60 p-2 rounded-lg">
                          <span className="block font-semibold text-emerald-800 text-[10px] uppercase tracking-wider mb-1">Key Strengths</span>
                          <ul className="space-y-0.5 text-slate-700">
                            {att.strengths.map((s: string, i: number) => (
                              <li key={i} className="flex items-start gap-1">
                                <span className="text-emerald-600">•</span>
                                <span>{s}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {att?.weaknesses && att.weaknesses.length > 0 && (
                        <div className="bg-amber-50/60 border border-amber-200/60 p-2 rounded-lg">
                          <span className="block font-semibold text-amber-800 text-[10px] uppercase tracking-wider mb-1">Focus Areas</span>
                          <ul className="space-y-0.5 text-slate-700">
                            {att.weaknesses.map((w: string, i: number) => (
                              <li key={i} className="flex items-start gap-1">
                                <span className="text-amber-600">•</span>
                                <span>{w}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Optional Writing Response (if candidate completed it) */}
                {att?.writingResponse?.text && (
                  <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-sky-600" />
                        <h4 className="text-xs font-semibold text-slate-800">Optional Writing Sample</h4>
                      </div>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200">
                        {att.writingResponse.wordCount} words
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      {att.writingResponse.topic}
                    </div>
                    <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200/80 rounded-lg p-2.5 whitespace-pre-wrap leading-relaxed">
                      {att.writingResponse.text}
                    </p>
                  </div>
                )}

                {/* 60-Second Spoken Voice Recording */}
                {spokenAudioUrl ? (
                  <CandidateVoicePlayer
                    spokenAudio={spokenAudioUrl}
                    candidateName={`${lead.first_name || 'candidate'}_${lead.last_name || ''}`.trim()}
                    candidateId={lead.id}
                  />
                ) : (
                  <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs space-y-2 text-center">
                    <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                      <Mic className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-semibold text-slate-600">Candidate has not recorded voice test yet.</p>
                    <p className="text-[10px] text-slate-400">Voice clip will appear here once candidate completes the speaking section.</p>
                  </div>
                )}

                {/* Cheating & Tab Switch Check */}
                <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-slate-500" />
                      <h4 className="text-xs font-semibold text-slate-800">Cheating &amp; Tab Switch Check</h4>
                    </div>
                    {tabSwitches === 0 ? (
                      <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" /> Clean (0 Switches)
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-300">
                        <ShieldAlert className="w-3 h-3" /> {tabSwitches} Switch(es)
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5 mb-2.5">
                    {tabSwitches === 0 
                      ? 'The candidate stayed on the test page. No cheating detected.' 
                      : `The candidate left the test page ${tabSwitches} time(s). You can send a new test if needed.`
                    }
                  </p>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-medium text-slate-800 block">Re-test Candidate</span>
                      <span className="text-[10px] text-slate-400">Cancel old test and send new link</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleIssueRetest}
                      className="duo-btn duo-btn-outline h-8 px-2.5 text-xs font-semibold flex items-center gap-1.5"
                      title="Send a new test link to this candidate"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
                      <span>Send New Test</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: CANDIDATE & TEST DISPATCH */}
            {activeTab === 'candidate' && (
              <div className="space-y-4">
                {/* Profile Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3">
                  <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-blue-600" /> Candidate Profile
                  </h4>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-medium">Candidate Reference ID</span>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200 select-all">
                          #{lead.id}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyRef}
                          className="p-1 text-slate-400 hover:text-emerald-600 rounded hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Copy Ref ID"
                        >
                          {copiedRef ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-medium">Full Name</span>
                      <span className="font-semibold text-slate-800 block mt-1">{lead.first_name} {lead.last_name}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-medium">Phone Number</span>
                      <a href={`tel:${lead.phone}`} className="font-semibold text-emerald-700 hover:underline block mt-0.5">{lead.phone || '—'}</a>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-medium">Target Role / Trade</span>
                      <span className="font-semibold text-slate-800 block mt-0.5">{lead.job_category || 'General Workplace'}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-[10px] text-slate-400 block font-medium">Target Country</span>
                      <span className="font-semibold text-slate-800 block mt-0.5">{lead.target_country || 'Europe (General)'}</span>
                    </div>
                  </div>
                </div>

                {/* Test Dispatch & URL */}
                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3">
                  <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Share2 className="w-3.5 h-3.5 text-blue-600" /> Assessment Link & Dispatch
                  </h4>
                  
                  {testUrl ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <input 
                          type="text" 
                          readOnly 
                          value={testUrl} 
                          className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-700 outline-none select-all"
                        />
                        <button
                          type="button"
                          onClick={handleCopyLink}
                          className="duo-btn duo-btn-green h-8 px-3 text-xs font-semibold shrink-0"
                        >
                          {copiedLink ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Token: <span className="font-mono text-slate-600 font-semibold">{lead.token}</span> · Valid for Kurunegala Operations Desk
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">No token generated yet. Click &quot;Send Test Link&quot; to issue a new test URL.</p>
                  )}
                </div>

                {/* WhatsApp Template Sender */}
                {templates.length > 0 && lead.whatsapp && (
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3">
                    <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-600" /> WhatsApp Template Dispatcher
                    </h4>
                    <div className="space-y-2">
                      <select
                        value={selectedTemplateId || ''}
                        onChange={(e) => setSelectedTemplateId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 outline-none"
                      >
                        <option value="">Select a WhatsApp message template...</option>
                        {templates.map((t) => (
                          <option key={t.id} value={t.id}>{t.title}</option>
                        ))}
                      </select>

                      {selectedTemplateId && (
                        <button
                          type="button"
                          onClick={() => onSendMessage(lead, selectedTemplateId)}
                          className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Dispatch via WhatsApp</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: EUROPEAN REPORT */}
            {activeTab === 'dossier' && (
              <div className="space-y-4">
                <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-800">European Test Report</h4>
                      <p className="text-[10px] text-slate-400">SLBFE License L.L. 2185 Certification</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowDossierModal(true)}
                      className="duo-btn duo-btn-outline h-8 px-3 text-xs font-semibold text-blue-700 border-blue-200 bg-blue-50/50 hover:bg-blue-50 whitespace-nowrap"
                    >
                      Open Report
                    </button>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200/80 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-normal">Candidate Name</span>
                      <span className="font-medium text-slate-900">{lead.first_name} {lead.last_name}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-normal">CEFR English Level</span>
                      <span className="font-mono font-medium text-blue-700">{cefrLevel || 'Pending'}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-normal">Score Benchmark</span>
                      <span className="font-mono font-medium text-slate-900">{cefrScore ?? '—'}%</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-normal">Verification QR</span>
                      <span className="text-emerald-700 font-medium">Valid</span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => generateEuropassPDF(lead)}
                      className="flex-1 h-8 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                    >
                      <Globe className="w-3.5 h-3.5 text-blue-600" />
                      <span>Europass CV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => generateLeadPDF(lead)}
                      className="flex-1 h-8 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5 text-slate-600" />
                      <span>Score Slip</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: STAFF NOTES & DECISION */}
            {activeTab === 'notes' && (
              <div className="space-y-4">
                <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-800">Staff Notes</h4>
                      <p className="text-[10px] text-slate-400">Internal notes for office staff</p>
                    </div>
                    {notesSaved && (
                      <span className="text-[10px] font-normal text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Saved
                      </span>
                    )}
                  </div>

                  <textarea
                    rows={4}
                    value={staffNotes}
                    onChange={(e) => setStaffNotes(e.target.value)}
                    placeholder="Enter candidate fluency observations, spoken clarity, or specific job deployment suitability..."
                    className="duo-input w-full p-2.5 text-xs text-[#4b4b4b] leading-relaxed resize-none"
                  />

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={handleSaveNotes}
                      disabled={savingNotes}
                      className="duo-btn duo-btn-green h-8 px-4 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
                    >
                      {savingNotes ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                      <span>Save Notes</span>
                    </button>
                  </div>
                </div>

                {/* Timeline / Audit */}
                <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs space-y-2">
                  <h4 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-500" /> Test History
                  </h4>
                  <div className="space-y-2 text-xs text-slate-600 pt-1">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Reference ID:</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-semibold text-slate-800">#{lead.id}</span>
                        <button
                          type="button"
                          onClick={handleCopyRef}
                          className="p-1 text-slate-400 hover:text-emerald-600 transition-colors cursor-pointer"
                          title="Copy Ref ID"
                        >
                          {copiedRef ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Candidate Enrolled:</span>
                      <span className="font-medium text-slate-800">
                        {lead.created_at ? new Date(lead.created_at).toLocaleString() : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Current Status:</span>
                      <span className="font-semibold text-blue-700">{lead.status || 'Pending'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Kurunegala Desk:</span>
                      <span className="text-slate-700">License L.L. 2185</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* European Sponsor Dossier Modal */}
      {showDossierModal && (
        <EuropeanDossierModal
          isOpen={showDossierModal}
          candidate={
            lead.candidateRecord
              ? {
                  ...lead.candidateRecord,
                  attempt: lead.candidateRecord.attempt
                    ? {
                        ...lead.candidateRecord.attempt,
                        spokenAudio: lead.spokenAudio || lead.candidateRecord.attempt.spokenAudio
                      }
                    : undefined
                }
              : ({
                  id: String(lead.id),
                  fullName: `${lead.first_name || ''} ${lead.last_name || ''}`.trim() || 'Candidate',
                  targetRole: lead.job_category || 'General Workplace English',
                  branchName: 'Kurunegala Head Office',
                  token: lead.token || `token-${lead.id}`,
                  phone: lead.phone || undefined,
                  testTrack: lead.testTrack || 'GENERAL',
                  status: (lead.status as CandidateStatus) || 'COMPLETED',
                  staffNotes: lead.admin_notes || undefined,
                  createdAt: lead.created_at || new Date().toISOString(),
                  attempt: {
                    id: `attempt-${lead.id}`,
                    candidateId: String(lead.id),
                    startedAt: lead.created_at || new Date().toISOString(),
                    submittedAt: lead.created_at || new Date().toISOString(),
                    timeSpentSeconds: 1574,
                    tabSwitchCount: lead.tabSwitchCount || 0,
                    totalQuestions: 24,
                    correctCount: Math.round(((lead.scorePercentage ?? 70) / 100) * 24),
                    scorePercentage: lead.scorePercentage || 0,
                    totalMarks: 100,
                    earnedMarks: lead.scorePercentage || 0,
                    cefrLevel: (lead.cefrLevel as CEFRLevel) || 'A1',
                    workplaceReadiness: 'Moderate Proficiency',
                    grammarScore: lead.scorePercentage || 0,
                    vocabularyScore: lead.scorePercentage || 0,
                    readingScore: lead.scorePercentage || 0,
                    listeningScore: lead.scorePercentage || 0,
                    spokenAudio: lead.spokenAudio || undefined,
                  },
                } as CandidateRecord)
          }
          onClose={() => setShowDossierModal(false)}
        />
      )}
    </div>
  );
}

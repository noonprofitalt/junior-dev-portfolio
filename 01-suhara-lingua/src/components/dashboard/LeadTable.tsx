import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Clock, 
  MapPin, 
  Eye, 
  Phone, 
  MessageCircle, 
  X, 
  SlidersHorizontal,
  Globe,
  Check,
  Award,
  Mic,
  ShieldCheck,
  ShieldAlert,
  Copy,
  ExternalLink
} from 'lucide-react';
import type { LeadSubmission } from '../../lib/supabase';
import { Badge } from '../ui/Badge';
import { getStatusColor as getStatusColorUI } from '../../utils/constants';
import { matchesCandidateQuery, getCandidateMatchScore } from '../../utils/searchUtils';

function renderLeagueCefr(lvl?: string) {
  const u = (lvl || '').toUpperCase();
  if (u === 'C1' || u === 'C2') {
    return (
      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
        {u}
      </span>
    );
  }
  if (u === 'B2') {
    return (
      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
        B2
      </span>
    );
  }
  if (u === 'B1') {
    return (
      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
        B1
      </span>
    );
  }
  if (u === 'A2') {
    return (
      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
        A2
      </span>
    );
  }
  return (
    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-50 text-slate-600 border border-slate-200">
      {u || 'A1'}
    </span>
  );
}

type BadgeVariant = 'blue' | 'emerald' | 'orange' | 'red' | 'zinc' | 'indigo';

interface LeadTableProps {
  leads: LeadSubmission[];
  loading: boolean;
  onView: (lead: LeadSubmission) => void;
  onDelete?: (lead: LeadSubmission) => void;
  onUpdateStatus?: (id: string | number, status: string) => void;
  selectedIds: Set<string | number>;
  activeLeadId?: string | number | null;
  onToggleSelection: (id: string | number) => void;
  onToggleAll: (currentLeads: LeadSubmission[]) => void;
  onBulkWhatsApp?: () => void;
  onBulkStatus?: () => void;
  onBulkDelete?: () => void;
  onClearSelection?: () => void;
  isCompact?: boolean;
  userRole?: 'Admin' | 'Staff';
}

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

export function LeadTable({ 
  leads, 
  loading, 
  onView, 
  selectedIds, 
  activeLeadId,
  onToggleSelection, 
  onToggleAll,
  onBulkWhatsApp,
  onBulkStatus,
  onBulkDelete,
  onClearSelection,
  isCompact = false,
}: LeadTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filterTrack, setFilterTrack] = useState('');
  const [filterCefr, setFilterCefr] = useState('');
  const [filterIntegrity, setFilterIntegrity] = useState('');
  const [filterAudio, setFilterAudio] = useState('');
  const [copiedRefId, setCopiedRefId] = useState<string | number | null>(null);

  const filtered = useMemo(() => {
    let rows = [...leads];

    if (filterTrack) {
      const qTrack = filterTrack.toLowerCase();
      rows = rows.filter(l => 
        (l.job_category && l.job_category.toLowerCase().includes(qTrack)) ||
        (l.testTrack && l.testTrack.toLowerCase().includes(qTrack))
      );
    }

    if (filterCefr) {
      if (filterCefr === 'pending') {
        rows = rows.filter(l => !l.cefrLevel && l.scorePercentage === undefined);
      } else {
        rows = rows.filter(l => (l.cefrLevel || '').toUpperCase() === filterCefr.toUpperCase());
      }
    }

    if (filterIntegrity === 'clean') {
      rows = rows.filter(l => (l.tabSwitchCount || 0) === 0);
    } else if (filterIntegrity === 'flagged') {
      rows = rows.filter(l => (l.tabSwitchCount || 0) > 0);
    }

    if (filterAudio === 'recorded') {
      rows = rows.filter(l => Boolean(l.spokenAudio || l.candidateRecord?.attempt?.spokenAudio));
    } else if (filterAudio === 'pending') {
      rows = rows.filter(l => !Boolean(l.spokenAudio || l.candidateRecord?.attempt?.spokenAudio));
    }

    if (searchTerm) {
      rows = rows.filter(l => matchesCandidateQuery(l, searchTerm));
    }

    return rows.sort((a, b) => {
      if (searchTerm) {
        const scoreA = getCandidateMatchScore(a, searchTerm);
        const scoreB = getCandidateMatchScore(b, searchTerm);
        if (scoreA !== scoreB) return scoreB - scoreA;
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [leads, searchTerm, filterTrack, filterCefr, filterIntegrity, filterAudio]);

  const getStatusColor = (status: string): BadgeVariant => {
    return getStatusColorUI(status) as BadgeVariant;
  };

  const activeFilterCount = [filterTrack, filterCefr, filterIntegrity, filterAudio].filter(Boolean).length;

  return (
    <div className="flex flex-col h-full min-h-0 bg-white font-sans overflow-hidden">
      {/* Top Search & Filter toolbar */}
      <div className="p-3 border-b border-[#e5e5e5] flex items-center justify-between gap-3 shrink-0">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#afafaf]" />
          <input 
            type="text"
            placeholder="Search candidates..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="duo-input pl-8.5 pr-8 h-8.5 text-xs font-bold"
          />
          {searchTerm && (
            <button onClick={() => setSearchTerm('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#afafaf] hover:text-[#4b4b4b] cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`duo-btn ${
              showFilters || activeFilterCount > 0 
                ? 'duo-btn-green' 
                : 'duo-btn-outline'
            } h-8 px-2.5 text-xs flex items-center gap-1.5`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-bold bg-blue-600 text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Floating Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="bg-emerald-50/90 border-y border-emerald-200 text-emerald-800 px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="font-bold bg-emerald-600 text-white px-2.5 py-0.5 rounded-full text-[11px]">
              {selectedIds.size} Selected
            </span>
            <button 
              onClick={() => onClearSelection?.()} 
              className="text-[#777777] hover:text-[#4b4b4b] font-bold cursor-pointer text-xs"
            >
              Deselect All
            </button>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            {onBulkWhatsApp && (
              <button 
                onClick={onBulkWhatsApp}
                className="duo-btn duo-btn-green py-1 px-2.5 text-xs flex items-center gap-1"
              >
                <MessageCircle className="w-3.5 h-3.5" /> <span>Bulk WhatsApp</span>
              </button>
            )}
            {onBulkStatus && (
              <button 
                onClick={onBulkStatus}
                className="duo-btn duo-btn-outline py-1 px-2.5 text-xs font-bold"
              >
                Update Status
              </button>
            )}
            {onBulkDelete && (
              <button 
                onClick={onBulkDelete}
                className="duo-btn duo-btn-red py-1 px-2.5 text-xs font-bold"
              >
                Delete
              </button>
            )}
          </div>
        </div>
      )}

      {/* Relevant Language Assessment Filter Panel */}
      {showFilters && (
        <div className="p-3 sm:p-3.5 bg-[#f7f7f7] border-b border-[#e5e5e5] grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 sm:gap-3 items-end shrink-0">
          <div className="space-y-1 col-span-1">
            <label className="text-[10px] font-black text-[#777777] uppercase tracking-wider block">Job Type</label>
            <select 
              value={filterTrack}
              onChange={(e) => setFilterTrack(e.target.value)}
              className="duo-input h-8 text-xs font-bold sm:min-w-[140px]"
            >
              <option value="">All Jobs</option>
              <option value="DULSCO">DULSCO English Level 2</option>
              <option value="General">General Workplace</option>
              <option value="Hospitality">Hospitality &amp; Care</option>
              <option value="Industrial">Industrial &amp; Construction</option>
            </select>
          </div>

          <div className="space-y-1 col-span-1">
            <label className="text-[10px] font-black text-[#777777] uppercase tracking-wider block">English Level</label>
            <select 
              value={filterCefr}
              onChange={(e) => setFilterCefr(e.target.value)}
              className="duo-input h-8 text-xs font-bold sm:min-w-[130px]"
            >
              <option value="">All Levels</option>
              <option value="C2">C2 - Fluent</option>
              <option value="C1">C1 - Advanced</option>
              <option value="B2">B2 - Ready for Europe</option>
              <option value="B1">B1 - Intermediate</option>
              <option value="A2">A2 - Basic</option>
              <option value="A1">A1 - Beginner</option>
              <option value="pending">Waiting for Test</option>
            </select>
          </div>

          <div className="space-y-1 col-span-1">
            <label className="text-[10px] font-black text-[#777777] uppercase tracking-wider block">Voice Test</label>
            <select 
              value={filterAudio}
              onChange={(e) => setFilterAudio(e.target.value)}
              className="duo-input h-8 text-xs font-bold sm:min-w-[130px]"
            >
              <option value="">All</option>
              <option value="recorded">Voice Recorded</option>
              <option value="pending">Not Recorded</option>
            </select>
          </div>

          <div className="space-y-1 col-span-1">
            <label className="text-[10px] font-black text-[#777777] uppercase tracking-wider block">Tab Switches</label>
            <select 
              value={filterIntegrity}
              onChange={(e) => setFilterIntegrity(e.target.value)}
              className="duo-input h-8 text-xs font-bold sm:min-w-[130px]"
            >
              <option value="">All Tests</option>
              <option value="clean">Clean (0 Tab Switches)</option>
              <option value="flagged">⚠️ Switched Tabs</option>
            </select>
          </div>

          {activeFilterCount > 0 && (
            <button
              onClick={() => {
                setFilterTrack('');
                setFilterCefr('');
                setFilterAudio('');
                setFilterIntegrity('');
              }}
              className="duo-btn duo-btn-outline h-8 px-3 text-xs"
            >
              Reset Filters
            </button>
          )}
        </div>
      )}

      {/* Table Column Headers */}
      <div className="bg-[#f7f7f7] border-b border-[#e5e5e5] px-3 py-2 flex items-center text-[11px] font-black text-[#777777] uppercase tracking-wider shrink-0 select-none">
        <div className="w-8 shrink-0 flex items-center justify-center">
          <input 
            type="checkbox"
            checked={filtered.length > 0 && filtered.every(l => selectedIds.has(l.id))}
            onChange={() => onToggleAll(filtered)}
            className="w-4 h-4 rounded border-2 border-[#e5e5e5] text-[#58cc02] focus:ring-[#58cc02] cursor-pointer"
          />
        </div>
        <div className="flex-1 min-w-0 pr-4">Candidate</div>
        {!isCompact && (
          <>
            <div className="w-28 hidden md:block">Score</div>
            <div className="w-24 hidden lg:block">Voice</div>
            <div className="w-24 hidden sm:block">Status</div>
            <div className="w-24 hidden xl:block">Date</div>
          </>
        )}
        <div className="w-36 text-right pr-2 shrink-0">Action</div>
      </div>

      {/* Table Rows (Native Smooth Scrollable) */}
      <div className="flex-1 overflow-y-auto min-h-0 bg-white divide-y divide-slate-100 custom-scrollbar">
        {loading ? (
          Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="px-4 py-3.5 flex items-center animate-pulse">
              <div className="w-8 mr-2"><div className="w-4 h-4 rounded bg-slate-100" /></div>
              <div className="flex-1 flex gap-3 items-center">
                <div className="w-8 h-8 rounded-lg bg-slate-100 shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <div className="w-36 h-3.5 bg-slate-100 rounded" />
                  <div className="w-24 h-2.5 bg-slate-50 rounded" />
                </div>
              </div>
            </div>
          ))
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <p className="text-sm font-semibold text-slate-700">No candidates found</p>
            <p className="text-xs text-slate-400 mt-1">Try clearing your search query or filters.</p>
          </div>
        ) : (
          filtered.map((lead) => {
            const isSelected = selectedIds.has(lead.id);
            const att = lead.candidateRecord?.attempt;
            const hasAudio = Boolean(lead.spokenAudio || att?.spokenAudio);
            const score = lead.scorePercentage ?? att?.scorePercentage;
            const cefr = lead.cefrLevel || att?.cefrLevel;
            const tabSwitches = lead.tabSwitchCount ?? att?.tabSwitchCount ?? 0;
            const isDulsco = Boolean(att?.dulscoMeta || (lead.testTrack || '').toUpperCase().includes('DULSCO'));
            const earnedMarks = att?.earnedMarks ?? (isDulsco && score !== undefined ? Math.round((score * 50) / 100) : score);
            const totalMarks = att?.totalMarks ?? (isDulsco ? 50 : 100);
            const isInProgress = lead.status === 'In Progress' || lead.status === 'IN_PROGRESS';

            const isViewed = Boolean(activeLeadId && (String(lead.id) === String(activeLeadId) || (lead.token && String(lead.token) === String(activeLeadId))));

            return (
              <div
                key={lead.id}
                className={`flex items-center px-3.5 py-3 transition-colors group cursor-pointer ${
                  isViewed
                    ? 'bg-emerald-50/90 border-l-4 border-l-emerald-600 shadow-2xs font-bold'
                    : isSelected
                    ? 'bg-emerald-50/70'
                    : 'bg-white hover:bg-slate-50/80'
                }`}
                onClick={() => onView(lead)}
              >
                {/* Selection Checkbox */}
                <div 
                  className={`w-8 shrink-0 flex items-center justify-center transition-opacity ${
                    selectedIds.size > 0 ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                  }`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <input 
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggleSelection(lead.id)}
                    className="w-4 h-4 rounded border border-[#e5e5e5] text-[#58cc02] focus:ring-[#58cc02] cursor-pointer"
                  />
                </div>
                
                {/* Candidate Info */}
                <div className="flex-1 min-w-0 pr-2 sm:pr-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center text-[11px] font-bold shrink-0">
                      {(lead.first_name || 'U')[0]}{(lead.last_name || 'C')[0]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-800 truncate flex items-center gap-1.5">
                        <span className="truncate">{lead.first_name} {lead.last_name}</span>
                        {(lead.isPractice || lead.candidateRecord?.isPractice || (lead.token || '').startsWith('qa-selftest-')) && (
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                            Practice
                          </span>
                        )}
                        {tabSwitches > 0 && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                            ⚠️ {tabSwitches} {tabSwitches === 1 ? 'Tab' : 'Tabs'}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-[#777777] font-medium min-w-0">
                        <span className="truncate max-w-[120px] sm:max-w-none">{lead.job_category || 'General Workplace English'}</span>
                        {lead.target_country && (
                          <>
                            <span className="text-slate-300">•</span>
                            <span className="text-[10px] text-slate-500 shrink-0 flex items-center gap-1 font-medium">
                              <Globe className="w-2.5 h-2.5 text-slate-400" /> {lead.target_country}
                            </span>
                          </>
                        )}
                        <span className="text-slate-300">•</span>
                        <span 
                          onClick={(e) => {
                            e.stopPropagation();
                            navigator.clipboard.writeText(String(lead.id));
                            setCopiedRefId(lead.id);
                            setTimeout(() => setCopiedRefId(null), 2000);
                          }}
                          className="font-mono text-[10px] text-slate-400 hover:text-emerald-700 transition-colors cursor-pointer shrink-0 flex items-center gap-0.5"
                          title="Click to copy candidate Ref ID"
                        >
                          <span>#{typeof lead.id === 'string' && lead.id.length > 8 ? lead.id.slice(-6).replace(/^-+/, '') : lead.id}</span>
                          {copiedRefId === lead.id && (
                            <Check className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Score & CEFR Pill */}
                {!isCompact && (
                  <>
                    <div className="w-28 hidden md:block">
                      {score !== undefined ? (
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-xs font-black text-[#4b4b4b]">
                              {earnedMarks}/{totalMarks}
                            </span>
                            {isDulsco ? (
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${
                                  score > 70
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                }`}
                              >
                                {score > 70 ? 'L2 Pass' : 'L1'}
                              </span>
                            ) : (
                              renderLeagueCefr(cefr)
                            )}
                          </div>
                          <div className="w-20 bg-slate-100 h-1.5 rounded-full overflow-hidden border border-slate-200">
                            <div 
                              className="bg-emerald-600 h-full rounded-full" 
                              style={{ width: `${Math.min(100, Math.max(0, score))}%` }} 
                            />
                          </div>
                        </div>
                      ) : isInProgress ? (
                        <span className="text-[11px] text-sky-600 font-bold">Taking Test...</span>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-medium">Pending Test</span>
                      )}
                    </div>

                    {/* Voice Sample Pill */}
                    <div className="w-24 hidden lg:flex items-center">
                      {hasAudio ? (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          <Mic className="w-3 h-3 text-emerald-600" />
                          <span>Voice ✓</span>
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-medium">No Audio</span>
                      )}
                    </div>

                    {/* Status Badge */}
                    <div className="w-24 hidden sm:flex items-center">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                        lead.status === 'Completed' || lead.status === 'COMPLETED'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : isInProgress
                          ? 'bg-sky-50 text-sky-700 border-sky-200'
                          : lead.status === 'Client-Ready' || lead.status === 'Shortlisted'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : lead.status === 'Retest' || lead.status === 'RETEST'
                          ? 'bg-amber-50 text-amber-700 border-amber-300'
                          : lead.status === 'Flagged' || lead.status === 'FLAGGED'
                          ? 'bg-orange-50 text-orange-700 border-orange-300'
                          : lead.status === 'Rejected' || lead.status === 'REJECTED'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {lead.status === 'Retest' || lead.status === 'RETEST'
                          ? 'Retest'
                          : isInProgress
                          ? 'In Progress'
                          : lead.status || 'Pending'}
                      </span>
                    </div>

                    {/* Enrolled Time */}
                    <div className="w-24 hidden xl:block text-[11px] text-[#777777] font-bold">
                      <div>{lead.created_at ? new Date(lead.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—'}</div>
                      <div className="text-[10px] text-[#afafaf]">
                        {lead.created_at ? new Date(lead.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </div>
                    </div>
                  </>
                )}

                {/* Actions */}
                <div 
                  className="w-36 flex items-center justify-end gap-1.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {(lead.whatsapp || lead.phone) && (
                    <a 
                      href={getCandidateWhatsAppUrl(lead)} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="w-[30px] h-[30px] rounded-lg flex items-center justify-center bg-emerald-50 hover:bg-emerald-500 text-emerald-600 hover:text-white border border-emerald-200 transition-all cursor-pointer shrink-0"
                      title="Send WhatsApp invitation"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </a>
                  )}

                  {lead.token && (
                    <button 
                      onClick={() => {
                        const url = `${window.location.origin}/t/${lead.token}`;
                        navigator.clipboard.writeText(url);
                        setCopiedRefId(lead.token ?? null);
                        setTimeout(() => setCopiedRefId(null), 2000);
                      }}
                      className="w-[30px] h-[30px] rounded-lg flex items-center justify-center bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-800 border border-slate-200 transition-all cursor-pointer shrink-0"
                      title={copiedRefId === lead.token ? 'Link Copied!' : 'Copy Assessment Link'}
                    >
                      {copiedRefId === lead.token ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}

                  <button 
                    onClick={() => onView(lead)}
                    className="shrink-0 duo-btn duo-btn-green h-[30px] px-2.5 text-xs font-semibold flex items-center gap-1.5"
                    title="Review Candidate Evaluation"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Review</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Table Footer */}
      <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500 shrink-0">
        <div>
          <span>Showing <strong className="text-slate-800">{filtered.length}</strong> of <strong className="text-slate-800">{leads.length}</strong> candidates</span>
        </div>
      </div>
    </div>
  );
}

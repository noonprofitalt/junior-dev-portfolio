import { useState, useMemo, useRef } from 'react';
import { 
  Search, 
  ArrowUpDown, 
  Clock, 
  MapPin, 
  Eye, 
  Phone, 
  MessageCircle, 
  X, 
  SlidersHorizontal,
  Globe,
  Check
} from 'lucide-react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { LeadSubmission } from '../../lib/supabase';
import { Badge } from '../ui/Badge';
import { getStatusColor as getStatusColorUI, TARGET_COUNTRIES } from '../../utils/constants';
import { normalizeLeadSource } from '../../utils/trafficTracker';
import { matchesCandidateQuery, getCandidateMatchScore } from '../../utils/searchUtils';

type BadgeVariant = 'blue' | 'emerald' | 'orange' | 'red' | 'zinc' | 'indigo';

interface LeadTableProps {
  leads: LeadSubmission[];
  loading: boolean;
  onView: (lead: LeadSubmission) => void;
  onDelete?: (lead: LeadSubmission) => void;
  onUpdateStatus?: (id: string | number, status: string) => void;
  selectedIds: Set<string | number>;
  onToggleSelection: (id: string | number) => void;
  onToggleAll: (currentLeads: LeadSubmission[]) => void;
  onBulkWhatsApp?: () => void;
  onBulkStatus?: () => void;
  onBulkDelete?: () => void;
  onClearSelection?: () => void;
  isCompact?: boolean;
  userRole?: 'Admin' | 'Staff';
}

export function LeadTable({ 
  leads, 
  loading, 
  onView, 
  selectedIds, 
  onToggleSelection, 
  onToggleAll,
  onBulkWhatsApp,
  onBulkStatus,
  onBulkDelete,
  onClearSelection,
  isCompact = false,
}: LeadTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<keyof LeadSubmission>('created_at');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [showFilters, setShowFilters] = useState(false);
  const [filterCity, setFilterCity] = useState('');
  const [filterCountry, setFilterCountry] = useState('');
  const [filterPassport, setFilterPassport] = useState('');
  const [filterGender, setFilterGender] = useState('');
  const [filterSource, setFilterSource] = useState('');
  const [filterExperience, setFilterExperience] = useState('');
  const [filterEducation, setFilterEducation] = useState('');
  const [copiedRefId, setCopiedRefId] = useState<string | number | null>(null);

  const handleHeaderSort = (field: keyof LeadSubmission) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection(field === 'created_at' ? 'desc' : 'asc');
    }
  };

  const filtered = useMemo(() => {
    let rows = [...leads];

    if (filterCity) {
      const qCity = filterCity.toLowerCase();
      rows = rows.filter(l => 
        (l.city && l.city.toLowerCase().includes(qCity)) || 
        (l.district && l.district.toLowerCase().includes(qCity))
      );
    }
    if (filterCountry) {
      const qCountry = filterCountry.toLowerCase();
      rows = rows.filter(l => 
        (l.target_country && l.target_country.toLowerCase().includes(qCountry)) ||
        (l.preferred_countries && l.preferred_countries.some(c => c.toLowerCase().includes(qCountry)))
      );
    }
    if (filterPassport === 'yes') rows = rows.filter(l => Boolean(l.has_passport) === true);
    else if (filterPassport === 'no') rows = rows.filter(l => Boolean(l.has_passport) === false);

    if (filterExperience === 'yes') rows = rows.filter(l => Boolean(l.has_experience) === true);
    else if (filterExperience === 'no') rows = rows.filter(l => Boolean(l.has_experience) === false);

    if (filterGender) rows = rows.filter(l => (l.gender || '').toLowerCase() === filterGender.toLowerCase());
    if (filterSource) {
      rows = rows.filter(l => {
        const norm = normalizeLeadSource(l);
        const resolvedPlatform = norm.platform === 'Other' && norm.platformName ? norm.platformName : norm.platform;
        return resolvedPlatform.toLowerCase() === filterSource.toLowerCase() ||
               norm.platform.toLowerCase() === filterSource.toLowerCase() ||
               norm.displayName.toLowerCase() === filterSource.toLowerCase() ||
               (l.traffic_source || '').toLowerCase() === filterSource.toLowerCase() ||
               (l.utm_source || '').toLowerCase() === filterSource.toLowerCase();
      });
    }
    if (filterEducation) rows = rows.filter(l => (l.education || '').toLowerCase().includes(filterEducation.toLowerCase()));

    if (searchTerm) {
      const q = searchTerm.toLowerCase().trim();
      const matchedCountryNames = TARGET_COUNTRIES.filter(tc => 
        tc.name.toLowerCase().includes(q) ||
        tc.code.toLowerCase().includes(q) ||
        (tc.nameSi && tc.nameSi.toLowerCase().includes(q)) ||
        (tc.aliases && tc.aliases.some(a => a.toLowerCase().includes(q)))
      ).map(tc => tc.name.toLowerCase());

      rows = rows.filter(l => {
        // 1. Comprehensive Candidate & Ref # matching
        if (matchesCandidateQuery(l, searchTerm)) return true;

        // 2. Target/Preferred countries matching
        const leadCountries = [
          ...(l.preferred_countries || []),
          ...(l.target_country ? [l.target_country] : [])
        ].map(c => c.toLowerCase());

        const matchesCountryQuery = matchedCountryNames.some(mc => 
          leadCountries.some(lc => lc.includes(mc))
        );
        if (matchesCountryQuery) return true;

        return (
          (l.utm_campaign ?? '').toLowerCase().includes(q) ||
          (l.traffic_source ?? '').toLowerCase().includes(q)
        );
      });
    }

    return rows.sort((a, b) => {
      // When searching with a query, prioritize higher match score (exact Ref # or exact name first)
      if (searchTerm) {
        const scoreA = getCandidateMatchScore(a, searchTerm);
        const scoreB = getCandidateMatchScore(b, searchTerm);
        if (scoreA !== scoreB) {
          return scoreB - scoreA;
        }
      }
      const av = a[sortField] || '';
      const bv = b[sortField] || '';
      const cmp = String(av).localeCompare(String(bv), undefined, { numeric: true });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [leads, searchTerm, sortField, sortDirection, filterCity, filterCountry, filterPassport, filterGender, filterSource, filterExperience, filterEducation]);

  const parentRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line react-hooks/incompatible-library
  const rowVirtualizer = useVirtualizer({
    count: loading ? 10 : filtered.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 72,
    overscan: 10,
  });

  const getStatusColor = (status: string): BadgeVariant => {
    return getStatusColorUI(status) as BadgeVariant;
  };

  const getSourceBadgeStyle = (platform?: string | null) => {
    const p = (platform || 'Direct').toLowerCase();
    if (p === 'facebook' || p.startsWith('fb')) return 'bg-blue-100 text-blue-800 border-blue-200';
    if (p === 'tiktok' || p.startsWith('tt')) return 'bg-rose-100 text-rose-800 border-rose-200';
    if (p === 'whatsapp' || p.startsWith('wa')) return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    if (p === 'instagram' || p.startsWith('ig')) return 'bg-pink-100 text-pink-800 border-pink-200';
    if (p === 'google') return 'bg-amber-100 text-amber-800 border-amber-200';
    if (p === 'youtube') return 'bg-red-100 text-red-800 border-red-200';
    return 'bg-slate-100 text-slate-700 border-slate-200/80';
  };

  const uniqueCities = useMemo(() => {
    const cities = new Set(leads.map(l => l.city || l.district).filter(Boolean));
    return Array.from(cities).sort();
  }, [leads]);

  const uniqueEducations = useMemo(() => {
    const eds = new Set(leads.map(l => l.education).filter(Boolean));
    return Array.from(eds).sort();
  }, [leads]);

  const uniqueSources = useMemo(() => {
    const defaults = ['Facebook', 'Instagram', 'TikTok', 'Google', 'WhatsApp', 'Direct'];
    const sources = new Set<string>(defaults);
    leads.forEach(l => {
      const norm = normalizeLeadSource(l);
      const p = norm.platform === 'Other' && norm.platformName && norm.platformName !== 'Other'
        ? norm.platformName
        : norm.platform;
      if (p) sources.add(p);
    });
    return Array.from(sources).sort();
  }, [leads]);

  const activeFilterCount = [filterCity, filterCountry, filterPassport, filterGender, filterSource, filterExperience, filterEducation].filter(Boolean).length;

  return (
    <div className="flex flex-col h-full bg-white font-sans overflow-hidden">
      {/* Top Search & Filter toolbar */}
      <div className="p-3.5 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text"
            placeholder="Search by Ref # (e.g. #596), name, phone, trade..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-8 h-9 text-xs text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white transition-all placeholder:text-slate-400"
          />
          {searchTerm && (
            <button onClick={() => setSearchTerm('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-3.5 h-9 rounded-xl text-xs font-medium border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              showFilters || activeFilterCount > 0 
                ? 'bg-slate-900 text-white border-slate-900 shadow-xs font-semibold' 
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-bold bg-slate-800 text-slate-200">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Floating Selection Action Bar */}
      {selectedIds.size > 0 && (
        <div className="bg-slate-900 text-white px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs animate-in slide-in-from-top duration-200 shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="font-medium bg-blue-600/30 text-blue-300 px-2 py-0.5 rounded text-[11px] border border-blue-500/30">
              {selectedIds.size} Selected
            </span>
            <button 
              onClick={() => onClearSelection?.()} 
              className="text-slate-400 hover:text-white transition-colors cursor-pointer text-xs"
            >
              Deselect All
            </button>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            {onBulkWhatsApp && (
              <button 
                onClick={onBulkWhatsApp}
                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs text-xs"
              >
                <MessageCircle className="w-3.5 h-3.5" /> <span className="hidden sm:inline">WhatsApp</span>
              </button>
            )}
            {onBulkStatus && (
              <button 
                onClick={onBulkStatus}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium rounded-lg transition-colors border border-slate-700 cursor-pointer text-xs"
              >
                Status
              </button>
            )}
            {onBulkDelete && (
              <button 
                onClick={onBulkDelete}
                className="px-2.5 py-1.5 bg-rose-950/80 hover:bg-rose-900 text-rose-200 font-medium rounded-lg transition-colors border border-rose-900/60 cursor-pointer text-xs"
              >
                Delete
              </button>
            )}
          </div>
        </div>
      )}

      {/* Filter panel */}
      {showFilters && (
        <div className="p-3 sm:p-3.5 bg-slate-50/90 border-b border-slate-200 grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 sm:gap-3 items-end shrink-0">
          <div className="space-y-1 col-span-1">
            <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">Location / District</label>
            <select 
              value={filterCity}
              onChange={(e) => setFilterCity(e.target.value)}
              className="w-full sm:w-auto bg-white border border-slate-200 px-2.5 sm:px-3 h-9 rounded-xl text-xs text-slate-800 outline-none focus:border-blue-500 cursor-pointer sm:min-w-[130px]"
            >
              <option value="">All Locations</option>
              {uniqueCities.map(city => <option key={city || 'unknown'} value={city || ''}>{city || 'Unknown'}</option>)}
            </select>
          </div>

          <div className="space-y-1 col-span-1">
            <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">Passport Status</label>
            <select 
              value={filterPassport}
              onChange={(e) => setFilterPassport(e.target.value)}
              className="w-full sm:w-auto bg-white border border-slate-200 px-2.5 sm:px-3 h-9 rounded-xl text-xs text-slate-800 outline-none focus:border-blue-500 cursor-pointer sm:min-w-[120px]"
            >
              <option value="">Any Passport</option>
              <option value="yes">Passport Ready</option>
              <option value="no">No Passport</option>
            </select>
          </div>

          <div className="space-y-1 col-span-1">
            <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">Experience</label>
            <select 
              value={filterExperience}
              onChange={(e) => setFilterExperience(e.target.value)}
              className="w-full sm:w-auto bg-white border border-slate-200 px-2.5 sm:px-3 h-9 rounded-xl text-xs text-slate-800 outline-none focus:border-blue-500 cursor-pointer sm:min-w-[120px]"
            >
              <option value="">Any Experience</option>
              <option value="yes">Experienced</option>
              <option value="no">First-time</option>
            </select>
          </div>

          <div className="space-y-1 col-span-1">
            <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">Education</label>
            <select 
              value={filterEducation}
              onChange={(e) => setFilterEducation(e.target.value)}
              className="w-full sm:w-auto bg-white border border-slate-200 px-2.5 sm:px-3 h-9 rounded-xl text-xs text-slate-800 outline-none focus:border-blue-500 cursor-pointer sm:min-w-[120px]"
            >
              <option value="">All Education</option>
              {uniqueEducations.map(ed => <option key={ed || 'unknown'} value={ed || ''}>{ed}</option>)}
            </select>
          </div>

          <div className="space-y-1 col-span-1">
            <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">Traffic Source</label>
            <select 
              value={filterSource}
              onChange={(e) => setFilterSource(e.target.value)}
              className="w-full sm:w-auto bg-white border border-slate-200 px-2.5 sm:px-3 h-9 rounded-xl text-xs text-slate-800 outline-none focus:border-blue-500 cursor-pointer sm:min-w-[120px]"
            >
              <option value="">All Sources</option>
              {uniqueSources.map(source => (
                <option key={source} value={source}>{source}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1 col-span-1">
            <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">Target Country</label>
            <select 
              value={filterCountry}
              onChange={(e) => setFilterCountry(e.target.value)}
              className="w-full sm:w-auto bg-white border border-slate-200 px-2.5 sm:px-3 h-9 rounded-xl text-xs text-slate-800 outline-none focus:border-blue-500 cursor-pointer sm:min-w-[130px]"
            >
              <option value="">All Destinations</option>
              {TARGET_COUNTRIES.map(c => (
                <option key={c.code} value={c.name}>{c.code} - {c.name} ({c.nameSi})</option>
              ))}
            </select>
          </div>

          <div className="space-y-1 col-span-1">
            <label className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">Gender</label>
            <select 
              value={filterGender}
              onChange={(e) => setFilterGender(e.target.value)}
              className="w-full sm:w-auto bg-white border border-slate-200 px-2.5 sm:px-3 h-9 rounded-xl text-xs text-slate-800 outline-none focus:border-blue-500 cursor-pointer sm:min-w-[90px]"
            >
              <option value="">All Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
          
          {activeFilterCount > 0 && (
            <button 
              onClick={() => { setFilterCity(''); setFilterCountry(''); setFilterPassport(''); setFilterGender(''); setFilterSource(''); setFilterExperience(''); setFilterEducation(''); }}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 h-9 px-3 rounded-xl transition-colors cursor-pointer bg-rose-50 border border-rose-200 flex items-center justify-center gap-1"
            >
              Reset ({activeFilterCount})
            </button>
          )}
        </div>
      )}

      {/* Column headers */}
      <div className="flex bg-slate-50/80 border-b border-slate-100 px-4 py-2 shrink-0">
        <div className="w-10 shrink-0 flex items-center justify-center">
          <input 
            type="checkbox"
            checked={filtered.length > 0 && filtered.every(l => selectedIds.has(l.id))}
            onChange={() => onToggleAll(filtered)}
            className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
          />
        </div>
        <div 
          className="flex-1 text-[11px] font-medium text-slate-400 cursor-pointer flex items-center gap-1.5 select-none hover:text-slate-600" 
          onClick={() => handleHeaderSort(sortField === 'id' ? 'first_name' : 'id')}
          title="Click to sort by Ref # / ID or Name"
        >
          Candidate & Ref # <ArrowUpDown className="w-3 h-3 text-slate-400" />
        </div>
        {!isCompact && (
          <>
            <div className="w-28 hidden md:flex text-[11px] font-medium text-slate-400 items-center">Source</div>
            <div className="w-28 hidden lg:flex text-[11px] font-medium text-slate-400 items-center">Status</div>
            <div className="w-32 hidden xl:flex text-[11px] font-medium text-slate-400 items-center cursor-pointer select-none gap-1.5 hover:text-slate-600" onClick={() => handleHeaderSort('created_at')}>
              Date <ArrowUpDown className="w-3 h-3 text-slate-400" />
            </div>
          </>
        )}
        <div className="w-24 flex justify-end text-[11px] font-medium text-slate-400 items-center">Action</div>
      </div>

      {/* Rows */}
      <div 
        ref={parentRef} 
        className="flex-1 overflow-y-auto custom-scrollbar relative px-2 bg-white"
        style={{ minHeight: '300px' }}
      >
        {!loading && filtered.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-12 text-center">
            <Search className="w-8 h-8 text-slate-200 mb-4" />
            <h3 className="text-base font-medium text-slate-900 mb-1">No candidates found</h3>
            <p className="text-xs text-slate-400 max-w-[260px]">Adjust your search query or filters.</p>
          </div>
        )}
        <div
          style={{
            height: `${rowVirtualizer.getTotalSize()}px`,
            width: '100%',
            position: 'relative',
          }}
        >
          {rowVirtualizer.getVirtualItems().map((virtualRow) => {
            if (loading) {
              return (
                <div
                  key={virtualRow.index}
                  style={{
                    position: 'absolute', top: 0, left: 0, width: '100%', height: `${virtualRow.size}px`,
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                  className="px-4 py-3 flex items-center animate-pulse"
                >
                  <div className="w-10"><div className="w-3.5 h-3.5 rounded bg-slate-100" /></div>
                  <div className="flex-1 flex gap-3 items-center">
                    <div className="w-9 h-9 rounded-full bg-slate-100" />
                    <div className="space-y-2">
                      <div className="w-36 h-3.5 bg-slate-100 rounded" />
                      <div className="w-24 h-2.5 bg-slate-50 rounded" />
                    </div>
                  </div>
                </div>
              );
            }

            const lead = filtered[virtualRow.index];
            if (!lead) return null;
            const isSelected = selectedIds.has(lead.id);

            return (
              <div
                key={virtualRow.key}
                style={{
                  position: 'absolute', top: 0, left: 0, width: '100%', height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                }}
                className={`flex items-center px-3 border-b border-slate-50 transition-colors group cursor-pointer ${isSelected ? 'bg-blue-50/40' : 'bg-white hover:bg-slate-50/70'}`}
                onClick={() => onView(lead)}
              >
                <div 
                  className={`w-8 shrink-0 flex items-center justify-center transition-opacity ${selectedIds.size > 0 ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <input 
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggleSelection(lead.id)}
                    className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                </div>
                
                <div className="flex-1 min-w-0 pr-2 sm:pr-4">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-blue-50 text-blue-700 border border-blue-100 flex items-center justify-center text-[10px] sm:text-xs font-bold shrink-0">
                      {(lead.first_name || 'U')[0]}{(lead.last_name || 'C')[0]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-semibold text-slate-900 truncate flex items-center gap-1.5 sm:gap-2">
                        <span className="truncate">{lead.first_name} {lead.last_name}</span>
                        <span 
                          onClick={(e) => {
                            e.stopPropagation();
                            navigator.clipboard.writeText(`Ref: #${lead.id}`);
                            setCopiedRefId(lead.id);
                            setTimeout(() => setCopiedRefId(null), 2000);
                          }}
                          className={`font-mono text-[10px] sm:text-[11px] font-bold px-1.5 py-0.2 rounded-md shrink-0 shadow-2xs transition-colors cursor-pointer flex items-center gap-1 ${
                            copiedRefId === lead.id
                              ? 'text-emerald-800 bg-emerald-100 border border-emerald-300'
                              : 'text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/80'
                          }`}
                          title={copiedRefId === lead.id ? 'Copied to clipboard!' : 'Click to copy Ref #'}
                        >
                          {copiedRefId === lead.id ? (
                            <>
                              <Check className="w-2.5 h-2.5 text-emerald-700" />
                              <span>Copied!</span>
                            </>
                          ) : (
                            <span>Ref: #{lead.id}</span>
                          )}
                        </span>
                        {(isCompact || !lead.status || lead.status !== 'New') && (
                          <span className="shrink-0">
                            <Badge variant={getStatusColor(lead.status || 'New')} size="xs">
                              {lead.status || 'New'}
                            </Badge>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 sm:gap-3 mt-0.5 flex-wrap">
                        <span className="text-[10px] sm:text-[11px] text-slate-500 font-medium truncate max-w-[120px] sm:max-w-none">
                          {lead.job_category || 'General Application'}
                        </span>
                        <span className="text-[10px] sm:text-[11px] text-slate-400 hidden xs:flex items-center gap-1">
                          <MapPin className="w-2.5 h-2.5 shrink-0" /> {lead.city || lead.district || 'Sri Lanka'}
                        </span>
                        {lead.has_passport && (
                          <span className="text-[9px] sm:text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.2 rounded font-semibold border border-emerald-200 shrink-0">
                            Passport ✓
                          </span>
                        )}
                        {(lead.preferred_countries && lead.preferred_countries.length > 0) ? (
                          <span className="text-[9px] sm:text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.2 rounded font-semibold border border-blue-200 shrink-0 flex items-center gap-1">
                            <Globe className="w-2.5 h-2.5 text-blue-500" /> {lead.preferred_countries.slice(0, 2).join(', ')}{lead.preferred_countries.length > 2 ? ` +${lead.preferred_countries.length - 2}` : ''}
                          </span>
                        ) : lead.target_country ? (
                          <span className="text-[9px] sm:text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.2 rounded font-semibold border border-blue-200 shrink-0 flex items-center gap-1">
                            <Globe className="w-2.5 h-2.5 text-blue-500" /> {lead.target_country}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>

                {!isCompact && (
                  <>
                    <div className="w-24 lg:w-28 hidden md:flex items-center">
                      {(() => {
                        const norm = normalizeLeadSource(lead);
                        const label = norm.platform === 'Other' && norm.platformName && norm.platformName !== 'Other' ? norm.platformName : norm.platform;
                        return (
                          <span className={`text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full border truncate ${getSourceBadgeStyle(norm.platform)}`}>
                            {label}
                          </span>
                        );
                      })()}
                    </div>
                    <div className="w-24 lg:w-28 hidden lg:flex items-center">
                      <Badge variant={getStatusColor(lead.status || 'New')} size="sm">
                        {lead.status || 'New'}
                      </Badge>
                    </div>
                    <div className="w-28 xl:w-32 hidden xl:block">
                      <div className="text-xs font-medium text-slate-700">
                        {lead.created_at ? new Date(lead.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                      </div>
                      <div className="flex items-center gap-1 mt-0.5 text-[11px] text-slate-400">
                        <Clock className="w-2.5 h-2.5" /> {lead.created_at ? new Date(lead.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </div>
                    </div>
                  </>
                )}

                <div 
                  className="w-22 sm:w-28 flex items-center justify-end gap-1 sm:gap-1.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {lead.phone && (
                    <a 
                      href={`tel:${lead.phone}`} 
                      className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center bg-slate-50 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-900 border border-slate-200 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      title="Call Candidate"
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {lead.whatsapp && (
                    <a 
                      href={`https://wa.me/${lead.whatsapp.replace(/\D/g, '')}`} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center bg-emerald-50 hover:bg-emerald-100 rounded-lg text-emerald-600 border border-emerald-200 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                      title="WhatsApp Candidate"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button 
                    onClick={() => onView(lead)}
                    className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-lg transition-colors bg-slate-50 text-slate-700 hover:bg-[#1d4076] hover:text-white border border-slate-200 hover:border-[#1d4076] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    title="View Profile"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer */}
      <div className="px-3 sm:px-4 py-2.5 bg-slate-50/80 border-t border-slate-100 text-[10px] sm:text-[11px] text-slate-400 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1.5 sm:gap-4">
        <div className="flex items-center gap-3 sm:gap-4">
          <span>{leads.length} total applications</span>
          <span>{filtered.length} shown</span>
        </div>
        <div className="flex items-center gap-1.5 text-emerald-600 font-medium">
          <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" /> Live Realtime Sync
        </div>
      </div>
    </div>
  );
}

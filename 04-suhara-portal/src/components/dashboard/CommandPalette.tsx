import { useState, useEffect, useRef, useMemo } from 'react';
import { Search, Users, Briefcase, Building2, BarChart2, LayoutDashboard, ArrowRight, Command } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { LeadSubmission, Job } from '../../lib/supabase';
import type { EmployerInquiry } from '../../hooks/useEmployerInquiries';
import type { UserRole } from '../../utils/permissions';
import { matchesCandidateQuery, getCandidateMatchScore, extractRefNumber } from '../../utils/searchUtils';
import { LeadService } from '../../services/api';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  leads: LeadSubmission[];
  jobs?: Job[];
  userRole?: UserRole;
  onNavigate: (tab: string) => void;
  onViewLead: (lead: LeadSubmission) => void;
}

type ResultCategory = 'candidates' | 'jobs' | 'employers' | 'actions';

interface SearchResult {
  id: string;
  category: ResultCategory;
  icon: React.ElementType;
  title: string;
  subtitle: string;
  badge?: string;
  action: () => void;
}

export function CommandPalette({ isOpen, onClose, leads, jobs, userRole = 'Admin', onNavigate, onViewLead }: CommandPaletteProps) {
  const isAdmin = userRole === 'Admin';
  const [query, setQuery] = useState('');
  const [asyncLead, setAsyncLead] = useState<LeadSubmission | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setAsyncLead(null);
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // If user typed a Ref number not yet in the in-memory array, fetch it on the fly
  useEffect(() => {
    const extracted = extractRefNumber(query);
    if (!extracted) {
      setAsyncLead(null);
      return;
    }
    const alreadyPresent = leads.some(l => String(l.id) === extracted);
    if (alreadyPresent) {
      setAsyncLead(null);
      return;
    }

    let active = true;
    LeadService.getLeadById(extracted).then(lead => {
      if (active && lead) {
        setAsyncLead(lead);
      }
    });

    return () => { active = false; };
  }, [query, leads]);

  const results: SearchResult[] = useMemo(() => {
    const items: SearchResult[] = [];
    const q = query.toLowerCase().trim();

    if (!q) {
      // Show quick actions when no query
      items.push(
        { id: 'nav-dashboard', category: 'actions', icon: LayoutDashboard, title: 'Go to Dashboard', subtitle: 'Overview & metrics', action: () => { onNavigate('dashboard'); onClose(); } },
        { id: 'nav-candidates', category: 'actions', icon: Users, title: 'Go to Candidates', subtitle: 'Manage job seekers', action: () => { onNavigate('candidates'); onClose(); } },
        { id: 'nav-analytics', category: 'actions', icon: BarChart2, title: 'Go to Analytics', subtitle: 'Charts & trends', action: () => { onNavigate('analytics'); onClose(); } },
      );
      if (isAdmin) {
        items.push(
          { id: 'nav-employers', category: 'actions', icon: Building2, title: 'Go to Employers (B2B)', subtitle: 'Client partnerships', action: () => { onNavigate('employers'); onClose(); } },
          { id: 'nav-jobs', category: 'actions', icon: Briefcase, title: 'Go to Jobs', subtitle: 'Manage listings', action: () => { onNavigate('jobs'); onClose(); } },
        );
      }
      return items;
    }

    // Combine in-memory leads with any async fetched lead by Ref #
    const candidatePool = asyncLead && !leads.some(l => l.id === asyncLead.id)
      ? [asyncLead, ...leads]
      : leads;

    // Search candidates with smart Ref number matching and relevance ranking
    const matchedLeads = candidatePool
      .filter(l => matchesCandidateQuery(l, query))
      .sort((a, b) => getCandidateMatchScore(b, query) - getCandidateMatchScore(a, query))
      .slice(0, 8);

    matchedLeads.forEach(l => {
      items.push({
        id: `lead-${l.id}`,
        category: 'candidates',
        icon: Users,
        title: `${l.first_name} ${l.last_name}`,
        subtitle: `Ref: #${l.id} · ${l.job_category || 'General Application'} · ${l.status}${l.city || l.district ? ' · ' + (l.city || l.district) : ''}`,
        badge: `Ref: #${l.id}`,
        action: () => { onNavigate('candidates'); onViewLead(l); onClose(); }
      });
    });

    // Search jobs (Admin only)
    if (isAdmin) {
      try {
        const jobList: Job[] = (jobs && jobs.length > 0) ? jobs : (() => {
          const stored = localStorage.getItem('GlobalWorkforce_jobs') || localStorage.getItem('Suhara_jobs');
          return stored ? JSON.parse(stored) : [];
        })();

        if (jobList.length > 0) {
          const matchedJobs = jobList.filter((j: Job) =>
            (j.title || '').toLowerCase().includes(q) ||
            (j.company || '').toLowerCase().includes(q) ||
            (j.country || '').toLowerCase().includes(q) ||
            (j.industry || '').toLowerCase().includes(q)
          ).slice(0, 3);

          matchedJobs.forEach((j: Job) => {
            items.push({
              id: `job-${j.id}`,
              category: 'jobs',
              icon: Briefcase,
              title: j.title,
              subtitle: `${j.company || 'Suhara Agency'} · ${j.country || j.location || ''} · ${j.status || 'Published'}`,
              action: () => { onNavigate('jobs'); onClose(); }
            });
          });
        }
      } catch {
        // ignore storage parse errors
      }

      // Search employers from localStorage (Admin only)
      try {
        const stored = localStorage.getItem('Suhara_employers') || localStorage.getItem('suhara_employers') || localStorage.getItem('GlobalWorkforce_employers');
        if (stored) {
          const employers: EmployerInquiry[] = JSON.parse(stored);
          const matchedEmps = employers.filter((e: EmployerInquiry) =>
            (e.company || '').toLowerCase().includes(q) ||
            (e.firstName || '').toLowerCase().includes(q) ||
            (e.email || '').toLowerCase().includes(q)
          ).slice(0, 3);

          matchedEmps.forEach((e: EmployerInquiry) => {
            items.push({
              id: `emp-${e.id}`,
              category: 'employers',
              icon: Building2,
              title: e.company,
              subtitle: `${e.firstName} ${e.lastName} · ${e.status}`,
              action: () => { onNavigate('employers'); onClose(); }
            });
          });
        }
      } catch {
        // ignore storage parse errors
      }
    }

    // Tab navigation actions
    if ('dashboard'.includes(q) || 'overview'.includes(q)) {
      items.push({ id: 'act-dash', category: 'actions', icon: LayoutDashboard, title: 'Go to Dashboard', subtitle: 'Quick navigation', action: () => { onNavigate('dashboard'); onClose(); } });
    }
    if ('candidates'.includes(q) || 'leads'.includes(q) || 'applicants'.includes(q)) {
      items.push({ id: 'act-candidates', category: 'actions', icon: Users, title: 'Go to Candidates', subtitle: 'Manage job seekers', action: () => { onNavigate('candidates'); onClose(); } });
    }
    if ('analytics'.includes(q) || 'charts'.includes(q)) {
      items.push({ id: 'act-analytics', category: 'actions', icon: BarChart2, title: 'Go to Analytics', subtitle: 'Quick navigation', action: () => { onNavigate('analytics'); onClose(); } });
    }
    if (isAdmin) {
      if ('jobs'.includes(q) || 'vacancies'.includes(q)) {
        items.push({ id: 'act-jobs', category: 'actions', icon: Briefcase, title: 'Go to Jobs', subtitle: 'Manage listings', action: () => { onNavigate('jobs'); onClose(); } });
      }
      if ('employers'.includes(q) || 'clients'.includes(q)) {
        items.push({ id: 'act-employers', category: 'actions', icon: Building2, title: 'Go to Employers (B2B)', subtitle: 'Client partnerships', action: () => { onNavigate('employers'); onClose(); } });
      }
    }

    return items;
  }, [query, leads, asyncLead, jobs, isAdmin, onNavigate, onViewLead, onClose]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => Math.min(prev + 1, results.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter' && results[selectedIndex]) {
        e.preventDefault();
        results[selectedIndex].action();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, selectedIndex, onClose]);

  // Reset selection when results change
  useEffect(() => setSelectedIndex(0), [results]);

  if (!isOpen) return null;

  const getCategoryLabel = (cat: ResultCategory) => {
    switch (cat) {
      case 'candidates': return 'Candidates';
      case 'jobs': return 'Jobs';
      case 'employers': return 'Employers';
      case 'actions': return 'Quick Actions';
    }
  };

  const grouped = results.reduce((acc, r) => {
    if (!acc[r.category]) acc[r.category] = [];
    acc[r.category].push(r);
    return acc;
  }, {} as Record<ResultCategory, SearchResult[]>);

  let flatIndex = -1;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[90] flex items-start justify-center pt-[15vh]"
        onClick={onClose}
      >
        <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-xs" />

        <motion.div
          initial={{ opacity: 0, scale: 0.98, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.98, y: -10 }}
          transition={{ duration: 0.15 }}
          onClick={(e) => e.stopPropagation()}
          className="relative z-10 w-full max-w-xl bg-white rounded-xl shadow-2xl border border-slate-200/80 overflow-hidden"
        >
          {/* Search Input */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by Ref # (e.g. #596), name, phone, trade..."
              className="flex-1 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none bg-transparent"
            />
            <kbd className="px-1.5 py-0.5 bg-slate-50 border border-slate-200 rounded text-[10px] font-medium text-slate-400">ESC</kbd>
          </div>

          {/* Results */}
          <div className="max-h-[50vh] overflow-y-auto py-2 custom-scrollbar">
            {results.length === 0 ? (
              <div className="text-center py-12 px-6">
                <Search className="w-8 h-8 text-slate-200 mx-auto mb-3" />
                <p className="text-sm font-medium text-slate-900">No results found</p>
                <p className="text-xs text-slate-400 mt-1">Try searching by Ref # (e.g. #596), name, or phone</p>
              </div>
            ) : (
              Object.entries(grouped).map(([category, items]) => (
                <div key={category}>
                  <div className="px-4 py-2">
                    <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">{getCategoryLabel(category as ResultCategory)}</p>
                  </div>
                  {items.map((result) => {
                    flatIndex++;
                    const idx = flatIndex;
                    const Icon = result.icon;
                    return (
                      <button
                        key={result.id}
                        onClick={result.action}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer ${
                          idx === selectedIndex ? 'bg-slate-50' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                          idx === selectedIndex ? 'bg-white border-slate-300 text-slate-700 shadow-xs' : 'bg-slate-50 border-slate-200/80 text-slate-400'
                        }`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className={`text-sm font-medium truncate ${idx === selectedIndex ? 'text-slate-900 font-semibold' : 'text-slate-900'}`}>{result.title}</p>
                            {result.badge && (
                              <span className="font-mono text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded shadow-2xs shrink-0">
                                {result.badge}
                              </span>
                            )}
                          </div>
                          <p className={`text-[11px] truncate mt-0.5 ${idx === selectedIndex ? 'text-slate-500' : 'text-slate-400'}`}>{result.subtitle}</p>
                        </div>
                        {idx === selectedIndex && (
                          <ArrowRight className="w-4 h-4 shrink-0 text-slate-600" />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-slate-100 px-4 py-2.5 flex items-center justify-between bg-slate-50/80">
            <div className="flex items-center gap-4 text-[10px] font-medium text-slate-400 uppercase">
              <span className="flex items-center gap-1"><Command className="w-3 h-3" />K</span>
              <span>↑↓ navigate</span>
              <span>↵ select</span>
            </div>
            <button onClick={onClose} className="text-[10px] font-medium text-slate-400 hover:text-slate-600 uppercase flex items-center gap-1 cursor-pointer">
              Esc to close
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

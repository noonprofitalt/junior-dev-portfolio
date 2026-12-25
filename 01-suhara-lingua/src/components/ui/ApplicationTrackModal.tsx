import React, { useState } from 'react';
import { Search, X, Loader2, CheckCircle2, AlertCircle, Copy, Check, MessageCircle } from 'lucide-react';
import { LeadService } from '../../services/api';
import { getCleanWhatsAppNumber } from '../../utils/agencyConfig';

interface ApplicationTrackModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialRef?: string;
}

interface TrackedLead {
  found: boolean;
  id?: number;
  status?: string;
  created_at?: string;
  error?: string;
}

export function ApplicationTrackModal({ isOpen, onClose, initialRef = '' }: ApplicationTrackModalProps) {
  const [query, setQuery] = useState(initialRef);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TrackedLead | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setResult(null);

    try {
      const res = await LeadService.trackApplication(query.trim());
      setResult(res);
    } catch (err: unknown) {
      setResult({
        found: false,
        error: err instanceof Error ? err.message : 'Unable to connect to service. Please try again.'
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusInfo = (status: string = 'New') => {
    switch (status) {
      case 'New':
        return {
          step: 1,
          labelEn: 'Application Received (Under Review)',
          labelSi: 'අයදුම්පත ලැබී ඇත — පරීක්ෂා කෙරෙමින් පවතී',
          color: 'bg-blue-50 text-blue-800 border-blue-200',
          dot: 'bg-blue-500'
        };
      case 'Contacted':
        return {
          step: 2,
          labelEn: 'Contacted by Recruitment Team',
          labelSi: 'බඳවා ගැනීමේ කණ්ඩායම විසින් සම්බන්ධ කර ගෙන ඇත',
          color: 'bg-sky-50 text-sky-800 border-sky-200',
          dot: 'bg-sky-500'
        };
      case 'Shortlisted':
        return {
          step: 2,
          labelEn: 'Shortlisted for Job Opening',
          labelSi: 'රැකියා අවස්ථාව සඳහා තෝරාගෙන ඇත',
          color: 'bg-indigo-50 text-indigo-800 border-indigo-200',
          dot: 'bg-indigo-500'
        };
      case 'Interviewed':
        return {
          step: 3,
          labelEn: 'Interview Scheduled / In Progress',
          labelSi: 'සම්මුඛ පරීක්ෂණ අදියර',
          color: 'bg-amber-50 text-amber-800 border-amber-200',
          dot: 'bg-amber-500'
        };
      case 'Pending Docs':
        return {
          step: 3,
          labelEn: 'Documentation & Passport Verification',
          labelSi: 'ලේඛන සහ විදේශ ගමන් බලපත්‍ර සත්‍යාපනය',
          color: 'bg-orange-50 text-orange-800 border-orange-200',
          dot: 'bg-orange-500'
        };
      case 'Hired':
        return {
          step: 4,
          labelEn: 'Selected — Visa & Deployment Processing',
          labelSi: 'තේරී පත්ව ඇත — වීසා සහ පිටත්වීමේ කටයුතු',
          color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          dot: 'bg-emerald-500'
        };
      case 'Rejected':
        return {
          step: 1,
          labelEn: 'Not Selected at this Time',
          labelSi: 'මෙම අවස්ථාවේදී තෝරා නොගැනුණි',
          color: 'bg-rose-50 text-rose-800 border-rose-200',
          dot: 'bg-rose-500'
        };
      default:
        return {
          step: 1,
          labelEn: status,
          labelSi: 'සැකසෙමින් පවතී',
          color: 'bg-slate-50 text-slate-800 border-slate-200',
          dot: 'bg-slate-500'
        };
    }
  };

  const steps = [
    { title: 'Submitted', titleSi: 'යොමු කරන ලදී' },
    { title: 'Review & Screening', titleSi: 'පරීක්ෂා කිරීම' },
    { title: 'Interview & Docs', titleSi: 'සම්මුඛ පරීක්ෂණ' },
    { title: 'Deployment', titleSi: 'පිටත්වීම' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="fixed inset-0" 
        onClick={onClose}
        aria-hidden="true" 
      />

      <div className="relative z-10 w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-white shadow-inner">
              <Search className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold tracking-tight text-white">Track Application Status</h3>
              <p className="text-xs text-slate-300 font-medium">අයදුම්පත් තත්ත්වය සොයා ගන්න</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Form */}
        <div className="p-5 sm:p-6 overflow-y-auto">
          <form onSubmit={handleSearch} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Enter Ref Number or Phone / යොමු අංකය හෝ දුරකථන අංකය
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g. Ref: #596, 596, or 0771234567"
                  className="w-full bg-slate-50 border border-slate-200 focus:border-blue-600 focus:bg-white rounded-xl px-4 py-3 text-sm font-medium text-slate-900 outline-none transition-all placeholder:text-slate-400 pr-24"
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={loading || !query.trim()}
                  className="absolute right-1.5 top-1.5 bottom-1.5 px-4 bg-[#1e40af] hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Search className="w-3.5 h-3.5" />
                      <span>Track</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5">
                Type your application number (e.g. <span className="font-mono text-blue-600 font-semibold">#596</span>) received upon submission.
              </p>
            </div>
          </form>

          {/* Results Area */}
          {result && (
            <div className="mt-6 pt-6 border-t border-slate-100 animate-in fade-in slide-in-from-bottom-2 duration-200">
              {result.found && result.id ? (
                <div className="space-y-4">
                  {/* Found Header - Privacy Secured (No Name) */}
                  <div className="flex items-center justify-between p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-emerald-950 block">
                          Application Verified / අයදුම්පත තහවුරුයි
                        </span>
                        <span className="text-[11px] text-emerald-700 font-medium">
                          Active Application Record · සක්‍රිය අයදුම්පත් වාර්තාව
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-emerald-900 bg-emerald-100/80 px-2 py-1 rounded-lg border border-emerald-300">
                        Ref: #{result.id}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(`Ref: #${result.id}`);
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        }}
                        className="p-1 text-emerald-700 hover:text-emerald-950 rounded hover:bg-emerald-200/60 transition-colors cursor-pointer"
                        title="Copy Reference"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-800" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Status Banner */}
                  {(() => {
                    const st = getStatusInfo(result.status);
                    return (
                      <div className={`p-4 rounded-2xl border ${st.color}`}>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`w-2.5 h-2.5 rounded-full ${st.dot} animate-pulse`} />
                          <span className="text-xs font-bold uppercase tracking-wider">Current Status</span>
                        </div>
                        <h4 className="text-base font-extrabold">{st.labelEn}</h4>
                        <p className="text-xs opacity-90 mt-0.5 font-medium">{st.labelSi}</p>

                        {/* Step timeline */}
                        <div className="mt-4 pt-3 border-t border-black/5 grid grid-cols-4 gap-1.5 text-center">
                          {steps.map((s, idx) => {
                            const isCompleted = idx + 1 <= st.step;
                            const isCurrent = idx + 1 === st.step;
                            return (
                              <div key={s.title} className="flex flex-col items-center">
                                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold mb-1 ${
                                  isCurrent 
                                    ? 'bg-blue-600 text-white shadow-xs ring-2 ring-blue-200' 
                                    : isCompleted 
                                      ? 'bg-emerald-600 text-white' 
                                      : 'bg-slate-200 text-slate-500'
                                }`}>
                                  {isCompleted ? '✓' : idx + 1}
                                </div>
                                <span className="text-[9px] font-bold text-slate-700 leading-tight truncate w-full">{s.title}</span>
                                <span className="text-[8px] text-slate-400 truncate w-full">{s.titleSi}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              ) : (
                /* Not Found state */
                <div className="p-4 sm:p-5 bg-amber-50/80 border border-amber-200 rounded-2xl text-center space-y-3">
                  <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-amber-900">Application Not Found</h4>
                    <p className="text-xs text-amber-700 mt-1">
                      {result.error || 'No matching application was found for the entered reference number or phone.'}
                    </p>
                    <p className="text-[11px] text-amber-600 mt-1">
                      කරුණාකර ඔබ ඇතුළත් කළ යොමු අංකය හෝ දුරකථන අංකය නිවැරදි දැයි නැවත පරීක්ෂා කරන්න.
                    </p>
                  </div>
                  <a
                    href={`https://wa.me/${getCleanWhatsAppNumber()}?text=${encodeURIComponent(`Hello Suhara Agency, I need help checking my application.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl transition-colors shadow-2xs"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>General Helpline</span>
                  </a>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 text-right">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer shadow-2xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

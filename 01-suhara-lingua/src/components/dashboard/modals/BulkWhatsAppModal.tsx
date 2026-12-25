import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageCircle, Send, Plus, Users, Search, X, Smartphone, 
  CheckCircle2, Copy, Check, ArrowRight, ExternalLink, AlertCircle, RefreshCw
} from 'lucide-react';
import type { LeadSubmission, WhatsAppTemplate } from '../../../lib/supabase';
import { LeadService } from '../../../services/api';
import { Badge } from '../../ui/Badge';

interface BulkWhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedLeads: LeadSubmission[];
  templates: WhatsAppTemplate[];
  onSend: (templateId: string | number) => Promise<void>;
  onManageTemplates: () => void;
  onRefreshLeads?: () => void;
}

export function BulkWhatsAppModal({ 
  isOpen, 
  onClose, 
  selectedLeads, 
  templates, 
  onManageTemplates,
  onRefreshLeads 
}: BulkWhatsAppModalProps) {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [step, setStep] = useState<'select' | 'queue'>('select');
  const [sentLeadIds, setSentLeadIds] = useState<Set<string | number>>(new Set());
  const [copiedNumbers, setCopiedNumbers] = useState(false);
  const [sendingId, setSendingId] = useState<string | number | null>(null);

  const filteredTemplates = useMemo(() => {
    return templates.filter(t => {
      const q = searchQuery.toLowerCase();
      const text = (t.message || t.text || '').toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        text.includes(q) ||
        (t.category?.toLowerCase() || '').includes(q)
      );
    });
  }, [templates, searchQuery]);

  const selectedTemplate = useMemo(() => {
    return templates.find(t => String(t.id) === String(selectedTemplateId));
  }, [templates, selectedTemplateId]);

  if (!isOpen) return null;

  const getPersonalizedMessage = (templateText: string, lead: LeadSubmission) => {
    if (!lead) return templateText;
    const fName = lead.first_name || 'Candidate';
    const lName = lead.last_name || '';
    const fullName = `${fName} ${lName}`.trim();
    const jobCat = lead.job_category || 'Overseas Employment';
    const st = lead.status || 'New';
    const location = lead.city || lead.district || 'Sri Lanka';
    const phone = lead.whatsapp || lead.phone || '';
    const targetCountry = lead.target_country || (lead.preferred_countries && lead.preferred_countries.length > 0 ? lead.preferred_countries.join(', ') : 'Europe / Middle East');
    const interviewDateStr = lead.interview_date ? new Date(lead.interview_date).toLocaleDateString('en-GB') : '';
    const refId = String(lead.id || '');

    return templateText
      .replace(/{first_name}/g, fName)
      .replace(/{name}/g, fName)
      .replace(/{last_name}/g, lName)
      .replace(/{full_name}/g, fullName)
      .replace(/{job_category}/g, jobCat)
      .replace(/{role}/g, jobCat)
      .replace(/{trade}/g, jobCat)
      .replace(/{status}/g, st)
      .replace(/{city}/g, location)
      .replace(/{phone}/g, phone)
      .replace(/{whatsapp}/g, phone)
      .replace(/{target_country}/g, targetCountry)
      .replace(/{preferred_countries}/g, targetCountry)
      .replace(/{interview_date}/g, interviewDateStr)
      .replace(/{ref}/g, `Ref: #${refId}`)
      .replace(/{ref_id}/g, `#${refId}`)
      .replace(/{ref_number}/g, `#${refId}`)
      .replace(/{id}/g, refId);
  };

  const cleanPhone = (phoneStr?: string | null): string => {
    if (!phoneStr) return '';
    let num = phoneStr.replace(/\D/g, '');
    if (num.startsWith('0') && num.length === 10) {
      num = '94' + num.slice(1);
    }
    return num;
  };

  const handleSendSingleCandidate = async (lead: LeadSubmission) => {
    if (!selectedTemplate) return;
    const phone = cleanPhone(lead.whatsapp || lead.phone);
    if (!phone) return;

    setSendingId(lead.id);
    const msg = getPersonalizedMessage(selectedTemplate.message || selectedTemplate.text || '', lead);

    try {
      await LeadService.trackView(lead.id, {
        last_contacted_at: new Date().toISOString(),
        last_message_sent: msg
      });
    } catch (err) {
      console.warn('Track send error:', err);
    }

    setSentLeadIds(prev => new Set(prev).add(lead.id));
    setSendingId(null);
    onRefreshLeads?.();

    const url = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  const nextUnsentCandidate = selectedLeads.find(l => !sentLeadIds.has(l.id) && cleanPhone(l.whatsapp || l.phone));
  const totalRecipients = selectedLeads.length;
  const sentCount = sentLeadIds.size;
  const progressPercent = totalRecipients > 0 ? Math.round((sentCount / totalRecipients) * 100) : 0;

  const handleCopyAllPhoneNumbers = () => {
    const numbers = selectedLeads
      .map(l => cleanPhone(l.whatsapp || l.phone))
      .filter(Boolean)
      .join(', ');

    if (numbers) {
      navigator.clipboard.writeText(numbers);
      setCopiedNumbers(true);
      setTimeout(() => setCopiedNumbers(false), 2000);
    }
  };

  const handleResetModal = () => {
    setStep('select');
    setSentLeadIds(new Set());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={handleResetModal} />
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 10 }} 
        animate={{ opacity: 1, scale: 1, y: 0 }} 
        exit={{ opacity: 0, scale: 0.98, y: 10 }}
        transition={{ duration: 0.15 }}
        className="relative w-full max-w-5xl bg-white rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] md:h-[86vh] border border-slate-200"
      >
        {/* Top Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-2xs">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 leading-tight">
                  {step === 'select' ? 'Broadcast WhatsApp Message' : 'Broadcast Dispatch Queue'}
                </h3>
                <Badge variant="slate" size="xs">{selectedLeads.length} Candidates</Badge>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {step === 'select' 
                  ? 'Select a personalized template to broadcast to selected candidates' 
                  : `Dispatching to candidates · ${sentCount} of ${totalRecipients} processed`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {step === 'select' ? (
              <button 
                onClick={onManageTemplates} 
                className="h-9 px-3.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-medium hover:bg-slate-50 flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <Plus className="w-3.5 h-3.5 text-slate-500" /> 
                <span className="hidden sm:inline">Manage Templates</span>
              </button>
            ) : (
              <button
                onClick={() => setStep('select')}
                className="h-9 px-3 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-medium hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Change Template
              </button>
            )}
            <button 
              onClick={handleResetModal} 
              className="w-9 h-9 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer focus:outline-none"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* STEP 1: SELECT TEMPLATE */}
        {step === 'select' && (
          <div className="flex-1 overflow-y-auto md:overflow-hidden flex flex-col md:flex-row min-h-0 bg-white">
            {/* Template Selection Sidebar */}
            <div className="w-full md:w-80 border-b md:border-b-0 md:border-r border-slate-200 flex flex-col bg-slate-50/50 shrink-0 max-h-60 md:max-h-none">
              <div className="p-3 border-b border-slate-200 shrink-0">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text" 
                    value={searchQuery} 
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search templates..."
                    className="w-full bg-white border border-slate-200 pl-9 pr-3 h-9 rounded-xl text-xs text-slate-900 outline-none focus:border-blue-500 transition-colors placeholder:text-slate-400"
                  />
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
                {filteredTemplates.map(t => {
                  const isSinhala = t.language?.toLowerCase().startsWith('si');
                  const msg = t.message || t.text || '';
                  const isSelected = selectedTemplateId === t.id;
                  return (
                    <button
                      key={t.id} 
                      onClick={() => setSelectedTemplateId(t.id)}
                      className={`w-full text-left p-3 rounded-xl border transition-all flex flex-col gap-1.5 cursor-pointer focus:outline-none ${
                        isSelected 
                          ? 'bg-blue-50/90 border-blue-300 shadow-2xs' 
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant="slate" size="xs">{t.category || 'General'}</Badge>
                        <Badge variant={isSinhala ? 'slate' : 'slate'} size="xs">{isSinhala ? 'SINHALA' : 'ENGLISH'}</Badge>
                      </div>
                      <h4 className="text-xs font-semibold leading-tight text-slate-900">{t.title}</h4>
                      <p className={`text-xs line-clamp-2 leading-relaxed ${isSelected ? 'text-slate-700' : 'text-slate-500'}`}>
                        {msg}
                      </p>
                    </button>
                  );
                })}

                {filteredTemplates.length === 0 && (
                  <div className="py-12 text-center text-slate-500">
                    <p className="text-xs font-medium">No templates match search.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Dynamic Content Preview & Start Queue */}
            <div className="flex-1 p-6 md:p-8 overflow-y-auto custom-scrollbar flex flex-col bg-white">
              <AnimatePresence mode="wait">
                {selectedTemplate ? (
                  <motion.div
                    key={selectedTemplate.id}
                    initial={{ opacity: 0 }} 
                    animate={{ opacity: 1 }} 
                    exit={{ opacity: 0 }}
                    className="space-y-6 max-w-xl mx-auto w-full"
                  >
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                        <Users className="w-4 h-4 text-blue-600 mb-1.5" />
                        <p className="text-xl font-semibold text-slate-900">{selectedLeads.length}</p>
                        <p className="text-[11px] font-medium text-slate-500 mt-0.5">Recipients Targeted</p>
                      </div>

                      <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                        <MessageCircle className="w-4 h-4 text-emerald-600 mb-1.5" />
                        <p className="text-xl font-semibold text-slate-900">
                          {selectedTemplate.language?.toLowerCase().startsWith('si') ? 'Sinhala' : 'English'}
                        </p>
                        <p className="text-[11px] font-medium text-slate-500 mt-0.5">Language</p>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold text-slate-900 mb-2 flex items-center gap-2">
                        <Smartphone className="w-4 h-4 text-slate-400" /> Live Message Preview (Sample: {selectedLeads[0]?.first_name || 'Candidate'})
                      </h4>
                      <div className="bg-slate-100 p-4 rounded-xl border border-slate-200">
                        <div className="bg-[#daf8cb] p-3.5 rounded-xl rounded-tr-none shadow-2xs text-xs text-slate-900 whitespace-pre-wrap font-sans leading-relaxed">
                          {getPersonalizedMessage(selectedTemplate.message || selectedTemplate.text || '', selectedLeads[0])}
                          <div className="text-[10px] text-slate-500 text-right mt-1 font-sans">
                            Just now
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#0e2246] rounded-xl p-5 text-white border border-[#193766] shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div>
                        <h5 className="text-sm font-semibold mb-0.5">Ready to broadcast?</h5>
                        <p className="text-xs text-blue-200/80">
                          Launch the queue to send personalized WhatsApp messages to all {selectedLeads.length} candidates.
                        </p>
                      </div>
                      <button
                        onClick={() => setStep('queue')}
                        className="w-full sm:w-auto shrink-0 h-8 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs focus:outline-none"
                      >
                        <span>Start Dispatch Queue</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-20 text-slate-500">
                    <div className="w-16 h-16 bg-slate-50 rounded-xl flex items-center justify-center mb-4 border border-slate-200/80">
                      <MessageCircle className="w-6 h-6 text-slate-300" />
                    </div>
                    <h4 className="text-sm font-semibold text-slate-900">Select Template</h4>
                    <p className="text-xs mt-1 max-w-[260px] text-slate-500">
                      Choose a message template from the sidebar to preview and dispatch to candidates.
                    </p>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* STEP 2: DISPATCH QUEUE */}
        {step === 'queue' && selectedTemplate && (
          <div className="flex-1 overflow-hidden flex flex-col bg-white">
            {/* Progress & Batch Controls Bar */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div className="space-y-1.5 flex-1 max-w-md">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    Dispatch Progress: {sentCount} of {totalRecipients} Sent
                  </span>
                  <span className="font-bold text-emerald-700">{progressPercent}%</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div 
                    className="bg-emerald-600 h-2 rounded-full transition-all duration-300" 
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyAllPhoneNumbers}
                  className="h-8 px-2.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                  title="Copy all candidate numbers for WhatsApp broadcast list"
                >
                  {copiedNumbers ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
                  <span>{copiedNumbers ? 'Copied Numbers' : 'Copy All Numbers'}</span>
                </button>

                {nextUnsentCandidate ? (
                  <button
                    onClick={() => handleSendSingleCandidate(nextUnsentCandidate)}
                    className="h-8 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Next ({nextUnsentCandidate.first_name})</span>
                  </button>
                ) : (
                  <button
                    onClick={handleResetModal}
                    className="duo-btn duo-btn-green h-8 px-3 text-xs flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Done ({totalRecipients} Sent)</span>
                  </button>
                )}
              </div>
            </div>

            {/* Recipient Queue Table / List */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar space-y-2.5">
              {selectedLeads.map((lead, idx) => {
                const phone = cleanPhone(lead.whatsapp || lead.phone);
                const isSent = sentLeadIds.has(lead.id);
                const isSending = sendingId === lead.id;
                const personalized = getPersonalizedMessage(selectedTemplate.message || selectedTemplate.text || '', lead);

                return (
                  <div
                    key={lead.id}
                    className={`p-3.5 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isSent 
                        ? 'bg-emerald-50/40 border-emerald-200' 
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="w-7 h-7 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-semibold text-slate-600 shrink-0 mt-0.5">
                        {idx + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-slate-900">
                            {lead.first_name} {lead.last_name}
                          </span>
                          <span className="font-mono text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200/80 px-1.5 py-0.5 rounded shadow-2xs">
                            Ref: #{lead.id}
                          </span>
                          <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                            {phone ? `+${phone}` : 'No phone'}
                          </span>
                          {lead.job_category && (
                            <Badge variant="slate" size="xs">{lead.job_category}</Badge>
                          )}
                          {isSent && (
                            <Badge variant="emerald" size="xs" className="flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Sent
                            </Badge>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 line-clamp-1 mt-1 font-sans">
                          {personalized}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2 self-end sm:self-center">
                      {phone ? (
                        <button
                          disabled={isSending}
                          onClick={() => handleSendSingleCandidate(lead)}
                          className={`h-8 px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                            isSent
                              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-2xs'
                          }`}
                        >
                          {isSending ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <ExternalLink className="w-3.5 h-3.5" />
                          )}
                          <span>{isSent ? 'Resend' : 'Send WhatsApp'}</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-red-500 flex items-center gap-1 bg-red-50 px-2 py-1 rounded">
                          <AlertCircle className="w-3 h-3" /> No WhatsApp Number
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

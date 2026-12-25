'use client';

import React, { useState } from 'react';
import { CandidateRecord } from '@/types/assessment';
import { isDulscoTrack, formatTrackLabel } from '@/lib/questions-dulsco';
import {
  X,
  Link as LinkIcon,
  Check,
  Copy,
  Share2,
  ExternalLink,
  PlusCircle,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

interface QuickGenerateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCandidateCreated: (candidate: CandidateRecord) => void;
  branches?: string[];
  initialTrack?: string;
}

const STANDARD_TRACKS = [
  { value: 'GENERAL', label: 'General Workplace (Retail, Logistics, Office)' },
  { value: 'HOSPITALITY', label: 'Hospitality & Tourism (Hotels, Dining, Housekeeping)' },
  { value: 'INDUSTRIAL', label: 'Construction & Industry (Safety, Machinery, Welder)' },
  { value: 'HEALTHCARE', label: 'Healthcare & Caregiving (Elder Care, Nursing Assistant)' },
  { value: 'DRIVING', label: 'Transport & Driving (Heavy Truck, Forklift, Logistics)' },
  { value: 'AGRICULTURE', label: 'Agriculture & Farming (Greenhouse, Harvesting, Field)' },
  { value: 'CUSTOM', label: '+ Add Custom Job Type / Track...' },
];

const DULSCO_OPTIONS = [
  { value: 'DULSCO_L2', label: 'Auto Alternating (QB1 / QB2 · 50 Marks)' },
  { value: 'DULSCO_L2_QB1', label: "Question Bank 1 (QB1 · Sara's Dogs · 50 Marks)" },
  { value: 'DULSCO_L2_QB2', label: 'Question Bank 2 (QB2 · New Bicycle · 50 Marks)' },
];

function formatWhatsAppPhone(phone?: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `94${digits.slice(1)}`;
  if (!digits.startsWith('94') && digits.length === 9) return `94${digits}`;
  return digits;
}

export function QuickGenerateModal(props: QuickGenerateModalProps) {
  if (!props.isOpen) return null;
  return <QuickGenerateModalInner key={props.initialTrack || 'DULSCO_L2'} {...props} />;
}

function QuickGenerateModalInner({
  onClose,
  onCandidateCreated,
  initialTrack = 'DULSCO_L2',
}: QuickGenerateModalProps) {
  const { showToast } = useToast();

  const upperInitial = initialTrack.toUpperCase();
  const initialIsDulsco = isDulscoTrack(initialTrack);
  const presetValues = STANDARD_TRACKS.map((t) => t.value);

  const [fullName, setFullName] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [phone, setPhone] = useState('');
  const [examMode, setExamMode] = useState<'DULSCO' | 'STANDARD'>(
    initialIsDulsco ? 'DULSCO' : 'STANDARD'
  );
  const [dulscoTrack, setDulscoTrack] = useState<string>(
    initialIsDulsco && (upperInitial === 'DULSCO_L2_QB1' || upperInitial === 'DULSCO_L2_QB2')
      ? upperInitial
      : 'DULSCO_L2'
  );
  const [standardTrack, setStandardTrack] = useState<string>(
    !initialIsDulsco && presetValues.includes(initialTrack) ? initialTrack : 'GENERAL'
  );
  const [customTrack, setCustomTrack] = useState('');
  const [loading, setLoading] = useState(false);
  const [generatedCandidate, setGeneratedCandidate] = useState<CandidateRecord | null>(null);
  const [copied, setCopied] = useState(false);

  const getTestUrl = (token: string) => {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/t/${token}`;
    }
    return `/t/${token}`;
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;

    const isCustom = examMode === 'STANDARD' && standardTrack === 'CUSTOM';
    if (isCustom && !customTrack.trim()) {
      showToast('Please specify the custom Job Type / Track name', 'error');
      return;
    }

    const effectiveTrack =
      examMode === 'DULSCO'
        ? dulscoTrack
        : isCustom
        ? customTrack.trim()
        : standardTrack;

    const effectiveRole =
      targetRole.trim() ||
      (isCustom ? customTrack.trim() : formatTrackLabel(effectiveTrack));

    setLoading(true);

    try {
      const res = await fetch('/api/candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          targetRole: effectiveRole,
          branchName: 'Kurunegala Head Office',
          phone: phone.trim(),
          testTrack: effectiveTrack,
        }),
      });

      const data = await res.json();
      if (data.success && data.candidate) {
        setGeneratedCandidate(data.candidate);
        try {
          onCandidateCreated(data.candidate);
        } catch (callbackErr) {
          console.warn('onCandidateCreated callback error:', callbackErr);
        }
        showToast('Candidate test link generated', 'success');
      } else {
        showToast(data.error || 'Failed to generate link', 'error');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error connecting to server';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    showToast('Copied link to clipboard', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const generatedIsDulsco = isDulscoTrack(generatedCandidate?.testTrack);
  const waPhone = formatWhatsAppPhone(generatedCandidate?.phone);
  const waText = generatedCandidate
    ? generatedIsDulsco
      ? `Hello ${generatedCandidate.fullName}, please complete your DULSCO English Level 2 Assessment (35 Questions · 50 Marks · 45 Mins) for Suhara Foreign Employment Agency (SLBFE License L.L. 2185):\n\n${getTestUrl(
          generatedCandidate.token
        )}\n\nPosition: ${generatedCandidate.targetRole}\nTest: ${formatTrackLabel(
          generatedCandidate.testTrack
        )}\nPlease ensure a quiet room and stable internet.`
      : `Hello ${generatedCandidate.fullName}, please complete your English Proficiency & CEFR Assessment for Suhara Foreign Employment Agency (SLBFE License L.L. 2185):\n\n${getTestUrl(
          generatedCandidate.token
        )}\n\nPosition: ${generatedCandidate.targetRole}\nPlease ensure a quiet room with good internet.`
    : '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-generate-title"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150 overflow-y-auto"
    >
      <div className="duo-card max-w-lg w-full p-5 sm:p-6 bg-white relative rounded-2xl shadow-xl my-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition cursor-pointer"
          title="Close"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-4 pr-8">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mb-2.5">
            <LinkIcon className="w-4 h-4" />
          </div>
          <h2 id="quick-generate-title" className="text-base font-bold text-slate-800 tracking-tight">
            Generate Candidate Test Link
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 font-medium">
            Suhara Foreign Employment Agency · Kurunegala Operations Desk
          </p>
        </div>

        {!generatedCandidate ? (
          <form onSubmit={handleCreate} className="space-y-3.5">
            <div>
              <label className="input-label">Candidate Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Kasun Bandara"
                className="duo-input h-9"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="input-label">WhatsApp Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +94 77 123 4567"
                  className="duo-input h-9"
                />
              </div>

              <div>
                <label className="input-label">Target Trade / Role</label>
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g. Loader, Hotel Staff, Welder"
                  className="duo-input h-9"
                />
              </div>
            </div>

            {/* Clean Single-Row Exam Type Toggle + Single Dropdown */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="input-label mb-0">Assessment / Track</label>
                {examMode === 'STANDARD' && (
                  <button
                    type="button"
                    onClick={() =>
                      setStandardTrack(standardTrack === 'CUSTOM' ? 'GENERAL' : 'CUSTOM')
                    }
                    className="text-[11px] text-emerald-700 hover:text-emerald-800 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <PlusCircle className="w-3 h-3" />
                    <span>{standardTrack === 'CUSTOM' ? 'Select Preset' : 'Add Custom Track'}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl mb-2">
                <button
                  type="button"
                  onClick={() => setExamMode('DULSCO')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs transition-all cursor-pointer ${
                    examMode === 'DULSCO'
                      ? 'bg-white text-emerald-800 font-bold shadow-2xs border border-slate-200/80'
                      : 'text-slate-600 hover:text-slate-900 font-medium'
                  }`}
                >
                  DULSCO Level 2 (50M)
                </button>
                <button
                  type="button"
                  onClick={() => setExamMode('STANDARD')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs transition-all cursor-pointer ${
                    examMode === 'STANDARD'
                      ? 'bg-white text-slate-900 font-bold shadow-2xs border border-slate-200/80'
                      : 'text-slate-600 hover:text-slate-900 font-medium'
                  }`}
                >
                  Standard CEFR (100M)
                </button>
              </div>

              {examMode === 'DULSCO' ? (
                <select
                  value={dulscoTrack}
                  onChange={(e) => setDulscoTrack(e.target.value)}
                  className="w-full px-3 h-9 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  {DULSCO_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : (
                <>
                  <select
                    value={standardTrack}
                    onChange={(e) => setStandardTrack(e.target.value)}
                    className="w-full px-3 h-9 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    {STANDARD_TRACKS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>

                  {standardTrack === 'CUSTOM' && (
                    <div className="mt-2 animate-in fade-in slide-in-from-top-1 duration-150">
                      <input
                        type="text"
                        required
                        value={customTrack}
                        onChange={(e) => setCustomTrack(e.target.value)}
                        placeholder="Enter custom Job Type / Track name..."
                        className="duo-input h-9 text-xs border-emerald-300 focus:border-emerald-600"
                        autoFocus
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="duo-btn duo-btn-green w-full h-9 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {loading ? 'Creating Test Link...' : '+ Create Test Link'}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-3.5">
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs font-medium">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Candidate:</span>
                <span className="font-semibold text-slate-800">{generatedCandidate.fullName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Target Role:</span>
                <span className="font-semibold text-slate-800">{generatedCandidate.targetRole}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Assigned Exam:</span>
                <span className="font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px]">
                  {formatTrackLabel(generatedCandidate.testTrack)}
                </span>
              </div>

              <div className="pt-2.5 border-t border-slate-200">
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Candidate Test Link:
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    readOnly
                    value={getTestUrl(generatedCandidate.token)}
                    className="flex-1 bg-white border border-slate-200 px-2.5 h-8.5 rounded-lg text-xs font-mono text-slate-800 font-semibold focus:outline-none select-all"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopy(getTestUrl(generatedCandidate.token))}
                    className="duo-btn duo-btn-green h-8.5 px-3 text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 mr-1" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            </div>

            <a
              href={`https://api.whatsapp.com/send?${
                waPhone ? `phone=${encodeURIComponent(waPhone)}&` : ''
              }text=${encodeURIComponent(waText)}`}
              target="_blank"
              rel="noreferrer"
              className="duo-btn duo-btn-green w-full h-9 text-xs font-semibold cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 mr-1.5" />
              <span>Send Invite via WhatsApp</span>
            </a>

            <div className="flex items-center gap-2">
              <a
                href={getTestUrl(generatedCandidate.token)}
                target="_blank"
                rel="noreferrer"
                className="duo-btn duo-btn-outline flex-1 h-8.5 text-xs font-semibold cursor-pointer"
              >
                <span>Open in Tab</span>
                <ExternalLink className="w-3 h-3 ml-1 text-slate-600" />
              </a>

              <button
                type="button"
                onClick={() => {
                  setGeneratedCandidate(null);
                  setFullName('');
                  setTargetRole('');
                  setPhone('');
                  setCustomTrack('');
                }}
                className="duo-btn duo-btn-outline flex-1 h-8.5 text-xs font-semibold cursor-pointer"
              >
                Generate Another
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

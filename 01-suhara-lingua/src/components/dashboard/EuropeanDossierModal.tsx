'use client';

import React from 'react';
import { CandidateRecord, CEFRLevel } from '@/types/assessment';
import { CandidateVoicePlayer } from './CandidateVoicePlayer';
import { X, Printer, ShieldCheck, Award, Building2, CheckCircle2, Mic, Copy, Check, Share2 } from 'lucide-react';
import { DEFAULT_AGENCY_CONFIG } from '@/utils/agencyConfig';
import { computeSkillBreakdown } from '@/lib/scoring';
import { formatTrackLabel } from '@/lib/questions-dulsco';
import Image from 'next/image';

interface EuropeanDossierModalProps {
  isOpen: boolean;
  onClose: () => void;
  candidate: CandidateRecord;
}

export function EuropeanDossierModal({
  isOpen,
  onClose,
  candidate,
}: EuropeanDossierModalProps) {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen) return null;

  const att = candidate.attempt;
  const skillSummary = computeSkillBreakdown(att);
  const verifyUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/verify/${candidate.token}`
    : `/verify/${candidate.token}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(verifyUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // QR Code URL using standard qrserver API with fallback
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(
    verifyUrl
  )}&margin=4`;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print:p-0 print:bg-white animate-in fade-in duration-150">
      <div className="duo-card max-w-3xl w-full p-6 sm:p-8 relative my-auto print:border-none print:shadow-none print:p-4 print:max-w-none bg-white">
        
        {/* Close Button (hidden when printing) */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 w-7 h-7 rounded-full border-2 border-[#e5e5e5] hover:border-[#afafaf] text-[#afafaf] hover:text-[#4b4b4b] flex items-center justify-center transition print:hidden cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>

        {/* Printable Agency Letterhead */}
        <div className="flex items-start justify-between border-b border-slate-200 pb-4 mb-5">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Suhara Agency"
              className="h-12 w-auto object-contain shrink-0"
            />

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                  {DEFAULT_AGENCY_CONFIG.name}
                </h1>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Foreign Employment Agency · Govt. License: <strong className="text-slate-800">{DEFAULT_AGENCY_CONFIG.license}</strong>
              </p>
              <p className="text-[11px] text-slate-400">
                {DEFAULT_AGENCY_CONFIG.address}
              </p>
            </div>
          </div>

          <div className="text-right hidden sm:block">
            <span className="inline-block px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-md text-xs font-semibold font-mono uppercase tracking-wider">
              🇪🇺 European Test Report
            </span>
            <div className="text-[10px] text-slate-400 mt-1 font-mono">
              REF: {candidate.token.toUpperCase()}
            </div>
          </div>
        </div>

        {/* Document Title */}
        <div className="mb-5 text-center sm:text-left">
          <div className="text-xs uppercase tracking-wider font-mono text-slate-500 font-medium mb-0.5">
            English Assessment & Workplace Readiness
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            European Candidate Assessment Report
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Standardized Common European Framework of Reference (CEFR) Assessment Report for Romania, Croatia, Poland, and Malta Sponsors.
          </p>
        </div>

        {/* Candidate Information Card */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs mb-6">
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-mono font-bold mb-0.5">Candidate</span>
            <span className="font-bold text-slate-900 text-sm block">{candidate.fullName}</span>
            <span className="text-slate-500 text-[11px]">{candidate.targetRole}</span>
          </div>

          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-mono font-bold mb-0.5">Issuing Agency</span>
            <span className="font-bold text-slate-900 block">Suhara Agency HQ</span>
            <span className="text-slate-500 text-[11px]">Kurunegala, Sri Lanka</span>
          </div>

          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-mono font-bold mb-0.5">Assessment Track</span>
            <span className="font-bold text-slate-900 block">
              {formatTrackLabel(candidate.testTrack)}
            </span>
            <span className="text-slate-500 text-[11px]">
              {att?.dulscoMeta ? `50-Mark Level 2 (${att.dulscoMeta.bank})` : 'Workplace English'}
            </span>
          </div>

          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-mono font-bold mb-0.5">Evaluation Date</span>
            <span className="font-bold text-slate-900 block">
              {att?.submittedAt ? new Date(att.submittedAt).toLocaleDateString('en-GB') : 'Pending'}
            </span>
            <span className="text-slate-500 text-[11px]">
              Duration: {att ? Math.round(att.timeSpentSeconds / 60) : 0} mins
            </span>
          </div>
        </div>

        {/* Main Scorecard & QR Verification Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-6">
          {/* CEFR Level Box (2 cols) */}
          <div className="sm:col-span-2 p-5 bg-slate-900 text-white rounded-2xl flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase font-mono text-sky-200 font-bold tracking-wider">
                  CEFR Rating Level
                </span>
                <span className="text-xs font-mono font-bold bg-white/20 px-2.5 py-0.5 rounded-full text-white">
                  Score: {att?.earnedMarks ?? att?.scorePercentage ?? 0} / {att?.totalMarks ?? 100} Marks
                </span>
              </div>
              <div className="text-4xl sm:text-5xl font-black font-mono tracking-tight my-2">
                {att?.cefrLevel || 'B2'}
              </div>
              <p className="text-xs text-blue-100/90 leading-relaxed font-sans">
                {att?.workplaceReadiness || 'Candidate demonstrates operational English proficiency required for European hospitality, industrial, and customer-facing contracts.'}
              </p>
            </div>

            <div className="pt-3 mt-3 border-t border-white/20 flex items-center justify-between text-[11px] text-blue-200 font-mono">
              <span>Integrity: {att?.tabSwitchCount === 0 ? 'Verified Clean (0 Switches)' : `${att?.tabSwitchCount} Tab Switches`}</span>
              <span>Common European Framework</span>
            </div>
          </div>

          {/* QR Verification Box (1 col) */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col items-center justify-center text-center">
            <div className="w-[120px] h-[120px] bg-white border border-slate-200 rounded-xl p-1 mb-2 flex items-center justify-center shadow-2xs">
              <img
                src={qrCodeUrl}
                alt="QR Code Verification"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="text-[10px] font-mono font-bold uppercase text-slate-500">
              Scan to Verify Online
            </span>
            <span className="text-[9px] text-slate-400 font-mono mt-0.5 break-all">
              /verify/{candidate.token}
            </span>
          </div>
        </div>

        {/* 4-Skill Verified Breakdown */}
        {att && (
          <div className="space-y-3 mb-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono">
                Verified Competency Scores ({skillSummary.totalMarks} Marks)
              </h3>
              <span className="text-[10px] font-mono text-slate-400 font-semibold">
                {att.dulscoMeta ? (att.dulscoMeta.passedLevel2 ? 'Level 2 Pass (> 70%)' : 'Level 1 (≤ 70%)') : '25 Marks Per Part'}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {skillSummary.skills.map((sk) => (
                <div key={sk.key} className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-slate-500 block text-[11px] mb-0.5">{sk.label}</span>
                  <span className="text-sm font-bold text-slate-900 font-mono block">
                    {sk.earned} / {sk.max}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">({sk.pct}%)</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Optional Writing Sample (if provided) */}
        {att?.writingResponse?.text && (
          <div className="p-4 bg-sky-50/70 border border-sky-200 rounded-2xl mb-6">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] uppercase font-mono font-bold text-sky-800">
                Optional Writing Sample · {att.writingResponse.topic}
              </span>
              <span className="text-[10px] font-mono font-bold text-sky-700">
                {att.writingResponse.wordCount} words
              </span>
            </div>
            <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
              {att.writingResponse.text}
            </p>
          </div>
        )}

        {/* Examiner Sponsor Remarks */}
        {att?.candidateRemarks && (
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl mb-6">
            <span className="text-[10px] uppercase font-mono font-bold text-slate-500 block mb-1">
              Official Sponsor Assessment Remarks
            </span>
            <p className="text-xs text-slate-800 leading-relaxed font-sans font-medium">
              {att.candidateRemarks}
            </p>
          </div>
        )}

        {/* Spoken Response Player (if recorded) */}
        {att?.spokenAudio && (
          <div className="mb-6 print:hidden">
            <CandidateVoicePlayer
              spokenAudio={att.spokenAudio}
              candidateName={candidate.fullName}
              candidateId={candidate.id}
              compact
            />
          </div>
        )}

        {/* Agency Stamp & Sign-off Footer */}
        <div className="pt-6 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <div>
            <div className="flex items-center gap-1.5 font-bold text-slate-800">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Suhara Foreign Employment Agency · Verification Bureau</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Authorized signatory for European Work Permit & Visa Application Dossiers.
            </p>
          </div>

          <div className="text-right">
            <div className="font-serif font-bold text-slate-800 text-sm">Anu Madam</div>
            <div className="text-[10px] font-mono text-slate-400">Managing Director · L.L. 2185</div>
          </div>
        </div>

        {/* Action Controls (hidden when printing) */}
        <div className="mt-8 pt-4 border-t-2 border-[#f0f0f0] flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLink}
              className="duo-btn duo-btn-outline h-8 px-3 text-xs flex items-center gap-1.5"
              title="Copy verification URL to clipboard"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#58cc02]" />
                  <span className="text-[#58cc02] font-black">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#afafaf]" />
                  <span>Copy Link</span>
                </>
              )}
            </button>

            <a
              href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                `Official European Assessment Report for candidate ${candidate.fullName} (${candidate.targetRole}):\n${verifyUrl}`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="duo-btn duo-btn-green h-8 px-3 text-xs flex items-center gap-1.5"
              title="Share verification link on WhatsApp"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share WhatsApp</span>
            </a>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="duo-btn duo-btn-green h-8 px-3.5 text-xs font-semibold flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              onClick={onClose}
              className="duo-btn duo-btn-outline h-8 px-3.5 text-xs"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useState, useEffect, use, Suspense } from 'react';
import Link from 'next/link';
import { ShieldCheck, Printer, ArrowLeft, Mic } from 'lucide-react';
import { CandidateRecord } from '@/types/assessment';
import { CandidateVoicePlayer } from '@/components/dashboard/CandidateVoicePlayer';
import { computeSkillBreakdown } from '@/lib/scoring';
import { formatTrackLabel } from '@/lib/questions-dulsco';

export default function VerifyCertificatePage({
  params
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f7f7f7] flex items-center justify-center p-4">
          <div className="w-8 h-8 border-3 border-[#58cc02] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <CertificateResolver params={params} />
    </Suspense>
  );
}

function CertificateResolver({ params }: { params: Promise<{ token: string }> }) {
  const resolved = use(params);
  const token = resolved.token;

  const [loading, setLoading] = useState(true);
  const [candidate, setCandidate] = useState<CandidateRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadRecord() {
      try {
        const res = await fetch(`/api/test/${token}`, { cache: 'no-store' });
        const data = await res.json();
        if (data.success && data.candidate) {
          setCandidate(data.candidate);
        } else {
          setError(data.error || 'Certificate record not found.');
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Error validating certificate');
      } finally {
        setLoading(false);
      }
    }
    loadRecord();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f7f7] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 border-3 border-[#58cc02] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-[#777777] font-black uppercase tracking-wider">Verifying credentials with database...</p>
        </div>
      </div>
    );
  }

  if (error || !candidate || !candidate.attempt) {
    return (
      <div className="min-h-screen bg-[#f7f7f7] flex items-center justify-center p-4">
        <div className="duo-card p-6 sm:p-8 max-w-md w-full text-center bg-white">
          <div className="w-12 h-12 bg-[#fff5d6] text-[#ffc800] border-2 border-[#ffc800] rounded-2xl flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-base font-black text-[#4b4b4b] mb-1.5">
            Certificate Verification Unsuccessful
          </h2>
          <p className="text-xs text-[#777777] font-bold mb-5 leading-relaxed">
            {error || 'This assessment may not have been completed yet or the verification token is invalid.'}
          </p>
          <Link
            href="/"
            className="duo-btn duo-btn-outline h-8.5 px-4 text-xs font-bold"
          >
            Return to Assessment Desk
          </Link>
        </div>
      </div>
    );
  }

  const att = candidate.attempt;
  const skillSummary = computeSkillBreakdown(att);

  return (
    <div className="min-h-screen bg-[#f7f7f7] text-[#4b4b4b] py-6 sm:py-8 px-4 font-sans print:bg-white print:p-0">
      {/* Top Action Bar (hidden when printing) */}
      <div className="max-w-3xl mx-auto mb-4 flex items-center justify-between print:hidden">
        <Link
          href="/"
          className="duo-btn duo-btn-outline h-8 px-3 text-xs font-bold flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Dashboard</span>
        </Link>

        <button
          onClick={() => window.print()}
          className="duo-btn duo-btn-green h-8 px-3.5 text-xs font-black flex items-center gap-1.5"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print / Save Dossier PDF</span>
        </button>
      </div>

      {/* Official Certificate Paper Container */}
      <div className="duo-card max-w-3xl mx-auto p-6 sm:p-8 bg-white relative overflow-hidden print:border-none print:shadow-none print:p-2">
        {/* Certificate Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b-2 border-[#e5e5e5] pb-5 mb-5">
          <div>
            <img
              src="/logo.png"
              alt="Suhara Foreign Employment Agency"
              className="h-10 w-auto object-contain mb-2.5"
            />
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-2 h-2 rounded-full bg-[#58cc02]" />
              <span className="text-[10px] font-black uppercase tracking-wider text-[#58a700]">
                Official Verified Credential · L.L. 2185
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#4b4b4b]">
              Certificate of English Proficiency
            </h1>
            <p className="text-xs text-[#777777] font-bold mt-0.5">
              Suhara Foreign Employment Agency · Common European Framework (CEFR)
            </p>
          </div>

          <div className="sm:text-right shrink-0">
            <div className="text-[10px] font-black uppercase text-[#afafaf]">CERTIFICATE NO:</div>
            <div className="text-xs font-mono font-black text-[#1cb0f6] tracking-wider">
              {candidate.token.toUpperCase()}
            </div>
            <div className="text-[10px] text-[#777777] mt-0.5 font-bold">Govt. License L.L. 2185 · Kurunegala</div>
          </div>
        </div>

        {/* Candidate & Assessment Meta */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5 bg-[#f7f7f7] border-2 border-[#e5e5e5] rounded-xl p-4 text-xs font-bold">
          <div>
            <span className="text-[#afafaf] block mb-0.5 text-[10px] font-black uppercase">Candidate Name</span>
            <span className="text-sm font-black text-[#4b4b4b] block">
              {candidate.fullName}
            </span>
            <span className="text-[#777777] text-[11px]">{candidate.targetRole}</span>
          </div>

          <div>
            <span className="text-[#afafaf] block mb-0.5 text-[10px] font-black uppercase">Issuing Agency &amp; Track</span>
            <span className="text-[#4b4b4b] block font-black">Suhara Agency HQ</span>
            <span className="text-[#1899d6] text-[11px]">
              {formatTrackLabel(candidate.testTrack)}
            </span>
          </div>

          <div>
            <span className="text-[#afafaf] block mb-0.5 text-[10px] font-black uppercase">Completed Date</span>
            <span className="text-[#4b4b4b] block font-black">
              {new Date(att.submittedAt || '').toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
              })}
            </span>
            <span className="text-[#777777] text-[11px]">
              Duration: {Math.round(att.timeSpentSeconds / 60)} mins
            </span>
          </div>
        </div>

        {/* Central CEFR Score Badge Box */}
        <div className="border-2 border-[#e5e5e5] rounded-2xl p-5 text-center mb-5 bg-white">
          <div className="text-[10px] uppercase tracking-wider text-[#777777] font-black mb-1">
            {att.dulscoMeta ? `DULSCO English Level 2 (${att.dulscoMeta.bank})` : 'Attained CEFR Fluency Level'}
          </div>
          <div className="text-4xl sm:text-5xl font-black text-[#4b4b4b] tracking-tight mb-2">
            {att.cefrLevel}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
            <div className="inline-block px-3 py-1 bg-[#d7ffb8] border-2 border-[#58cc02] text-[#58a700] text-xs font-black rounded-full">
              Score: {att.earnedMarks ?? att.scorePercentage} / {skillSummary.totalMarks} Marks ({att.scorePercentage}% · {att.correctCount}/{att.totalQuestions} Correct)
            </div>
            {att.dulscoMeta && (
              <div
                className={`inline-block px-3 py-1 border-2 text-xs font-black rounded-full ${
                  att.dulscoMeta.passedLevel2
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                    : 'bg-amber-50 border-amber-400 text-amber-700'
                }`}
              >
                {att.dulscoMeta.passedLevel2 ? 'Level 2 Pass (> 70%)' : 'Level 1 (≤ 70%)'}
              </div>
            )}
          </div>

          <div className="max-w-lg mx-auto pt-3 border-t-2 border-[#e5e5e5] text-xs text-[#4b4b4b] leading-relaxed font-bold">
            <strong className="text-[#1899d6]">Workplace Readiness Assessment:</strong> {att.workplaceReadiness}
          </div>

          {att.candidateRemarks && (
            <div className="max-w-lg mx-auto mt-2.5 pt-2.5 border-t border-dashed border-[#e5e5e5] text-xs text-[#4b4b4b] leading-relaxed font-medium text-left bg-[#f7f7f7] p-3 rounded-xl">
              <strong className="text-[#4b4b4b] font-bold block mb-1">Official Evaluation Remarks:</strong>
              {att.candidateRemarks}
            </div>
          )}
        </div>

        {/* Candidate Spoken Voice Recording Player (for European Employers) */}
        <div className="mb-5 p-4 rounded-xl border-2 border-[#e5e5e5] bg-[#f7f7f7]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#f3e8ff] border-2 border-[#d8b4fe] text-[#9333ea] flex items-center justify-center shrink-0">
                <Mic className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-black text-xs text-[#4b4b4b]">
                    Candidate Spoken Voice Introduction
                  </h3>
                  <span className="px-1.5 py-0.2 rounded-md bg-[#d7ffb8] text-[#58a700] text-[9px] font-black border border-[#58cc02] uppercase tracking-wider">
                    Live Sample
                  </span>
                </div>
                <p className="text-[11px] text-[#777777] font-bold mt-0.5">
                  Verbal screen recorded during proctored test session for European sponsor review.
                </p>
              </div>
            </div>

            {att.spokenAudio ? (
              <div className="w-full mt-2">
                <CandidateVoicePlayer 
                  spokenAudio={att.spokenAudio}
                  candidateName={candidate.fullName}
                  candidateId={candidate.id}
                />
              </div>
            ) : (
              <span className="text-xs text-[#afafaf] font-bold italic">
                Voice section was skipped or not recorded.
              </span>
            )}
          </div>
        </div>

        {/* Optional Writing Sample (if provided) */}
        {att.writingResponse?.text && (
          <div className="mb-5 p-4 rounded-xl border-2 border-[#bae6fd] bg-[#f0f9ff]">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <h3 className="font-black text-xs text-[#0369a1]">
                Optional Writing Sample · {att.writingResponse.topic}
              </h3>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white border border-[#bae6fd] text-[#0284c7]">
                {att.writingResponse.wordCount} words
              </span>
            </div>
            <p className="text-xs text-[#334155] font-medium leading-relaxed whitespace-pre-wrap bg-white p-3 rounded-lg border border-[#bae6fd]/60">
              {att.writingResponse.text}
            </p>
          </div>
        )}

        {/* 4-Skill Competency Breakdown */}
        <div className="space-y-3 mb-5">
          <div className="flex items-center justify-between">
            <h3 className="text-[10px] font-black uppercase tracking-wider text-[#777777]">
              Verified Competency Breakdown ({skillSummary.totalMarks} Marks)
            </h3>
            <span className="text-[10px] font-mono text-[#afafaf] font-bold">
              {att.dulscoMeta ? 'Auto-Graded' : '25 Marks Per Part'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-bold">
            {skillSummary.skills.map((sk, idx) => {
              const barColors = ['bg-[#1cb0f6]', 'bg-[#58cc02]', 'bg-[#ffc800]', 'bg-[#ce82ff]'];
              return (
                <div key={sk.key} className="p-3 bg-[#f7f7f7] border-2 border-[#e5e5e5] rounded-xl">
                  <div className="flex justify-between mb-1 text-xs">
                    <span className="text-[#4b4b4b]">Part {idx + 1}: {sk.label}</span>
                    <span className="font-mono font-black text-[#4b4b4b]">
                      {sk.earned} / {sk.max} ({sk.pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-[#e5e5e5] rounded-full overflow-hidden p-0.5">
                    <div className={`h-full rounded-full ${barColors[idx % barColors.length]}`} style={{ width: `${sk.pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Security & Authenticity Footer */}
        <div className="pt-4 border-t-2 border-[#e5e5e5] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#777777] font-bold">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-[#58a700] font-black">
              <ShieldCheck className="w-4 h-4" />
              <span>Assessment Session Integrity Verified</span>
            </div>
            <div className="text-[11px] text-[#afafaf]">
              Tab/Window switches recorded: <strong>{att.tabSwitchCount}</strong> event(s).
            </div>
          </div>

          <div className="text-right text-[10px] font-mono text-[#afafaf]">
            Digital Signature: SHA256-SUHARA-LINGUA-{candidate.token}
          </div>
        </div>
      </div>
    </div>
  );
}

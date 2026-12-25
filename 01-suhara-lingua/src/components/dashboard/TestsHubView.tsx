'use client';

import React, { useState } from 'react';
import {
  Play,
  Link as LinkIcon,
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import type { CandidateRecord } from '@/types/assessment';
import { formatTrackLabel } from '@/lib/questions-dulsco';
import { useToast } from '@/components/ui/Toast';

interface TestsHubViewProps {
  staffName?: string;
  onOpenGenerateForTrack: (track: string) => void;
  onCandidateCreated: (candidate: CandidateRecord) => void;
}

interface SimpleTestOption {
  track: string;
  title: string;
  summary: string;
  meta: string;
}

const DULSCO_OPTIONS: SimpleTestOption[] = [
  {
    track: 'DULSCO_L2',
    title: 'DULSCO Level 2 · Auto (QB1 / QB2)',
    summary: 'Alternates Bank 1 & Bank 2 automatically per candidate',
    meta: '35 Qs · 50 Marks · 45 mins',
  },
  {
    track: 'DULSCO_L2_QB1',
    title: 'DULSCO Level 2 · Bank 1 (QB1)',
    summary: "Sara's Two Dogs reading, countables, clocks, signs & audio",
    meta: '35 Qs · 50 Marks · 45 mins',
  },
  {
    track: 'DULSCO_L2_QB2',
    title: 'DULSCO Level 2 · Bank 2 (QB2)',
    summary: "Sam's New Bicycle reading, jobs, activities, signs & audio",
    meta: '35 Qs · 50 Marks · 45 mins',
  },
];

const STANDARD_OPTIONS: SimpleTestOption[] = [
  { track: 'GENERAL', title: 'General Workplace', summary: 'Retail, office & logistics', meta: '24 Qs · 100 Marks' },
  { track: 'HOSPITALITY', title: 'Hospitality & Tourism', summary: 'Hotels, dining & housekeeping', meta: '24 Qs · 100 Marks' },
  { track: 'INDUSTRIAL', title: 'Construction & Industry', summary: 'Site safety, welding & tools', meta: '24 Qs · 100 Marks' },
  { track: 'HEALTHCARE', title: 'Healthcare & Caregiving', summary: 'Nursing assistant & elder care', meta: '24 Qs · 100 Marks' },
  { track: 'DRIVING', title: 'Transport & Driving', summary: 'Heavy vehicle, forklift & dispatch', meta: '24 Qs · 100 Marks' },
  { track: 'AGRICULTURE', title: 'Agriculture & Farming', summary: 'Greenhouse, field & harvest', meta: '24 Qs · 100 Marks' },
];

export function TestsHubView({
  staffName = 'Staff Officer',
  onOpenGenerateForTrack,
  onCandidateCreated,
}: TestsHubViewProps) {
  const { showToast } = useToast();
  const [takerName, setTakerName] = useState('');
  const [markAsPractice, setMarkAsPractice] = useState(true);
  const [launchingTrack, setLaunchingTrack] = useState<string | null>(null);
  const [launchedSession, setLaunchedSession] = useState<{
    candidate: CandidateRecord;
    url: string;
  } | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const handleLaunchTestNow = async (track: string) => {
    setLaunchingTrack(track);
    const cleanName = takerName.trim() || `${staffName} (Desk Test)`;
    const roleLabel = formatTrackLabel(track);

    try {
      const res = await fetch('/api/candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: cleanName,
          targetRole: roleLabel,
          branchName: 'Kurunegala Head Office',
          phone: '',
          testTrack: track,
          isPractice: markAsPractice,
        }),
      });
      const data = await res.json();
      if (!data.success || !data.candidate) {
        showToast(data.error || 'Could not start test session', 'error');
        return;
      }

      const cand = data.candidate as CandidateRecord;
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const testUrl = `${origin}/t/${cand.token}`;
      setLaunchedSession({ candidate: cand, url: testUrl });
      onCandidateCreated(cand);
      showToast(`${roleLabel} ready`, 'success');

      const opened = window.open(testUrl, '_blank', 'noopener,noreferrer');
      if (!opened) {
        showToast('Click "Open Tab" to begin', 'info');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to start test';
      showToast(msg, 'error');
    } finally {
      setLaunchingTrack(null);
    }
  };

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(true);
    showToast('Test URL copied', 'success');
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="space-y-4 max-w-6xl font-sans pb-4">
      {/* Minimal Header */}
      <div className="duo-card px-4 sm:px-5 py-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-sm font-bold text-slate-800 tracking-tight">Tests</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Take any test immediately at the desk or create a candidate link.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <input
            type="text"
            value={takerName}
            onChange={(e) => setTakerName(e.target.value)}
            placeholder={`Optional name for desk test (${staffName})`}
            aria-label="Optional name for desk test"
            className="duo-input h-8.5 px-3 text-xs sm:w-60"
          />
          <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={markAsPractice}
              onChange={(e) => setMarkAsPractice(e.target.checked)}
              className="w-3.5 h-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
            />
            <span>Practice test</span>
          </label>
        </div>
      </div>

      {/* Slim Session Ready Strip */}
      {launchedSession && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0 text-emerald-900 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="truncate">
              <strong>{launchedSession.candidate.fullName}</strong> · {formatTrackLabel(launchedSession.candidate.testTrack)}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleCopyUrl(launchedSession.url)}
              className="duo-btn duo-btn-outline h-7.5 px-2.5 bg-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              {copiedUrl ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              <span>{copiedUrl ? 'Copied' : 'Copy'}</span>
            </button>
            <a
              href={launchedSession.url}
              target="_blank"
              rel="noreferrer"
              className="duo-btn duo-btn-green h-7.5 px-3 text-xs font-semibold flex items-center gap-1"
            >
              <span>Open Tab</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}

      {/* Section 1: DULSCO English Level 2 (Compact Clean List) */}
      <section className="duo-card bg-white overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              DULSCO English Level 2
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              50 Marks · Pass &gt; 70% (CEFR A2) · 100% auto-graded + optional writing &amp; voice
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {DULSCO_OPTIONS.map((item) => {
            const isLaunching = launchingTrack === item.track;
            return (
              <div
                key={item.track}
                className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-800">{item.title}</span>
                    <span className="text-[11px] font-mono text-slate-400">{item.meta}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{item.summary}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenGenerateForTrack(item.track)}
                    className="duo-btn duo-btn-outline h-8 px-3 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <LinkIcon className="w-3.5 h-3.5 text-slate-500" />
                    <span>Send Link</span>
                  </button>
                  <button
                    type="button"
                    disabled={isLaunching}
                    onClick={() => handleLaunchTestNow(item.track)}
                    className="duo-btn duo-btn-green h-8 px-3.5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {isLaunching ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>{isLaunching ? 'Starting...' : 'Take Test'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Standard CEFR Workplace Tests (Compact Minimal Grid) */}
      <section className="duo-card bg-white overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-slate-100">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Standard Workplace CEFR (A1–C2)
          </h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            100 Marks · Sector vocabulary, listening &amp; voice speaking
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:gap-px bg-slate-100">
          {STANDARD_OPTIONS.map((item) => {
            const isLaunching = launchingTrack === item.track;
            return (
              <div
                key={item.track}
                className="p-4 bg-white flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-800">{item.title}</h3>
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">{item.meta}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{item.summary}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenGenerateForTrack(item.track)}
                    className="duo-btn duo-btn-outline flex-1 h-8 px-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <LinkIcon className="w-3 h-3 text-slate-500" />
                    <span>Send Link</span>
                  </button>
                  <button
                    type="button"
                    disabled={isLaunching}
                    onClick={() => handleLaunchTestNow(item.track)}
                    className="duo-btn duo-btn-outline flex-1 h-8 px-2.5 text-xs font-semibold text-emerald-700 border-emerald-200 hover:bg-emerald-50 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {isLaunching ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Play className="w-3 h-3" />
                    )}
                    <span>{isLaunching ? 'Starting...' : 'Take Test'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

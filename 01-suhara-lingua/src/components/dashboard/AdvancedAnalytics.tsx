'use client';

import React, { useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  PointElement,
  LineElement,
  Filler,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import type { LeadSubmission } from '../../lib/supabase';
import { computeCandidateMetrics, isPracticeRecord, isLeadCompleted, isLeadClientReady } from '../../lib/metrics';
import { 
  Award, 
  ShieldCheck, 
  Clock, 
  TrendingUp, 
  BookOpen, 
  Sparkles,
  Users,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  PointElement,
  LineElement,
  Filler
);

interface AnalyticsProps {
  leads: LeadSubmission[];
}

export function AdvancedAnalytics({ leads }: AnalyticsProps) {
  const realLeads = useMemo(() => leads.filter((l) => !isPracticeRecord(l)), [leads]);
  const metrics = useMemo(() => computeCandidateMetrics(leads, { excludePractice: true }), [leads]);
  const completedLeads = useMemo(() => realLeads.filter(isLeadCompleted), [realLeads]);

  const totalCandidates = metrics.total;
  const completedCount = metrics.completed;
  const avgScore = metrics.avgScore;

  const clientReadyLeads = useMemo(() => realLeads.filter(isLeadClientReady), [realLeads]);
  const clientReadyPct = metrics.clientReadyRate;

  // Proctor integrity (tab switches)
  const cleanTests = useMemo(() => {
    return completedLeads.filter(l => (l.tabSwitchCount || 0) === 0);
  }, [completedLeads]);

  const cleanRatePct = completedCount > 0 ? Math.round((cleanTests.length / completedCount) * 100) : 100;
  const flaggedCount = completedCount - cleanTests.length;

  // Pending / waiting tests
  const pendingCount = metrics.waiting;

  // 1. CEFR Tier Distribution (A1 - C2)
  const tierDistribution = useMemo(() => {
    const c = metrics.cefrCounts;
    return {
      labels: ['C1 / C2 (Fluent)', 'B2 (Upper Int)', 'B1 (Intermediate)', 'A2 (Elementary)', 'A1 (Beginner)'],
      datasets: [
        {
          label: 'Candidates in Tier',
          data: [c.C1C2, c.B2, c.B1, c.A2, c.A1],
          backgroundColor: [
            '#1d4076', // Deep Navy
            '#0284c7', // Sky Blue
            '#10b981', // Emerald
            '#f59e0b', // Amber
            '#94a3b8', // Slate
          ],
          borderRadius: 8,
          barThickness: 32,
        },
      ],
    };
  }, [metrics.cefrCounts]);

  // 2. 4-Skill Mastery Averages
  const skillAverages = useMemo(() => {
    if (completedCount === 0) {
      return { grammar: 0, vocab: 0, reading: 0, listening: 0 };
    }
    let g = 0, v = 0, r = 0, l = 0;
    completedLeads.forEach(lead => {
      const att = lead.candidateRecord?.attempt;
      const base = lead.scorePercentage ?? 0;
      g += att?.grammarScore ?? base;
      v += att?.vocabularyScore ?? base;
      r += att?.readingScore ?? base;
      l += att?.listeningScore ?? base;
    });

    return {
      grammar: Math.round(g / completedCount),
      vocab: Math.round(v / completedCount),
      reading: Math.round(r / completedCount),
      listening: Math.round(l / completedCount),
    };
  }, [completedLeads, completedCount]);

  const skillChartData = useMemo(() => {
    return {
      labels: ['Grammar & Structure', 'Workplace Vocabulary', 'Reading Comprehension', 'Listening & Audio'],
      datasets: [
        {
          label: 'Average Score %',
          data: [skillAverages.grammar, skillAverages.vocab, skillAverages.reading, skillAverages.listening],
          backgroundColor: '#1d4076',
          borderRadius: 8,
          barThickness: 28,
        },
      ],
    };
  }, [skillAverages]);

  // 3. Track Readiness Distribution (using unified realLeads excluding practice)
  const trackBreakdown = useMemo(() => {
    const tracks: Record<string, { total: number; completed: number; ready: number }> = {
      'DULSCO English Level 2': { total: 0, completed: 0, ready: 0 },
      'General Workplace': { total: 0, completed: 0, ready: 0 },
      'Hospitality & Care': { total: 0, completed: 0, ready: 0 },
      'Industrial & Safety': { total: 0, completed: 0, ready: 0 },
    };

    realLeads.forEach(l => {
      const t = (l.testTrack || '').toUpperCase();
      const cat = (l.job_category || '').toLowerCase();
      let track = 'General Workplace';
      if (t.includes('DULSCO') || l.candidateRecord?.attempt?.dulscoMeta || cat.includes('dulsco')) {
        track = 'DULSCO English Level 2';
      } else if (t === 'HOSPITALITY' || cat.includes('hotel') || cat.includes('care') || cat.includes('waiter') || cat.includes('chef') || cat.includes('hospit')) {
        track = 'Hospitality & Care';
      } else if (t === 'INDUSTRIAL' || cat.includes('operator') || cat.includes('driver') || cat.includes('weld') || cat.includes('construct') || cat.includes('factory')) {
        track = 'Industrial & Safety';
      }

      tracks[track].total++;
      if (isLeadCompleted(l)) {
        tracks[track].completed++;
        if (isLeadClientReady(l)) tracks[track].ready++;
      }
    });

    return tracks;
  }, [realLeads]);

  return (
    <div className="space-y-4 max-w-7xl font-sans">
      {/* Minimal Style Bar: Analytics */}
      <div className="duo-card px-4 sm:px-5 py-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold tracking-tight text-slate-800">
              Agency Analytics &amp; CEFR Insights
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
              L.L. 2185 Operations
            </span>
          </div>
          <p className="text-xs text-slate-500 truncate">
            Cohort performance, language skill breakdowns, cheating prevention analytics, and visa readiness.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-xs text-slate-600 font-medium">
          <span className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg">
            <strong className="text-slate-900 font-bold">{completedCount}</strong> of <strong className="text-slate-900 font-bold">{totalCandidates}</strong> completed
          </span>
        </div>
      </div>

      {/* Top 4 KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="bg-white border border-slate-200/90 rounded-xl p-3 shadow-2xs hover:border-slate-300 transition-all flex flex-col justify-between">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-xs font-medium text-slate-500">Average Test Score</span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center">
              <Award className="w-3.5 h-3.5 text-blue-600" />
            </div>
          </div>
          <div className="flex items-baseline justify-between mt-0.5">
            <h3 className="text-xl font-bold tracking-tight text-slate-800">{avgScore}%</h3>
            <span className="text-[11px] text-slate-400 font-normal">{completedCount} finished</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-3 shadow-2xs hover:border-slate-300 transition-all flex flex-col justify-between">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-xs font-medium text-slate-500">Ready for Europe</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            </div>
          </div>
          <div className="flex items-baseline justify-between mt-0.5">
            <h3 className="text-xl font-bold tracking-tight text-slate-800">{clientReadyPct}%</h3>
            <span className="text-[11px] text-slate-400 font-normal">{clientReadyLeads.length} at B1–C2</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-3 shadow-2xs hover:border-slate-300 transition-all flex flex-col justify-between">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-xs font-medium text-slate-500">Clean Tests (No Cheating)</span>
            <div className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
            </div>
          </div>
          <div className="flex items-baseline justify-between mt-0.5">
            <h3 className="text-xl font-bold tracking-tight text-slate-800">{cleanRatePct}%</h3>
            <span className="text-[11px] text-slate-400 font-normal">
              {flaggedCount > 0 ? `${flaggedCount} switched tabs` : 'Zero tab switches'}
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-3 shadow-2xs hover:border-slate-300 transition-all flex flex-col justify-between">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-xs font-medium text-slate-500">Waiting for Test</span>
            <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
            </div>
          </div>
          <div className="flex items-baseline justify-between mt-0.5">
            <h3 className="text-xl font-bold tracking-tight text-slate-800">{pendingCount}</h3>
            <span className="text-[11px] text-slate-400 font-normal">Link sent</span>
          </div>
        </div>
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* CEFR Tier Distribution */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">English Levels (A1 to C2)</h3>
              <p className="text-xs text-slate-400">Candidate results by international English level</p>
            </div>
            <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
              {completedCount} Evaluated
            </span>
          </div>

          <div className="h-64 flex items-center justify-center">
            {completedCount > 0 ? (
              <Bar 
                data={tierDistribution}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { display: false },
                  },
                  scales: {
                    y: {
                      beginAtZero: true,
                      ticks: { stepSize: 1, font: { size: 11 } },
                      grid: { color: '#f1f5f9' },
                    },
                    x: {
                      ticks: { font: { size: 10 } },
                      grid: { display: false },
                    },
                  },
                }}
              />
            ) : (
              <p className="text-xs text-slate-400">No completed evaluations recorded yet.</p>
            )}
          </div>
        </div>

        {/* 4-Skill Mastery Averages */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Scores by Skill</h3>
              <p className="text-xs text-slate-400">Average score in Grammar, Vocabulary, Reading, and Listening</p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              {avgScore}% Average
            </span>
          </div>

          <div className="h-64 flex items-center justify-center">
            {completedCount > 0 ? (
              <Bar 
                data={skillChartData}
                options={{
                  indexAxis: 'y' as const,
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { display: false },
                  },
                  scales: {
                    x: {
                      min: 0,
                      max: 100,
                      ticks: { font: { size: 11 } },
                      grid: { color: '#f1f5f9' },
                    },
                    y: {
                      ticks: { font: { size: 11 } },
                      grid: { display: false },
                    },
                  },
                }}
              />
            ) : (
              <p className="text-xs text-slate-400">No skill data available yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* DULSCO English Level 2 (QB1 vs QB2) Pass/Fail Summary */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">DULSCO English Level 2 · QB1 vs QB2</h3>
            <p className="text-xs text-slate-400">Pass benchmark (&gt; 70% / &gt; 35 of 50 marks) across real applicants</p>
          </div>
          <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
            {metrics.dulscoStats.passRate}% Pass Rate ({metrics.dulscoStats.passed}/{metrics.dulscoStats.completed})
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-slate-500">Assigned / Active</div>
              <div className="text-lg font-bold text-slate-800">{metrics.dulscoStats.totalAssigned}</div>
            </div>
            <span className="text-[11px] font-mono text-slate-500">{metrics.dulscoStats.completed} finished</span>
          </div>

          <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200/80 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-sky-800">Bank 1 (QB1)</div>
              <div className="text-lg font-bold text-sky-900">
                {metrics.dulscoStats.qb1Passed}/{metrics.dulscoStats.qb1Completed} Passed
              </div>
            </div>
            <span className="text-[11px] font-mono font-semibold text-sky-700">
              {metrics.dulscoStats.qb1Completed > 0
                ? `${Math.round((metrics.dulscoStats.qb1Passed / metrics.dulscoStats.qb1Completed) * 100)}%`
                : '—'}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200/80 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-indigo-800">Bank 2 (QB2)</div>
              <div className="text-lg font-bold text-indigo-900">
                {metrics.dulscoStats.qb2Passed}/{metrics.dulscoStats.qb2Completed} Passed
              </div>
            </div>
            <span className="text-[11px] font-mono font-semibold text-indigo-700">
              {metrics.dulscoStats.qb2Completed > 0
                ? `${Math.round((metrics.dulscoStats.qb2Passed / metrics.dulscoStats.qb2Completed) * 100)}%`
                : '—'}
            </span>
          </div>
        </div>
      </div>

      {/* Assessment Tracks Performance Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Results by Job Type</h3>
          <p className="text-xs text-slate-400">Candidate scores and pass rates grouped by job type</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-3">Job Type</th>
                <th className="py-2.5 px-3">Candidates</th>
                <th className="py-2.5 px-3">Completed</th>
                <th className="py-2.5 px-3">Ready for Europe</th>
                <th className="py-2.5 px-3">Pass Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.entries(trackBreakdown).map(([trackName, data]) => {
                const readyRate = data.completed > 0 ? Math.round((data.ready / data.completed) * 100) : 0;
                return (
                  <tr key={trackName} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3 font-semibold text-slate-900 flex items-center gap-2">
                      <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                      <span>{trackName}</span>
                    </td>
                    <td className="py-3 px-3 text-slate-600 font-mono">{data.total}</td>
                    <td className="py-3 px-3 text-slate-600 font-mono">{data.completed}</td>
                    <td className="py-3 px-3 font-semibold text-emerald-700 font-mono">{data.ready}</td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-20 bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div 
                            className="bg-emerald-500 h-full rounded-full" 
                            style={{ width: `${readyRate}%` }} 
                          />
                        </div>
                        <span className="font-bold text-slate-800 font-mono">{readyRate}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

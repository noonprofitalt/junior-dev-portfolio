'use client';

import React, { useMemo } from 'react';
import type { LeadSubmission } from '@/lib/supabase';
import {
  Users,
  Award,
  Building2,
  Clock,
  ShieldAlert,
  ArrowRight,
  Plus,
  ClipboardList,
} from 'lucide-react';
import { computeCandidateMetrics } from '@/lib/metrics';

interface DashboardOverviewProps {
  leads: LeadSubmission[];
  loading?: boolean;
  stats?: Record<string, unknown>;
  onSelectCandidate?: (lead: LeadSubmission) => void;
  onNavigateToRegistry?: () => void;
  onOpenGenerate?: () => void;
  onBrowseTests?: () => void;
}

export function DashboardOverview({
  leads,
  loading = false,
  onSelectCandidate,
  onNavigateToRegistry,
  onOpenGenerate,
  onBrowseTests,
}: DashboardOverviewProps) {
  const metrics = useMemo(() => computeCandidateMetrics(leads, { excludePractice: true }), [leads]);
  const {
    completed: totalCompleted,
    avgScore,
    clientReady: clientReadyCount,
    clientReadyRate,
    waiting: waitingCount,
    flagged: cheatFlaggedCount,
    cefrCounts,
    trackCounts,
  } = metrics;

  const recentCompleted = useMemo(() => {
    return leads
      .filter((l) => {
        if (l.isPractice || (l.token || '').startsWith('qa-selftest-')) return false;
        const st = (l.status || '').toUpperCase();
        if (st === 'RETEST' || st === 'REQUIRES RETEST' || st === 'REJECTED') return false;
        return (
          st === 'COMPLETED' ||
          st === 'INTERVIEWED' ||
          (l.scorePercentage !== undefined && l.scorePercentage > 0)
        );
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 5);
  }, [leads]);

  if (loading && leads.length === 0) {
    return (
      <div className="space-y-4 max-w-7xl font-sans animate-pulse">
        <div className="duo-card h-16 bg-white/80" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="duo-card h-24 bg-white/80" />
          ))}
        </div>
        <div className="duo-card h-64 bg-white/80" />
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-7xl font-sans">
      {/* Minimal Header Card (2 Clean Actions) */}
      <div className="duo-card px-4 sm:px-5 py-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold tracking-tight text-slate-800">
              Candidate English Tests
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
              License L.L. 2185
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Track candidate scores, run DULSCO Level 2 or CEFR tests, and issue links.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onBrowseTests && (
            <button
              type="button"
              onClick={onBrowseTests}
              className="duo-btn duo-btn-outline h-8 px-3 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <ClipboardList className="w-3.5 h-3.5 text-slate-500" />
              <span>Take / Browse Tests</span>
            </button>
          )}
          {onOpenGenerate && (
            <button
              type="button"
              onClick={onOpenGenerate}
              className="duo-btn duo-btn-green h-8 px-3.5 text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Send Test Link</span>
            </button>
          )}
        </div>
      </div>

      {/* 5 KPI Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="duo-card p-3.5 bg-white flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#777777] mb-1">
            <span className="text-xs font-semibold text-[#777777]">Tests Completed</span>
            <div className="w-6 h-6 rounded-lg bg-[#ddf4ff] text-[#1899d6] flex items-center justify-center">
              <Users className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl font-bold text-[#4b4b4b]">{totalCompleted}</div>
          <div className="text-[11px] text-[#afafaf] font-medium mt-0.5">Finished tests</div>
        </div>

        <div className="duo-card p-3.5 bg-white flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#777777] mb-1">
            <span className="text-xs font-semibold text-[#777777]">Average Score</span>
            <div className="w-6 h-6 rounded-lg bg-[#fff4d0] text-[#cf8200] flex items-center justify-center">
              <Award className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl font-bold text-[#4b4b4b]">{avgScore}%</div>
          <div className="text-[11px] text-[#afafaf] font-medium mt-0.5">Overall average</div>
        </div>

        <div className="duo-card p-3.5 bg-white flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#777777] mb-1">
            <span className="text-xs font-semibold text-[#777777]">Ready for Europe</span>
            <div className="w-6 h-6 rounded-lg bg-[#d7ffb8] text-[#58a700] flex items-center justify-center">
              <Building2 className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl font-bold text-[#58a700]">{clientReadyRate}%</div>
          <div className="text-[11px] text-[#afafaf] font-medium mt-0.5">
            {clientReadyCount} B1–C2 / L2 Pass
          </div>
        </div>

        <div className="duo-card p-3.5 bg-white flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#777777] mb-1">
            <span className="text-xs font-semibold text-[#777777]">Waiting for Test</span>
            <div className="w-6 h-6 rounded-lg bg-[#f0f0f0] text-[#777777] flex items-center justify-center">
              <Clock className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl font-bold text-[#4b4b4b]">{waitingCount}</div>
          <div className="text-[11px] text-[#afafaf] font-medium mt-0.5">Pending / active</div>
        </div>

        <div className="duo-card p-3.5 bg-white flex flex-col justify-between col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-[#777777] mb-1">
            <span className="text-xs font-semibold text-[#777777]">Switched Tabs</span>
            <div className="w-6 h-6 rounded-lg bg-[#ffdfe0] text-[#ff4b4b] flex items-center justify-center">
              <ShieldAlert className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl font-bold text-[#ff4b4b]">{cheatFlaggedCount}</div>
          <div className="text-[11px] text-[#afafaf] font-medium mt-0.5">Left test page</div>
        </div>
      </div>

      {/* Main Grid: CEFR Distribution & Operations Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 duo-card p-5 bg-white space-y-3.5">
          <div className="flex items-center justify-between border-b border-[#f0f0f0] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#4b4b4b]">English Test Levels</h2>
              <p className="text-[11px] text-[#777777] mt-0.5">
                Completed results grouped by CEFR English level (A1 to C2)
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-[#afafaf]">
              {totalCompleted} Completed
            </span>
          </div>

          <div className="space-y-2">
            {[
              { level: 'C1/C2', label: 'Fluent (Client-Ready)', count: cefrCounts.C1C2, color: 'bg-purple-600', text: 'text-purple-700', bg: 'bg-purple-50' },
              { level: 'B2', label: 'Upper Intermediate (Client-Ready)', count: cefrCounts.B2, color: 'bg-emerald-600', text: 'text-emerald-700', bg: 'bg-emerald-50' },
              { level: 'B1', label: 'Intermediate (Client-Ready)', count: cefrCounts.B1, color: 'bg-blue-600', text: 'text-blue-700', bg: 'bg-blue-50' },
              { level: 'A2', label: 'Basic / DULSCO L2 Pass', count: cefrCounts.A2, color: 'bg-amber-600', text: 'text-amber-700', bg: 'bg-amber-50' },
              { level: 'A1', label: 'Beginner / Foundation', count: cefrCounts.A1, color: 'bg-slate-400', text: 'text-slate-600', bg: 'bg-slate-100' },
            ].map((tier) => {
              const pct = totalCompleted > 0 ? Math.round((tier.count / totalCompleted) * 100) : 0;
              return (
                <div key={tier.level} className="p-2.5 rounded-xl border border-[#f0f0f0]">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${tier.bg} ${tier.text}`}>
                        {tier.level}
                      </span>
                      <span className="text-xs font-semibold text-[#4b4b4b]">{tier.label}</span>
                    </div>
                    <div className="text-xs font-mono text-[#777777] font-bold">
                      {tier.count} ({pct}%)
                    </div>
                  </div>
                  <div className="h-2 w-full bg-[#f0f0f0] rounded-full overflow-hidden">
                    <div
                      className={`h-full ${tier.color} rounded-full transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-4">
          <div className="duo-card p-4 sm:p-5 bg-white space-y-3">
            <h3 className="text-xs font-bold text-[#777777] border-b border-[#f0f0f0] pb-2 uppercase tracking-wider">
              Candidates by Track
            </h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#4b4b4b]">DULSCO Level 2</span>
                <span className="font-mono font-bold text-[#4b4b4b] bg-[#f7f7f7] px-2 py-0.5 rounded-md border border-[#e5e5e5]">{trackCounts.DULSCO}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#4b4b4b]">General Workplace</span>
                <span className="font-mono font-bold text-[#4b4b4b] bg-[#f7f7f7] px-2 py-0.5 rounded-md border border-[#e5e5e5]">{trackCounts.GENERAL}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#4b4b4b]">Hospitality &amp; Care</span>
                <span className="font-mono font-bold text-[#4b4b4b] bg-[#f7f7f7] px-2 py-0.5 rounded-md border border-[#e5e5e5]">{trackCounts.HOSPITALITY}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#4b4b4b]">Construction &amp; Industry</span>
                <span className="font-mono font-bold text-[#4b4b4b] bg-[#f7f7f7] px-2 py-0.5 rounded-md border border-[#e5e5e5]">{trackCounts.INDUSTRIAL}</span>
              </div>
              {trackCounts.OTHER > 0 && (
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#4b4b4b]">Driving / Care / Farm</span>
                  <span className="font-mono font-bold text-[#4b4b4b] bg-[#f7f7f7] px-2 py-0.5 rounded-md border border-[#e5e5e5]">{trackCounts.OTHER}</span>
                </div>
              )}
            </div>
          </div>

          <div className="duo-card p-4 sm:p-5 bg-white space-y-2.5">
            <div className="flex items-center justify-between border-b border-[#f0f0f0] pb-2">
              <h3 className="text-xs font-bold text-[#777777] uppercase tracking-wider">
                Kurunegala Office
              </h3>
              <span className="text-[10px] text-emerald-700 font-semibold">SLBFE L.L. 2185</span>
            </div>
            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex items-start justify-between gap-2">
                <span className="text-slate-400">Location:</span>
                <span className="font-medium text-slate-800 text-right">No. 138, Colombo Rd, Kurunegala</span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-slate-400">Phone:</span>
                <span className="font-mono text-slate-800">037 22 31 333</span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-slate-400">WhatsApp:</span>
                <span className="font-mono text-emerald-700 font-semibold">+94 70 770 0015</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Completed Evaluations Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Recent Completed Tests</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest candidate test completions ready for review
            </p>
          </div>
          {onNavigateToRegistry && (
            <button
              type="button"
              onClick={onNavigateToRegistry}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>View All Candidates</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {recentCompleted.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-400">
            No completed assessments yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-mono uppercase text-[10px]">
                  <th className="pb-2">Candidate</th>
                  <th className="pb-2">Job Type</th>
                  <th className="pb-2">Score</th>
                  <th className="pb-2">Level</th>
                  <th className="pb-2">Tab Switches</th>
                  <th className="pb-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentCompleted.map((cand) => (
                  <tr key={cand.id} className="hover:bg-slate-50 transition">
                    <td className="py-3 font-semibold text-slate-900">
                      {cand.first_name} {cand.last_name}
                    </td>
                    <td className="py-3 text-slate-600">
                      {cand.job_category || 'General Workplace'}
                    </td>
                    <td className="py-3 font-mono font-bold text-slate-900">
                      {cand.scorePercentage ?? 0}%
                    </td>
                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 font-mono">
                        {cand.cefrLevel || 'A1'}
                      </span>
                    </td>
                    <td className="py-3">
                      {(cand.tabSwitchCount || 0) === 0 ? (
                        <span className="text-emerald-600 text-[11px] font-mono font-medium">Clean (0)</span>
                      ) : (
                        <span className="text-amber-700 text-[11px] font-mono font-medium bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                          {cand.tabSwitchCount} {cand.tabSwitchCount === 1 ? 'switch' : 'switches'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectCandidate?.(cand)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 font-medium text-[11px] cursor-pointer"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

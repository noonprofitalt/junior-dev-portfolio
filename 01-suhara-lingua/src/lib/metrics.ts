import type { LeadSubmission } from './supabase';
import { isDulscoTrack, resolveDulscoBank } from './questions-dulsco';
import type { TestTrack } from '@/types/assessment';

export interface UnifiedCandidateMetrics {
  total: number;
  practiceCount: number;
  completed: number;
  avgScore: number;
  clientReady: number;
  clientReadyRate: number;
  waiting: number;
  pendingOnly: number;
  inProgressOnly: number;
  overdue: number;
  flagged: number;
  retest: number;
  cefrCounts: {
    C1C2: number;
    B2: number;
    B1: number;
    A2: number;
    A1: number;
  };
  trackCounts: {
    DULSCO: number;
    GENERAL: number;
    HOSPITALITY: number;
    INDUSTRIAL: number;
    OTHER: number;
  };
  dulscoStats: {
    totalAssigned: number;
    completed: number;
    passed: number;
    passRate: number;
    qb1Completed: number;
    qb1Passed: number;
    qb2Completed: number;
    qb2Passed: number;
  };
}

export function isPracticeRecord(lead: Pick<LeadSubmission, 'token' | 'first_name' | 'last_name' | 'candidateRecord'>): boolean {
  if (lead.candidateRecord?.isPractice) return true;
  const token = (lead.token || '').toLowerCase();
  if (token.startsWith('qa-selftest-')) return true;
  const name = `${lead.first_name || ''} ${lead.last_name || ''}`.toLowerCase();
  return name.includes('(desk test)') || name.includes('(self-test)');
}

export function isLeadCompleted(lead: LeadSubmission): boolean {
  const st = (lead.status || '').toUpperCase();
  if (st === 'RETEST' || st === 'REQUIRES RETEST' || st === 'REJECTED') return false;
  return (
    st === 'COMPLETED' ||
    st === 'INTERVIEWED' ||
    (lead.scorePercentage !== undefined && lead.scorePercentage > 0)
  );
}

export function isLeadClientReady(lead: LeadSubmission): boolean {
  const st = (lead.status || '').toUpperCase();
  if (st === 'RETEST' || st === 'REQUIRES RETEST' || st === 'REJECTED') return false;
  if (lead.candidateRecord?.attempt?.dulscoMeta?.passedLevel2) return true;
  const lvl = (lead.cefrLevel || '').toUpperCase();
  return (
    ['B1', 'B2', 'C1', 'C2'].includes(lvl) ||
    (lead.scorePercentage !== undefined && lead.scorePercentage >= 50)
  );
}

export function isLeadWaiting(lead: LeadSubmission): boolean {
  const st = (lead.status || '').toUpperCase();
  return (
    st === 'PENDING' ||
    st === 'NEW' ||
    st === 'IN PROGRESS' ||
    st === 'IN_PROGRESS' ||
    (!lead.cefrLevel && lead.scorePercentage === undefined)
  );
}

export function computeCandidateMetrics(
  allLeads: LeadSubmission[],
  options: { excludePractice?: boolean } = {}
): UnifiedCandidateMetrics {
  const practiceCount = allLeads.filter(isPracticeRecord).length;
  const leads = options.excludePractice ? allLeads.filter((l) => !isPracticeRecord(l)) : allLeads;
  const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;

  const completedList = leads.filter(isLeadCompleted);
  const completed = completedList.length;
  const avgScore =
    completed > 0
      ? Math.round(completedList.reduce((acc, l) => acc + (l.scorePercentage ?? 0), 0) / completed)
      : 0;

  const clientReady = leads.filter(isLeadClientReady).length;
  const clientReadyRate = completed > 0 ? Math.round((clientReady / completed) * 100) : 0;

  const waiting = leads.filter(isLeadWaiting).length;
  const inProgressOnly = leads.filter((l) => {
    const st = (l.status || '').toUpperCase();
    return st === 'IN PROGRESS' || st === 'IN_PROGRESS';
  }).length;
  const pendingOnly = leads.filter((l) => {
    const st = (l.status || '').toUpperCase();
    if (st === 'RETEST' || st === 'REQUIRES RETEST' || st === 'REJECTED') return false;
    if (st === 'IN PROGRESS' || st === 'IN_PROGRESS') return false;
    return st === 'PENDING' || st === 'NEW' || (!l.cefrLevel && l.scorePercentage === undefined);
  }).length;

  const overdue = leads.filter((l) => {
    const st = (l.status || '').toUpperCase();
    return (
      (st === 'PENDING' || st === 'NEW') &&
      new Date(l.created_at).getTime() < oneDayAgo
    );
  }).length;

  const flagged = leads.filter(
    (l) => (l.status || '').toUpperCase() === 'FLAGGED' || (l.tabSwitchCount ?? 0) > 0
  ).length;

  const retest = leads.filter((l) => {
    const st = (l.status || '').toUpperCase();
    return st === 'RETEST' || st === 'REQUIRES RETEST' || st === 'REJECTED';
  }).length;

  const cefrCounts = { C1C2: 0, B2: 0, B1: 0, A2: 0, A1: 0 };
  for (const l of completedList) {
    const lvl = (l.cefrLevel || 'A1').toUpperCase();
    if (lvl === 'C1' || lvl === 'C2') cefrCounts.C1C2++;
    else if (lvl === 'B2') cefrCounts.B2++;
    else if (lvl === 'B1') cefrCounts.B1++;
    else if (lvl === 'A2') cefrCounts.A2++;
    else cefrCounts.A1++;
  }

  const trackCounts = { DULSCO: 0, GENERAL: 0, HOSPITALITY: 0, INDUSTRIAL: 0, OTHER: 0 };
  const dulscoStats = {
    totalAssigned: 0,
    completed: 0,
    passed: 0,
    passRate: 0,
    qb1Completed: 0,
    qb1Passed: 0,
    qb2Completed: 0,
    qb2Passed: 0,
  };

  for (const l of leads) {
    const t = (l.testTrack || '').toUpperCase();
    const role = (l.job_category || '').toLowerCase();
    const isDulsco =
      isDulscoTrack(t) || Boolean(l.candidateRecord?.attempt?.dulscoMeta) || role.includes('dulsco');

    if (isDulsco) {
      trackCounts.DULSCO++;
      dulscoStats.totalAssigned++;
      if (isLeadCompleted(l)) {
        dulscoStats.completed++;
        const bank =
          l.candidateRecord?.attempt?.dulscoMeta?.bank || resolveDulscoBank(l.testTrack, l.token);
        const passed =
          l.candidateRecord?.attempt?.dulscoMeta?.passedLevel2 ?? (l.scorePercentage ?? 0) > 70;
        if (passed) dulscoStats.passed++;
        if (bank === 'QB2') {
          dulscoStats.qb2Completed++;
          if (passed) dulscoStats.qb2Passed++;
        } else {
          dulscoStats.qb1Completed++;
          if (passed) dulscoStats.qb1Passed++;
        }
      }
    } else if (
      t === 'HOSPITALITY' ||
      role.includes('hotel') ||
      role.includes('front') ||
      role.includes('hospitality')
    ) {
      trackCounts.HOSPITALITY++;
    } else if (
      t === 'INDUSTRIAL' ||
      role.includes('machinery') ||
      role.includes('operator') ||
      role.includes('construction') ||
      role.includes('welder')
    ) {
      trackCounts.INDUSTRIAL++;
    } else if (t === 'HEALTHCARE' || t === 'DRIVING' || t === 'AGRICULTURE') {
      trackCounts.OTHER++;
    } else {
      trackCounts.GENERAL++;
    }
  }

  dulscoStats.passRate =
    dulscoStats.completed > 0
      ? Math.round((dulscoStats.passed / dulscoStats.completed) * 100)
      : 0;

  return {
    total: leads.length,
    practiceCount,
    completed,
    avgScore,
    clientReady,
    clientReadyRate,
    waiting,
    pendingOnly,
    inProgressOnly,
    overdue,
    flagged,
    retest,
    cefrCounts,
    trackCounts,
    dulscoStats,
  };
}

/**
 * RFC-4180 compliant single CSV row parser (handles quoted fields containing commas and escaped quotes).
 */
export function parseCsvRow(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

/**
 * Pick the opposite DULSCO bank when issuing a re-test so candidates don't repeat the same paper.
 */
export function getRetestTrack(currentTrack?: string, token?: string): TestTrack {
  if (isDulscoTrack(currentTrack)) {
    const currentBank = resolveDulscoBank(currentTrack, token);
    return currentBank === 'QB1' ? 'DULSCO_L2_QB2' : 'DULSCO_L2_QB1';
  }
  return (currentTrack as TestTrack) || 'GENERAL';
}

import { CandidateAnswer, CandidateRecord, CandidateStatus, CEFRLevel, DulscoWritingResponse, QuestionData, TestTrack } from '@/types/assessment';
import { getSeededQuestions } from './questions';
import { isDulscoTrack, resolveDulscoBank } from './questions-dulsco';
import { calculateAssessmentScore, getCandidateDiagnostics, ScoreBreakdown } from './scoring';
import { query } from './db';

interface DbCandidateRow {
  id: string;
  full_name: string;
  target_role: string;
  branch_name: string;
  token: string;
  phone?: string;
  test_track?: string;
  is_practice?: boolean;
  status: CandidateStatus;
  staff_notes?: string;
  created_at: string;
  updated_at?: string;
  att_id?: string;
  att_started_at?: string;
  att_submitted_at?: string;
  att_time_spent_seconds?: number;
  att_tab_switch_count?: number;
  att_total_questions?: number;
  att_correct_count?: number;
  att_score_percentage?: number;
  att_grammar_score?: number;
  att_vocabulary_score?: number;
  att_reading_score?: number;
  att_listening_score?: number;
  att_spoken_audio?: string;
  att_cefr_level?: string;
  att_workplace_readiness?: string;
  att_answers?: Record<string, unknown>;
}

let practiceColumnEnsured = false;

async function ensurePracticeColumn(): Promise<void> {
  if (practiceColumnEnsured) return;
  try {
    await query(`ALTER TABLE candidates ADD COLUMN IF NOT EXISTS is_practice BOOLEAN DEFAULT FALSE;`, []);
    practiceColumnEnsured = true;
  } catch {
    // Non-fatal fallback if database user lacks DDL permission; runtime token/name heuristics still apply
  }
}

function inferPracticeFlag(row: Pick<DbCandidateRow, 'is_practice' | 'token' | 'full_name'>): boolean {
  if (row.is_practice) return true;
  const token = (row.token || '').toLowerCase();
  if (token.startsWith('qa-selftest-')) return true;
  return /\((self-test|desk test)\)/i.test(row.full_name || '');
}

function mapRowToCandidate(row: DbCandidateRow): CandidateRecord {
  const candidate: CandidateRecord = {
    id: row.id,
    fullName: row.full_name,
    targetRole: row.target_role,
    branchName: row.branch_name,
    token: row.token,
    phone: row.phone || '',
    testTrack: (row.test_track || 'GENERAL') as TestTrack,
    isPractice: inferPracticeFlag(row),
    status: row.status,
    staffNotes: row.staff_notes || '',
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : undefined
  };

  if (row.att_id && !row.att_submitted_at) {
    const rawDraft = (row.att_answers || {}) as {
      __draft?: boolean;
      answers?: Record<string, number>;
      flagged?: Record<string, boolean>;
      currentIndex?: number;
      timeLeft?: number;
      writingTopic?: string;
      writingText?: string;
      updatedAt?: string;
    };
    if (rawDraft.__draft) {
      candidate.draftProgress = {
        answers: rawDraft.answers || {},
        flagged: rawDraft.flagged || {},
        currentIndex: typeof rawDraft.currentIndex === 'number' ? rawDraft.currentIndex : 0,
        timeLeft: typeof rawDraft.timeLeft === 'number' ? rawDraft.timeLeft : undefined,
        writingTopic: typeof rawDraft.writingTopic === 'string' ? rawDraft.writingTopic : undefined,
        writingText: typeof rawDraft.writingText === 'string' ? rawDraft.writingText : undefined,
        spokenAudio: row.att_spoken_audio || undefined,
        updatedAt: typeof rawDraft.updatedAt === 'string' ? rawDraft.updatedAt : undefined
      };
    }
  } else if (row.att_id) {
    const scorePct = Number(row.att_score_percentage || 0);
    const grammarScore = Number(row.att_grammar_score || 0);
    const vocabularyScore = Number(row.att_vocabulary_score || 0);
    const readingScore = Number(row.att_reading_score || 0);
    const listeningScore = Number(row.att_listening_score || 0);

    const rawAnswers = (row.att_answers || {}) as Record<string, unknown>;
    const dulscoMetaRaw = rawAnswers.__dulscoMeta as
      | {
          examType?: string;
          bank?: 'QB1' | 'QB2';
          totalMarks?: number;
          earnedMarks?: number;
          writingResponse?: DulscoWritingResponse;
        }
      | undefined;
    const writingResponse: DulscoWritingResponse | undefined =
      dulscoMetaRaw?.writingResponse || (rawAnswers.__writingResponse as DulscoWritingResponse | undefined);

    // Filter out internal metadata keys from answers map
    const cleanAnswers: Record<string, CandidateAnswer> = {};
    for (const [k, v] of Object.entries(rawAnswers)) {
      if (!k.startsWith('__') && v && typeof v === 'object') {
        cleanAnswers[k] = v as CandidateAnswer;
      }
    }

    const isDulsco = isDulscoTrack(candidate.testTrack) || dulscoMetaRaw?.examType === 'DULSCO_L2';
    const totalMarks = isDulsco ? (dulscoMetaRaw?.totalMarks || 50) : 100;
    const earnedMarks = isDulsco
      ? (typeof dulscoMetaRaw?.earnedMarks === 'number'
          ? dulscoMetaRaw.earnedMarks
          : Math.round((scorePct * totalMarks) / 100))
      : scorePct;

    const diagnostics = getCandidateDiagnostics(
      scorePct,
      grammarScore,
      vocabularyScore,
      readingScore,
      listeningScore
    );

    if (isDulsco) {
      const passedLevel2 = scorePct > 70;
      diagnostics.cefrLevel = passedLevel2 ? 'A2' : 'A1';
      diagnostics.workplaceReadiness = passedLevel2
        ? `Passed DULSCO English Level 2 Assessment with ${earnedMarks}/${totalMarks} marks (${scorePct}% > 70% threshold).`
        : `Scored ${earnedMarks}/${totalMarks} marks (${scorePct}%). Below the DULSCO Level 2 pass threshold (> 70%).`;
      diagnostics.candidateRemarks = passedLevel2
        ? `Candidate passed the DULSCO English Level 2 (CEFR A2) evaluation with ${earnedMarks}/${totalMarks} marks (${scorePct}%).`
        : `Candidate scored ${earnedMarks}/${totalMarks} marks (${scorePct}%), classifying at Level 1.`;
    }

    candidate.attempt = {
      id: row.att_id,
      candidateId: row.id,
      startedAt: new Date(row.att_started_at || row.created_at).toISOString(),
      submittedAt: row.att_submitted_at ? new Date(row.att_submitted_at).toISOString() : undefined,
      timeSpentSeconds: Number(row.att_time_spent_seconds || 0),
      tabSwitchCount: Number(row.att_tab_switch_count || 0),
      totalQuestions: Number(row.att_total_questions || 0),
      correctCount: Number(row.att_correct_count || 0),
      scorePercentage: scorePct,
      totalMarks,
      earnedMarks,
      grammarScore,
      vocabularyScore,
      readingScore,
      listeningScore,
      spokenAudio: row.att_spoken_audio || '',
      writingResponse,
      dulscoMeta: isDulsco
        ? {
            examType: 'DULSCO_L2',
            bank: dulscoMetaRaw?.bank || resolveDulscoBank(candidate.testTrack, candidate.token),
            totalMarks,
            earnedMarks,
            passedLevel2: scorePct > 70
          }
        : undefined,
      cefrLevel: isDulsco
        ? diagnostics.cefrLevel
        : ((row.att_cefr_level || diagnostics.cefrLevel) as CEFRLevel),
      workplaceReadiness: isDulsco
        ? diagnostics.workplaceReadiness
        : (row.att_workplace_readiness || diagnostics.workplaceReadiness),
      candidateRemarks: diagnostics.candidateRemarks,
      strengths: diagnostics.strengths,
      weaknesses: diagnostics.weaknesses,
      answers: cleanAnswers
    };
  }

  return candidate;
}

export async function generateCandidateLink(data: {
  fullName: string;
  targetRole: string;
  branchName: string;
  phone?: string;
  testTrack?: TestTrack;
  isPractice?: boolean;
}): Promise<CandidateRecord> {
  await ensurePracticeColumn();
  let sanitizedName = data.fullName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 16);
  if (!sanitizedName) {
    sanitizedName = 'cand';
  }
  const randomSuffix = Math.random().toString(36).substring(2, 7);
  const token = `${sanitizedName}-${randomSuffix}`;
  const id = `cand-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`;
  const targetRole = data.targetRole.trim() || 'General Candidate';
  const branchName = data.branchName.trim() || 'Main Office';
  const phone = data.phone?.trim() || '';
  const testTrack = data.testTrack || 'GENERAL';
  const isPractice = Boolean(data.isPractice);

  const sql = `
    INSERT INTO candidates (id, full_name, target_role, branch_name, token, phone, test_track, is_practice, status, created_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'PENDING', NOW())
    RETURNING *;
  `;

  let row: DbCandidateRow;
  try {
    const res = await query<DbCandidateRow>(sql, [id, data.fullName.trim(), targetRole, branchName, token, phone, testTrack, isPractice]);
    row = res.rows[0];
  } catch {
    const fallbackSql = `
      INSERT INTO candidates (id, full_name, target_role, branch_name, token, phone, test_track, status, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING', NOW())
      RETURNING *;
    `;
    const res = await query<DbCandidateRow>(fallbackSql, [id, data.fullName.trim(), targetRole, branchName, token, phone, testTrack]);
    row = { ...res.rows[0], is_practice: isPractice };
  }
  invalidateCandidateCache();
  return mapRowToCandidate(row);
}

export async function bulkGenerateCandidateLinks(
  candidatesList: Array<{
    fullName: string;
    targetRole?: string;
    branchName?: string;
    phone?: string;
    testTrack?: TestTrack;
    isPractice?: boolean;
  }>
): Promise<CandidateRecord[]> {
  const results: CandidateRecord[] = [];
  for (const item of candidatesList) {
    if (!item.fullName || !item.fullName.trim()) continue;
    const cand = await generateCandidateLink({
      fullName: item.fullName,
      targetRole: item.targetRole || 'General Staff',
      branchName: item.branchName || 'Main Office',
      phone: item.phone || '',
      testTrack: item.testTrack || 'GENERAL',
      isPractice: Boolean(item.isPractice)
    });
    results.push(cand);
  }
  return results;
}

export async function getCandidateByToken(token: string): Promise<{
  candidate: CandidateRecord;
  questions: QuestionData[];
} | null> {
  const sql = `
    SELECT 
      c.*,
      a.id as att_id,
      a.started_at as att_started_at,
      a.submitted_at as att_submitted_at,
      a.time_spent_seconds as att_time_spent_seconds,
      a.tab_switch_count as att_tab_switch_count,
      a.total_questions as att_total_questions,
      a.correct_count as att_correct_count,
      a.score_percentage as att_score_percentage,
      a.grammar_score as att_grammar_score,
      a.vocabulary_score as att_vocabulary_score,
      a.reading_score as att_reading_score,
      a.listening_score as att_listening_score,
      a.spoken_audio as att_spoken_audio,
      a.cefr_level as att_cefr_level,
      a.workplace_readiness as att_workplace_readiness,
      a.answers as att_answers
    FROM candidates c
    LEFT JOIN LATERAL (
      SELECT * FROM test_attempts
      WHERE candidate_id = c.id
      ORDER BY started_at DESC
      LIMIT 1
    ) a ON true
    WHERE c.token = $1
    LIMIT 1;
  `;

  const res = await query<DbCandidateRow>(sql, [token]);
  if (res.rows.length === 0) return null;

  const candidate = mapRowToCandidate(res.rows[0]);
  const questions = getSeededQuestions(candidate.testTrack, candidate.token);

  return {
    candidate,
    questions
  };
}

export async function saveTestProgress(data: {
  token: string;
  answers: Record<string, number>;
  flagged?: Record<string, boolean>;
  currentIndex?: number;
  timeLeft?: number;
  tabSwitchCount?: number;
  writingTopic?: string;
  writingText?: string;
  spokenAudio?: string;
}): Promise<{ status: CandidateStatus } | null> {
  const res = await query(`SELECT id, status FROM candidates WHERE token = $1 LIMIT 1;`, [data.token]);
  if (res.rows.length === 0) return null;

  const candidateId = res.rows[0].id as string;
  const currentStatus = res.rows[0].status as CandidateStatus;
  if (currentStatus === 'COMPLETED') {
    return { status: currentStatus };
  }

  const draftId = `draft-${candidateId}`;
  const draftPayload = {
    __draft: true,
    answers: data.answers || {},
    flagged: data.flagged || {},
    currentIndex: data.currentIndex || 0,
    timeLeft: data.timeLeft,
    writingTopic: data.writingTopic,
    writingText: data.writingText,
    updatedAt: new Date().toISOString()
  };

  const answeredCount = Object.keys(data.answers || {}).length;

  let resolvedSpokenAudio: string | null = null;
  if (typeof data.spokenAudio === 'string' && data.spokenAudio.trim()) {
    resolvedSpokenAudio = data.spokenAudio;
  } else {
    const existingDraft = await query<{ spoken_audio?: string | null }>(
      `SELECT spoken_audio FROM test_attempts WHERE candidate_id = $1 AND submitted_at IS NULL AND spoken_audio IS NOT NULL AND spoken_audio <> '' LIMIT 1;`,
      [candidateId]
    );
    if (existingDraft.rows.length > 0 && typeof existingDraft.rows[0].spoken_audio === 'string') {
      resolvedSpokenAudio = existingDraft.rows[0].spoken_audio;
    }
  }

  await query(
    `DELETE FROM test_attempts WHERE candidate_id = $1 AND submitted_at IS NULL AND id <> $2;`,
    [candidateId, draftId]
  );

  await query(
    `
    INSERT INTO test_attempts (
      id, candidate_id, started_at, submitted_at, tab_switch_count, total_questions, spoken_audio, answers
    ) VALUES (
      $1, $2, NOW(), NULL, $3, $4, $5, $6
    )
    ON CONFLICT (id) DO UPDATE SET
      started_at = COALESCE(test_attempts.started_at, NOW()),
      tab_switch_count = GREATEST(COALESCE(test_attempts.tab_switch_count, 0), EXCLUDED.tab_switch_count),
      total_questions = EXCLUDED.total_questions,
      spoken_audio = COALESCE(NULLIF(EXCLUDED.spoken_audio, ''), test_attempts.spoken_audio),
      answers = EXCLUDED.answers
    WHERE test_attempts.submitted_at IS NULL;
    `,
    [
      draftId,
      candidateId,
      Math.max(0, Number(data.tabSwitchCount) || 0),
      answeredCount,
      resolvedSpokenAudio,
      JSON.stringify(draftPayload),
    ]
  );

  if (currentStatus === 'PENDING' || currentStatus === 'RETEST') {
    await query(
      `UPDATE candidates SET status = 'IN_PROGRESS', updated_at = NOW() WHERE id = $1;`,
      [candidateId]
    );
    invalidateCandidateCache();
    return { status: 'IN_PROGRESS' };
  }

  return { status: currentStatus };
}

export async function submitCandidateAssessment(data: {
  token: string;
  answers: Record<string, number>;
  timeSpentSeconds: number;
  tabSwitchCount: number;
  spokenAudio?: string;
  writingResponse?: DulscoWritingResponse;
}): Promise<{ candidate: CandidateRecord; breakdown: ScoreBreakdown } | null> {
  const candidateResult = await getCandidateByToken(data.token);
  if (!candidateResult) return null;

  const { candidate, questions } = candidateResult;

  // Idempotently protect already-completed attempts (unless explicitly set to RETEST)
  if (candidate.status === 'COMPLETED' && candidate.attempt?.submittedAt) {
    const { breakdown } = calculateAssessmentScore(
      questions,
      data.answers || {},
      candidate.attempt.timeSpentSeconds,
      candidate.attempt.tabSwitchCount
    );
    return { candidate, breakdown };
  }

  const rawTimeSpent = Number(data.timeSpentSeconds);
  const safeTimeSpent = Math.max(0, Math.min(7200, Number.isFinite(rawTimeSpent) ? Math.round(rawTimeSpent) : 60));
  const safeTabSwitches = Math.max(0, Math.min(100, Number(data.tabSwitchCount) || 0));

  const { breakdown, recordedAnswers } = calculateAssessmentScore(
    questions,
    data.answers || {},
    safeTimeSpent,
    safeTabSwitches
  );

  const payloadToStore: Record<string, unknown> = { ...recordedAnswers };
  if (isDulscoTrack(candidate.testTrack)) {
    payloadToStore.__dulscoMeta = {
      examType: 'DULSCO_L2',
      bank: resolveDulscoBank(candidate.testTrack, candidate.token),
      totalMarks: breakdown.totalMarks,
      earnedMarks: breakdown.earnedMarks,
      passedLevel2: breakdown.scorePercentage > 70,
      writingResponse: data.writingResponse
    };
  } else if (data.writingResponse) {
    payloadToStore.__writingResponse = data.writingResponse;
  }

  const attemptId = `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  // Preserve any voice recording already synced to the draft attempt if submit payload omitted it
  let finalSpokenAudio = typeof data.spokenAudio === 'string' && data.spokenAudio.trim() ? data.spokenAudio : '';
  if (!finalSpokenAudio) {
    const existingRes = await query(
      `SELECT spoken_audio FROM test_attempts WHERE candidate_id = $1 ORDER BY started_at DESC LIMIT 1;`,
      [candidate.id]
    );
    if (existingRes.rows.length > 0 && typeof existingRes.rows[0].spoken_audio === 'string' && existingRes.rows[0].spoken_audio.trim()) {
      finalSpokenAudio = existingRes.rows[0].spoken_audio;
    }
  }

  // Idempotently purge any existing attempt for this candidate (prevents duplicate attempts on resubmit / retest)
  await query(`DELETE FROM test_attempts WHERE candidate_id = $1;`, [candidate.id]);

  // 1. Insert test attempt in Neon PostgreSQL
  await query(
    `
    INSERT INTO test_attempts (
      id, candidate_id, started_at, submitted_at, time_spent_seconds, tab_switch_count,
      total_questions, correct_count, score_percentage, grammar_score, vocabulary_score,
      reading_score, listening_score, spoken_audio, cefr_level, workplace_readiness, answers
    ) VALUES (
      $1, $2, NOW() - INTERVAL '1 second' * $3, NOW(), $3, $4,
      $5, $6, $7, $8, $9,
      $10, $11, $12, $13, $14, $15
    );
  `,
    [
      attemptId,
      candidate.id,
      safeTimeSpent,
      safeTabSwitches,
      breakdown.totalQuestions,
      breakdown.correctCount,
      breakdown.scorePercentage,
      breakdown.grammarScore,
      breakdown.vocabularyScore,
      breakdown.readingScore,
      breakdown.listeningScore,
      finalSpokenAudio,
      breakdown.cefrLevel,
      breakdown.workplaceReadiness,
      JSON.stringify(payloadToStore)
    ]
  );

  // 2. Update candidate status to COMPLETED
  await query(
    `
    UPDATE candidates 
    SET status = 'COMPLETED', updated_at = NOW()
    WHERE id = $1;
  `,
    [candidate.id]
  );

  const updatedCandidate = await getCandidateByToken(data.token);
  invalidateCandidateCache();

  return {
    candidate: updatedCandidate!.candidate,
    breakdown
  };
}

// In-memory candidate cache for instant responsiveness (<1ms)
let cachedCandidates: CandidateRecord[] | null = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 15000; // 15 seconds

export function invalidateCandidateCache() {
  cachedCandidates = null;
  cacheTimestamp = 0;
}

export function updateCandidateInCache(updated: CandidateRecord) {
  if (cachedCandidates) {
    cachedCandidates = cachedCandidates.map(c =>
      (c.id === updated.id || c.token === updated.token) ? { ...c, ...updated } : c
    );
  }
}

export async function listCandidates(filter?: {
  branchName?: string;
  status?: string;
  search?: string;
  testTrack?: string;
}): Promise<CandidateRecord[]> {
  const isDefaultQuery = !filter?.branchName && !filter?.status && !filter?.search && !filter?.testTrack;
  if (isDefaultQuery && cachedCandidates && Date.now() - cacheTimestamp < CACHE_TTL_MS) {
    return cachedCandidates;
  }

  let sql = `
    SELECT 
      c.*,
      a.id as att_id,
      a.started_at as att_started_at,
      a.submitted_at as att_submitted_at,
      a.time_spent_seconds as att_time_spent_seconds,
      a.tab_switch_count as att_tab_switch_count,
      a.total_questions as att_total_questions,
      a.correct_count as att_correct_count,
      a.score_percentage as att_score_percentage,
      a.grammar_score as att_grammar_score,
      a.vocabulary_score as att_vocabulary_score,
      a.reading_score as att_reading_score,
      a.listening_score as att_listening_score,
      a.spoken_audio as att_spoken_audio,
      a.cefr_level as att_cefr_level,
      a.workplace_readiness as att_workplace_readiness,
      a.answers as att_answers
    FROM candidates c
    LEFT JOIN LATERAL (
      SELECT * FROM test_attempts 
      WHERE candidate_id = c.id 
      ORDER BY started_at DESC 
      LIMIT 1
    ) a ON true
    WHERE 1=1
  `;

  const params: unknown[] = [];

  if (filter?.branchName && filter.branchName !== 'ALL') {
    params.push(filter.branchName);
    sql += ` AND c.branch_name = $${params.length}`;
  }

  if (filter?.status && filter.status !== 'ALL') {
    params.push(filter.status);
    sql += ` AND c.status = $${params.length}`;
  }

  if (filter?.testTrack && filter.testTrack !== 'ALL') {
    params.push(filter.testTrack);
    sql += ` AND c.test_track = $${params.length}`;
  }

  if (filter?.search) {
    params.push(`%${filter.search.toLowerCase()}%`);
    sql += ` AND (LOWER(c.full_name) LIKE $${params.length} OR LOWER(c.target_role) LIKE $${params.length} OR LOWER(c.token) LIKE $${params.length})`;
  }

  sql += ` ORDER BY c.created_at DESC;`;

  const res = await query<DbCandidateRow>(sql, params);
  const result = res.rows.map(mapRowToCandidate);
  if (isDefaultQuery) {
    cachedCandidates = result;
    cacheTimestamp = Date.now();
  }
  return result;
}

export async function getCandidateById(id: string): Promise<CandidateRecord | null> {
  const sql = `
    SELECT 
      c.*,
      a.id as att_id,
      a.started_at as att_started_at,
      a.submitted_at as att_submitted_at,
      a.time_spent_seconds as att_time_spent_seconds,
      a.tab_switch_count as att_tab_switch_count,
      a.total_questions as att_total_questions,
      a.correct_count as att_correct_count,
      a.score_percentage as att_score_percentage,
      a.grammar_score as att_grammar_score,
      a.vocabulary_score as att_vocabulary_score,
      a.reading_score as att_reading_score,
      a.listening_score as att_listening_score,
      a.spoken_audio as att_spoken_audio,
      a.cefr_level as att_cefr_level,
      a.workplace_readiness as att_workplace_readiness,
      a.answers as att_answers
    FROM candidates c
    LEFT JOIN LATERAL (
      SELECT * FROM test_attempts 
      WHERE candidate_id = c.id 
      ORDER BY started_at DESC 
      LIMIT 1
    ) a ON true
    WHERE c.id = $1 OR c.token = $1
    LIMIT 1;
  `;

  const res = await query<DbCandidateRow>(sql, [id]);
  if (res.rows.length === 0) return null;
  return mapRowToCandidate(res.rows[0]);
}

export async function updateCandidate(
  id: string,
  updates: {
    fullName?: string;
    targetRole?: string;
    phone?: string;
    branchName?: string;
    status?: CandidateStatus | string;
    staffNotes?: string;
    isPractice?: boolean;
  }
): Promise<CandidateRecord | null> {
  const fields: string[] = [];
  const params: unknown[] = [id];

  if (updates.fullName !== undefined) {
    params.push(updates.fullName);
    fields.push(`full_name = $${params.length}`);
  }

  if (updates.targetRole !== undefined) {
    params.push(updates.targetRole);
    fields.push(`target_role = $${params.length}`);
  }

  if (updates.phone !== undefined) {
    params.push(updates.phone);
    fields.push(`phone = $${params.length}`);
  }

  if (updates.branchName !== undefined) {
    params.push(updates.branchName);
    fields.push(`branch_name = $${params.length}`);
  }

  if (updates.status !== undefined) {
    params.push(updates.status);
    fields.push(`status = $${params.length}`);
  }

  if (updates.staffNotes !== undefined) {
    params.push(updates.staffNotes);
    fields.push(`staff_notes = $${params.length}`);
  }

  if (updates.isPractice !== undefined) {
    await ensurePracticeColumn();
    params.push(updates.isPractice);
    fields.push(`is_practice = $${params.length}`);
  }

  if (fields.length === 0) {
    return getCandidateById(id);
  }

  fields.push(`updated_at = NOW()`);

  const sql = `
    UPDATE candidates
    SET ${fields.join(', ')}
    WHERE id = $1 OR token = $1
    RETURNING *;
  `;

  const res = await query<{ id: string }>(sql, params);
  if (res.rows.length === 0) return null;
  const updatedCandidate = await getCandidateById(res.rows[0].id);
  if (updatedCandidate) {
    updateCandidateInCache(updatedCandidate);
  } else {
    invalidateCandidateCache();
  }
  return updatedCandidate;
}

export async function deleteCandidate(id: string): Promise<boolean> {
  // First delete associated test attempts to respect foreign key constraint
  await query(
    `DELETE FROM test_attempts WHERE candidate_id IN (SELECT id FROM candidates WHERE id = $1 OR token = $1);`,
    [id]
  );
  const sql = `DELETE FROM candidates WHERE id = $1 OR token = $1 RETURNING id;`;
  const res = await query(sql, [id]);
  invalidateCandidateCache();
  return (res.rowCount ?? 0) > 0;
}

export async function bulkDeleteCandidates(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;
  await query(
    `DELETE FROM test_attempts WHERE candidate_id IN (SELECT id FROM candidates WHERE id = ANY($1::varchar[]) OR token = ANY($1::varchar[]));`,
    [ids]
  );
  const sql = `DELETE FROM candidates WHERE id = ANY($1::varchar[]) OR token = ANY($1::varchar[]) RETURNING id;`;
  const res = await query(sql, [ids]);
  invalidateCandidateCache();
  return res.rowCount ?? 0;
}

export async function getBranches(): Promise<string[]> {
  return ['Kurunegala Head Office'];
}

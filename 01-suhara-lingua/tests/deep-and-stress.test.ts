import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';

import {
  DEFAULT_QUESTIONS,
  UNIVERSAL_EXAM_QUESTIONS,
  getSeededQuestions,
  resolveTrack,
} from '@/lib/questions';
import {
  DULSCO_QB1_QUESTIONS,
  DULSCO_QB2_QUESTIONS,
  formatTrackLabel,
  getDulscoWritingTopics,
  isDulscoTrack,
  resolveDulscoBank,
} from '@/lib/questions-dulsco';
import {
  calculateAssessmentScore,
  computeSkillBreakdown,
  getCandidateDiagnostics,
} from '@/lib/scoring';
import {
  computeCandidateMetrics,
  getRetestTrack,
  parseCsvRow,
} from '@/lib/metrics';
import type { LeadSubmission } from '@/lib/supabase';
import {
  AUTH_COOKIE_NAME,
  createSignedSessionToken,
  verifySignedSessionToken,
} from '@/lib/auth-server';
import { GET as candidatesGet, POST as candidatesPost, DELETE as candidatesDelete } from '@/app/api/candidates/route';
import { DELETE as candidateByIdDelete, PATCH as candidateByIdPatch } from '@/app/api/candidates/[id]/route';
import { POST as progressPost } from '@/app/api/test/progress/route';
import { POST as submitPost } from '@/app/api/test/submit/route';
import { GET as testGet } from '@/app/api/test/[token]/route';
import { POST as loginPost } from '@/app/api/auth/login/route';
import type { QuestionData, TestAttemptRecord, TestTrack } from '@/types/assessment';

const ROOT = process.cwd();

function validateQuestionBank(questions: QuestionData[], bankName: string, expectedCount: number, expectedMarks: number) {
  assert.equal(questions.length, expectedCount, `${bankName} question count`);
  const ids = new Set<string>();
  let totalMarks = 0;

  for (const q of questions) {
    assert.ok(q.id && q.id.trim().length > 0, `${bankName}: question missing id`);
    assert.ok(!ids.has(q.id), `${bankName}: duplicate question id ${q.id}`);
    ids.add(q.id);

    assert.ok(q.prompt && q.prompt.trim().length > 0, `${bankName} ${q.id}: empty prompt`);
    assert.ok(Array.isArray(q.options) && q.options.length >= 2, `${bankName} ${q.id}: needs >= 2 options`);
    assert.ok(
      Number.isInteger(q.correctAnswer) && q.correctAnswer >= 0 && q.correctAnswer < q.options.length,
      `${bankName} ${q.id}: invalid correctAnswer=${q.correctAnswer}`
    );

    const optSet = new Set(q.options.map((o) => o.trim()));
    assert.equal(optSet.size, q.options.length, `${bankName} ${q.id}: duplicate option text breaks shuffled lookup`);
    totalMarks += q.marks ?? 1;
  }

  assert.equal(totalMarks, expectedMarks, `${bankName} total marks`);
}

test('Question banks integrity: Standard (24 Qs / 100 marks) and DULSCO QB1/QB2 (35 Qs / 50 marks)', () => {
  validateQuestionBank(DEFAULT_QUESTIONS, 'STANDARD_DEFAULT', 24, 100);
  validateQuestionBank(DULSCO_QB1_QUESTIONS, 'DULSCO_QB1', 35, 50);
  validateQuestionBank(DULSCO_QB2_QUESTIONS, 'DULSCO_QB2', 35, 50);

  const qb1Topics = getDulscoWritingTopics('DULSCO_L2_QB1');
  const qb2Topics = getDulscoWritingTopics('DULSCO_L2_QB2');
  assert.ok(qb1Topics.length >= 2);
  assert.ok(qb2Topics.length >= 2);
  assert.notDeepEqual(qb1Topics, qb2Topics);

  for (const section of ['GRAMMAR', 'VOCABULARY', 'READING', 'LISTENING'] as const) {
    const secMarks = UNIVERSAL_EXAM_QUESTIONS[section].reduce((acc, q) => acc + (q.marks ?? 1), 0);
    assert.equal(secMarks, 25, `Standard ${section} should sum to 25 marks`);
  }
});

test('Disk assets & DulscoVisual coverage: all visualId handlers, JPGs, and MP3s exist and are non-empty', () => {
  const visualComponentSrc = fs.readFileSync(
    path.join(ROOT, 'src', 'components', 'assessment', 'DulscoVisual.tsx'),
    'utf8'
  );

  const imgMatches = visualComponentSrc.match(/\/assessments\/dulsco\/[a-z0-9._-]+\.jpg/gi) ?? [];
  assert.ok(imgMatches.length >= 15, `Expected >=15 Dulsco images referenced, found ${imgMatches.length}`);
  for (const relPath of new Set(imgMatches)) {
    const absPath = path.join(ROOT, 'public', relPath.replace(/^\//, ''));
    assert.ok(fs.existsSync(absPath), `Missing public visual asset: ${relPath}`);
    const size = fs.statSync(absPath).size;
    assert.ok(size > 1024, `Visual asset too small/corrupt (${size} bytes): ${relPath}`);
  }

  for (const q of [...DULSCO_QB1_QUESTIONS, ...DULSCO_QB2_QUESTIONS]) {
    if (q.visualId) {
      assert.ok(
        visualComponentSrc.includes(`'${q.visualId}'`),
        `Question ${q.id} references visualId="${q.visualId}" missing from DulscoVisual.tsx`
      );
    }
    if (q.audioUrl) {
      const absAudio = path.join(ROOT, 'public', q.audioUrl.replace(/^\//, ''));
      assert.ok(fs.existsSync(absAudio), `Question ${q.id} missing audio file: ${q.audioUrl}`);
      const size = fs.statSync(absAudio).size;
      assert.ok(size > 5000, `Audio asset too small/corrupt (${size} bytes): ${q.audioUrl}`);
    }
  }
});

test('Deterministic shuffling & QB1/QB2 load-balancing stress across 1,000 random candidate tokens', () => {
  let qb1Count = 0;
  let qb2Count = 0;

  for (let i = 0; i < 1000; i++) {
    const token = `tok-${i.toString(36)}-${((i * 2654435761) >>> 0).toString(16)}`;
    const bank = resolveDulscoBank('DULSCO_L2', token);
    if (bank === 'QB1') qb1Count++;
    else qb2Count++;

    if (i < 100) {
      const firstRun = getSeededQuestions('DULSCO_L2', token);
      const secondRun = getSeededQuestions('DULSCO_L2', token);
      assert.equal(firstRun.length, 35);
      for (let qIdx = 0; qIdx < firstRun.length; qIdx++) {
        assert.equal(firstRun[qIdx].id, secondRun[qIdx].id);
        assert.deepEqual(firstRun[qIdx].options, secondRun[qIdx].options);
        assert.equal(firstRun[qIdx].correctAnswer, secondRun[qIdx].correctAnswer);
        const sourceBank = bank === 'QB2' ? DULSCO_QB2_QUESTIONS : DULSCO_QB1_QUESTIONS;
        const orig = sourceBank[qIdx];
        assert.equal(firstRun[qIdx].options[firstRun[qIdx].correctAnswer], orig.options[orig.correctAnswer]);
      }
    }
  }

  assert.equal(qb1Count + qb2Count, 1000);
  assert.ok(qb1Count >= 400 && qb1Count <= 600, `Skewed QB1/QB2 auto-split: QB1=${qb1Count}, QB2=${qb2Count}`);

  assert.equal(resolveDulscoBank('DULSCO_L2_QB1', 'any-token'), 'QB1');
  assert.equal(resolveDulscoBank('DULSCO_L2_QB2', 'any-token'), 'QB2');
  assert.equal(getRetestTrack('DULSCO_L2_QB1', 'any-token'), 'DULSCO_L2_QB2');
  assert.equal(getRetestTrack('DULSCO_L2_QB2', 'any-token'), 'DULSCO_L2_QB1');
  assert.equal(isDulscoTrack('DULSCO_L2'), true);
  assert.equal(isDulscoTrack('GENERAL'), false);
  assert.equal(resolveTrack('Forklift Warehouse Driver'), 'INDUSTRIAL');
  assert.equal(formatTrackLabel('DULSCO_L2_QB2'), 'DULSCO English Level 2 (QB2)');
});

test('Scoring boundary, out-of-range answer fuzzing, and diagnostics edge cases', () => {
  const stdQuestions = getSeededQuestions('GENERAL', 'score-boundary-token');
  const dulscoQuestions = getSeededQuestions('DULSCO_L2_QB1', 'dulsco-boundary-token');

  // Empty answers -> 0% A1
  const emptyRes = calculateAssessmentScore(stdQuestions, {}, 120, 0);
  assert.equal(emptyRes.breakdown.scorePercentage, 0);
  assert.equal(emptyRes.breakdown.earnedMarks, 0);
  assert.equal(emptyRes.breakdown.cefrLevel, 'A1');

  // Adversarial malformed answers must not throw, produce NaN, or award bogus points
  const adversarialAnswers: Record<string, number> = {
    [stdQuestions[0].id]: -1,
    [stdQuestions[1].id]: 999,
    [stdQuestions[2].id]: Number.NaN,
    'non-existent-id-1': 0,
  };
  for (let i = 0; i < 2000; i++) {
    adversarialAnswers[`bogus-${i}`] = i % 4;
  }
  const fuzzRes = calculateAssessmentScore(stdQuestions, adversarialAnswers, 0, -5);
  assert.equal(fuzzRes.breakdown.scorePercentage, 0);
  assert.equal(Number.isFinite(fuzzRes.breakdown.earnedMarks), true);

  // DULSCO exact threshold: >70% (36/50 = 72% PASS -> A2, 35/50 = 70% FAIL -> A1)
  const sortedByMarks = [...dulscoQuestions].sort((a, b) => (b.marks ?? 1) - (a.marks ?? 1));
  const answers35Marks: Record<string, number> = {};
  let runningMarks = 0;
  for (const q of sortedByMarks) {
    const m = q.marks ?? 1;
    if (runningMarks + m <= 35) {
      answers35Marks[q.id] = q.correctAnswer;
      runningMarks += m;
    }
  }
  assert.equal(runningMarks, 35);
  const border35 = calculateAssessmentScore(dulscoQuestions, answers35Marks, 600, 0);
  assert.equal(border35.breakdown.scorePercentage, 70);
  assert.equal(border35.breakdown.cefrLevel, 'A1');

  const oneMarkQ = dulscoQuestions.find((q) => !(q.id in answers35Marks) && (q.marks ?? 1) === 1);
  assert.ok(oneMarkQ);
  const answers36Marks = { ...answers35Marks, [oneMarkQ.id]: oneMarkQ.correctAnswer };
  const border36 = calculateAssessmentScore(dulscoQuestions, answers36Marks, 600, 0);
  assert.equal(border36.breakdown.scorePercentage, 72);
  assert.equal(border36.breakdown.cefrLevel, 'A2');

  // Falsy zero skills check on TestAttemptRecord (constructed from real calculateAssessmentScore output)
  const zeroAttempt: TestAttemptRecord = {
    id: 'att-zero',
    candidateId: 'cand-zero',
    startedAt: new Date().toISOString(),
    tabSwitchCount: 0,
    timeSpentSeconds: 120,
    totalQuestions: emptyRes.breakdown.totalQuestions,
    correctCount: emptyRes.breakdown.correctCount,
    totalMarks: emptyRes.breakdown.totalMarks,
    earnedMarks: emptyRes.breakdown.earnedMarks,
    scorePercentage: emptyRes.breakdown.scorePercentage,
    grammarScore: emptyRes.breakdown.grammarScore,
    vocabularyScore: emptyRes.breakdown.vocabularyScore,
    readingScore: emptyRes.breakdown.readingScore,
    listeningScore: emptyRes.breakdown.listeningScore,
    cefrLevel: emptyRes.breakdown.cefrLevel,
    workplaceReadiness: emptyRes.breakdown.workplaceReadiness,
    answers: emptyRes.recordedAnswers,
  };
  const breakdownZero = computeSkillBreakdown(zeroAttempt);
  assert.equal(breakdownZero.earnedMarks, 0);
  assert.equal(breakdownZero.skills.length, 4);
  for (const s of breakdownZero.skills) {
    assert.equal(s.pct, 0);
  }

  // Diagnostics helper sanity (80% across sections maps to C1)
  const diag = getCandidateDiagnostics(80, 80, 80, 80, 80);
  assert.equal(diag.cefrLevel, 'C1');
  assert.ok(diag.strengths.length > 0);
});

test('CSV RFC-4180 parser & metrics stress (2,000 rows + practice filtering)', () => {
  assert.deepEqual(parseCsvRow('\uFEFF"Doe, John",john@x.com,"He said ""Hi""",DXB'), [
    'Doe, John',
    'john@x.com',
    'He said "Hi"',
    'DXB',
  ]);
  assert.deepEqual(parseCsvRow('Alice,alice@test.com,,HEALTHCARE'), ['Alice', 'alice@test.com', '', 'HEALTHCARE']);

  const start = performance.now();
  const sampleLeads: LeadSubmission[] = [];
  for (let i = 0; i < 2000; i++) {
    parseCsvRow(`"User ${i}",user${i}@example.com,+97150000${i},"Dubai, UAE",DULSCO_L2`);
    const isPract = i % 10 === 0;
    const isCompleted = i % 4 === 0;
    const track = (i % 2 === 0 ? 'DULSCO_L2_QB1' : 'DULSCO_L2_QB2') as TestTrack;
    sampleLeads.push({
      id: isPract ? `test-qa-${i}` : `cand-${i}`,
      first_name: isPract ? `QA ${i}` : `User ${i}`,
      last_name: 'Candidate',
      email: `user${i}@example.com`,
      phone: '12345',
      job_category: 'Cleaner',
      status: isCompleted ? 'Completed' : i % 4 === 1 ? 'In Progress' : 'Pending',
      created_at: new Date().toISOString(),
      token: isPract ? `qa-tok-${i}` : `tok-${i}`,
      cefrLevel: isCompleted ? (i % 8 === 0 ? 'A2' : 'A1') : undefined,
      scorePercentage: isCompleted ? (i % 8 === 0 ? 80 : 50) : undefined,
      candidateRecord: {
        id: isPract ? `test-qa-${i}` : `cand-${i}`,
        fullName: `User ${i}`,
        phone: '12345',
        targetRole: 'Cleaner',
        branchName: 'Dubai',
        testTrack: track,
        status: isCompleted ? 'COMPLETED' : i % 4 === 1 ? 'IN_PROGRESS' : 'PENDING',
        token: isPract ? `qa-tok-${i}` : `tok-${i}`,
        createdAt: new Date().toISOString(),
        isPractice: i % 20 === 0,
      },
    } as LeadSubmission);
  }
  const metrics = computeCandidateMetrics(sampleLeads, { excludePractice: true });
  const elapsedMs = performance.now() - start;

  assert.ok(elapsedMs < 250, `Expected <250ms for 2k stress metrics, took ${elapsedMs.toFixed(1)}ms`);
  assert.equal(metrics.practiceCount, 100);
  assert.equal(metrics.total, 1900);
  assert.equal(
    metrics.dulscoStats.qb1Completed + metrics.dulscoStats.qb2Completed,
    metrics.dulscoStats.completed
  );
});

test('HMAC-SHA256 session tokens resist tampering, expiry, and 200-cycle concurrency', async () => {
  const adminSession = { email: 'anu@suharaagency.com', name: 'Anu Madam', role: 'Admin' as const, timestamp: Date.now() };
  const staffSession = { email: 'staff@suharaagency.com', name: 'Staff Member', role: 'Staff' as const, timestamp: Date.now() };
  const adminToken = await createSignedSessionToken(adminSession);
  const staffToken = await createSignedSessionToken(staffSession);

  const verifiedAdmin = await verifySignedSessionToken(adminToken);
  const verifiedStaff = await verifySignedSessionToken(staffToken);
  assert.equal(verifiedAdmin?.role, 'Admin');
  assert.equal(verifiedStaff?.role, 'Staff');

  // Expired token rejected (sign with mocked Date.now far in the past)
  const realDateNow = Date.now;
  let expiredToken = '';
  try {
    Date.now = () => 1000;
    expiredToken = await createSignedSessionToken(adminSession);
  } finally {
    Date.now = realDateNow;
  }
  assert.equal(await verifySignedSessionToken(expiredToken), null);

  // Tampering every 4th character in payload or signature fails verification
  for (let i = 0; i < adminToken.length; i += 4) {
    if (adminToken[i] === '.') continue;
    const replacement = adminToken[i] === 'A' ? 'B' : 'A';
    const tampered = adminToken.slice(0, i) + replacement + adminToken.slice(i + 1);
    assert.equal(await verifySignedSessionToken(tampered), null, `Tampered index ${i} should be rejected`);
  }

  for (const bad of ['', '.', 'abc', 'abc.def.ghi', '!!!.???', null, undefined]) {
    assert.equal(await verifySignedSessionToken(bad as unknown as string), null);
  }

  const burst = await Promise.all(
    Array.from({ length: 200 }, (_, i) =>
      createSignedSessionToken({
        email: `u${i}@suharaagency.com`,
        name: `User ${i}`,
        role: 'Staff',
        timestamp: Date.now(),
      }).then(verifySignedSessionToken)
    )
  );
  assert.equal(burst.every((s) => s?.role === 'Staff'), true);
});

test('API route security & malformed input resilience without crashing (401/403/400)', async () => {
  const unauthGet = await candidatesGet(new NextRequest('http://localhost/api/candidates'));
  assert.equal(unauthGet.status, 401);

  const unauthPost = await candidatesPost(
    new NextRequest('http://localhost/api/candidates', { method: 'POST', body: '{}' })
  );
  assert.equal(unauthPost.status, 401);

  const unauthDelete = await candidatesDelete(
    new NextRequest('http://localhost/api/candidates', { method: 'DELETE', body: '{"ids":["x"]}' })
  );
  assert.equal(unauthDelete.status, 401);

  const staffCookie = await createSignedSessionToken({
    email: 'recruiter@suharaagency.com',
    name: 'Recruiter',
    role: 'Staff',
    timestamp: Date.now(),
  });
  const staffDelBulk = await candidatesDelete(
    new NextRequest('http://localhost/api/candidates', {
      method: 'DELETE',
      headers: { cookie: `${AUTH_COOKIE_NAME}=${staffCookie}`, 'content-type': 'application/json' },
      body: JSON.stringify({ ids: ['cand-1'] }),
    })
  );
  assert.equal(staffDelBulk.status, 403);

  const staffDelOne = await candidateByIdDelete(
    new NextRequest('http://localhost/api/candidates/cand-1', {
      method: 'DELETE',
      headers: { cookie: `${AUTH_COOKIE_NAME}=${staffCookie}` },
    }),
    { params: Promise.resolve({ id: 'cand-1' }) }
  );
  assert.equal(staffDelOne.status, 403);

  const adminCookie = await createSignedSessionToken({
    email: 'anu@suharaagency.com',
    name: 'Anu Madam',
    role: 'Admin',
    timestamp: Date.now(),
  });
  const badCandPost = await candidatesPost(
    new NextRequest('http://localhost/api/candidates', {
      method: 'POST',
      headers: { cookie: `${AUTH_COOKIE_NAME}=${adminCookie}`, 'content-type': 'application/json' },
      body: '{invalid-json',
    })
  );
  assert.equal(badCandPost.status, 400);

  const badCandPatch = await candidateByIdPatch(
    new NextRequest('http://localhost/api/candidates/cand-1', {
      method: 'PATCH',
      headers: { cookie: `${AUTH_COOKIE_NAME}=${adminCookie}`, 'content-type': 'application/json' },
      body: '{invalid-json',
    }),
    { params: Promise.resolve({ id: 'cand-1' }) }
  );
  assert.equal(badCandPatch.status, 400);

  const badProgressJson = await progressPost(
    new NextRequest('http://localhost/api/test/progress', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{not-valid-json',
    })
  );
  assert.equal(badProgressJson.status, 400);

  const badSubmitJson = await submitPost(
    new NextRequest('http://localhost/api/test/submit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{not-valid-json',
    })
  );
  assert.equal(badSubmitJson.status, 400);

  const badLoginJson = await loginPost(
    new NextRequest('http://localhost/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{not-valid-json',
    })
  );
  assert.equal(badLoginJson.status, 400);

  const maliciousAudioSubmit = await submitPost(
    new NextRequest('http://localhost/api/test/submit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        token: 'non-existent-tok-999',
        answers: {},
        spokenAudio: 'data:text/html,<script>alert(1)</script>',
      }),
    })
  );
  assert.equal(maliciousAudioSubmit.status, 400);

  const oversizedAudioProgress = await progressPost(
    new NextRequest('http://localhost/api/test/progress', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        token: 'non-existent-tok-999',
        answers: {},
        spokenAudio: `data:audio/webm;base64,${'A'.repeat(3_200_000)}`,
      }),
    })
  );
  assert.equal(oversizedAudioProgress.status, 400);

  const emptyNameCandidate = await candidatesPost(
    new NextRequest('http://localhost/api/candidates', {
      method: 'POST',
      headers: { cookie: `${AUTH_COOKIE_NAME}=${adminCookie}`, 'content-type': 'application/json' },
      body: JSON.stringify({ fullName: '   ' }),
    })
  );
  assert.equal(emptyNameCandidate.status, 400);

  const unknownTestGet = await testGet(new NextRequest('http://localhost/api/test/   '), {
    params: Promise.resolve({ token: '   ' }),
  });
  assert.equal(unknownTestGet.status, 400);
});

test('E2E DB stress: concurrent draft syncs (5x), audio preservation, idempotent double submit (0s allowed), and cleanup', async () => {
  const adminCookie = await createSignedSessionToken({
    email: 'anu@suharaagency.com',
    name: 'Anu Madam',
    role: 'Admin',
    timestamp: Date.now(),
  });
  const headers = {
    cookie: `${AUTH_COOKIE_NAME}=${adminCookie}`,
    'content-type': 'application/json',
  };

  // Create ephemeral practice candidate
  const createRes = await candidatesPost(
    new NextRequest('http://localhost/api/candidates', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        fullName: 'Stress Test Ephemeral (Self-Test)',
        targetRole: 'Cleaner',
        branchName: 'QA Stress',
        phone: '+94770000000',
        testTrack: 'DULSCO_L2_QB1',
        isPractice: true,
      }),
    })
  );
  assert.equal(createRes.status, 200);
  const createdJson = (await createRes.json()) as {
    success: boolean;
    candidate: { id: string; token: string };
  };
  assert.equal(createdJson.success, true);
  const { id, token } = createdJson.candidate;

  try {
    const fakeAudio = `data:audio/webm;base64,${'QUJDREVGR0hJSktMTU5PUFFSU1RVVldYWVo='.repeat(15)}`;

    // Fire 5 parallel draft auto-sync writes simultaneously (previously raced on DELETE + INSERT PK violation)
    const burstDrafts = await Promise.all([
      progressPost(
        new NextRequest('http://localhost/api/test/progress', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            token,
            answers: { 'dulsco-qb1-q01': 0 },
            currentIndex: 1,
            timeLeft: 2600,
            tabSwitchCount: 1,
            spokenAudio: fakeAudio,
          }),
        })
      ),
      ...Array.from({ length: 4 }, (_, idx) =>
        progressPost(
          new NextRequest('http://localhost/api/test/progress', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              token,
              answers: { 'dulsco-qb1-q01': 0, 'dulsco-qb1-q02': 1 },
              currentIndex: idx + 2,
              timeLeft: 2590 - idx,
              tabSwitchCount: 0,
              writingTopic: 'Topic 1',
              writingText: `Draft update ${idx}`,
            }),
          })
        )
      ),
    ]);
    for (const r of burstDrafts) {
      assert.equal(r.status, 200, 'Concurrent progress sync should never fail with 500 PK conflict');
    }

    // Verify GET /api/test/[token] restores draft & preserves audio despite concurrent updates without audio
    const fetchedRes = await testGet(new NextRequest(`http://localhost/api/test/${token}`), {
      params: Promise.resolve({ token }),
    });
    assert.equal(fetchedRes.status, 200);
    const fetchedJson = (await fetchedRes.json()) as {
      success: boolean;
      questions: QuestionData[];
      candidate: {
        draftProgress?: { spokenAudio?: string; answers?: Record<string, number> };
      };
    };
    assert.equal(fetchedJson.success, true);
    assert.equal(fetchedJson.questions.length, 35);
    assert.equal('correctAnswer' in fetchedJson.questions[0], false, 'Candidate GET API must never leak answer keys');
    assert.equal(fetchedJson.candidate.draftProgress?.spokenAudio, fakeAudio);

    // Fire 2 concurrent submissions with timeSpentSeconds: 0 (must stay 0, not fallback to 60)
    const serverOracleQuestions = getSeededQuestions('DULSCO_L2_QB1', token);
    const correctAnswers: Record<string, number> = {};
    for (const q of serverOracleQuestions) {
      correctAnswers[q.id] = q.correctAnswer;
    }
    const [sub1, sub2] = await Promise.all([
      submitPost(
        new NextRequest('http://localhost/api/test/submit', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            token,
            answers: correctAnswers,
            timeSpentSeconds: 0,
            tabSwitchCount: 0,
          }),
        })
      ),
      submitPost(
        new NextRequest('http://localhost/api/test/submit', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            token,
            answers: correctAnswers,
            timeSpentSeconds: 0,
            tabSwitchCount: 0,
          }),
        })
      ),
    ]);
    assert.equal(sub1.status, 200);
    assert.equal(sub2.status, 200);

    const subJson = (await sub1.json()) as {
      success: boolean;
      candidate: { attempt?: { scorePercentage: number; cefrLevel: string; timeSpentSeconds: number; spokenAudio?: string } };
    };
    assert.equal(subJson.success, true);
    assert.equal(subJson.candidate.attempt?.scorePercentage, 100);
    assert.equal(subJson.candidate.attempt?.cefrLevel, 'A2');
    assert.equal(subJson.candidate.attempt?.timeSpentSeconds, 0);
    assert.equal(subJson.candidate.attempt?.spokenAudio, fakeAudio);
  } finally {
    const delRes = await candidateByIdDelete(
      new NextRequest(`http://localhost/api/candidates/${id}`, {
        method: 'DELETE',
        headers: { cookie: `${AUTH_COOKIE_NAME}=${adminCookie}` },
      }),
      { params: Promise.resolve({ id }) }
    );
    assert.equal(delRes.status, 200);
  }
});

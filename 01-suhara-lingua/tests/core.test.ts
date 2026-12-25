import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { getSeededQuestions } from '@/lib/questions';
import { resolveDulscoBank, formatTrackLabel } from '@/lib/questions-dulsco';
import { calculateAssessmentScore, computeSkillBreakdown } from '@/lib/scoring';
import { computeCandidateMetrics, parseCsvRow, getRetestTrack } from '@/lib/metrics';
import { createSignedSessionToken, verifySignedSessionToken } from '@/lib/auth-server';

describe('DULSCO Level 2 Question Banks & Auto-Scoring', () => {
  it('generates 35 questions totaling 50 marks for QB1 and QB2', () => {
    for (const track of ['DULSCO_L2_QB1', 'DULSCO_L2_QB2'] as const) {
      const qs = getSeededQuestions(track, `qa-seed-${track}`);
      assert.equal(qs.length, 35);
      const maxMarks = qs.reduce((sum, q) => sum + (q.marks || 1), 0);
      assert.equal(maxMarks, 50, `${track} should sum to 50 marks`);
    }
  });

  it('scores DULSCO 0% cleanly without falsy-zero 100 fallback', () => {
    const qs = getSeededQuestions('DULSCO_L2_QB1', 'zero-check');
    const { breakdown } = calculateAssessmentScore(qs, {}, 120, 0);
    assert.equal(breakdown.totalMarks, 50);
    assert.equal(breakdown.earnedMarks, 0);
    assert.equal(breakdown.scorePercentage, 0);

    const skillSummary = computeSkillBreakdown({
      id: 'att-1',
      candidateId: 'cand-1',
      startedAt: new Date().toISOString(),
      timeSpentSeconds: 120,
      tabSwitchCount: 0,
      totalQuestions: 35,
      correctCount: 0,
      scorePercentage: 0,
      totalMarks: 50,
      earnedMarks: 0,
      grammarScore: 0,
      vocabularyScore: 0,
      readingScore: 0,
      listeningScore: 0,
      cefrLevel: 'A1',
      workplaceReadiness: '',
      candidateRemarks: '',
      strengths: [],
      weaknesses: [],
      answers: {},
      dulscoMeta: { examType: 'DULSCO_L2', bank: 'QB1', totalMarks: 50, earnedMarks: 0, passedLevel2: false },
    });
    assert.equal(skillSummary.totalMarks, 50);
    assert.equal(skillSummary.earnedMarks, 0);
  });

  it('calculates full 50/50 marks and swaps QB1 <-> QB2 on re-test', () => {
    const qs = getSeededQuestions('DULSCO_L2_QB2', 'retest-check');
    const allCorrect: Record<string, number> = {};
    for (const q of qs) allCorrect[q.id] = q.correctAnswer;

    const { breakdown } = calculateAssessmentScore(qs, allCorrect, 600, 0);
    assert.equal(breakdown.totalMarks, 50);
    assert.equal(breakdown.earnedMarks, 50);
    assert.equal(breakdown.scorePercentage, 100);

    assert.equal(getRetestTrack('DULSCO_L2_QB1', 'tok-1'), 'DULSCO_L2_QB2');
    assert.equal(getRetestTrack('DULSCO_L2_QB2', 'tok-2'), 'DULSCO_L2_QB1');
    const autoBank = resolveDulscoBank('DULSCO_L2', 'abc-123');
    assert.equal(
      getRetestTrack('DULSCO_L2', 'abc-123'),
      autoBank === 'QB1' ? 'DULSCO_L2_QB2' : 'DULSCO_L2_QB1'
    );
    assert.equal(formatTrackLabel('DULSCO_L2_QB1'), 'DULSCO English Level 2 (QB1)');
  });
});

describe('RFC-4180 CSV Row Parser & Unified Metrics', () => {
  it('preserves commas and escaped quotes inside quoted CSV fields', () => {
    const row = parseCsvRow('Nimal Kumara, "Driver, Heavy ""Trailer""", +94771234567, DULSCO_L2');
    assert.deepEqual(row, [
      'Nimal Kumara',
      'Driver, Heavy "Trailer"',
      '+94771234567',
      'DULSCO_L2',
    ]);
  });

  it('excludes practice records from real applicant KPIs while tracking DULSCO QB1/QB2 stats', () => {
    const base = {
      nic: null,
      dob: null,
      age: null,
      gender: 'Male',
      phone: '',
      whatsapp: '',
      email: null,
      address: null,
      city: 'Kurunegala',
      district: 'Kurunegala',
      education: null,
      has_passport: true,
      has_experience: false,
      cv_path: null,
      passport_path: null,
      created_at: new Date().toISOString(),
    };

    const leads = [
      {
        ...base,
        id: 'cand-1',
        first_name: 'Kasun',
        last_name: 'Bandara',
        status: 'Completed',
        token: 'kasun-11111',
        testTrack: 'DULSCO_L2_QB1',
        scorePercentage: 84,
        cefrLevel: 'A2',
        candidateRecord: {
          attempt: { dulscoMeta: { examType: 'DULSCO_L2', bank: 'QB1', totalMarks: 50, earnedMarks: 42, passedLevel2: true } },
        },
      },
      {
        ...base,
        id: 'cand-2',
        first_name: 'Amal',
        last_name: 'Perera',
        status: 'Pending',
        token: 'amal-22222',
        testTrack: 'GENERAL',
      },
      {
        ...base,
        id: 'cand-3',
        first_name: 'QA SelfTest',
        last_name: 'Candidate',
        status: 'Completed',
        token: 'qa-selftest-cand-jdizr',
        testTrack: 'DULSCO_L2_QB1',
        scorePercentage: 92,
        cefrLevel: 'A2',
        isPractice: true,
      },
    ];

    const m = computeCandidateMetrics(leads as unknown as Parameters<typeof computeCandidateMetrics>[0], { excludePractice: true });
    assert.equal(m.total, 2);
    assert.equal(m.practiceCount, 1);
    assert.equal(m.completed, 1);
    assert.equal(m.clientReady, 1);
    assert.equal(m.waiting, 1);
    assert.equal(m.dulscoStats.totalAssigned, 1);
    assert.equal(m.dulscoStats.qb1Completed, 1);
    assert.equal(m.dulscoStats.qb1Passed, 1);
    assert.equal(m.dulscoStats.passRate, 100);
  });
});

describe('HMAC-SHA256 Signed Session Cookies', () => {
  it('verifies valid tokens and rejects tampered or malformed signatures', async () => {
    const token = await createSignedSessionToken({
      id: 'usr-admin-1',
      email: 'anu@suharaagency.com',
      name: 'Anu Madam',
      role: 'Admin',
      timestamp: Date.now(),
    });

    const verified = await verifySignedSessionToken(token);
    assert.ok(verified);
    assert.equal(verified?.email, 'anu@suharaagency.com');
    assert.equal(verified?.role, 'Admin');

    const tampered = `${token.slice(0, -4)}AAAA`;
    assert.equal(await verifySignedSessionToken(tampered), null);
    assert.equal(await verifySignedSessionToken('invalid-token'), null);
  });
});

import { CEFRLevel, QuestionData, CandidateAnswer, TestAttemptRecord } from '@/types/assessment';

export interface SkillMarksSummary {
  key: 'GRAMMAR' | 'VOCABULARY' | 'READING' | 'LISTENING';
  label: string;
  earned: number;
  max: number;
  pct: number;
}

/**
 * Computes exact per-skill earned and maximum marks from recorded answers,
 * supporting both the 50-mark DULSCO Level 2 exam and the 100-mark standard exam.
 */
export function computeSkillBreakdown(attempt?: TestAttemptRecord | null): {
  totalMarks: number;
  earnedMarks: number;
  skills: SkillMarksSummary[];
} {
  if (!attempt) {
    return { totalMarks: 100, earnedMarks: 0, skills: [] };
  }

  const isDulsco = !!attempt.dulscoMeta || attempt.totalMarks === 50;
  const totalMarks = isDulsco ? (attempt.totalMarks || 50) : 100;
  const scorePct = attempt.scorePercentage ?? 0;

  const totals: Record<'GRAMMAR' | 'VOCABULARY' | 'READING' | 'LISTENING', { earned: number; max: number }> = {
    GRAMMAR: { earned: 0, max: 0 },
    VOCABULARY: { earned: 0, max: 0 },
    READING: { earned: 0, max: 0 },
    LISTENING: { earned: 0, max: 0 }
  };

  if (attempt.answers) {
    for (const ans of Object.values(attempt.answers)) {
      if (!ans || !ans.section || !(ans.section in totals)) continue;
      const maxM = Number(ans.maxMarks || 0);
      const earnedM = Number(ans.marksAwarded || 0);
      totals[ans.section].max += maxM;
      totals[ans.section].earned += earnedM;
    }
  }

  const hasExactAnswers =
    totals.GRAMMAR.max + totals.VOCABULARY.max + totals.READING.max + totals.LISTENING.max > 0;

  const gPct = attempt.grammarScore ?? 0;
  const vPct = attempt.vocabularyScore ?? 0;
  const rPct = attempt.readingScore ?? 0;
  const lPct = attempt.listeningScore ?? 0;

  const makeRow = (
    key: 'GRAMMAR' | 'VOCABULARY' | 'READING' | 'LISTENING',
    label: string,
    fallbackMax: number,
    fallbackPct: number
  ): SkillMarksSummary => {
    if (hasExactAnswers && totals[key].max > 0) {
      const earned = totals[key].earned;
      const max = totals[key].max;
      return {
        key,
        label,
        earned,
        max,
        pct: Math.round((earned / max) * 100)
      };
    }
    return {
      key,
      label,
      earned: Math.round((fallbackPct * fallbackMax) / 100),
      max: fallbackMax,
      pct: Math.round(fallbackPct)
    };
  };

  const bank = attempt.dulscoMeta?.bank;
  const skills: SkillMarksSummary[] = [
    makeRow('GRAMMAR', 'Grammar', isDulsco ? (bank === 'QB2' ? 12 : 11) : 25, gPct),
    makeRow('VOCABULARY', isDulsco ? 'Visuals & Vocab' : 'Vocabulary', isDulsco ? (bank === 'QB2' ? 18 : 19) : 25, vPct),
    makeRow('READING', 'Reading', isDulsco ? 10 : 25, rPct),
    makeRow('LISTENING', 'Listening', isDulsco ? 10 : 25, lPct)
  ];

  const earnedMarks =
    typeof attempt.earnedMarks === 'number'
      ? attempt.earnedMarks
      : isDulsco
      ? skills.reduce((sum, s) => sum + s.earned, 0)
      : scorePct;

  return { totalMarks, earnedMarks, skills };
}

export interface ScoreBreakdown {
  totalQuestions: number;
  correctCount: number;
  totalMarks: number;
  earnedMarks: number;
  scorePercentage: number;
  grammarScore: number;
  vocabularyScore: number;
  readingScore: number;
  listeningScore: number;
  grammarMarks: number;
  vocabularyMarks: number;
  readingMarks: number;
  listeningMarks: number;
  cefrLevel: CEFRLevel;
  workplaceReadiness: string;
  candidateRemarks: string;
  cefrDescriptor: string;
  strengths: string[];
  weaknesses: string[];
  tierDistribution: Record<CEFRLevel, { total: number; correct: number }>;
}

const TIER_DEFAULT_MARKS: Record<CEFRLevel, number> = {
  A1: 2,
  A2: 3,
  B1: 4,
  B2: 5,
  C1: 6,
  C2: 6
};

export function getCandidateDiagnostics(
  standardizedScore: number,
  grammarScore: number,
  vocabularyScore: number,
  readingScore: number,
  listeningScore: number
): {
  cefrLevel: CEFRLevel;
  cefrDescriptor: string;
  workplaceReadiness: string;
  candidateRemarks: string;
  strengths: string[];
  weaknesses: string[];
} {
  // Authentically calibrated international CEFR Level & practical examiner diagnostics
  let cefrLevel: CEFRLevel = 'A1';
  let cefrDescriptor = 'Breakthrough / Foundational';
  let workplaceReadiness = 'Foundational English comprehension only. Can identify basic numbers and signs. Pre-departure English language training required before foreign placement.';
  let candidateRemarks = 'Candidate shows elementary recognition of familiar symbols and numbers. Struggles with spoken directions and sentence formation. Intensive pre-departure foundation training needed before assignment.';

  if (standardizedScore >= 90) {
    cefrLevel = 'C2';
    cefrDescriptor = 'Mastery / Native-like Operational Fluency';
    workplaceReadiness = 'Candidate demonstrates complete, native-level operational command. Can handle high-stakes technical documentation, dispute resolution, and cross-functional leadership in European enterprise environments.';
    candidateRemarks = 'Exceptional mastery across all workplace linguistic domains. Recommended for senior executive, managerial, and critical client-facing responsibilities without reservation.';
  } else if (standardizedScore >= 80) {
    // If one specific sub-skill is below 40%, award strong B2 with targeted observation, otherwise full C1
    if (listeningScore < 40 || readingScore < 40) {
      cefrLevel = 'B2';
      cefrDescriptor = 'Vantage / Upper-Intermediate (High Standing)';
      workplaceReadiness = 'Strong operational command of workplace English. Candidate excelled across written comprehension, grammar, and specialized vocabulary. Listening in rapid or noisy environments identified for focused on-the-job orientation.';
      candidateRemarks = 'High-performing candidate demonstrating upper-intermediate competence. Very strong grammar, technical vocabulary, and workplace reading. Candidate will thrive in European job placements with brief orientation on spoken regional accents.';
    } else {
      cefrLevel = 'C1';
      cefrDescriptor = 'Advanced Operational Competence';
      workplaceReadiness = 'Candidate demonstrates fluent, independent English comprehension. Confidently understands complex workplace directives, health & safety manuals, and client communications without supervision.';
      candidateRemarks = 'Outstanding language competence. Candidate speaks and comprehends English naturally, follows safety protocols with precision, and is fully recommended for supervisory, client-facing, or independent operational placement.';
    }
  } else if (standardizedScore >= 65) {
    cefrLevel = 'B2';
    cefrDescriptor = 'Vantage / Upper-Intermediate';
    workplaceReadiness = 'Strong practical command of workplace English. Easily handles routine shift handovers, follows standard operational procedures, reports incidents clearly, and communicates well with foreign managers.';
    candidateRemarks = 'Strong workplace proficiency. Understands multi-step orders and safety warnings without hesitation. Fully approved for European deployment with minimal on-site supervision.';
  } else if (standardizedScore >= 50) {
    cefrLevel = 'B1';
    cefrDescriptor = 'Threshold / Intermediate';
    workplaceReadiness = 'Solid functional English for daily workplace duties. Understands standard safety signs, spoken supervisor instructions, and simple written notices. Capable of communicating basic needs and routine status updates.';
    candidateRemarks = 'Competent in routine day-to-day workplace communication. Can follow supervisor shift instructions and read standard schedules. Approved for European placement in structured team environments.';
  } else if (standardizedScore >= 35) {
    cefrLevel = 'A2';
    cefrDescriptor = 'Waystage / Elementary';
    workplaceReadiness = 'Basic survival English. Recognizes everyday safety warnings and simple one-step commands. Suitable for entry-level tasks under bilingual or team supervision; short pre-departure language orientation recommended.';
    candidateRemarks = 'Understands simple, direct instructions and essential workplace warnings. Needs supportive team supervision for complex or fast-paced communications. Short pre-departure vocabulary review recommended.';
  }

  // Diagnostic strengths and weaknesses
  const strengths: string[] = [];
  const weaknesses: string[] = [];

  if (vocabularyScore >= 70) strengths.push('Strong command of workplace terminology and safety signs');
  else if (vocabularyScore < 50) weaknesses.push('Needs reinforcement on workplace tools and hazard warning vocabulary');

  if (grammarScore >= 70) strengths.push('Accurate sentence construction and command of work directives');
  else if (grammarScore < 50) weaknesses.push('Review required on past tense incident reporting and polite requests');

  if (readingScore >= 70) strengths.push('Excellent comprehension of shift schedules, memos, and SOPs');
  else if (readingScore < 50) weaknesses.push('Difficulty understanding detailed company notices and multi-step written instructions');

  if (listeningScore >= 70) strengths.push('High audio comprehension of supervisor announcements and phone messages');
  else if (listeningScore < 50) weaknesses.push('Struggles with spoken announcements in noisy workplace environments');

  if (strengths.length === 0) strengths.push('Recognizes foundational workplace numbers and common warning signs');
  if (weaknesses.length === 0) weaknesses.push('Continue maintaining professional English conversational fluency');

  return {
    cefrLevel,
    cefrDescriptor,
    workplaceReadiness,
    candidateRemarks,
    strengths,
    weaknesses
  };
}

export function calculateAssessmentScore(
  questions: QuestionData[],
  submittedAnswers: Record<string, number>, // questionId -> selectedOptionIndex
  timeSpentSeconds: number,
  tabSwitchCount: number
): { breakdown: ScoreBreakdown; recordedAnswers: Record<string, CandidateAnswer> } {
  const safeAnswers = submittedAnswers || {};
  let correctCount = 0;
  let earnedMarks = 0;
  let totalMarks = 0;

  let grammarMax = 0;
  let grammarEarned = 0;
  let vocabMax = 0;
  let vocabEarned = 0;
  let readingMax = 0;
  let readingEarned = 0;
  let listeningMax = 0;
  let listeningEarned = 0;

  const tierDistribution: Record<CEFRLevel, { total: number; correct: number }> = {
    A1: { total: 0, correct: 0 },
    A2: { total: 0, correct: 0 },
    B1: { total: 0, correct: 0 },
    B2: { total: 0, correct: 0 },
    C1: { total: 0, correct: 0 },
    C2: { total: 0, correct: 0 }
  };

  const recordedAnswers: Record<string, CandidateAnswer> = {};

  for (const q of questions) {
    const tier = q.cefrTier || 'B1';
    const qMarks = q.marks || TIER_DEFAULT_MARKS[tier] || 4;
    totalMarks += qMarks;

    tierDistribution[tier].total++;

    const selected = safeAnswers[q.id];
    const isCorrect = selected !== undefined && selected === q.correctAnswer;
    const marksForQuestion = isCorrect ? qMarks : 0;

    if (isCorrect) {
      correctCount++;
      earnedMarks += qMarks;
      tierDistribution[tier].correct++;
    }

    if (q.section === 'GRAMMAR') {
      grammarMax += qMarks;
      if (isCorrect) grammarEarned += qMarks;
    } else if (q.section === 'VOCABULARY') {
      vocabMax += qMarks;
      if (isCorrect) vocabEarned += qMarks;
    } else if (q.section === 'READING') {
      readingMax += qMarks;
      if (isCorrect) readingEarned += qMarks;
    } else if (q.section === 'LISTENING') {
      listeningMax += qMarks;
      if (isCorrect) listeningEarned += qMarks;
    }

    recordedAnswers[q.id] = {
      questionId: q.id,
      prompt: q.prompt,
      section: q.section,
      cefrTier: q.cefrTier,
      selectedOption: selected ?? -1,
      correctAnswer: q.correctAnswer,
      isCorrect,
      marksAwarded: marksForQuestion,
      maxMarks: qMarks,
      timeSpentSeconds: Math.round(timeSpentSeconds / Math.max(1, questions.length))
    };
  }

  // Detect DULSCO Level 2 50-mark exam vs Standard 100-mark exam
  const isDulsco = questions.some((q) => q.id.startsWith('dulsco-'));
  const maxExamMarks = isDulsco ? (totalMarks || 50) : 100;
  const standardizedScore = totalMarks > 0 ? Math.round((earnedMarks / totalMarks) * 100) : 0;
  const displayEarnedMarks = isDulsco ? earnedMarks : standardizedScore;

  const grammarScore = grammarMax > 0 ? Math.round((grammarEarned / grammarMax) * 100) : 0;
  const vocabularyScore = vocabMax > 0 ? Math.round((vocabEarned / vocabMax) * 100) : 0;
  const readingScore = readingMax > 0 ? Math.round((readingEarned / readingMax) * 100) : 0;
  const listeningScore = listeningMax > 0 ? Math.round((listeningEarned / listeningMax) * 100) : 0;

  // Exact section marks out of 25 (or proportional for DULSCO)
  const grammarMarks = Math.round((grammarScore * 25) / 100);
  const vocabularyMarks = Math.round((vocabularyScore * 25) / 100);
  const readingMarks = Math.round((readingScore * 25) / 100);
  const listeningMarks = Math.round((listeningScore * 25) / 100);

  const diagnostics = getCandidateDiagnostics(
    standardizedScore,
    grammarScore,
    vocabularyScore,
    readingScore,
    listeningScore
  );

  if (isDulsco) {
    const passedLevel2 = standardizedScore > 70;
    diagnostics.cefrLevel = passedLevel2 ? 'A2' : 'A1';
    diagnostics.cefrDescriptor = passedLevel2
      ? 'Level 2 Pass (> 70% · CEFR A2)'
      : 'Level 1 (≤ 70% · Foundational A1)';
    diagnostics.workplaceReadiness = passedLevel2
      ? `Passed DULSCO English Level 2 Assessment with ${earnedMarks}/${maxExamMarks} marks (${standardizedScore}% > 70% threshold). Understands everyday instructions, signs, time, reading passages, and spoken prompts (CEFR A2).`
      : `Scored ${earnedMarks}/${maxExamMarks} marks (${standardizedScore}%). Below the DULSCO Level 2 pass threshold (> 70%). Basic foundation review recommended.`;
    diagnostics.candidateRemarks = passedLevel2
      ? `Candidate passed the DULSCO English Level 2 (CEFR A2) evaluation with ${earnedMarks}/${maxExamMarks} marks (${standardizedScore}%). Capable of understanding simple everyday notices, times, signs, and routine workplace instructions.`
      : `Candidate scored ${earnedMarks}/${maxExamMarks} marks (${standardizedScore}%), classifying at Level 1. Additional foundational practice on everyday vocabulary, reading, and listening is recommended before Level 2 certification.`;
  }

  return {
    breakdown: {
      totalQuestions: questions.length,
      correctCount,
      totalMarks: maxExamMarks,
      earnedMarks: displayEarnedMarks,
      scorePercentage: standardizedScore,
      grammarScore,
      vocabularyScore,
      readingScore,
      listeningScore,
      grammarMarks,
      vocabularyMarks,
      readingMarks,
      listeningMarks,
      cefrLevel: diagnostics.cefrLevel,
      workplaceReadiness: diagnostics.workplaceReadiness,
      candidateRemarks: diagnostics.candidateRemarks,
      cefrDescriptor: diagnostics.cefrDescriptor,
      strengths: diagnostics.strengths,
      weaknesses: diagnostics.weaknesses,
      tierDistribution
    },
    recordedAnswers
  };
}

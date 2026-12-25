import { NextRequest, NextResponse } from 'next/server';
import { saveTestProgress } from '@/lib/candidate-service';
import {
  clampNonNegativeInt,
  parseJsonBody,
  sanitizeAnswersMap,
  sanitizeAudioDataUrl
} from '@/lib/request-validation';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const parsed = await parseJsonBody<Record<string, unknown>>(request);
    if (!parsed.ok) {
      return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
    }
    const { token, answers, flagged, currentIndex, timeLeft, tabSwitchCount, writingTopic, writingText, spokenAudio } = parsed.data;

    if (!token || typeof token !== 'string' || !token.trim()) {
      return NextResponse.json({ success: false, error: 'Token is required' }, { status: 400 });
    }

    const audioCheck = sanitizeAudioDataUrl(spokenAudio);
    if (!audioCheck.ok) {
      return NextResponse.json({ success: false, error: audioCheck.error }, { status: 400 });
    }

    const cleanFlagged: Record<string, boolean> = {};
    if (flagged && typeof flagged === 'object' && !Array.isArray(flagged)) {
      for (const [k, v] of Object.entries(flagged).slice(0, 100)) {
        if (k && k !== '__proto__' && k !== 'constructor' && k !== 'prototype' && typeof v === 'boolean') {
          cleanFlagged[k.slice(0, 64)] = v;
        }
      }
    }

    const result = await saveTestProgress({
      token: token.trim(),
      answers: sanitizeAnswersMap(answers),
      flagged: cleanFlagged,
      currentIndex: clampNonNegativeInt(currentIndex, 0, 500),
      timeLeft: typeof timeLeft === 'number' ? clampNonNegativeInt(timeLeft, 0, 86400) : undefined,
      tabSwitchCount: clampNonNegativeInt(tabSwitchCount, 0, 1000),
      writingTopic: typeof writingTopic === 'string' ? writingTopic.slice(0, 200) : undefined,
      writingText: typeof writingText === 'string' ? writingText.slice(0, 4000) : undefined,
      spokenAudio: audioCheck.value
    });

    if (!result) {
      return NextResponse.json({ success: false, error: 'Candidate not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      dbConnected: true,
      status: result.status
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Database connection error';
    return NextResponse.json({ success: false, dbConnected: false, error: message }, { status: 500 });
  }
}

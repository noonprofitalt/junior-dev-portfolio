import { NextRequest, NextResponse } from 'next/server';
import { submitCandidateAssessment } from '@/lib/candidate-service';

export const dynamic = 'force-dynamic';

import {
  clampNonNegativeInt,
  parseJsonBody,
  sanitizeAnswersMap,
  sanitizeAudioDataUrl
} from '@/lib/request-validation';

export async function POST(request: NextRequest) {
  try {
    const parsed = await parseJsonBody<Record<string, unknown>>(request);
    if (!parsed.ok) {
      return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
    }
    const { token, answers, timeSpentSeconds, tabSwitchCount, spokenAudio, spokenAudioData, writingResponse } = parsed.data;

    if (!token || typeof token !== 'string' || !token.trim()) {
      return NextResponse.json(
        { success: false, error: 'Token is required' },
        { status: 400 }
      );
    }

    // Accept both spokenAudio and spokenAudioData to prevent voice recording loss
    const rawAudio =
      typeof spokenAudio === 'string' && spokenAudio.trim()
        ? spokenAudio
        : typeof spokenAudioData === 'string' && spokenAudioData.trim()
        ? spokenAudioData
        : undefined;
    const audioCheck = sanitizeAudioDataUrl(rawAudio);
    if (!audioCheck.ok) {
      return NextResponse.json({ success: false, error: audioCheck.error }, { status: 400 });
    }
    const finalAudio = audioCheck.value;

    const writingObj =
      writingResponse && typeof writingResponse === 'object' && !Array.isArray(writingResponse)
        ? (writingResponse as Record<string, unknown>)
        : null;
    const rawWritingText = typeof writingObj?.text === 'string' ? writingObj.text.trim().slice(0, 4000) : '';
    const cleanWriting = rawWritingText
      ? {
          topic: String(writingObj?.topic || 'Optional Writing').slice(0, 200),
          text: rawWritingText,
          wordCount: clampNonNegativeInt(
            writingObj?.wordCount,
            rawWritingText.split(/\s+/).filter(Boolean).length,
            2000
          )
        }
      : undefined;

    const result = await submitCandidateAssessment({
      token: token.trim(),
      answers: sanitizeAnswersMap(answers),
      timeSpentSeconds: clampNonNegativeInt(timeSpentSeconds, 0, 86400),
      tabSwitchCount: clampNonNegativeInt(tabSwitchCount, 0, 1000),
      spokenAudio: finalAudio,
      writingResponse: cleanWriting
    });

    if (!result) {
      return NextResponse.json(
        { success: false, error: 'Candidate assessment not found or already completed.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Assessment completed and saved successfully.',
      candidate: result.candidate,
      breakdown: result.breakdown
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

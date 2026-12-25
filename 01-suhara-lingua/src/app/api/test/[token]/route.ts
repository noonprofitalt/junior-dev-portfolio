import { NextRequest, NextResponse } from 'next/server';
import { getCandidateByToken } from '@/lib/candidate-service';
import { isDulscoTrack, resolveDulscoBank, getDulscoWritingTopics } from '@/lib/questions-dulsco';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;
    const cleanToken = typeof token === 'string' ? token.trim() : '';
    if (!cleanToken) {
      return NextResponse.json(
        { success: false, error: 'Token is required.' },
        { status: 400 }
      );
    }
    const result = await getCandidateByToken(cleanToken);

    if (!result) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired assessment link.' },
        { status: 404 }
      );
    }

    const isDulsco = isDulscoTrack(result.candidate.testTrack);
    const dulscoBank = isDulsco ? resolveDulscoBank(result.candidate.testTrack, result.candidate.token) : undefined;
    const writingTopics = isDulsco ? getDulscoWritingTopics(result.candidate.testTrack, result.candidate.token) : undefined;

    // Security: Exclude correct answers and explanations from the client payload during test
    const sanitizedQuestions = result.questions.map((q, idx) => ({
      id: q.id,
      orderIndex: idx + 1,
      section: q.section,
      cefrTier: q.cefrTier,
      prompt: q.prompt,
      passage: q.passage,
      audioScript: q.audioScript, // Provided for speech synthesis client playback
      audioUrl: q.audioUrl,
      options: q.options,
      marks: q.marks || 4,
      caseStudyTitle: q.caseStudyTitle,
      visualId: q.visualId,
      visualCaption: q.visualCaption
    }));

    return NextResponse.json({
      success: true,
      assessmentMode: isDulsco ? 'DULSCO_L2' : 'STANDARD',
      dulscoBank,
      writingTopics,
      candidate: {
        id: result.candidate.id,
        fullName: result.candidate.fullName,
        targetRole: result.candidate.targetRole,
        branchName: result.candidate.branchName,
        testTrack: result.candidate.testTrack,
        status: result.candidate.status,
        token: result.candidate.token,
        attempt: result.candidate.attempt,
        draftProgress: result.candidate.draftProgress
      },
      durationMinutes: isDulsco ? 45 : 25,
      totalQuestions: sanitizedQuestions.length,
      questions: sanitizedQuestions
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

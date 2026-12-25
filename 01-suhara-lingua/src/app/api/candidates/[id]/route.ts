import { NextRequest, NextResponse } from 'next/server';
import { getCandidateById, updateCandidate, deleteCandidate } from '@/lib/candidate-service';
import { getSeededQuestions } from '@/lib/questions';
import { requireStaffAuth } from '@/lib/auth-server';
import { parseJsonBody } from '@/lib/request-validation';
import { CandidateStatus } from '@/types/assessment';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaffAuth(request);
  if ('response' in auth) return auth.response;

  try {
    const { id } = await params;
    const candidate = await getCandidateById(id);

    if (!candidate) {
      return NextResponse.json(
        { success: false, error: 'Candidate not found.' },
        { status: 404 }
      );
    }

    const questions = getSeededQuestions(candidate.testTrack, candidate.token);

    return NextResponse.json({
      success: true,
      candidate,
      questions,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaffAuth(request);
  if ('response' in auth) return auth.response;

  try {
    const { id } = await params;
    const parsed = await parseJsonBody<{
      status?: string;
      staffNotes?: string;
      fullName?: string;
      firstName?: string;
      lastName?: string;
      first_name?: string;
      last_name?: string;
      targetRole?: string;
      jobCategory?: string;
      job_category?: string;
      phone?: string;
      branchName?: string;
      branch_name?: string;
      admin_notes?: string;
      isPractice?: boolean;
    }>(request);
    if (!parsed.ok) {
      return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
    }
    const {
      status,
      staffNotes,
      fullName,
      firstName,
      lastName,
      first_name,
      last_name,
      targetRole,
      jobCategory,
      job_category,
      phone,
      branchName,
      branch_name,
      admin_notes,
      isPractice,
    } = parsed.data;

    const fName = firstName || first_name;
    const lName = lastName || last_name;
    const resolvedFullName =
      fullName ||
      (fName !== undefined || lName !== undefined
        ? `${fName || ''} ${lName || ''}`.trim()
        : undefined);

    const resolvedRole = targetRole || jobCategory || job_category;
    const resolvedBranch = branchName || branch_name;
    const resolvedNotes =
      typeof staffNotes === 'string'
        ? staffNotes
        : typeof admin_notes === 'string'
        ? admin_notes
        : undefined;

    const updated = await updateCandidate(id, {
      fullName: resolvedFullName,
      targetRole: resolvedRole,
      phone,
      branchName: resolvedBranch,
      status: status as CandidateStatus | undefined,
      staffNotes: resolvedNotes,
      isPractice: typeof isPractice === 'boolean' ? isPractice : undefined,
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'Candidate not found or update failed.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      candidate: updated,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaffAuth(request, { adminOnly: true });
  if ('response' in auth) return auth.response;

  try {
    const { id } = await params;
    const success = await deleteCandidate(id);

    if (!success) {
      return NextResponse.json(
        { success: false, error: 'Candidate not found or delete failed.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Candidate deleted successfully.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import {
  listCandidates,
  generateCandidateLink,
  bulkGenerateCandidateLinks,
  getBranches,
  bulkDeleteCandidates,
} from '@/lib/candidate-service';
import { requireStaffAuth } from '@/lib/auth-server';
import { parseJsonBody } from '@/lib/request-validation';
import { TestTrack } from '@/types/assessment';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = await requireStaffAuth(request);
  if ('response' in auth) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const branchName = searchParams.get('branch') || undefined;
    const status = searchParams.get('status') || undefined;
    const search = searchParams.get('search') || undefined;
    const testTrack = searchParams.get('track') || undefined;

    const candidates = await listCandidates({ branchName, status, search, testTrack });
    const branches = await getBranches();

    return NextResponse.json({
      success: true,
      candidates,
      branches,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireStaffAuth(request);
  if ('response' in auth) return auth.response;

  try {
    const parsed = await parseJsonBody<Record<string, unknown>>(request);
    if (!parsed.ok) {
      return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
    }
    const body = parsed.data;

    if (body.candidates && Array.isArray(body.candidates)) {
      const created = await bulkGenerateCandidateLinks(
        body.candidates as Parameters<typeof bulkGenerateCandidateLinks>[0]
      );
      return NextResponse.json({
        success: true,
        count: created.length,
        candidates: created,
      });
    }

    const { fullName, targetRole, branchName, phone, testTrack, isPractice } = body;

    if (!fullName || typeof fullName !== 'string' || !fullName.trim()) {
      return NextResponse.json(
        { success: false, error: 'Candidate full name is required' },
        { status: 400 }
      );
    }

    const candidate = await generateCandidateLink({
      fullName,
      targetRole: typeof targetRole === 'string' && targetRole.trim() ? targetRole : 'General Staff',
      branchName: typeof branchName === 'string' && branchName.trim() ? branchName : 'Kurunegala Head Office',
      phone: typeof phone === 'string' ? phone : '',
      testTrack: typeof testTrack === 'string' ? (testTrack as TestTrack) : 'GENERAL',
      isPractice: Boolean(isPractice),
    });

    return NextResponse.json({
      success: true,
      candidate,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireStaffAuth(request, { adminOnly: true });
  if ('response' in auth) return auth.response;

  try {
    const parsed = await parseJsonBody<{ ids?: unknown }>(request);
    if (!parsed.ok) {
      return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
    }
    const { ids } = parsed.data;

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { success: false, error: 'An array of candidate IDs is required.' },
        { status: 400 }
      );
    }

    const deletedCount = await bulkDeleteCandidates(ids);

    return NextResponse.json({
      success: true,
      deletedCount,
      message: `Successfully deleted ${deletedCount} candidate record(s).`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

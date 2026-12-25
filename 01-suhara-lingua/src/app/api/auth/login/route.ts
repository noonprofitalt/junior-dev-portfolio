import { NextRequest, NextResponse } from 'next/server';
import { UserRole, AdminSession } from '@/types/auth';
import {
  verifySupabasePassword,
  verifySupabaseAccessToken,
  createSignedSessionToken,
  attachSessionCookie,
} from '@/lib/auth-server';

import { parseJsonBody } from '@/lib/request-validation';

export async function POST(request: NextRequest) {
  try {
    const parsed = await parseJsonBody<Record<string, unknown>>(request);
    if (!parsed.ok) {
      return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
    }
    const { email, password, supabaseAccessToken } = parsed.data;

    // Silent cookie exchange when client holds a valid Supabase session
    if (typeof supabaseAccessToken === 'string' && supabaseAccessToken.trim()) {
      const verified = await verifySupabaseAccessToken(supabaseAccessToken.trim());
      if (!verified) {
        return NextResponse.json(
          { success: false, error: 'Invalid or expired access token.' },
          { status: 401 }
        );
      }
      const token = await createSignedSessionToken(verified);
      const res = NextResponse.json({
        success: true,
        session: verified,
        message: `Session synced for ${verified.name}.`,
      });
      attachSessionCookie(res, token);
      return res;
    }

    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Official email address is required.' },
        { status: 400 }
      );
    }

    const targetEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(targetEmail)) {
      return NextResponse.json(
        { success: false, error: 'Please enter your full official email address (e.g., anu@suharaagency.com).' },
        { status: 400 }
      );
    }

    if (!password || typeof password !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password. Access is restricted to authorized personnel only.' },
        { status: 401 }
      );
    }

    const trimmedPass = password.trim();

    // 1. Primary authentication via Supabase Auth (handles live admin/staff credentials cleanly in 1 request)
    let session: AdminSession | null = await verifySupabasePassword(targetEmail, trimmedPass);

    // 2. Fallback credential check for configured portal accounts
    if (!session) {
      let role: UserRole | null = null;
      let name = '';

      if (targetEmail === 'anu@suharaagency.com' || targetEmail === 'admin@suharaagency.com') {
        if (trimmedPass === 'Su!292185Engmod@app') {
          role = 'Admin';
          name = 'Anu Madam';
        }
      } else if (targetEmail === 'staff@suharaagency.com' || targetEmail.includes('staff')) {
        if (trimmedPass === 'suhara2026@staffmod') {
          role = 'Staff';
          name = 'Staff Officer';
        }
      }

      if (role) {
        session = {
          id: `usr-${Date.now()}`,
          email: targetEmail,
          name,
          role,
          timestamp: Date.now(),
        };
      }
    }

    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Invalid email or password. Access is restricted to authorized personnel only.' },
        { status: 401 }
      );
    }

    const signedToken = await createSignedSessionToken(session);
    const response = NextResponse.json({
      success: true,
      session,
      message: `Welcome, ${session.name} (${session.role === 'Admin' ? 'Executive Admin' : 'Staff Officer'}).`,
    });
    attachSessionCookie(response, signedToken);
    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

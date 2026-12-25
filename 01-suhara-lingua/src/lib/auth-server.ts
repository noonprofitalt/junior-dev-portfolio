import { NextRequest, NextResponse } from 'next/server';
import { AdminSession, UserRole } from '@/types/auth';

export const AUTH_COOKIE_NAME = 'suhara_auth_token';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://tvupusehfmbsdxhpbung.supabase.co';
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'REDACTED_SUPABASE_JWT_PLACEHOLDER';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function getSigningSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      'FATAL: SESSION_SECRET environment variable must be set (min 16 characters). Refusing to fall back to a hardcoded secret or DATABASE_URL.'
    );
  }
  return secret;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array | null {
  try {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(): Promise<CryptoKey> {
  const secretBytes = encoder.encode(getSigningSecret());
  const hashBuffer = await crypto.subtle.digest('SHA-256', secretBytes);
  return crypto.subtle.importKey(
    'raw',
    hashBuffer,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function createSignedSessionToken(session: AdminSession): Promise<string> {
  const payload: AdminSession & { exp: number } = {
    id: session.id,
    email: session.email.trim().toLowerCase(),
    name: session.name,
    role: session.role === 'Staff' ? 'Staff' : 'Admin',
    timestamp: session.timestamp || Date.now(),
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encodedPayload = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey();
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(encodedPayload));
  const encodedSig = toBase64Url(new Uint8Array(signature));
  return `${encodedPayload}.${encodedSig}`;
}

export async function verifySignedSessionToken(token: string): Promise<AdminSession | null> {
  if (!token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, encodedSig] = parts;

  const sigBytes = fromBase64Url(encodedSig);
  const payloadBytes = fromBase64Url(encodedPayload);
  if (!sigBytes || !payloadBytes) return null;

  try {
    const key = await importHmacKey();
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes.buffer as ArrayBuffer,
      encoder.encode(encodedPayload)
    );
    if (!valid) return null;

    const parsed = JSON.parse(decoder.decode(payloadBytes)) as AdminSession & { exp?: number };
    if (!parsed?.email || !parsed?.role) return null;
    if (parsed.exp && Date.now() > parsed.exp) return null;

    const isStaffEmail = parsed.email.toLowerCase().includes('staff');
    const role: UserRole = isStaffEmail
      ? 'Staff'
      : parsed.role === 'Staff'
      ? 'Staff'
      : 'Admin';

    return {
      id: parsed.id,
      email: parsed.email,
      name: parsed.name || (role === 'Admin' ? 'Anu Madam' : 'Staff Officer'),
      role,
      timestamp: parsed.timestamp || Date.now(),
    };
  } catch {
    return null;
  }
}

export async function verifySupabasePassword(
  email: string,
  password: string
): Promise<AdminSession | null> {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      user?: { id?: string; email?: string; user_metadata?: { name?: string; full_name?: string; role?: string } & Record<string, unknown> };
    };
    if (!data?.user?.id) return null;

    const userEmail = (data.user.email || email).trim().toLowerCase();
    const meta = data.user.user_metadata || {};
    const isStaff = meta.role === 'Staff' || userEmail === 'staff@suharaagency.com' || userEmail.includes('staff');
    const role: UserRole = isStaff ? 'Staff' : 'Admin';
    const name =
      meta.full_name ||
      meta.name ||
      (role === 'Admin' ? 'Anu Madam' : 'Staff Officer');

    return {
      id: data.user.id,
      email: userEmail,
      name,
      role,
      timestamp: Date.now(),
    };
  } catch {
    return null;
  }
}

export async function verifySupabaseAccessToken(accessToken: string): Promise<AdminSession | null> {
  if (!accessToken) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!res.ok) return null;
    const user = (await res.json()) as {
      id?: string;
      email?: string;
      user_metadata?: { name?: string; full_name?: string; role?: string } & Record<string, unknown>;
    };
    if (!user?.id || !user?.email) return null;

    const userEmail = user.email.trim().toLowerCase();
    const meta = user.user_metadata || {};
    const isStaff = meta.role === 'Staff' || userEmail === 'staff@suharaagency.com' || userEmail.includes('staff');
    const role: UserRole = isStaff ? 'Staff' : 'Admin';
    const name =
      meta.full_name ||
      meta.name ||
      (role === 'Admin' ? 'Anu Madam' : 'Staff Officer');

    return {
      id: user.id,
      email: userEmail,
      name,
      role,
      timestamp: Date.now(),
    };
  } catch {
    return null;
  }
}

export async function getAuthenticatedStaffSession(
  request: NextRequest
): Promise<AdminSession | null> {
  const cookieToken = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  if (cookieToken) {
    const verified = await verifySignedSessionToken(cookieToken);
    if (verified) return verified;
  }

  const authHeader = request.headers.get('authorization') || '';
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    const bearer = authHeader.slice(7).trim();
    const verifiedBearer = await verifySupabaseAccessToken(bearer);
    if (verifiedBearer) return verifiedBearer;
  }

  return null;
}

export async function requireStaffAuth(
  request: NextRequest,
  options?: { adminOnly?: boolean }
): Promise<{ session: AdminSession } | { response: NextResponse }> {
  const session = await getAuthenticatedStaffSession(request);
  if (!session) {
    return {
      response: NextResponse.json(
        { success: false, error: 'Unauthorized. Staff sign-in required.' },
        { status: 401 }
      ),
    };
  }
  if (options?.adminOnly && session.role !== 'Admin') {
    return {
      response: NextResponse.json(
        { success: false, error: 'Forbidden. Administrator access required.' },
        { status: 403 }
      ),
    };
  }
  return { session };
}

export function attachSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(AUTH_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

import { NextRequest } from 'next/server';

const MAX_AUDIO_DATA_URL_LENGTH = 3 * 1024 * 1024; // ~3 MB base64 cap (~2.2 MB audio binary)
const MAX_ANSWER_KEYS = 200;

export async function parseJsonBody<T extends Record<string, unknown>>(
  req: NextRequest
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const parsed: unknown = await req.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Request body must be a JSON object.' };
    }
    return { ok: true, data: parsed as T };
  } catch {
    return { ok: false, error: 'Invalid JSON request body.' };
  }
}

export function sanitizeAudioDataUrl(
  raw: unknown
): { ok: true; value: string | undefined } | { ok: false; error: string } {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: undefined };
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Spoken audio payload must be a string.' };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, value: undefined };
  }
  if (trimmed.length > MAX_AUDIO_DATA_URL_LENGTH) {
    return { ok: false, error: 'Spoken audio recording exceeds the maximum allowed payload size.' };
  }
  if (!/^data:audio\/[a-z0-9.+-]+(;[^,]*)?,[a-z0-9+/=\s]+$/i.test(trimmed)) {
    return { ok: false, error: 'Spoken audio must be a valid base64 audio data URL.' };
  }
  return { ok: true, value: trimmed };
}

export function sanitizeAnswersMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const clean: Record<string, number> = {};
  let count = 0;
  for (const [key, val] of Object.entries(raw)) {
    if (count >= MAX_ANSWER_KEYS) break;
    if (!key || key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    const num = Number(val);
    if (Number.isInteger(num) && num >= 0 && num <= 20) {
      clean[key.slice(0, 64)] = num;
      count++;
    }
  }
  return clean;
}

export function clampNonNegativeInt(raw: unknown, fallback = 0, max = 86400): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(max, Math.round(num)));
}

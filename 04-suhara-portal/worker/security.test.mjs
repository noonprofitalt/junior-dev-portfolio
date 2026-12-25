import test from 'node:test';
import assert from 'node:assert/strict';

// Pure security-boundary helpers mirroring worker/index.ts & db.ts
const ALLOWED_BUCKETS = new Set(['cvs', 'passports']);
const ALLOWED_EXTENSIONS = new Set(['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'webp']);
const TRANSIENT_ERROR_CODES = new Set(['ECONNRESET', 'ETIMEDOUT', 'ECONNREFUSED', '08006', '08001', '57P01']);

function isSafeKey(fullPath) {
  if (!fullPath || fullPath.includes('..') || fullPath.includes('\\') || fullPath.startsWith('/')) {
    return false;
  }
  const bucket = fullPath.split('/')[0];
  return ALLOWED_BUCKETS.has(bucket);
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function hasValidMagicBytes(bytes, ext) {
  if (bytes.length < 4) return false;
  if (ext === 'pdf') return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  if (ext === 'png') return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (ext === 'jpg' || ext === 'jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (ext === 'webp') return bytes.length >= 10 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45;
  if (ext === 'docx') return bytes[0] === 0x50 && bytes[1] === 0x4b;
  if (ext === 'doc') return bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0;
  return false;
}

function isTransientError(err) {
  return Boolean(err && typeof err === 'object' && TRANSIENT_ERROR_CODES.has(err.code));
}

function isReadOnlyQuery(text) {
  return /^\s*(SELECT|WITH|EXPLAIN|SHOW)\b/i.test(text);
}

test('isSafeKey allows valid bucket keys and blocks traversal or unknown buckets', () => {
  assert.equal(isSafeKey('cvs/1700000_resume.pdf'), true);
  assert.equal(isSafeKey('passports/1700000_bio.jpg'), true);
  assert.equal(isSafeKey('cvs/../secrets/key.json'), false);
  assert.equal(isSafeKey('cvs\\windows.pdf'), false);
  assert.equal(isSafeKey('/cvs/leading-slash.pdf'), false);
  assert.equal(isSafeKey('admin/private.pdf'), false);
  assert.equal(isSafeKey(''), false);
});

test('hasValidMagicBytes accepts real headers and rejects spoofed extensions', () => {
  assert.equal(hasValidMagicBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]), 'pdf'), true);
  assert.equal(hasValidMagicBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d]), 'png'), true);
  assert.equal(hasValidMagicBytes(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), 'jpg'), true);
  // Spoofed Windows PE executable ("MZ") renamed to .pdf
  assert.equal(hasValidMagicBytes(new Uint8Array([0x4d, 0x5a, 0x90, 0x00]), 'pdf'), false);
  assert.equal(ALLOWED_EXTENSIONS.has('exe'), false);
});

test('timingSafeEqual compares equal and mismatched secrets accurately', () => {
  assert.equal(timingSafeEqual('secret-token-123', 'secret-token-123'), true);
  assert.equal(timingSafeEqual('secret-token-123', 'secret-token-124'), false);
  assert.equal(timingSafeEqual('short', 'longer-secret'), false);
});

test('DB retry guard retries only read-only/idempotent queries on transient errors', () => {
  assert.equal(isReadOnlyQuery('SELECT * FROM candidates'), true);
  assert.equal(isReadOnlyQuery('  with cte as (select 1) select * from cte'), true);
  assert.equal(isReadOnlyQuery('INSERT INTO candidates VALUES (1)'), false);
  assert.equal(isReadOnlyQuery('UPDATE candidates SET status = $1'), false);
  assert.equal(isTransientError({ code: '57P01' }), true);
  assert.equal(isTransientError({ code: 'ECONNRESET' }), true);
  assert.equal(isTransientError({ code: '23505' }), false); // unique violation must not retry
});

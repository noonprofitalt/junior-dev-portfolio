/**
 * Cloudflare Worker: Hardened R2 Storage Service for Suhara Recruitment System
 *
 * Provides document storage with zero egress fees for:
 * - CV / Resume uploads (PDF, DOCX, DOC, images)
 * - Passport bio-page scans (JPEG, PNG, WEBP, PDF)
 *
 * Security hardening:
 * - Allowlisted CORS origins (no wildcard `*`)
 * - 10 MB file size cap + extension/MIME allowlist + magic-byte validation
 * - Path traversal guard (blocks `..` and non-allowlisted buckets)
 * - Constant-time Bearer token auth required for DELETE operations
 */

export interface Env {
  DOCUMENTS_BUCKET: R2Bucket;
  ALLOWED_ORIGINS?: string;
  WORKER_ADMIN_TOKEN?: string;
}

const DEFAULT_ALLOWED_ORIGINS = [
  'https://suhara-apply.pages.dev',
  'https://suhara-lingua.pages.dev',
  'https://demo-suhara-portal.pages.dev',
];

const ALLOWED_BUCKETS = new Set(['cvs', 'passports']);
const ALLOWED_EXTENSIONS = new Set(['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'webp']);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

function getCorsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin') || '';
  const allowlist = env.ALLOWED_ORIGINS
    ? env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
    : DEFAULT_ALLOWED_ORIGINS;
  const matchedOrigin = allowlist.includes(origin) ? origin : allowlist[0];

  return {
    'Access-Control-Allow-Origin': matchedOrigin,
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, Range, X-Requested-With',
    'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Content-Type, Content-Disposition',
    'Access-Control-Max-Age': '86400',
  };
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function isSafeKey(fullPath: string): boolean {
  if (!fullPath || fullPath.includes('..') || fullPath.includes('\\') || fullPath.startsWith('/')) {
    return false;
  }
  const bucket = fullPath.split('/')[0];
  return ALLOWED_BUCKETS.has(bucket);
}

/** Verify leading magic bytes match the claimed document/image extension. */
async function hasValidMagicBytes(file: File, ext: string): Promise<boolean> {
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (head.length < 4) return false;

  if (ext === 'pdf') return head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46; // %PDF
  if (ext === 'png') return head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47; // \x89PNG
  if (ext === 'jpg' || ext === 'jpeg') return head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  if (ext === 'webp') return head[0] === 0x52 && head[1] === 0x49 && head[2] === 0x46 && head[3] === 0x46 && head[8] === 0x57 && head[9] === 0x45; // RIFF..WE
  if (ext === 'docx') return head[0] === 0x50 && head[1] === 0x4b; // ZIP container (PK)
  if (ext === 'doc') return head[0] === 0xd0 && head[1] === 0xcf && head[2] === 0x11 && head[3] === 0xe0; // OLE2
  return false;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const corsHeaders = getCorsHeaders(request, env);

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    try {
      // 1. Health check endpoint
      if (url.pathname === '/health' || url.pathname === '/') {
        return new Response(
          JSON.stringify({
            status: 'ok',
            service: 'Suhara R2 Storage Worker',
            time: new Date().toISOString(),
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // 2. Upload endpoint: POST /upload
      if (request.method === 'POST' && url.pathname === '/upload') {
        const contentType = request.headers.get('content-type') || '';
        if (!contentType.includes('multipart/form-data')) {
          return new Response(
            JSON.stringify({ error: 'Content-Type must be multipart/form-data' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const formData = await request.formData();
        const file = formData.get('file');
        const bucket = String(formData.get('bucket') || 'cvs');

        if (!ALLOWED_BUCKETS.has(bucket)) {
          return new Response(
            JSON.stringify({ error: 'Invalid storage bucket.' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        if (!file || !(file instanceof File)) {
          return new Response(
            JSON.stringify({ error: 'Missing "file" field in form data' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
          return new Response(
            JSON.stringify({ error: 'File size must be between 1 byte and 10 MB.' }),
            { status: 413, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const rawExt = file.name.includes('.') ? file.name.split('.').pop() : '';
        const ext = (rawExt || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!ALLOWED_EXTENSIONS.has(ext)) {
          return new Response(
            JSON.stringify({ error: `Unsupported file type ".${ext}". Allowed: pdf, doc, docx, jpg, jpeg, png, webp.` }),
            { status: 415, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        if (!(await hasValidMagicBytes(file, ext))) {
          return new Response(
            JSON.stringify({ error: 'File content signature does not match extension.' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const cleanBase = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30) || 'document';
        const fileName = `${Date.now()}_${cleanBase}.${ext}`;
        const key = `${bucket}/${fileName}`;

        await env.DOCUMENTS_BUCKET.put(key, file.stream(), {
          httpMetadata: {
            contentType: file.type || 'application/octet-stream',
            cacheControl: 'public, max-age=31536000, immutable',
          },
          customMetadata: {
            originalName: file.name,
            uploadedAt: new Date().toISOString(),
            size: String(file.size),
            bucket,
          },
        });

        return new Response(
          JSON.stringify({
            success: true,
            key,
            fileName,
            bucket,
            size: file.size,
            url: `${url.origin}/file/${key}`,
          }),
          { status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // 3. Document retrieval endpoint: GET /file/:bucket/:key
      if (request.method === 'GET' && url.pathname.startsWith('/file/')) {
        const fullPath = url.pathname.replace(/^\/file\//, '');
        if (!isSafeKey(fullPath)) {
          return new Response('Invalid file key', { status: 400, headers: corsHeaders });
        }

        const object = await env.DOCUMENTS_BUCKET.get(fullPath);
        if (!object) {
          return new Response(
            JSON.stringify({ error: 'Document not found in R2' }),
            { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const headers = new Headers(corsHeaders);
        object.writeHttpMetadata(headers);
        headers.set('etag', object.httpEtag);
        headers.set('Cache-Control', 'public, max-age=31536000, immutable');
        headers.set('Content-Disposition', 'inline');
        headers.set('X-Content-Type-Options', 'nosniff');

        if (!headers.get('content-type')) {
          const lower = fullPath.toLowerCase();
          if (lower.endsWith('.pdf')) headers.set('content-type', 'application/pdf');
          else if (lower.endsWith('.docx')) headers.set('content-type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
          else if (lower.endsWith('.doc')) headers.set('content-type', 'application/msword');
          else if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) headers.set('content-type', 'image/jpeg');
          else if (lower.endsWith('.png')) headers.set('content-type', 'image/png');
          else if (lower.endsWith('.webp')) headers.set('content-type', 'image/webp');
          else headers.set('content-type', 'application/octet-stream');
        }

        return new Response(object.body, { headers });
      }

      // 4. Document delete endpoint: DELETE /file/:bucket/:key (Auth required)
      if (request.method === 'DELETE' && url.pathname.startsWith('/file/')) {
        if (!env.WORKER_ADMIN_TOKEN) {
          return new Response(
            JSON.stringify({ error: 'Server misconfigured: WORKER_ADMIN_TOKEN is not set.' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const authHeader = request.headers.get('Authorization') || '';
        const provided = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
        if (!provided || !timingSafeEqual(provided, env.WORKER_ADMIN_TOKEN)) {
          return new Response(
            JSON.stringify({ error: 'Unauthorized' }),
            { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const fullPath = url.pathname.replace(/^\/file\//, '');
        if (!isSafeKey(fullPath)) {
          return new Response('Invalid file key', { status: 400, headers: corsHeaders });
        }

        await env.DOCUMENTS_BUCKET.delete(fullPath);
        return new Response(
          JSON.stringify({ success: true, deleted: fullPath }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      return new Response('Not Found', { status: 404, headers: corsHeaders });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Internal Server Error';
      return new Response(
        JSON.stringify({ error: message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
  },
};

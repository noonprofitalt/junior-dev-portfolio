/**
 * Cloudflare Worker: R2 Storage Service for Suhara Recruitment System
 * 
 * Provides free document storage (10 GB) and zero egress fees for:
 * - CV / Resume uploads (PDF, DOCX, images)
 * - Passport bio-page scans (JPEG, PNG, PDF)
 */

export interface Env {
  DOCUMENTS_BUCKET: R2Bucket;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, Range, X-Requested-With',
  'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Content-Type, Content-Disposition',
  'Access-Control-Max-Age': '86400',
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: CORS_HEADERS,
      });
    }

    try {
      // 1. Health check endpoint
      if (url.pathname === '/health' || url.pathname === '/') {
        return new Response(
          JSON.stringify({
            status: 'ok',
            service: 'Suhara R2 Storage Worker',
            freeStorageAllowance: '10 GB',
            egressFees: '$0 (Unlimited)',
            time: new Date().toISOString(),
          }),
          {
            status: 200,
            headers: {
              ...CORS_HEADERS,
              'Content-Type': 'application/json',
            },
          }
        );
      }

      // 2. Upload endpoint: POST /upload
      if (request.method === 'POST' && url.pathname === '/upload') {
        const contentType = request.headers.get('content-type') || '';

        if (!contentType.includes('multipart/form-data')) {
          return new Response(
            JSON.stringify({ error: 'Content-Type must be multipart/form-data' }),
            { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }

        const formData = await request.formData();
        const file = formData.get('file');
        const bucket = (formData.get('bucket') as string) || 'cvs';
        const customFileName = (formData.get('fileName') as string) || '';

        if (!file || !(file instanceof File)) {
          return new Response(
            JSON.stringify({ error: 'Missing "file" field in form data' }),
            { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }

        // Generate sanitized unique storage key
        const rawExt = file.name.includes('.') ? file.name.split('.').pop() : 'bin';
        const ext = (rawExt || 'bin').replace(/[^a-zA-Z0-9]/g, '');
        const cleanBase = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30);
        const fileName = customFileName || `${Date.now()}_${cleanBase}.${ext}`;
        const key = `${bucket}/${fileName}`;

        // Stream file into Cloudflare R2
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

        const fileViewUrl = `${url.origin}/file/${key}`;

        return new Response(
          JSON.stringify({
            success: true,
            key,
            fileName,
            bucket,
            size: file.size,
            url: fileViewUrl,
          }),
          {
            status: 201,
            headers: {
              ...CORS_HEADERS,
              'Content-Type': 'application/json',
            },
          }
        );
      }

      // 3. Document retrieval endpoint: GET /file/:bucket/:key
      if (request.method === 'GET' && url.pathname.startsWith('/file/')) {
        const fullPath = url.pathname.replace(/^\/file\//, '');
        if (!fullPath) {
          return new Response('File key missing', { status: 400, headers: CORS_HEADERS });
        }

        const object = await env.DOCUMENTS_BUCKET.get(fullPath);
        if (!object) {
          return new Response(
            JSON.stringify({ error: 'Document not found in R2' }),
            { status: 404, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }

        const headers = new Headers(CORS_HEADERS);
        object.writeHttpMetadata(headers);
        headers.set('etag', object.httpEtag);
        headers.set('Cache-Control', 'public, max-age=31536000, immutable');
        headers.set('Content-Disposition', 'inline');

        // Infer Content-Type if not preserved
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

      // 4. Document delete endpoint: DELETE /file/:bucket/:key
      if (request.method === 'DELETE' && url.pathname.startsWith('/file/')) {
        const fullPath = url.pathname.replace(/^\/file\//, '');
        if (!fullPath) {
          return new Response('File key missing', { status: 400, headers: CORS_HEADERS });
        }

        await env.DOCUMENTS_BUCKET.delete(fullPath);
        return new Response(
          JSON.stringify({ success: true, deleted: fullPath }),
          { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
        );
      }

      return new Response('Not Found', { status: 404, headers: CORS_HEADERS });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Internal Server Error';
      return new Response(
        JSON.stringify({ error: message }),
        { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }
  },
};

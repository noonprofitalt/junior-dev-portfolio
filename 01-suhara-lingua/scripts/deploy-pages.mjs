import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const rootDir = process.cwd();
const assetsDir = path.join(rootDir, '.open-next', 'assets');
const deployDir = path.join(rootDir, '.open-next', 'pages-deploy');

console.log('🚀 Preparing Cloudflare Pages bundle for suhara-lingua.pages.dev...');

// 1. Recreate pages-deploy directory
if (fs.existsSync(deployDir)) {
  fs.rmSync(deployDir, { recursive: true, force: true });
}
fs.mkdirSync(deployDir, { recursive: true });

// 2. Copy all static assets
fs.cpSync(assetsDir, deployDir, { recursive: true });

// 3. Create _routes.json to let Cloudflare Pages serve static files directly from CDN
const routesConfig = {
  version: 1,
  include: ["/*"],
  exclude: [
    "/_next/static/*",
    "/audio/*",
    "/assessments/*",
    "/favicon.ico",
    "/logo.png",
    "/suhara-banner.png",
    "/suhara.jpg",
    "/*.svg"
  ]
};
fs.writeFileSync(path.join(deployDir, '_routes.json'), JSON.stringify(routesConfig, null, 2), 'utf-8');

// 3b. Prevent stale HTML caching across deployments so updated client chunks load immediately
const headersContent = `/
  Cache-Control: no-store, no-cache, must-revalidate
/index.html
  Cache-Control: no-store, no-cache, must-revalidate
/admin
  Cache-Control: no-store, no-cache, must-revalidate
/login
  Cache-Control: no-store, no-cache, must-revalidate
/t/*
  Cache-Control: no-store, no-cache, must-revalidate
/verify/*
  Cache-Control: no-store, no-cache, must-revalidate
/_next/static/*
  Cache-Control: public, max-age=31536000, immutable
/assessments/*
  Cache-Control: public, max-age=86400, must-revalidate
/audio/*
  Cache-Control: public, max-age=86400, must-revalidate
`;
fs.writeFileSync(path.join(deployDir, '_headers'), headersContent, 'utf-8');

// 4. Create _worker.js pointing to OpenNext worker entry with ASSETS fallback
const workerBridgeContent = `import openNextWorker from "../worker.js";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/audio/') || url.pathname.match(/\\.(png|jpg|jpeg|svg|ico|css|js|woff2?|mp3|wav|ogg)$/)) {
      if (env.ASSETS) {
        return env.ASSETS.fetch(request);
      }
    }
    return openNextWorker.fetch(request, env, ctx).then((response) => {
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('text/html') || url.searchParams.has('_rsc')) {
        const headers = new Headers(response.headers);
        headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
        return new Response(response.body, {
          status: response.status,
          statusText: response.statusText,
          headers,
        });
      }
      return response;
    });
  }
};
`;
fs.writeFileSync(path.join(deployDir, '_worker.js'), workerBridgeContent, 'utf-8');

console.log('📦 Static assets, _routes.json, and _worker.js configured.');

// 5. Run wrangler pages deploy
console.log('🌎 Deploying to https://suhara-lingua.pages.dev ...');
execSync(
  'npx wrangler pages deploy .open-next/pages-deploy --project-name suhara-lingua --branch main --commit-dirty=true',
  { stdio: 'inherit' }
);

console.log('✅ Successfully deployed to https://suhara-lingua.pages.dev');

import fs from 'fs';
import path from 'path';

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
if (fs.existsSync(assetsDir)) {
  fs.cpSync(assetsDir, deployDir, { recursive: true });
}

// 3. Create _routes.json to let Cloudflare Pages serve static files directly from CDN
const routesConfig = {
  version: 1,
  include: ["/*"],
  exclude: [
    "/_next/static/*",
    "/favicon.ico",
    "/logo.png",
    "/suhara-banner.png",
    "/suhara.jpg",
    "/*.svg"
  ]
};
fs.writeFileSync(path.join(deployDir, '_routes.json'), JSON.stringify(routesConfig, null, 2), 'utf-8');

// 4. Create _worker.js pointing to OpenNext worker entry with ASSETS fallback
const workerBridgeContent = `import openNextWorker from "../worker.js";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/_next/static/') || url.pathname.match(/\\.(png|jpg|jpeg|svg|ico|css|js|woff2?)$/)) {
      if (env.ASSETS) {
        return env.ASSETS.fetch(request);
      }
    }
    return openNextWorker.fetch(request, env, ctx);
  }
};
`;
fs.writeFileSync(path.join(deployDir, '_worker.js'), workerBridgeContent, 'utf-8');

console.log('✅ Successfully prepared .open-next/pages-deploy for Cloudflare Pages!');

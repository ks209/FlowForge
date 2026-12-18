const { readFile } = require('node:fs/promises');
const path = require('node:path');

const SCHEME = 'app';
const ORIGIN = `${SCHEME}://reqo`;

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

// Inline styles are needed by the dialog primitives and the code editor. The page has no network access of its own.
const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "worker-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  // The playground's preview, which runs the user's code in a sandbox of its own.
  "frame-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');

/** The playground's preview page. */
const PREVIEW_PAGE = 'preview.html';

// The preview runs code that the user typed, so it gets a sandbox: an origin of its own, with no access to the
// bridge, storage or the page around it. Only pictures may come from the network, as a preview of an API often shows them.
const PREVIEW_SECURITY_POLICY = [
  "default-src 'none'",
  `script-src 'self' ${ORIGIN} 'unsafe-eval'`,
  "style-src 'unsafe-inline'",
  "img-src data: https:",
  "base-uri 'none'",
  "form-action 'none'",
  'sandbox allow-scripts',
].join('; ');

/** Serves the built renderer from app://reqo, which gives it a real origin and CSP, unlike file://. */
function createRendererHandler(rootDir) {
  const root = path.resolve(rootDir);
  return async (request) => {
    const { pathname, host } = new URL(request.url);
    const relative = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).slice(1);
    const file = path.resolve(root, relative);
    if (host !== 'reqo' || !file.startsWith(root + path.sep)) {
      return new Response('Not found', { status: 404 });
    }
    try {
      const extension = path.extname(file);
      return new Response(await readFile(file), {
        headers: {
          'Content-Type': CONTENT_TYPES[extension] ?? 'application/octet-stream',
          'Content-Security-Policy': relative === PREVIEW_PAGE ? PREVIEW_SECURITY_POLICY : CONTENT_SECURITY_POLICY,
          'X-Content-Type-Options': 'nosniff',
          // The sandboxed preview has no origin, so it loads the app's scripts as another site would.
          ...(extension === '.js' && { 'Access-Control-Allow-Origin': '*' }),
        },
      });
    } catch {
      return new Response('Not found', { status: 404 });
    }
  };
}

module.exports = { SCHEME, ORIGIN, createRendererHandler };

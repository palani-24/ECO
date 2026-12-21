let cachedApp = null;

async function getApp() {
  if (!cachedApp) {
    const mod = await import('../../backend/server.js');
    cachedApp = mod.default;
  }
  return cachedApp;
}

export default async function handler(req, res) {
  try {
    const app = await getApp();
    return app(req, res);
  } catch (err) {
    console.error('[Vercel Serverless Boot Error]:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      success: false,
      message: 'API initialization failed',
      error: err?.message || 'Unknown server error'
    }));
  }
}

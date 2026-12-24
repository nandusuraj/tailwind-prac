const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const ADMIN_KEY = process.env.ANALYTICS_ADMIN_KEY;
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'analytics.json');

if (!ADMIN_KEY) {
  console.error('Missing ANALYTICS_ADMIN_KEY. Set it in your environment before starting the server.');
  process.exit(1);
}
fs.mkdirSync(DATA_DIR, { recursive: true });
let store = { events: [], sessions: {} };
try { if (fs.existsSync(DATA_FILE)) store = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
catch (error) { console.error('Could not read analytics store; starting empty:', error.message); }

app.use(express.json({ limit: '32kb' }));
// Never expose stored visitor analytics or server configuration as static files.
app.use((req, res, next) => {
  if (/^\/(data|server\.js|package\.json|\.env)(\/|$)/i.test(req.path)) return res.sendStatus(404);
  next();
});
app.use(express.static(__dirname));
let saveTimer;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const temp = `${DATA_FILE}.tmp`;
    fs.writeFile(temp, JSON.stringify(store, null, 2), err => {
      if (err) return console.error('Analytics save failed:', err.message);
      fs.rename(temp, DATA_FILE, e => e && console.error('Analytics rename failed:', e.message));
    });
  }, 250);
}
const adminAttempts = new Map();
function adminOnly(req, res, next) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const attempt = adminAttempts.get(ip) || { count: 0, until: 0 };
  if (attempt.until > Date.now()) return res.status(429).json({ error: 'Too many attempts. Try again later.' });
  const supplied = req.get('x-analytics-admin-key') || '';
  const a = Buffer.from(supplied); const b = Buffer.from(ADMIN_KEY);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    attempt.count += 1; if (attempt.count >= 8) { attempt.until = Date.now() + 60000; attempt.count = 0; }
    adminAttempts.set(ip, attempt); return res.status(401).json({ error: 'Unauthorized' });
  }
  adminAttempts.delete(ip);
  res.set('Cache-Control', 'no-store');
  next();
}
app.post('/api/analytics/events', (req, res) => {
  const { sessionId, eventType, timestamp, metadata = {}, details = {} } = req.body || {};
  if (typeof sessionId !== 'string' || sessionId.length < 8 || sessionId.length > 100 || typeof eventType !== 'string' || eventType.length > 60) {
    return res.status(400).json({ error: 'Invalid event payload' });
  }
  const now = new Date().toISOString();
  const safeEvent = {
    sessionId, eventType: eventType.slice(0, 60), timestamp: timestamp && !Number.isNaN(Date.parse(timestamp)) ? new Date(timestamp).toISOString() : now,
    metadata: {
      screen: metadata.screen || {}, viewport: metadata.viewport || {}, browser: metadata.browser || {},
      language: String(metadata.language || '').slice(0, 30), timezone: String(metadata.timezone || '').slice(0, 80),
      page: { url: String(metadata.page?.url || '').slice(0, 500), title: String(metadata.page?.title || '').slice(0, 200), referrer: String(metadata.page?.referrer || '').slice(0, 500) }
    },
    details: details && typeof details === 'object' ? details : {}
  };
  store.events.unshift(safeEvent);
  if (store.events.length > 20000) store.events.length = 20000;
  const previous = store.sessions[sessionId] || { sessionId, startedAt: safeEvent.timestamp };
  const browser = safeEvent.metadata.browser || {};
  const session = {
    ...previous,
    lastSeen: safeEvent.timestamp,
    browser: browser.browser || previous.browser || '',
    browserVersion: browser.version || previous.browserVersion || '',
    os: browser.os || previous.os || '',
    device: browser.device || previous.device || '',
    screen: safeEvent.metadata.screen?.width ? `${safeEvent.metadata.screen.width}×${safeEvent.metadata.screen.height}` : previous.screen || '',
    page: safeEvent.metadata.page?.url || previous.page || '',
    pageTitle: safeEvent.metadata.page?.title || previous.pageTitle || '',
    durationMs: Math.max(0, Date.parse(safeEvent.timestamp) - Date.parse(previous.startedAt || safeEvent.timestamp)),
    status: eventType === 'user_idle' ? 'idle' : (eventType === 'heartbeat' ? (details.status === 'active' ? 'active' : details.status === 'idle' ? 'idle' : 'background') : eventType === 'session_end' || eventType === 'page_exit' ? 'inactive' : 'active')
  };
  if (eventType === 'location_shared' && Number.isFinite(details.latitude) && Number.isFinite(details.longitude)) {
    session.location = `${Number(details.latitude).toFixed(2)}, ${Number(details.longitude).toFixed(2)} (approx.)`;
  }
  store.sessions[sessionId] = session;
  persist();
  res.status(202).json({ accepted: true });
});
app.get('/api/analytics/dashboard', adminOnly, (req, res) => {
  const now = Date.now();
  const sessions = Object.values(store.sessions).map(s => {
    const age = now - Date.parse(s.lastSeen || s.startedAt || now);
    const status = age > 120000 ? 'inactive' : age > 45000 || s.status === 'idle' ? 'idle' : s.status === 'background' ? 'idle' : 'active';
    return { ...s, status };
  }).sort((a, b) => Date.parse(b.lastSeen || 0) - Date.parse(a.lastSeen || 0));
  res.json({ sessions, events: store.events.slice(0, 300), generatedAt: new Date().toISOString() });
});
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.listen(PORT, () => console.log(`Daysync running at http://localhost:${PORT}`));

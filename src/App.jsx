const { useMemo, useState, useEffect } = React;

const initialTasks = [
  { id: 1, title: 'Learn React fundamentals', category: 'React', priority: 'High', description: 'Understand components and hooks.', completed: true },
  { id: 2, title: 'Practice JavaScript', category: 'JavaScript', priority: 'Medium', description: 'Revise arrays, objects and functions.', completed: false },
  { id: 3, title: 'Build a mini project', category: 'Project', priority: 'High', description: 'Apply what I have learned.', completed: false },
];

function StatCard({ icon, label, value, tone }) {
  const tones = {
    purple: 'bg-brand-50 text-brand-700',
    green: 'bg-mint text-emerald-700',
    amber: 'bg-amber text-amber-700',
    blue: 'bg-sky text-sky-700',
  };
  return (
    <div className="rounded-2xl border border-stone-100 bg-white p-5 shadow-card dark:border-slate-700 dark:bg-slate-800">
      <span className={`mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl text-lg ${tones[tone]}`}>{icon}</span>
      <p className="text-sm text-stone-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-ink dark:text-white">{value}</p>
    </div>
  );
}


const ANALYTICS_API = '/api/analytics';

function makeSessionId() {
  return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : `ds-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
function getBrowserInfo() {
  const ua = navigator.userAgent || '';
  let browser = 'Unknown browser';
  if (/Edg\//.test(ua)) browser = 'Microsoft Edge';
  else if (/OPR\//.test(ua)) browser = 'Opera';
  else if (/Chrome\//.test(ua)) browser = 'Google Chrome';
  else if (/Firefox\//.test(ua)) browser = 'Mozilla Firefox';
  else if (/Safari\//.test(ua)) browser = 'Safari';
  let os = 'Unknown OS';
  if (/Windows NT/.test(ua)) os = 'Windows';
  else if (/Mac OS X/.test(ua)) os = 'macOS';
  else if (/Android/.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iPod/.test(ua)) os = 'iOS';
  else if (/Linux/.test(ua)) os = 'Linux';
  const version = (ua.match(/(?:Edg|OPR|Chrome|Firefox|Version)\/([\d.]+)/) || [])[1] || 'Unknown';
  return { browser, version, os, device: /Mobi|Android/i.test(ua) ? 'Mobile' : 'Desktop', userAgent: ua };
}
function AnalyticsTracker() {
  const [consent, setConsent] = useState(() => localStorage.getItem('daysync_analytics_consent') === 'yes');
  const [dismissed, setDismissed] = useState(() => localStorage.getItem('daysync_analytics_consent') === 'no');
  const [locationEnabled, setLocationEnabled] = useState(() => localStorage.getItem('daysync_location_consent') === 'yes');
  const [locationMessage, setLocationMessage] = useState('');
  useEffect(() => {
    if (!consent) return;
    const sessionKey = 'daysync_analytics_session';
    let sessionId = sessionStorage.getItem(sessionKey);
    if (!sessionId) { sessionId = makeSessionId(); sessionStorage.setItem(sessionKey, sessionId); }
    const startedAt = Date.now();
    let pageStartedAt = Date.now();
    let lastInteraction = Date.now();
    let idle = false;
    let scrollQueued = false;
    const metadata = () => ({
      screen: { width: screen.width, height: screen.height, availWidth: screen.availWidth, availHeight: screen.availHeight, pixelRatio: window.devicePixelRatio || 1 },
      viewport: { width: window.innerWidth, height: window.innerHeight },
      browser: getBrowserInfo(), language: navigator.language || '', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
      page: { url: location.href, title: document.title, referrer: document.referrer || '' }
    });
    const send = (eventType, details = {}) => {
      const body = JSON.stringify({ sessionId, eventType, timestamp: new Date().toISOString(), metadata: metadata(), details });
      fetch(`${ANALYTICS_API}/events`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
    };
    const interact = () => { lastInteraction = Date.now(); if (idle) { idle = false; send('user_active'); } };
    const onClick = (event) => {
      interact();
      const el = event.target.closest('button,a,input,select,textarea,[role="button"]') || event.target;
      send('click', { tag: el.tagName, label: (el.getAttribute('aria-label') || el.innerText || el.getAttribute('placeholder') || '').trim().slice(0,120), id: el.id || '', href: el.href || '' });
    };
    const onScroll = () => { interact(); if (!scrollQueued) { scrollQueued = true; setTimeout(() => { send('scroll', { percent: Math.round((window.scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)) * 100) }); scrollQueued = false; }, 700); } };
    const onVisibility = () => { send(document.hidden ? 'page_hidden' : 'page_visible'); };
    const onPageHide = () => send('page_exit', { durationMs: Date.now() - pageStartedAt, sessionDurationMs: Date.now() - startedAt });
    const onPageShow = () => { pageStartedAt = Date.now(); send('page_view'); };
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', interact, true);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    send('session_start'); send('page_view');
    const heartbeat = setInterval(() => {
      const now = Date.now();
      if (!document.hidden && now - lastInteraction > 60000 && !idle) { idle = true; send('user_idle'); }
      send('heartbeat', { status: document.hidden ? 'background' : (idle ? 'idle' : 'active') });
    }, 15000);
    return () => {
      clearInterval(heartbeat); document.removeEventListener('click', onClick, true); document.removeEventListener('keydown', interact, true);
      window.removeEventListener('scroll', onScroll); document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [consent]);
  async function enableLocation() {
    if (!navigator.geolocation) { setLocationMessage('Geolocation is not supported by this browser.'); return; }
    navigator.geolocation.getCurrentPosition(async pos => {
      localStorage.setItem('daysync_location_consent', 'yes'); setLocationEnabled(true);
      // Coordinates are rounded before transmission to reduce precision.
      const coords = { latitude: Number(pos.coords.latitude.toFixed(2)), longitude: Number(pos.coords.longitude.toFixed(2)), accuracy: 'Approximate (rounded)' };
      const sessionId = sessionStorage.getItem('daysync_analytics_session');
      try { await fetch(`${ANALYTICS_API}/events`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId, eventType: 'location_shared', timestamp: new Date().toISOString(), metadata: { page: { url: location.href, title: document.title } }, details: coords }) }); setLocationMessage('Approximate location shared.'); }
      catch { setLocationMessage('Could not send location to the analytics server.'); }
    }, err => setLocationMessage(err.message || 'Location permission was not granted.'), { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  }
  if (!consent && !dismissed) return <div className="fixed bottom-4 left-4 right-4 z-[70] mx-auto max-w-3xl rounded-2xl border border-stone-200 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-800"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-bold text-sm">Help improve Daysync</p><p className="mt-1 text-xs text-stone-500 dark:text-slate-300">Optional analytics records page views, clicks, device/browser details and activity. Location is separate and off by default.</p></div><div className="flex shrink-0 gap-2"><button onClick={() => { localStorage.setItem('daysync_analytics_consent','no'); setConsent(false); setDismissed(true); }} className="rounded-lg border px-3 py-2 text-xs">Decline</button><button onClick={() => { localStorage.setItem('daysync_analytics_consent','yes'); setConsent(true); }} className="rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white">Allow analytics</button></div></div></div>;
  if (!consent && dismissed) return <div className="fixed bottom-4 left-4 z-[60] rounded-xl border border-stone-200 bg-white p-3 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-800"><span className="mr-3">Analytics disabled</span><button onClick={() => { localStorage.setItem('daysync_analytics_consent','yes'); setConsent(true); setDismissed(false); }} className="font-semibold text-brand-700 underline dark:text-brand-200">Enable</button></div>;
  return <div className="fixed bottom-4 left-4 z-[60] max-w-xs rounded-xl border border-stone-200 bg-white/95 p-3 text-xs shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-800/95"><div className="flex items-center justify-between gap-3"><span className="font-semibold">Analytics enabled</span><button onClick={() => { localStorage.setItem('daysync_analytics_consent','no'); setConsent(false); setDismissed(true); }} className="text-stone-500 underline">Opt out</button></div><button onClick={enableLocation} disabled={locationEnabled} className="mt-2 rounded-lg bg-brand-50 px-2 py-1.5 font-medium text-brand-700 disabled:opacity-50 dark:bg-brand-800/40 dark:text-brand-200">{locationEnabled ? 'Location shared' : 'Share approximate location (optional)'}</button>{locationMessage && <p className="mt-1 text-stone-500">{locationMessage}</p>}</div>;
}

function AnalyticsDashboard({ onClose }) {
  const [key, setKey] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  async function load() {
    setLoading(true); setError('');
    try {
      const response = await fetch(`${ANALYTICS_API}/dashboard`, { headers: { 'x-analytics-admin-key': key } });
      if (!response.ok) throw new Error(response.status === 401 ? 'Invalid admin key.' : 'Analytics server unavailable. Start the backend and try again.');
      setData(await response.json());
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  }
  useEffect(() => { if (!data || !key) return; const timer = setInterval(load, 10000); return () => clearInterval(timer); }, [!!data, key]);
  const sessions = data?.sessions || [];
  const events = data?.events || [];
  const active = sessions.filter(s => s.status === 'active').length;
  const idle = sessions.filter(s => s.status === 'idle').length;
  const fmt = value => value ? new Date(value).toLocaleString() : '—';
  return <div className="fixed inset-0 z-[65] overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"><div className="mx-auto min-h-[90vh] max-w-6xl rounded-2xl bg-canvas p-4 text-ink shadow-2xl dark:bg-slate-900 dark:text-white sm:p-7"><div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-bold tracking-[.2em] text-brand-600">DAYSYNC / INSIGHTS</p><h2 className="mt-1 text-2xl font-extrabold">Visitor Analytics</h2><p className="text-xs text-stone-500 dark:text-slate-400">Live session and event overview · refreshes every 10 seconds</p></div><button onClick={onClose} className="rounded-lg border px-3 py-2 text-sm">Close ✕</button></div>
    <div className="mt-5 flex flex-col gap-2 sm:flex-row"><input value={key} onChange={e => setKey(e.target.value)} type="password" placeholder="Analytics admin key" className="min-w-0 flex-1 rounded-xl border bg-white px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800"/><button onClick={load} disabled={loading || !key} className="rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{loading ? 'Loading…' : 'Load analytics'}</button></div>
    {error && <p className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {data && <><div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4"><StatCard icon="●" label="Active now" value={active} tone="green"/><StatCard icon="◷" label="Idle" value={idle} tone="amber"/><StatCard icon="◉" label="Sessions recorded" value={sessions.length} tone="purple"/><StatCard icon="↗" label="Events recorded" value={events.length} tone="blue"/></div>
      <section className="mt-5 rounded-xl border border-stone-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800"><h3 className="font-bold">Visitor sessions</h3><div className="mt-3 overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="text-stone-500"><tr><th className="p-2">Status</th><th className="p-2">Session</th><th className="p-2">Browser / OS</th><th className="p-2">Screen</th><th className="p-2">Location</th><th className="p-2">Last seen</th><th className="p-2">Duration</th></tr></thead><tbody>{sessions.map(s => <tr key={s.sessionId} className="border-t border-stone-100 dark:border-slate-700"><td className="p-2"><span className={s.status==='active'?'text-emerald-600':s.status==='idle'?'text-amber-600':'text-stone-400'}>● {s.status}</span></td><td className="p-2 font-mono">{s.sessionId.slice(0,12)}…</td><td className="p-2">{s.browser || '—'} {s.browserVersion || ''} / {s.os || '—'}</td><td className="p-2">{s.screen || '—'}</td><td className="p-2">{s.location || 'Not shared'}</td><td className="p-2">{fmt(s.lastSeen)}</td><td className="p-2">{Math.max(0,Math.round((s.durationMs||0)/60000))} min</td></tr>)}</tbody></table>{sessions.length===0 && <p className="p-4 text-sm text-stone-400">No visitor sessions yet. Open the site in another browser after enabling analytics.</p>}</div></section>
      <section className="mt-5 rounded-xl border border-stone-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800"><h3 className="font-bold">Recent events</h3><div className="mt-3 max-h-72 overflow-auto">{events.slice(0,100).map((e,i)=><div key={`${e.timestamp}-${i}`} className="flex flex-wrap justify-between gap-2 border-t border-stone-100 py-2 text-xs dark:border-slate-700"><span className="font-semibold">{e.eventType}</span><span className="text-stone-500">{e.metadata?.page?.title || e.metadata?.page?.url || 'Page unavailable'}</span><span className="text-stone-400">{fmt(e.timestamp)}</span></div>)}</div></section>
    </>}
    <p className="mt-5 text-[11px] text-stone-400">Location is collected only after a visitor explicitly shares it. Active status is inferred from recent heartbeats and interaction; it is not proof that a person is looking at the screen.</p>
  </div></div>;
}

function App() {
  const [tasks, setTasks] = useState(initialTasks);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [darkMode, setDarkMode] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'React', priority: 'Medium', description: '' });

  const completed = tasks.filter(task => task.completed).length;
  const pending = tasks.length - completed;
  const progress = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
  const visibleTasks = useMemo(() => tasks.filter(task => {
    const matchesSearch = `${task.title} ${task.description}`.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'All' || (filter === 'Completed' ? task.completed : !task.completed);
    return matchesSearch && matchesFilter;
  }), [tasks, search, filter]);

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ title: '', category: 'React', priority: 'Medium', description: '' });
  }
  function saveTask(event) {
    event.preventDefault();
    if (!form.title.trim()) return;
    if (editingId) setTasks(current => current.map(task => task.id === editingId ? { ...task, ...form } : task));
    else setTasks(current => [...current, { ...form, id: Date.now(), completed: false }]);
    closeForm();
  }
  function editTask(task) {
    setEditingId(task.id);
    setForm({ title: task.title, category: task.category, priority: task.priority, description: task.description });
    setShowForm(true);
  }
  function toggleTask(id) {
    setTasks(current => current.map(task => task.id === id ? { ...task, completed: !task.completed } : task));
  }

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-canvas text-ink transition-colors dark:bg-slate-950 dark:text-white md:flex">
        <aside className="flex w-full flex-col border-b border-stone-200 bg-white px-5 py-5 dark:border-slate-800 dark:bg-slate-900 md:fixed md:inset-y-0 md:w-56 md:border-b-0 md:border-r">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-xl text-white shadow-md">✳</span>
            <div><p className="text-xl font-extrabold tracking-tight">daysync.</p><p className="text-[9px] font-bold tracking-[.2em] text-stone-400">PERSONAL WORKSPACE</p></div>
          </div>
          <p className="mb-3 mt-8 text-[10px] font-bold tracking-[.2em] text-stone-400">WORKSPACE</p>
          <nav className="grid grid-cols-2 gap-2 md:grid-cols-1">
            <a className="rounded-xl bg-brand-50 px-3 py-3 text-sm font-semibold text-brand-700 dark:bg-brand-800/40 dark:text-brand-200">✦ &nbsp; Overview</a>
            <a href="#task-manager" className="rounded-xl px-3 py-3 text-sm text-stone-500 transition hover:bg-brand-50 hover:text-brand-700 dark:text-slate-300 dark:hover:bg-slate-800">▦ &nbsp; My Tasks</a>
            <a className="rounded-xl px-3 py-3 text-sm text-stone-500 transition hover:bg-brand-50 hover:text-brand-700 dark:text-slate-300 dark:hover:bg-slate-800">◉ &nbsp; My Profile</a>
            <button onClick={() => setShowAnalytics(true)} className="rounded-xl px-3 py-3 text-left text-sm text-stone-500 transition hover:bg-brand-50 hover:text-brand-700 dark:text-slate-300 dark:hover:bg-slate-800">▥ &nbsp; Analytics</button>
            <a className="rounded-xl px-3 py-3 text-sm text-stone-500 transition hover:bg-brand-50 hover:text-brand-700 dark:text-slate-300 dark:hover:bg-slate-800">▤ &nbsp; React Counter</a>
          </nav>
          <div className="mt-6 rounded-xl bg-brand-50 p-4 text-brand-800 dark:bg-brand-800/30 dark:text-brand-100 md:mt-auto">
            <p className="text-[10px] font-bold tracking-widest">✦ DAILY REMINDER</p>
            <p className="mt-2 text-xs leading-relaxed">Small steps create big changes.</p>
          </div>
          <button onClick={() => setDarkMode(value => !value)} className="mt-3 rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-medium text-stone-600 transition hover:bg-stone-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">{darkMode ? '☀ Light Mode' : '☾ Dark Mode'}</button>
          <div className="mt-4 hidden items-center gap-3 border-t border-stone-100 pt-4 dark:border-slate-800 md:flex">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-100 font-bold text-brand-700">M</span>
            <div><p className="text-xs font-bold">nandu Manoj</p><p className="text-[10px] text-stone-400">Web Developer Intern</p></div>
          </div>
        </aside>

        <main className="mx-auto w-full max-w-7xl px-4 pb-12 sm:px-7 md:ml-56 md:px-8">
          <header className="flex items-center justify-between border-b border-stone-200 py-4 text-xs text-stone-500 dark:border-slate-800 dark:text-slate-400">
            <span>Workspace / Overview</span><span className="font-medium text-emerald-600">● Saved locally</span>
          </header>
          <section className="flex flex-wrap items-center justify-between gap-4 py-7">
            <div><p className="mb-2 text-[10px] font-bold tracking-[.22em] text-brand-600">YOUR PERSONAL SPACE</p><h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Hello, nandu!</h1><p className="mt-1 text-sm text-stone-500 dark:text-slate-400">Stay organized. Stay in sync.</p></div>
            <button onClick={() => setShowForm(true)} className="rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-200">＋ New Task</button>
          </section>

          <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-800 via-brand-600 to-brand-500 p-6 text-white shadow-lg sm:p-8">
            <span className="pointer-events-none absolute -right-2 -top-8 text-[130px] font-thin text-white/10">✳</span>
            <p className="text-[10px] font-bold tracking-[.22em] text-white/70">YOUR PRODUCTIVITY JOURNEY</p>
            <h2 className="mt-3 text-2xl font-bold">Good things take practice.</h2>
            <p className="mt-2 max-w-xl text-sm text-white/80">You have completed {completed} out of {tasks.length} tasks. Keep moving forward!</p>
            <button onClick={() => document.getElementById('task-manager').scrollIntoView({ behavior: 'smooth' })} className="mt-5 rounded-lg bg-white px-4 py-2.5 text-xs font-bold text-brand-800 shadow transition hover:bg-brand-50">Explore my tasks →</button>
          </section>

          <section className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard icon="▦" label="Total Tasks" value={tasks.length} tone="purple" />
            <StatCard icon="✓" label="Completed" value={completed} tone="green" />
            <StatCard icon="◷" label="Pending" value={pending} tone="amber" />
            <StatCard icon="↗" label="Progress" value={`${progress}%`} tone="blue" />
          </section>

          <section className="mt-5 rounded-2xl border border-stone-100 bg-white p-5 shadow-card dark:border-slate-700 dark:bg-slate-800">
            <div className="mb-4 flex items-center justify-between gap-4"><div><h3 className="font-bold">Your Progress</h3><p className="mt-1 text-xs text-stone-500 dark:text-slate-400">Track your daily accomplishments.</p></div><strong className="text-2xl text-brand-700 dark:text-brand-200">{progress}%</strong></div>
            <div className="h-2.5 overflow-hidden rounded-full bg-brand-100 dark:bg-slate-700"><div className="h-full rounded-full bg-brand-600 transition-all duration-500" style={{ width: `${progress}%` }} /></div>
            <div className="mt-2 flex justify-between text-[10px] text-stone-400"><span>{completed} completed</span><span>{pending} remaining</span></div>
          </section>

          <section id="task-manager" className="mt-5 rounded-2xl border border-stone-100 bg-white p-5 shadow-card dark:border-slate-700 dark:bg-slate-800 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-bold">Task Manager</h3><p className="mt-1 text-xs text-stone-500 dark:text-slate-400">Organize and update your learning tasks.</p></div><button onClick={() => setShowForm(true)} className="rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-700">＋ Add Task</button></div>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row"><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search tasks..." className="min-w-0 flex-1 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm outline-none transition placeholder:text-stone-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:focus:ring-brand-800"/><select value={filter} onChange={event => setFilter(event.target.value)} className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm outline-none focus:border-brand-500 dark:border-slate-600 dark:bg-slate-900"><option>All</option><option>Pending</option><option>Completed</option></select></div>
            <div className="mt-3 divide-y divide-stone-100 dark:divide-slate-700">
              {visibleTasks.map(task => <article key={task.id} className="flex flex-wrap items-center gap-3 py-4">
                <input aria-label="Mark task complete" type="checkbox" checked={task.completed} onChange={() => toggleTask(task.id)} className="h-4 w-4 accent-brand-600" />
                <div className="min-w-0 flex-1"><p className={`text-sm font-semibold ${task.completed ? 'text-stone-400 line-through' : 'text-ink dark:text-white'}`}>{task.title}</p><p className="mt-1 text-xs text-stone-500 dark:text-slate-400">{task.description}</p><p className="mt-1 text-[10px] text-stone-400">{task.category}</p></div>
                <span className={`rounded-md px-2 py-1 text-[10px] font-bold ${task.priority === 'High' ? 'bg-rose-50 text-rose-600' : task.priority === 'Medium' ? 'bg-amber text-amber-700' : 'bg-stone-100 text-stone-600'}`}>{task.priority}</span>
                <span className={`rounded-md px-2 py-1 text-[10px] font-bold ${task.completed ? 'bg-mint text-emerald-700' : 'bg-amber text-amber-700'}`}>{task.completed ? 'Completed' : 'Pending'}</span>
                <button onClick={() => editTask(task)} aria-label="Edit task" className="rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-700 transition hover:bg-brand-100 dark:bg-brand-800/40 dark:text-brand-200">✎</button>
                <button onClick={() => setTasks(current => current.filter(item => item.id !== task.id))} aria-label="Delete task" className="rounded-lg bg-stone-100 px-3 py-2 text-xs text-stone-500 transition hover:bg-rose-100 hover:text-rose-600 dark:bg-slate-700">×</button>
              </article>)}
              {visibleTasks.length === 0 && <p className="py-8 text-center text-sm text-stone-400">No tasks found. Add a task to get started.</p>}
            </div>
          </section>
        </main>

        <AnalyticsTracker />
        {showAnalytics && <AnalyticsDashboard onClose={() => setShowAnalytics(false)} />}

        {showForm && <div onClick={closeForm} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
          <form onSubmit={saveTask} onClick={event => event.stopPropagation()} className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-modal dark:bg-slate-800 sm:p-7">
            <button type="button" onClick={closeForm} aria-label="Close dialog" className="absolute right-5 top-5 rounded-lg bg-brand-50 px-2.5 py-1 text-lg text-brand-700 hover:bg-brand-100 dark:bg-slate-700 dark:text-white">×</button>
            <p className="text-[10px] font-bold tracking-[.2em] text-brand-600">YOUR WORKSPACE</p><h2 className="mb-5 mt-2 text-xl font-bold dark:text-white">{editingId ? 'Edit Task' : 'Create a Task'}</h2>
            <label className="mb-4 block text-xs font-semibold text-stone-600 dark:text-slate-300">Task Name<input required value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} placeholder="Enter task name" className="mt-2 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-sm font-normal outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-slate-600 dark:bg-slate-900 dark:text-white" /></label>
            <div className="mb-4 grid grid-cols-2 gap-3"><label className="text-xs font-semibold text-stone-600 dark:text-slate-300">Category<select value={form.category} onChange={event => setForm({ ...form, category: event.target.value })} className="mt-2 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-sm font-normal outline-none focus:border-brand-500 dark:border-slate-600 dark:bg-slate-900"><option>React</option><option>JavaScript</option><option>Project</option><option>Personal</option></select></label><label className="text-xs font-semibold text-stone-600 dark:text-slate-300">Priority<select value={form.priority} onChange={event => setForm({ ...form, priority: event.target.value })} className="mt-2 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-sm font-normal outline-none focus:border-brand-500 dark:border-slate-600 dark:bg-slate-900"><option>Low</option><option>Medium</option><option>High</option></select></label></div>
            <label className="block text-xs font-semibold text-stone-600 dark:text-slate-300">Description<textarea rows="4" value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} placeholder="Describe your task" className="mt-2 w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-sm font-normal outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-slate-600 dark:bg-slate-900 dark:text-white" /></label>
            <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={closeForm} className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-50 dark:border-slate-600 dark:text-slate-200">Cancel</button><button className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-brand-700">＋ {editingId ? 'Save Changes' : 'Create Task'}</button></div>
          </form>
        </div>}
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);

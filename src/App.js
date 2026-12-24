(() => {
  const { useMemo, useState, useEffect } = React;
  const initialTasks = [
    { id: 1, title: "Learn React fundamentals", category: "React", priority: "High", description: "Understand components and hooks.", completed: true },
    { id: 2, title: "Practice JavaScript", category: "JavaScript", priority: "Medium", description: "Revise arrays, objects and functions.", completed: false },
    { id: 3, title: "Build a mini project", category: "Project", priority: "High", description: "Apply what I have learned.", completed: false }
  ];
  function StatCard({ icon, label, value, tone }) {
    const tones = {
      purple: "bg-brand-50 text-brand-700",
      green: "bg-mint text-emerald-700",
      amber: "bg-amber text-amber-700",
      blue: "bg-sky text-sky-700"
    };
    return /* @__PURE__ */ React.createElement("div", { className: "rounded-2xl border border-stone-100 bg-white p-5 shadow-card dark:border-slate-700 dark:bg-slate-800" }, /* @__PURE__ */ React.createElement("span", { className: `mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl text-lg ${tones[tone]}` }, icon), /* @__PURE__ */ React.createElement("p", { className: "text-sm text-stone-500 dark:text-slate-400" }, label), /* @__PURE__ */ React.createElement("p", { className: "mt-1 text-2xl font-bold tracking-tight text-ink dark:text-white" }, value));
  }
  const ANALYTICS_API = "/api/analytics";
  function makeSessionId() {
    return window.crypto && crypto.randomUUID ? crypto.randomUUID() : `ds-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
  function getBrowserInfo() {
    const ua = navigator.userAgent || "";
    let browser = "Unknown browser";
    if (/Edg\//.test(ua)) browser = "Microsoft Edge";
    else if (/OPR\//.test(ua)) browser = "Opera";
    else if (/Chrome\//.test(ua)) browser = "Google Chrome";
    else if (/Firefox\//.test(ua)) browser = "Mozilla Firefox";
    else if (/Safari\//.test(ua)) browser = "Safari";
    let os = "Unknown OS";
    if (/Windows NT/.test(ua)) os = "Windows";
    else if (/Mac OS X/.test(ua)) os = "macOS";
    else if (/Android/.test(ua)) os = "Android";
    else if (/iPhone|iPad|iPod/.test(ua)) os = "iOS";
    else if (/Linux/.test(ua)) os = "Linux";
    const version = (ua.match(/(?:Edg|OPR|Chrome|Firefox|Version)\/([\d.]+)/) || [])[1] || "Unknown";
    return { browser, version, os, device: /Mobi|Android/i.test(ua) ? "Mobile" : "Desktop", userAgent: ua };
  }
  function AnalyticsTracker() {
    const [consent, setConsent] = useState(() => localStorage.getItem("daysync_analytics_consent") === "yes");
    const [dismissed, setDismissed] = useState(() => localStorage.getItem("daysync_analytics_consent") === "no");
    const [locationEnabled, setLocationEnabled] = useState(() => localStorage.getItem("daysync_location_consent") === "yes");
    const [locationMessage, setLocationMessage] = useState("");
    useEffect(() => {
      if (!consent) return;
      const sessionKey = "daysync_analytics_session";
      let sessionId = sessionStorage.getItem(sessionKey);
      if (!sessionId) {
        sessionId = makeSessionId();
        sessionStorage.setItem(sessionKey, sessionId);
      }
      const startedAt = Date.now();
      let pageStartedAt = Date.now();
      let lastInteraction = Date.now();
      let idle = false;
      let scrollQueued = false;
      const metadata = () => ({
        screen: { width: screen.width, height: screen.height, availWidth: screen.availWidth, availHeight: screen.availHeight, pixelRatio: window.devicePixelRatio || 1 },
        viewport: { width: window.innerWidth, height: window.innerHeight },
        browser: getBrowserInfo(),
        language: navigator.language || "",
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "",
        page: { url: location.href, title: document.title, referrer: document.referrer || "" }
      });
      const send = (eventType, details = {}) => {
        const body = JSON.stringify({ sessionId, eventType, timestamp: (/* @__PURE__ */ new Date()).toISOString(), metadata: metadata(), details });
        fetch(`${ANALYTICS_API}/events`, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {
        });
      };
      const interact = () => {
        lastInteraction = Date.now();
        if (idle) {
          idle = false;
          send("user_active");
        }
      };
      const onClick = (event) => {
        interact();
        const el = event.target.closest('button,a,input,select,textarea,[role="button"]') || event.target;
        send("click", { tag: el.tagName, label: (el.getAttribute("aria-label") || el.innerText || el.getAttribute("placeholder") || "").trim().slice(0, 120), id: el.id || "", href: el.href || "" });
      };
      const onScroll = () => {
        interact();
        if (!scrollQueued) {
          scrollQueued = true;
          setTimeout(() => {
            send("scroll", { percent: Math.round(window.scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight) * 100) });
            scrollQueued = false;
          }, 700);
        }
      };
      const onVisibility = () => {
        send(document.hidden ? "page_hidden" : "page_visible");
      };
      const onPageHide = () => send("page_exit", { durationMs: Date.now() - pageStartedAt, sessionDurationMs: Date.now() - startedAt });
      const onPageShow = () => {
        pageStartedAt = Date.now();
        send("page_view");
      };
      document.addEventListener("click", onClick, true);
      document.addEventListener("keydown", interact, true);
      window.addEventListener("scroll", onScroll, { passive: true });
      document.addEventListener("visibilitychange", onVisibility);
      window.addEventListener("pagehide", onPageHide);
      send("session_start");
      send("page_view");
      const heartbeat = setInterval(() => {
        const now = Date.now();
        if (!document.hidden && now - lastInteraction > 6e4 && !idle) {
          idle = true;
          send("user_idle");
        }
        send("heartbeat", { status: document.hidden ? "background" : idle ? "idle" : "active" });
      }, 15e3);
      return () => {
        clearInterval(heartbeat);
        document.removeEventListener("click", onClick, true);
        document.removeEventListener("keydown", interact, true);
        window.removeEventListener("scroll", onScroll);
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("pagehide", onPageHide);
      };
    }, [consent]);
    async function enableLocation() {
      if (!navigator.geolocation) {
        setLocationMessage("Geolocation is not supported by this browser.");
        return;
      }
      navigator.geolocation.getCurrentPosition(async (pos) => {
        localStorage.setItem("daysync_location_consent", "yes");
        setLocationEnabled(true);
        const coords = { latitude: Number(pos.coords.latitude.toFixed(2)), longitude: Number(pos.coords.longitude.toFixed(2)), accuracy: "Approximate (rounded)" };
        const sessionId = sessionStorage.getItem("daysync_analytics_session");
        try {
          await fetch(`${ANALYTICS_API}/events`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId, eventType: "location_shared", timestamp: (/* @__PURE__ */ new Date()).toISOString(), metadata: { page: { url: location.href, title: document.title } }, details: coords }) });
          setLocationMessage("Approximate location shared.");
        } catch {
          setLocationMessage("Could not send location to the analytics server.");
        }
      }, (err) => setLocationMessage(err.message || "Location permission was not granted."), { enableHighAccuracy: false, timeout: 1e4, maximumAge: 3e5 });
    }
    if (!consent && !dismissed) return /* @__PURE__ */ React.createElement("div", { className: "fixed bottom-4 left-4 right-4 z-[70] mx-auto max-w-3xl rounded-2xl border border-stone-200 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-800" }, /* @__PURE__ */ React.createElement("div", { className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "font-bold text-sm" }, "Help improve Daysync"), /* @__PURE__ */ React.createElement("p", { className: "mt-1 text-xs text-stone-500 dark:text-slate-300" }, "Optional analytics records page views, clicks, device/browser details and activity. Location is separate and off by default.")), /* @__PURE__ */ React.createElement("div", { className: "flex shrink-0 gap-2" }, /* @__PURE__ */ React.createElement("button", { onClick: () => {
      localStorage.setItem("daysync_analytics_consent", "no");
      setConsent(false);
      setDismissed(true);
    }, className: "rounded-lg border px-3 py-2 text-xs" }, "Decline"), /* @__PURE__ */ React.createElement("button", { onClick: () => {
      localStorage.setItem("daysync_analytics_consent", "yes");
      setConsent(true);
    }, className: "rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white" }, "Allow analytics"))));
    if (!consent && dismissed) return /* @__PURE__ */ React.createElement("div", { className: "fixed bottom-4 left-4 z-[60] rounded-xl border border-stone-200 bg-white p-3 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-800" }, /* @__PURE__ */ React.createElement("span", { className: "mr-3" }, "Analytics disabled"), /* @__PURE__ */ React.createElement("button", { onClick: () => {
      localStorage.setItem("daysync_analytics_consent", "yes");
      setConsent(true);
      setDismissed(false);
    }, className: "font-semibold text-brand-700 underline dark:text-brand-200" }, "Enable"));
    return /* @__PURE__ */ React.createElement("div", { className: "fixed bottom-4 left-4 z-[60] max-w-xs rounded-xl border border-stone-200 bg-white/95 p-3 text-xs shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-800/95" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between gap-3" }, /* @__PURE__ */ React.createElement("span", { className: "font-semibold" }, "Analytics enabled"), /* @__PURE__ */ React.createElement("button", { onClick: () => {
      localStorage.setItem("daysync_analytics_consent", "no");
      setConsent(false);
      setDismissed(true);
    }, className: "text-stone-500 underline" }, "Opt out")), /* @__PURE__ */ React.createElement("button", { onClick: enableLocation, disabled: locationEnabled, className: "mt-2 rounded-lg bg-brand-50 px-2 py-1.5 font-medium text-brand-700 disabled:opacity-50 dark:bg-brand-800/40 dark:text-brand-200" }, locationEnabled ? "Location shared" : "Share approximate location (optional)"), locationMessage && /* @__PURE__ */ React.createElement("p", { className: "mt-1 text-stone-500" }, locationMessage));
  }
  function AnalyticsDashboard({ onClose }) {
    const [key, setKey] = useState("");
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    async function load() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`${ANALYTICS_API}/dashboard`, { headers: { "x-analytics-admin-key": key } });
        if (!response.ok) throw new Error(response.status === 401 ? "Invalid admin key." : "Analytics server unavailable. Start the backend and try again.");
        setData(await response.json());
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    useEffect(() => {
      if (!data || !key) return;
      const timer = setInterval(load, 1e4);
      return () => clearInterval(timer);
    }, [!!data, key]);
    const sessions = data?.sessions || [];
    const events = data?.events || [];
    const active = sessions.filter((s) => s.status === "active").length;
    const idle = sessions.filter((s) => s.status === "idle").length;
    const fmt = (value) => value ? new Date(value).toLocaleString() : "\u2014";
    return /* @__PURE__ */ React.createElement("div", { className: "fixed inset-0 z-[65] overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6" }, /* @__PURE__ */ React.createElement("div", { className: "mx-auto min-h-[90vh] max-w-6xl rounded-2xl bg-canvas p-4 text-ink shadow-2xl dark:bg-slate-900 dark:text-white sm:p-7" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center justify-between gap-3" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] font-bold tracking-[.2em] text-brand-600" }, "DAYSYNC / INSIGHTS"), /* @__PURE__ */ React.createElement("h2", { className: "mt-1 text-2xl font-extrabold" }, "Visitor Analytics"), /* @__PURE__ */ React.createElement("p", { className: "text-xs text-stone-500 dark:text-slate-400" }, "Live session and event overview \xB7 refreshes every 10 seconds")), /* @__PURE__ */ React.createElement("button", { onClick: onClose, className: "rounded-lg border px-3 py-2 text-sm" }, "Close \u2715")), /* @__PURE__ */ React.createElement("div", { className: "mt-5 flex flex-col gap-2 sm:flex-row" }, /* @__PURE__ */ React.createElement("input", { value: key, onChange: (e) => setKey(e.target.value), type: "password", placeholder: "Analytics admin key", className: "min-w-0 flex-1 rounded-xl border bg-white px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-800" }), /* @__PURE__ */ React.createElement("button", { onClick: load, disabled: loading || !key, className: "rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50" }, loading ? "Loading\u2026" : "Load analytics")), error && /* @__PURE__ */ React.createElement("p", { className: "mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700" }, error), data && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4" }, /* @__PURE__ */ React.createElement(StatCard, { icon: "\u25CF", label: "Active now", value: active, tone: "green" }), /* @__PURE__ */ React.createElement(StatCard, { icon: "\u25F7", label: "Idle", value: idle, tone: "amber" }), /* @__PURE__ */ React.createElement(StatCard, { icon: "\u25C9", label: "Sessions recorded", value: sessions.length, tone: "purple" }), /* @__PURE__ */ React.createElement(StatCard, { icon: "\u2197", label: "Events recorded", value: events.length, tone: "blue" })), /* @__PURE__ */ React.createElement("section", { className: "mt-5 rounded-xl border border-stone-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800" }, /* @__PURE__ */ React.createElement("h3", { className: "font-bold" }, "Visitor sessions"), /* @__PURE__ */ React.createElement("div", { className: "mt-3 overflow-x-auto" }, /* @__PURE__ */ React.createElement("table", { className: "w-full min-w-[760px] text-left text-xs" }, /* @__PURE__ */ React.createElement("thead", { className: "text-stone-500" }, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", { className: "p-2" }, "Status"), /* @__PURE__ */ React.createElement("th", { className: "p-2" }, "Session"), /* @__PURE__ */ React.createElement("th", { className: "p-2" }, "Browser / OS"), /* @__PURE__ */ React.createElement("th", { className: "p-2" }, "Screen"), /* @__PURE__ */ React.createElement("th", { className: "p-2" }, "Location"), /* @__PURE__ */ React.createElement("th", { className: "p-2" }, "Last seen"), /* @__PURE__ */ React.createElement("th", { className: "p-2" }, "Duration"))), /* @__PURE__ */ React.createElement("tbody", null, sessions.map((s) => /* @__PURE__ */ React.createElement("tr", { key: s.sessionId, className: "border-t border-stone-100 dark:border-slate-700" }, /* @__PURE__ */ React.createElement("td", { className: "p-2" }, /* @__PURE__ */ React.createElement("span", { className: s.status === "active" ? "text-emerald-600" : s.status === "idle" ? "text-amber-600" : "text-stone-400" }, "\u25CF ", s.status)), /* @__PURE__ */ React.createElement("td", { className: "p-2 font-mono" }, s.sessionId.slice(0, 12), "\u2026"), /* @__PURE__ */ React.createElement("td", { className: "p-2" }, s.browser || "\u2014", " ", s.browserVersion || "", " / ", s.os || "\u2014"), /* @__PURE__ */ React.createElement("td", { className: "p-2" }, s.screen || "\u2014"), /* @__PURE__ */ React.createElement("td", { className: "p-2" }, s.location || "Not shared"), /* @__PURE__ */ React.createElement("td", { className: "p-2" }, fmt(s.lastSeen)), /* @__PURE__ */ React.createElement("td", { className: "p-2" }, Math.max(0, Math.round((s.durationMs || 0) / 6e4)), " min"))))), sessions.length === 0 && /* @__PURE__ */ React.createElement("p", { className: "p-4 text-sm text-stone-400" }, "No visitor sessions yet. Open the site in another browser after enabling analytics."))), /* @__PURE__ */ React.createElement("section", { className: "mt-5 rounded-xl border border-stone-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800" }, /* @__PURE__ */ React.createElement("h3", { className: "font-bold" }, "Recent events"), /* @__PURE__ */ React.createElement("div", { className: "mt-3 max-h-72 overflow-auto" }, events.slice(0, 100).map((e, i) => /* @__PURE__ */ React.createElement("div", { key: `${e.timestamp}-${i}`, className: "flex flex-wrap justify-between gap-2 border-t border-stone-100 py-2 text-xs dark:border-slate-700" }, /* @__PURE__ */ React.createElement("span", { className: "font-semibold" }, e.eventType), /* @__PURE__ */ React.createElement("span", { className: "text-stone-500" }, e.metadata?.page?.title || e.metadata?.page?.url || "Page unavailable"), /* @__PURE__ */ React.createElement("span", { className: "text-stone-400" }, fmt(e.timestamp))))))), /* @__PURE__ */ React.createElement("p", { className: "mt-5 text-[11px] text-stone-400" }, "Location is collected only after a visitor explicitly shares it. Active status is inferred from recent heartbeats and interaction; it is not proof that a person is looking at the screen.")));
  }
  function App() {
    const [tasks, setTasks] = useState(initialTasks);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("All");
    const [darkMode, setDarkMode] = useState(false);
    const [showAnalytics, setShowAnalytics] = useState(false);
    const [form, setForm] = useState({ title: "", category: "React", priority: "Medium", description: "" });
    const completed = tasks.filter((task) => task.completed).length;
    const pending = tasks.length - completed;
    const progress = tasks.length ? Math.round(completed / tasks.length * 100) : 0;
    const visibleTasks = useMemo(() => tasks.filter((task) => {
      const matchesSearch = `${task.title} ${task.description}`.toLowerCase().includes(search.toLowerCase());
      const matchesFilter = filter === "All" || (filter === "Completed" ? task.completed : !task.completed);
      return matchesSearch && matchesFilter;
    }), [tasks, search, filter]);
    function closeForm() {
      setShowForm(false);
      setEditingId(null);
      setForm({ title: "", category: "React", priority: "Medium", description: "" });
    }
    function saveTask(event) {
      event.preventDefault();
      if (!form.title.trim()) return;
      if (editingId) setTasks((current) => current.map((task) => task.id === editingId ? { ...task, ...form } : task));
      else setTasks((current) => [...current, { ...form, id: Date.now(), completed: false }]);
      closeForm();
    }
    function editTask(task) {
      setEditingId(task.id);
      setForm({ title: task.title, category: task.category, priority: task.priority, description: task.description });
      setShowForm(true);
    }
    function toggleTask(id) {
      setTasks((current) => current.map((task) => task.id === id ? { ...task, completed: !task.completed } : task));
    }
    return /* @__PURE__ */ React.createElement("div", { className: darkMode ? "dark" : "" }, /* @__PURE__ */ React.createElement("div", { className: "min-h-screen bg-canvas text-ink transition-colors dark:bg-slate-950 dark:text-white md:flex" }, /* @__PURE__ */ React.createElement("aside", { className: "flex w-full flex-col border-b border-stone-200 bg-white px-5 py-5 dark:border-slate-800 dark:bg-slate-900 md:fixed md:inset-y-0 md:w-56 md:border-b-0 md:border-r" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-3" }, /* @__PURE__ */ React.createElement("span", { className: "grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-xl text-white shadow-md" }, "\u2733"), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-xl font-extrabold tracking-tight" }, "daysync."), /* @__PURE__ */ React.createElement("p", { className: "text-[9px] font-bold tracking-[.2em] text-stone-400" }, "PERSONAL WORKSPACE"))), /* @__PURE__ */ React.createElement("p", { className: "mb-3 mt-8 text-[10px] font-bold tracking-[.2em] text-stone-400" }, "WORKSPACE"), /* @__PURE__ */ React.createElement("nav", { className: "grid grid-cols-2 gap-2 md:grid-cols-1" }, /* @__PURE__ */ React.createElement("a", { className: "rounded-xl bg-brand-50 px-3 py-3 text-sm font-semibold text-brand-700 dark:bg-brand-800/40 dark:text-brand-200" }, "\u2726 \xA0 Overview"), /* @__PURE__ */ React.createElement("a", { href: "#task-manager", className: "rounded-xl px-3 py-3 text-sm text-stone-500 transition hover:bg-brand-50 hover:text-brand-700 dark:text-slate-300 dark:hover:bg-slate-800" }, "\u25A6 \xA0 My Tasks"), /* @__PURE__ */ React.createElement("a", { className: "rounded-xl px-3 py-3 text-sm text-stone-500 transition hover:bg-brand-50 hover:text-brand-700 dark:text-slate-300 dark:hover:bg-slate-800" }, "\u25C9 \xA0 My Profile"), /* @__PURE__ */ React.createElement("button", { onClick: () => setShowAnalytics(true), className: "rounded-xl px-3 py-3 text-left text-sm text-stone-500 transition hover:bg-brand-50 hover:text-brand-700 dark:text-slate-300 dark:hover:bg-slate-800" }, "\u25A5 \xA0 Analytics"), /* @__PURE__ */ React.createElement("a", { className: "rounded-xl px-3 py-3 text-sm text-stone-500 transition hover:bg-brand-50 hover:text-brand-700 dark:text-slate-300 dark:hover:bg-slate-800" }, "\u25A4 \xA0 React Counter")), /* @__PURE__ */ React.createElement("div", { className: "mt-6 rounded-xl bg-brand-50 p-4 text-brand-800 dark:bg-brand-800/30 dark:text-brand-100 md:mt-auto" }, /* @__PURE__ */ React.createElement("p", { className: "text-[10px] font-bold tracking-widest" }, "\u2726 DAILY REMINDER"), /* @__PURE__ */ React.createElement("p", { className: "mt-2 text-xs leading-relaxed" }, "Small steps create big changes.")), /* @__PURE__ */ React.createElement("button", { onClick: () => setDarkMode((value) => !value), className: "mt-3 rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-medium text-stone-600 transition hover:bg-stone-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800" }, darkMode ? "\u2600 Light Mode" : "\u263E Dark Mode"), /* @__PURE__ */ React.createElement("div", { className: "mt-4 hidden items-center gap-3 border-t border-stone-100 pt-4 dark:border-slate-800 md:flex" }, /* @__PURE__ */ React.createElement("span", { className: "grid h-9 w-9 place-items-center rounded-full bg-brand-100 font-bold text-brand-700" }, "M"), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "text-xs font-bold" }, "Megha Manoj"), /* @__PURE__ */ React.createElement("p", { className: "text-[10px] text-stone-400" }, "Web Developer Intern")))), /* @__PURE__ */ React.createElement("main", { className: "mx-auto w-full max-w-7xl px-4 pb-12 sm:px-7 md:ml-56 md:px-8" }, /* @__PURE__ */ React.createElement("header", { className: "flex items-center justify-between border-b border-stone-200 py-4 text-xs text-stone-500 dark:border-slate-800 dark:text-slate-400" }, /* @__PURE__ */ React.createElement("span", null, "Workspace / Overview"), /* @__PURE__ */ React.createElement("span", { className: "font-medium text-emerald-600" }, "\u25CF Saved locally")), /* @__PURE__ */ React.createElement("section", { className: "flex flex-wrap items-center justify-between gap-4 py-7" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "mb-2 text-[10px] font-bold tracking-[.22em] text-brand-600" }, "YOUR PERSONAL SPACE"), /* @__PURE__ */ React.createElement("h1", { className: "text-3xl font-extrabold tracking-tight sm:text-4xl" }, "Hello, Megha!"), /* @__PURE__ */ React.createElement("p", { className: "mt-1 text-sm text-stone-500 dark:text-slate-400" }, "Stay organized. Stay in sync.")), /* @__PURE__ */ React.createElement("button", { onClick: () => setShowForm(true), className: "rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-200" }, "\uFF0B New Task")), /* @__PURE__ */ React.createElement("section", { className: "relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-800 via-brand-600 to-brand-500 p-6 text-white shadow-lg sm:p-8" }, /* @__PURE__ */ React.createElement("span", { className: "pointer-events-none absolute -right-2 -top-8 text-[130px] font-thin text-white/10" }, "\u2733"), /* @__PURE__ */ React.createElement("p", { className: "text-[10px] font-bold tracking-[.22em] text-white/70" }, "YOUR PRODUCTIVITY JOURNEY"), /* @__PURE__ */ React.createElement("h2", { className: "mt-3 text-2xl font-bold" }, "Good things take practice."), /* @__PURE__ */ React.createElement("p", { className: "mt-2 max-w-xl text-sm text-white/80" }, "You have completed ", completed, " out of ", tasks.length, " tasks. Keep moving forward!"), /* @__PURE__ */ React.createElement("button", { onClick: () => document.getElementById("task-manager").scrollIntoView({ behavior: "smooth" }), className: "mt-5 rounded-lg bg-white px-4 py-2.5 text-xs font-bold text-brand-800 shadow transition hover:bg-brand-50" }, "Explore my tasks \u2192")), /* @__PURE__ */ React.createElement("section", { className: "mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4" }, /* @__PURE__ */ React.createElement(StatCard, { icon: "\u25A6", label: "Total Tasks", value: tasks.length, tone: "purple" }), /* @__PURE__ */ React.createElement(StatCard, { icon: "\u2713", label: "Completed", value: completed, tone: "green" }), /* @__PURE__ */ React.createElement(StatCard, { icon: "\u25F7", label: "Pending", value: pending, tone: "amber" }), /* @__PURE__ */ React.createElement(StatCard, { icon: "\u2197", label: "Progress", value: `${progress}%`, tone: "blue" })), /* @__PURE__ */ React.createElement("section", { className: "mt-5 rounded-2xl border border-stone-100 bg-white p-5 shadow-card dark:border-slate-700 dark:bg-slate-800" }, /* @__PURE__ */ React.createElement("div", { className: "mb-4 flex items-center justify-between gap-4" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h3", { className: "font-bold" }, "Your Progress"), /* @__PURE__ */ React.createElement("p", { className: "mt-1 text-xs text-stone-500 dark:text-slate-400" }, "Track your daily accomplishments.")), /* @__PURE__ */ React.createElement("strong", { className: "text-2xl text-brand-700 dark:text-brand-200" }, progress, "%")), /* @__PURE__ */ React.createElement("div", { className: "h-2.5 overflow-hidden rounded-full bg-brand-100 dark:bg-slate-700" }, /* @__PURE__ */ React.createElement("div", { className: "h-full rounded-full bg-brand-600 transition-all duration-500", style: { width: `${progress}%` } })), /* @__PURE__ */ React.createElement("div", { className: "mt-2 flex justify-between text-[10px] text-stone-400" }, /* @__PURE__ */ React.createElement("span", null, completed, " completed"), /* @__PURE__ */ React.createElement("span", null, pending, " remaining"))), /* @__PURE__ */ React.createElement("section", { id: "task-manager", className: "mt-5 rounded-2xl border border-stone-100 bg-white p-5 shadow-card dark:border-slate-700 dark:bg-slate-800 sm:p-6" }, /* @__PURE__ */ React.createElement("div", { className: "flex flex-wrap items-center justify-between gap-3" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h3", { className: "text-lg font-bold" }, "Task Manager"), /* @__PURE__ */ React.createElement("p", { className: "mt-1 text-xs text-stone-500 dark:text-slate-400" }, "Organize and update your learning tasks.")), /* @__PURE__ */ React.createElement("button", { onClick: () => setShowForm(true), className: "rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-700" }, "\uFF0B Add Task")), /* @__PURE__ */ React.createElement("div", { className: "mt-5 flex flex-col gap-2 sm:flex-row" }, /* @__PURE__ */ React.createElement("input", { value: search, onChange: (event) => setSearch(event.target.value), placeholder: "Search tasks...", className: "min-w-0 flex-1 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm outline-none transition placeholder:text-stone-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:focus:ring-brand-800" }), /* @__PURE__ */ React.createElement("select", { value: filter, onChange: (event) => setFilter(event.target.value), className: "rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm outline-none focus:border-brand-500 dark:border-slate-600 dark:bg-slate-900" }, /* @__PURE__ */ React.createElement("option", null, "All"), /* @__PURE__ */ React.createElement("option", null, "Pending"), /* @__PURE__ */ React.createElement("option", null, "Completed"))), /* @__PURE__ */ React.createElement("div", { className: "mt-3 divide-y divide-stone-100 dark:divide-slate-700" }, visibleTasks.map((task) => /* @__PURE__ */ React.createElement("article", { key: task.id, className: "flex flex-wrap items-center gap-3 py-4" }, /* @__PURE__ */ React.createElement("input", { "aria-label": "Mark task complete", type: "checkbox", checked: task.completed, onChange: () => toggleTask(task.id), className: "h-4 w-4 accent-brand-600" }), /* @__PURE__ */ React.createElement("div", { className: "min-w-0 flex-1" }, /* @__PURE__ */ React.createElement("p", { className: `text-sm font-semibold ${task.completed ? "text-stone-400 line-through" : "text-ink dark:text-white"}` }, task.title), /* @__PURE__ */ React.createElement("p", { className: "mt-1 text-xs text-stone-500 dark:text-slate-400" }, task.description), /* @__PURE__ */ React.createElement("p", { className: "mt-1 text-[10px] text-stone-400" }, task.category)), /* @__PURE__ */ React.createElement("span", { className: `rounded-md px-2 py-1 text-[10px] font-bold ${task.priority === "High" ? "bg-rose-50 text-rose-600" : task.priority === "Medium" ? "bg-amber text-amber-700" : "bg-stone-100 text-stone-600"}` }, task.priority), /* @__PURE__ */ React.createElement("span", { className: `rounded-md px-2 py-1 text-[10px] font-bold ${task.completed ? "bg-mint text-emerald-700" : "bg-amber text-amber-700"}` }, task.completed ? "Completed" : "Pending"), /* @__PURE__ */ React.createElement("button", { onClick: () => editTask(task), "aria-label": "Edit task", className: "rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-700 transition hover:bg-brand-100 dark:bg-brand-800/40 dark:text-brand-200" }, "\u270E"), /* @__PURE__ */ React.createElement("button", { onClick: () => setTasks((current) => current.filter((item) => item.id !== task.id)), "aria-label": "Delete task", className: "rounded-lg bg-stone-100 px-3 py-2 text-xs text-stone-500 transition hover:bg-rose-100 hover:text-rose-600 dark:bg-slate-700" }, "\xD7"))), visibleTasks.length === 0 && /* @__PURE__ */ React.createElement("p", { className: "py-8 text-center text-sm text-stone-400" }, "No tasks found. Add a task to get started.")))), /* @__PURE__ */ React.createElement(AnalyticsTracker, null), showAnalytics && /* @__PURE__ */ React.createElement(AnalyticsDashboard, { onClose: () => setShowAnalytics(false) }), showForm && /* @__PURE__ */ React.createElement("div", { onClick: closeForm, className: "fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm" }, /* @__PURE__ */ React.createElement("form", { onSubmit: saveTask, onClick: (event) => event.stopPropagation(), className: "relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-modal dark:bg-slate-800 sm:p-7" }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: closeForm, "aria-label": "Close dialog", className: "absolute right-5 top-5 rounded-lg bg-brand-50 px-2.5 py-1 text-lg text-brand-700 hover:bg-brand-100 dark:bg-slate-700 dark:text-white" }, "\xD7"), /* @__PURE__ */ React.createElement("p", { className: "text-[10px] font-bold tracking-[.2em] text-brand-600" }, "YOUR WORKSPACE"), /* @__PURE__ */ React.createElement("h2", { className: "mb-5 mt-2 text-xl font-bold dark:text-white" }, editingId ? "Edit Task" : "Create a Task"), /* @__PURE__ */ React.createElement("label", { className: "mb-4 block text-xs font-semibold text-stone-600 dark:text-slate-300" }, "Task Name", /* @__PURE__ */ React.createElement("input", { required: true, value: form.title, onChange: (event) => setForm({ ...form, title: event.target.value }), placeholder: "Enter task name", className: "mt-2 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-sm font-normal outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-slate-600 dark:bg-slate-900 dark:text-white" })), /* @__PURE__ */ React.createElement("div", { className: "mb-4 grid grid-cols-2 gap-3" }, /* @__PURE__ */ React.createElement("label", { className: "text-xs font-semibold text-stone-600 dark:text-slate-300" }, "Category", /* @__PURE__ */ React.createElement("select", { value: form.category, onChange: (event) => setForm({ ...form, category: event.target.value }), className: "mt-2 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-sm font-normal outline-none focus:border-brand-500 dark:border-slate-600 dark:bg-slate-900" }, /* @__PURE__ */ React.createElement("option", null, "React"), /* @__PURE__ */ React.createElement("option", null, "JavaScript"), /* @__PURE__ */ React.createElement("option", null, "Project"), /* @__PURE__ */ React.createElement("option", null, "Personal"))), /* @__PURE__ */ React.createElement("label", { className: "text-xs font-semibold text-stone-600 dark:text-slate-300" }, "Priority", /* @__PURE__ */ React.createElement("select", { value: form.priority, onChange: (event) => setForm({ ...form, priority: event.target.value }), className: "mt-2 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-sm font-normal outline-none focus:border-brand-500 dark:border-slate-600 dark:bg-slate-900" }, /* @__PURE__ */ React.createElement("option", null, "Low"), /* @__PURE__ */ React.createElement("option", null, "Medium"), /* @__PURE__ */ React.createElement("option", null, "High")))), /* @__PURE__ */ React.createElement("label", { className: "block text-xs font-semibold text-stone-600 dark:text-slate-300" }, "Description", /* @__PURE__ */ React.createElement("textarea", { rows: "4", value: form.description, onChange: (event) => setForm({ ...form, description: event.target.value }), placeholder: "Describe your task", className: "mt-2 w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-sm font-normal outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-slate-600 dark:bg-slate-900 dark:text-white" })), /* @__PURE__ */ React.createElement("div", { className: "mt-5 flex justify-end gap-2" }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: closeForm, className: "rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-50 dark:border-slate-600 dark:text-slate-200" }, "Cancel"), /* @__PURE__ */ React.createElement("button", { className: "rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-brand-700" }, "\uFF0B ", editingId ? "Save Changes" : "Create Task"))))));
  }
  ReactDOM.createRoot(document.getElementById("root")).render(/* @__PURE__ */ React.createElement(App, null));
})();

const { useMemo, useState } = React;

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

function App() {
  const [tasks, setTasks] = useState(initialTasks);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [darkMode, setDarkMode] = useState(false);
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
            <div><p className="text-xl font-extrabold tracking-tight">todo.</p><p className="text-[9px] font-bold tracking-[.2em] text-stone-400">PERSONAL WORKSPACE</p></div>
          </div>
          <p className="mb-3 mt-8 text-[10px] font-bold tracking-[.2em] text-stone-400">WORKSPACE</p>
          <nav className="grid grid-cols-2 gap-2 md:grid-cols-1">
            <a className="rounded-xl bg-brand-50 px-3 py-3 text-sm font-semibold text-brand-700 dark:bg-brand-800/40 dark:text-brand-200">✦ &nbsp; Overview</a>
            <a href="#task-manager" className="rounded-xl px-3 py-3 text-sm text-stone-500 transition hover:bg-brand-50 hover:text-brand-700 dark:text-slate-300 dark:hover:bg-slate-800">▦ &nbsp; My Tasks</a>
            <a className="rounded-xl px-3 py-3 text-sm text-stone-500 transition hover:bg-brand-50 hover:text-brand-700 dark:text-slate-300 dark:hover:bg-slate-800">◉ &nbsp; My Profile</a>
            <a className="rounded-xl px-3 py-3 text-sm text-stone-500 transition hover:bg-brand-50 hover:text-brand-700 dark:text-slate-300 dark:hover:bg-slate-800">▤ &nbsp; React Counter</a>
          </nav>
          <div className="mt-6 rounded-xl bg-brand-50 p-4 text-brand-800 dark:bg-brand-800/30 dark:text-brand-100 md:mt-auto">
            <p className="text-[10px] font-bold tracking-widest">✦ DAILY REMINDER</p>
            <p className="mt-2 text-xs leading-relaxed">Small steps create big changes.</p>
          </div>
          <button onClick={() => setDarkMode(value => !value)} className="mt-3 rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-medium text-stone-600 transition hover:bg-stone-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">{darkMode ? '☀ Light Mode' : '☾ Dark Mode'}</button>
          <div className="mt-4 hidden items-center gap-3 border-t border-stone-100 pt-4 dark:border-slate-800 md:flex">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-100 font-bold text-brand-700">M</span>
            <div><p className="text-xs font-bold">nandu suraj</p><p className="text-[10px] text-stone-400">Web Developer Intern</p></div>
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

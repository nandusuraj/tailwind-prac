# Daysync — React State Management (Tailwind CSS)

## Run the project
1. Extract the project folder.
2. Open `index.html` with VS Code Live Server, or another local web server.
3. Keep an internet connection enabled: the browser version loads React, ReactDOM, Babel and Tailwind Play CDN.

## Where Tailwind is used
- `src/App.jsx`: Tailwind utility classes are written directly in JSX `className` attributes. Examples include `bg-brand-600`, `rounded-2xl`, `shadow-card`, `grid-cols-2`, `lg:grid-cols-4`, `dark:bg-slate-800`, `hover:bg-brand-700`, `focus:ring-2` and `transition-all`.
- `index.html`: extends the Tailwind theme with custom brand colours, surface colours, shadows and a custom radius. It also enables class-based dark mode.
- `tailwind.config.js`: contains the equivalent named theme configuration for a standard Tailwind CSS v3 build setup.

## React state features
- `useState` manages tasks, form visibility, editing ID, search text, filter, dark mode and form values.
- Add, edit, delete and complete tasks.
- Search and filter tasks.
- Dashboard totals and progress are derived from the task state and update automatically.

## Note
This simple classroom-ready version uses Tailwind Play CDN so it can run without installing Node packages. The CDN is intended for development/demo use. A production deployment should use Tailwind through a build tool.

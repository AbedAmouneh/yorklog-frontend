# YorkLog Frontend — Claude Code Instructions

## Documentation & Notes Rule
All documentation files (`.md`, `.docx`, `.pdf`) must live inside the `notes/` folder at the repo root — never scattered at the root level.
- **`notes/`** — active, current documents (plans, specs, tasks in progress)
- **`notes/old/`** — completed or historical documents (done work, old plans)

The only files exempt from this rule are `CLAUDE.md` and `README.md` — they stay at the root.

When creating any new doc file, always save it to `notes/`. When a document is no longer actively needed, move it to `notes/old/`.

---

## Project Overview
Internal time-tracking UI for York Press remote teams.

- **Framework**: React 18 + Vite 5
- **Routing**: React Router v6
- **Server state**: TanStack Query v5 (all API calls go through `useQuery` / `useMutation`)
- **Forms**: React Hook Form + Zod validation via `@hookform/resolvers`
- **HTTP client**: Axios — configured in `src/lib/api.js` with `withCredentials: true`
- **Styling**: Tailwind CSS v3 with custom `navy` and `brand` color tokens
- **Toasts**: react-hot-toast
- **Charts**: Recharts
- **Package manager**: npm

---

## Folder Structure
```
src/
  lib/
    api.js          ← Axios instance + all API call functions (grouped by resource)
    auth.jsx        ← AuthContext, AuthProvider, useAuth hook, role helpers
  components/
    Layout/         ← Shell layout (Sidebar + Topbar + Outlet)
  pages/
    Auth/           ← Login page
    Dashboard/      ← Employee and manager dashboards
    LogHours/       ← Hour logging form
    History/        ← Calendar heatmap + entry list
    Approvals/      ← Edit request review (manager+)
    Reports/        ← Charts + Excel export (manager+, HR)
    Admin/          ← Users, Projects, Departments management (super_admin)
```

### Data flow
```
Component → useQuery/useMutation → api.js (Axios) → backend API → TanStack Query cache → re-render
```

---

## Code Conventions
- **All API calls** go through the functions in `src/lib/api.js` — never write `axios.get(...)` directly inside a component
- **Server state** is always managed by TanStack Query — never use `useState` + `useEffect` to fetch data
- **Forms** always use React Hook Form + Zod schema validation — never uncontrolled inputs or manual validation
- **Auth checks** use the helpers from `src/lib/auth.jsx` — `isAdmin(user)`, `isManager(user)`, `isHR(user)`
- **Toasts**: success → `toast.success(...)`, errors → `toast.error(...)` from `react-hot-toast`
- No `console.log` left in finished code
- No TODO or FIXME comments — either implement it or leave it out

---

## Styling Rules
- Use Tailwind utility classes only — no inline `style={{}}` except for dynamic values (e.g. chart colors, heatmap intensity)
- Use the custom design tokens defined in `tailwind.config.js`:
  - `navy-900` (#0f2d4a) — primary dark color (sidebar, headings)
  - `brand-700` (#0e7490) — teal accent (buttons, active states, highlights)
- Use the component classes defined in `src/index.css`:
  - `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.btn-ghost`
  - `.input`, `.label`
  - `.card`, `.card-title`
  - `.badge`, `.badge-green`, `.badge-amber`, `.badge-red`, `.badge-teal`, `.badge-slate`
- **Never hardcode hex colors** — always use a Tailwind token or the CSS component class

---

## Role-Gating
Pages and UI elements are gated by role. Always use the helpers from `auth.jsx`:
```js
const { user } = useAuth();
isAdmin(user)    // super_admin only
isManager(user)  // dept_manager or super_admin
isHR(user)       // hr_finance, dept_manager, or super_admin
```
Route-level protection is handled by `ProtectedRoute` in `App.jsx`.

---

## TanStack Query Key Conventions
Keep query keys consistent so cache invalidation works correctly:
```js
['calendar', year, month]       // monthly calendar heatmap
['my-entries', dateRange]       // employee's own entries
['my-projects']                 // projects the current user is assigned to
['project-tasks', projectId]    // task types for a project
['users']                       // all users (admin)
['departments']                 // all departments
['all-projects', status]        // all projects (admin)
['team-requests', filter]       // edit requests (manager)
['report-summary', start, end]  // report summary stats
['notifications']               // notification bell
```

---

## After Every Task
Run the Vite build to confirm there are no compile errors:
```bash
npm run build
```
For quick checks during development:
```bash
npm run dev
```

---

## Commit Rules
- **Format**: Imperative short — `Add calendar heatmap to History page`, `Fix apostrophe in Dashboard subtitle`
- **No prefixes**: Never use `feat:`, `fix:`, `chore:` etc.
- **Atomic**: One commit per file or logical unit — never batch multiple files
- **No `.md` files**: Never commit documentation — exception: `CLAUDE.md` itself
- **No Co-Authored-By**: Keep Abed as the sole author in every commit
- **Branch**: Commit directly to `main` — no feature branches

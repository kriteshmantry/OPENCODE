# Backend and database: OpenCode

How the OpenCode website stores data: the Supabase database, its security policies, the client code that talks to it, and how to set it up. For the site itself, see [README.md](README.md).

The backend is optional. With no configuration the site runs on browser storage, so you can develop without a Supabase project.

---

## 1. Architecture

- **Backend:** [Supabase](https://supabase.com), a hosted backend with no server code of our own.
- **Database:** managed PostgreSQL with Row-Level Security (RLS) on every table.
- **Client:** `@supabase/supabase-js` v2, called directly from the browser. Access is controlled by the public anon key and the RLS policies below.
- **Two modes**, chosen in `src/lib/supabase.ts`:
  - **Cloud mode:** when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set, reads and writes go to Supabase.
  - **Local mode:** when they are missing, reads and writes go to the browser's `localStorage` and a built-in list of sample projects. Nothing throws, so the site works the same in development.

The Join form shows which mode it used: "Supabase Database" or "Local Storage Sandbox".

---

## 2. What it is used for

| Feature | Where in the site | Table |
| :--- | :--- | :--- |
| Membership applications | The **Join OpenCode** form (`JoinModal`) | `applications` |
| Open-source project submissions | **Submit an Open Source Project** in the command palette (`Ctrl K`) | `projects` |

The projects list (`Projects.tsx`) is built and reads from `projects`, but it isn't shown on any page right now.

---

## 3. Database schema (`supabase_schema.sql`)

Two tables in the `public` schema.

### `public.applications`: membership applications

| Column | Type | Constraints and defaults | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | primary key, `gen_random_uuid()` | Application ID |
| `full_name` | `text` | not null | Applicant's name |
| `email` | `text` | not null | Contact email |
| `handle` | `text` | nullable | Discord, Telegram or Matrix handle |
| `github_url` | `text` | nullable | GitHub or portfolio URL |
| `role_interest` | `text` | not null | The domain they chose: AI and machine learning, Cybersecurity, Web development, Open source, or Not sure yet |
| `experience_level` | `text` | not null | Initiate, Apprentice, Practitioner or Veteran |
| `skills` | `text[]` | default empty array | Technical skills |
| `statement` | `text` | not null | Why they want to join |
| `status` | `text` | not null, default `'pending'`, one of `pending`, `reviewed`, `accepted`, `rejected` | Review state |
| `created_at` | `timestamptz` | not null, default `now()` in UTC | Submission time |

### `public.projects`: project showcase

| Column | Type | Constraints and defaults | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | primary key, `gen_random_uuid()` | Project ID |
| `name` | `text` | not null | Project name |
| `"desc"` | `text` | not null | What it does |
| `tags` | `text[]` | default empty array | Category tags |
| `stars` | `integer` | default `0` | GitHub stars |
| `lang` | `text` | not null, default `'Rust'` | Main language |
| `"langColor"` | `text` | default `'#dea584'` | Hex colour for that language |
| `url` | `text` | not null | Repository URL |
| `live_url` | `text` | nullable | Live demo or docs URL |
| `author` | `text` | default `'NullSec Member'` | Who submitted it |
| `created_at` | `timestamptz` | not null, default `now()` in UTC | Creation time |

**Seed data.** The schema file inserts six sample projects (VulnScan, BruteForge, MemVault, NullTrace, CryptoMesh and PhishKit). They are placeholder showcase entries from an earlier version of the site, not real OpenCode projects. Remove or replace the `insert` at the bottom of `supabase_schema.sql` before using the table for real.

---

## 4. Row-Level Security

RLS is on for both tables. Applications contain personal information, so they can be written by anyone but read only by signed-in admins.

### `applications`

| Policy | Operation | Who | Effect |
| :--- | :--- | :--- | :--- |
| Allow public insert to applications | `INSERT` | anyone | Prospective members apply without an account |
| Allow authenticated read to applications | `SELECT` | signed-in users only | Visitors cannot read applications; only people signed in to your Supabase project can |

### `projects`

| Policy | Operation | Who | Effect |
| :--- | :--- | :--- | :--- |
| Allow public read access to projects | `SELECT` | anyone | The project list is public |
| Allow public insert to projects | `INSERT` | anyone | Anyone can submit a project |

Because project inserts are open to anyone, treat submitted projects as unreviewed. If spam becomes a problem, restrict that policy or add a review step.

---

## 5. Client code (`src/lib/supabase.ts`)

- **`isSupabaseConfigured()`** returns true when both environment variables are set and are not the placeholder values.
- **`getProjects()`** reads `projects` ordered by `stars` descending. In local mode, or if the query fails or returns nothing, it returns projects saved in `localStorage['opencode_custom_projects']` followed by the built-in `DEFAULT_PROJECTS`.
- **`createProject(input)`** inserts a project and returns the saved row. In local mode it saves to `localStorage['opencode_custom_projects']` with an ID like `local-<timestamp>`.
- **`submitApplication(input)`** inserts an application with `status: 'pending'` and returns its ID and the mode used. In local mode it saves to `localStorage['opencode_applications']` with an ID like `APP-LOC-123456`.

Types are in `src/types/database.ts`.

Local-mode applications stay in the visitor's own browser. They are never sent anywhere, so a club lead will not see them. Set up Supabase before you rely on the Join form to collect applications.

---

## 6. Setup

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in the dashboard and run the whole of `supabase_schema.sql`.
3. Copy the **Project URL** and the **anon public key** from **Project Settings, API**.
4. Copy `.env.example` to `.env` and fill them in:

   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-api-key-here
   ```

5. Restart the dev server (`pnpm dev`). The Join form will now say "Supabase Database".
6. For the live site, add the same two variables in the Vercel project settings under **Environment Variables**, then redeploy. Variables starting with `VITE_` are embedded in the browser bundle at build time.

**Keys.** The anon key is designed to be public, because RLS is what protects the data. Never put the `service_role` key in this project or in a `VITE_` variable.

To read applications, sign in to the Supabase dashboard and open the **Table Editor**, or query them as an authenticated user.

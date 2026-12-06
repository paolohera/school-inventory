# School Inventory Management System

Next.js (App Router) + Supabase (Auth, Postgres, Row Level Security).

## Roles
| Role | Can do |
|---|---|
| **Admin** | Everything: all departments' equipment, create/edit/deactivate/delete users, manage departments, delete items. |
| **Staff in charge** | View, add, edit and archive equipment **only in their own department** (enforced by database RLS, not just the UI). |

Seeded departments: **Aircraft Laboratory**, **Clinic**, **Computer Laboratory**.

## Setup
1. Create a Supabase project.
2. In the SQL editor run, in order:
   - `supabase/migrations/0001_init.sql` (tables, roles, RLS, audit log, the 3 departments)
   - `supabase/seed.sql` (imports the 308 existing Aircraft Laboratory items; optional)
3. (Project creation: keep **Enable Data API** on. The migration grants its own table access, and turning on **Enable RLS on new tables automatically** is a good safe default.)
3. Supabase dashboard → **Authentication → Providers/Sign-up**: turn **off** "Allow new users to sign up" (only admins create accounts).
4. Copy `.env.example` to `.env.local` and fill in the three keys (Project Settings → API).
5. Create your first admin: Authentication → Users → **Add user** (tick "Auto confirm"), then run:
   ```sql
   update public.profiles set role = 'admin' where email = 'you@school.edu';
   ```
6. `npm install` then `npm run dev`, open http://localhost:3000 and sign in.
7. Go to **Admin → Users** and create the three staff in charge (Aircraft Lab, Clinic, Computer Lab), assigning each to a department.

## Notes
- `SUPABASE_SERVICE_ROLE_KEY` is only used in server actions guarded by `requireAdmin()`. Never expose it to the browser.
- Equipment has an audit trail (`activity_log`) filled by a database trigger; the dashboard shows recent activity.
- Staff "archive" items instead of deleting; only admins can delete permanently.
- Export the current filtered list from **Equipment → Export CSV**.

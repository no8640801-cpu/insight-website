# Expert Accounts and Expert Dashboard — Implementation Plan

## Outcome
Admins can create expert email/password accounts from the admin dashboard. Experts sign in through the existing login page and land on their own dashboard, where they can see assigned meetings and any analysis reports clients selected for review. The client-facing Analysis Experts directory is populated only by admin-created, active expert profiles rather than the current hard-coded list.

## Implementation approach

- Preserve the existing Supabase Auth email/password login and the `is_admin()` permission check. Add an `expert_profiles` record linked to each expert's Auth user ID as the expert role/profile source; ordinary sign-up remains customer-only.
- Add a protected admin experts page and creation endpoint. Verify the caller with the existing `is_admin()` RPC on the server. Create the Supabase Auth user through the server-side Admin API using a `SUPABASE_SERVICE_ROLE_KEY` environment variable, never expose that key to browser code, never persist the submitted password, and remove the newly created Auth user if profile creation fails.
- Store expert display name, professional title, optional organization, tags, active/bookable state, unique slug, and the calendar staff name expected by the existing booking workflow. New experts are active and bookable by default; their calendar staff name must be configured in the existing n8n calendar workflow for live booking to succeed.
- Extend login routing to send admins to `/admin`, experts to `/expert`, and customers to `/dashboard`. Add an authenticated `/expert` dashboard that lists meetings assigned to that expert and links to analysis reports attached to those meeting requests.
- Replace the hard-coded `EXPERTS` directory with active expert profile queries. Update availability and booking API routes to resolve expert data from the database, retaining the existing n8n calendar integration and Pro-customer restriction.
- Add narrowly scoped database policies so active experts are visible to signed-in Pro customers, experts can read only their own profile and assigned bookings, and they can read only analysis jobs/reports attached to those assigned bookings. Keep customer report ownership rules in place.
- Preserve existing booking rows as historical records; do not delete customer bookings. The existing hard-coded expert entries will stop appearing as selectable client-facing directory entries after this change.
- Add a Supabase SQL migration and a short setup note. Do not run the migration or create real Auth accounts in the shared/live database as part of this code change.

## Existing project structure to reuse

- `src/app/admin/` — admin dashboard and protected management routes.
- `src/app/login/page.tsx` — existing password login and post-login routing.
- `src/app/dashboard/experts/` — existing client booking flow and Pro plan handling.
- `src/app/api/experts/` — existing availability, booking, and cancellation APIs backed by n8n and Supabase.
- `src/lib/experts.ts` — current hard-coded expert catalogue, to be replaced with shared database-backed expert lookup helpers.
- `src/lib/supabase/` — existing browser/server clients; add a server-only admin client without changing public credentials.
- `supabase/migrations/` — additive schema and row-level security migration for expert profiles and assigned report access.

## Design

Reuse Insight's existing dashboard visual language (royal blue, pale blue surfaces, navy text, existing admin table/card patterns). Keep the admin creation form compact and clear, and show the expert's role, email, professional title, and bookable/active status in the admin list. The expert dashboard uses the same responsive visual system and presents upcoming meetings first, followed by report-review links and past meetings.

## Configuration dependency

The inspected project environment includes only the Supabase URL and publishable key, not a service-role key. Account creation will fail closed with a clear server error until `SUPABASE_SERVICE_ROLE_KEY` is configured in the server environment. The migration must also be applied to the project's Supabase database before the new directory, role detection, and expert dashboard can operate. The calendar integration must have a matching staff entry for each expert's configured calendar staff name.

## Validation

Use static inspection and the existing production build/typecheck; verify CSS/module and database field references in code. Do not create test users or mutate the shared database. Any missing Supabase schema or n8n calendar setup will be reported as a deployment prerequisite rather than simulated.
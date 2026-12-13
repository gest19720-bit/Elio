# Elio — the work behind your business

Elio is an owner-led small-business workspace built with HTML, CSS, vanilla JavaScript modules, Supabase Auth/Postgres/RLS, and server-side Edge Functions. The landing page, account flow, onboarding, and authenticated workspace now follow one owner-reviewed workflow.

## Rebuilt workspace

- Email/password signup and login with persistent Supabase sessions.
- Animated, responsive account screens and a three-step workspace setup.
- An owner’s dashboard connecting invoices, appointments, payroll drafts, MCP, the AI Agent, tasks, review decisions, and activity.
- Invoicing drafts with customer, line description, due date, currency, and manually recorded status. Elio does not send invoices or collect/verify payments.
- Scheduling records with local time conversion, optional customer links, and overlap warnings. The page does not sync an external calendar by itself.
- Manual payroll runs and pay entries. Elio performs no tax or net-pay calculations, payroll filing, or money transfers.
- MCP management continues through the existing OAuth/server implementation and its configured scopes.
- The AI Agent answers from business records and can turn a suggested next step into a task only after the owner reviews and saves it. Chat replies do not mutate records.
- Existing customer, task, follow-up, approvals, and activity records remain in place. Approving a follow-up records approval; it does not send email.

## Data setup and release status

The product files and additive migration are in this checkout. The hosted database migration and Edge Function update have not been applied or deployed from this session. New invoicing, scheduling, and payroll pages require `012_owner_workspace.sql`; the AI Agent’s new context requires redeploying `function-ai-assistant.ts`. Existing database records are not dropped by the migration.

Run the migrations in order in Supabase SQL Editor, including `012_owner_workspace.sql` after the existing migrations. Keep RLS enabled and apply the migration only to the intended project. The workspace database is owner-scoped; payroll entries contain manually entered names and amounts and should not include bank or government identity numbers.

## Local development

Run from the repository root in PowerShell:

```powershell
node dev-server.mjs
```

Then open `http://localhost:8000/signup.html`. Use HTTP rather than `file://` so ES modules and browser session persistence work.

Browser configuration uses `config.js` for the project URL and anon key. Never place the Supabase service-role key, Composio secrets, or `OPENAI_API_KEY` in browser files. The server loads local secrets from `.env`; `.env` must never be committed or served.

For the local MCP endpoint, the Node server also needs the server-only Supabase service-role key and MCP OAuth migrations installed. Do not expose that key to browser code.

## Project structure

Product files stay flat at the repository root. `mvp/` is a frozen reference snapshot and must not be edited or deployed.

- `index.html`, `signup.html`, `login.html`, `onboarding.html`: public and first-run experience.
- `dashboard.html`, `invoices.html`, `schedule.html`, `payroll.html`, and the other authenticated pages: workspace routes.
- `owner-work.js`, `*-service.js`, `app.js`: workspace renderers and data access.
- `001_*.sql` through `012_*.sql`: database migrations; `012_owner_workspace.sql` adds invoice, appointment, and manual payroll tables with RLS and explicit grants.
- `function-*.ts`, `oauth-*.js`, `mcp-api.js`: server-side AI, OAuth, and MCP handlers.

## Setup order

1. Configure Supabase Auth URL settings for local and deployed domains.
2. Apply `001_waitlist.sql` only if waitlist support is needed, then apply the documented product migrations in order (`002_elio_mvp.sql` through `012_owner_workspace.sql`).
3. Confirm `config.js` contains only the Supabase URL and anon key.
4. Create a new account at `/signup.html` and complete onboarding.
5. Deploy `function-ai-assistant.ts` after its context-query update; keep `OPENAI_API_KEY` server-side.
6. Verify signup, workspace isolation, module CRUD, owner-review states, and logout against a non-production test account before release.

There is no frontend build step or automated test runner. Local syntax or static checks do not verify Supabase RLS, Auth, Edge Functions, MCP OAuth, or production behavior.

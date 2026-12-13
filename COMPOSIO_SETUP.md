# Elio Composio connections

This is the Platform integration path: Elio users authorize their own Gmail, Google Calendar, and Google Sheets accounts. It is not the separate Composio For You/MCP-client path.

## What the code does

- `app.js` renders the three Google Workspace cards on `connections.html`.
- `composio-service.js` sends the signed-in Supabase access token to `/api/composio`.
- `composio-api.cjs` validates the Elio user, creates or reuses one Composio session per Supabase user, starts managed authorization, reports filtered connection status, discovers tools, and rejects non-read-only tool slugs.
- `009_composio_sessions.sql` stores only the Composio session ID mapped to the existing Supabase user ID. It does not store Google or Composio provider tokens.

The supported toolkit slugs are `gmail`, `googlecalendar`, and `googlesheets`. Individual tool slugs must be discovered at runtime; do not hardcode a guessed tool name.

## Supabase Dashboard -> SQL Editor

Run `009_composio_sessions.sql` in the existing Elio Supabase project after the earlier Elio migrations. Preserve existing `auth.users` IDs and customer data.

## PowerShell -> local server

Copy `.env.example` to `.env` and set these server-only values:

```powershell
Copy-Item .env.example .env
# Edit .env and fill:
# SUPABASE_URL
# SUPABASE_ANON_KEY
# SUPABASE_SERVICE_ROLE_KEY
# COMPOSIO_API_KEY
node dev-server.mjs
```

The service-role key and Composio project key must stay in `.env` or the server environment. Never put either in `config.js`, browser JavaScript, HTML, local storage, or a URL. Restart the server after changing `.env`.

Open `http://localhost:8000/login.html`, sign in, and open Connections. The browser must have a current authenticated Supabase session. If the endpoint returns 503, the response names missing server variables; if it returns 401, sign in again and retry.

## Vercel -> Environment Variables

Set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `COMPOSIO_API_KEY` for the deployed environment, then redeploy. The `/api/composio` route is declared in both `vercel.json` and `dev-server.mjs`.

## Google authorization

Use the Connect button for one app at a time. Elio opens the returned Composio Connect Link in a user-initiated tab, so popup blocking must be disabled for the Elio site. Complete Google consent, return to Elio, and refresh connection statuses.

Google may show `App is blocked`, `invalid_scope`, or an API-disabled error. Those are Google/Composio OAuth configuration issues: remove unnecessary scopes or use a verified custom OAuth app, enable the required Gmail/Calendar/Sheets APIs in the owning Google Cloud project, and reconnect the account. Google Calendar event reads require the appropriate Calendar scope, and Gmail full-message reads cannot rely on the metadata-only scope.

## What counts as connected

A session, Connect Link, or green status is not live provider proof by itself. A successful verification requires:

1. An authenticated Elio user.
2. The deployed or local `/api/composio` route returning status without configuration/auth errors.
3. A completed Google authorization for the specific toolkit.
4. Runtime discovery of a read-only tool for that toolkit.
5. One safe real provider execution returning a provider result and a non-empty Composio log/request ID.

Writes, sends, event changes, spreadsheet updates, and other high-impact actions remain unavailable until an explicit approval and allowlist workflow is implemented. Do not label an app fully live when only status or discovery has succeeded.

## Diagnostics

Start with the HTTP status and server response. Then inspect the Composio Dashboard logs using the request/log ID from a real execution. Keep the same project key and Elio user identity when reconnecting a provider account. Do not rotate credentials just because a provider account has expired; generate a fresh Connect Link and reconnect that account first.

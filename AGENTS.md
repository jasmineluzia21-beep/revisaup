<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Game rules (points, XP, levels, unlocks, achievements) live as pure functions in `src/lib/game/engine.ts`, tested in `src/test/engine.test.ts`. Why: logic stays testable apart from UI.
- Player progress is cached in localStorage; accounts optional (see sync rule). Why: play works signed out.
- Questions and clinical cases are generated per request by the AI gateway (`openai/gpt-6.1-terra`, Responses, strict JSON schema) in `src/lib/tutor.server.ts`. Why: endless varied content; terra is allowed by the workspace retention policy.
- Signed-in players' progress syncs to `public.game_progress` (jsonb state per user) from `src/lib/game/store.tsx`; localStorage stays as offline cache, and on sign-in the save with more XP wins. Why: play without account, continue across browsers with one.
- Topic review pages are generated from registered documentary evidence, persisted as scientific items, and cached locally only after checking item eligibility. Why: cross-session provenance and source suspension cannot be bypassed by an old cache.

- Scientific provenance and eligibility rules live in src/lib/science; sources and generated items are persisted in Cloud with server-controlled status. Why: model output cannot self-certify or bypass suspension.
- Official document monitoring runs exclusively in the hourly source-monitor App Workflow; database triggers invalidate dependent items on source changes and reports. Why: monitoring continues without an open browser and invalidation is atomic.

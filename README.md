# NexDB — Structure. Optimize. Elevate.

An AI-assisted database design workspace: write SQL, get live AI review (optimization /
vulnerability / redundancy flags), see your schema drawn out on a live canvas, collaborate with
your team, and browse & fork public "Debs" (schema repositories).

## Screens included
- **Login / Sign in** — email+password sign in, Google button, link to Sign up (no "Request Access")
- **Sign up** — create an account
- **Dashboard** — "My Debs", AI insight summary, team activity, leaderboard, system health
- **Workspace** — Monaco SQL editor, live drag-able ER schema canvas, AI Review panel, AI terminal chat, import/export schema.sql
- **Optimization Suggestion** — full detail view of a single AI suggestion (before/after diff, estimated gains)
- **Team Space** — active projects, teammates, live cluster chat
- **Explore Public Debs** — browse & fork community schemas
- **Settings** — profile, language (EN/FR), appearance, AI assistant behavior, notifications, security, danger zone (essentials only)

## Design system
- Palette: `signal` (electric blue), `structure` (teal), `alloy` (silver) — all three feed the
  `nexdb-metal` / `nexdb-gradient` used by the logo, primary buttons, active nav state and canvas
  connectors, so the logo isn't a separate asset — it's the source of the whole palette.
- Type: Space Grotesk (display), Inter (UI text), JetBrains Mono (code/data)
- Fully rebranded from the original "DIN" prototype to **NexDB**.

## Run it
```bash
npm install
npm run dev
```
Then open the printed local URL. Build for production with `npm run build` (outputs to `dist/`).

## Language
Use the globe toggle in the top bar (or the login screen) to switch between English and French.

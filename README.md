# WorkRadar

WorkRadar is an interactive, evidence-led delivery visibility demo for product and engineering managers. It uses the approved Premium Mixed Dark design and synthetic Northstar sample records.

## Public demo behavior

- No sign-in, database, API key, or external service is required. Jira, GitHub, and Slack are sample source labels only; none are connected.
- Every browser starts from the same immutable synthetic fixtures. Lens, scenario, assignments, completed items, snoozes, actions, and decisions are stored in versioned browser `localStorage` (`workradar.demo.v1`). One browser's changes are not sent to or shared with another visitor.
- Choose the visible **Reset demo** control (also available in the scenario menu) to clear local changes and restore the sample state. Clearing browser storage has the same effect.
- The app hydrates browser state before enabling controls, preventing a fast action from being overwritten by the saved visitor state during initial load.
- Vercel builds use the committed lockfile and do not depend on private files outside this project. `npm run build` generates CSS tokens from `tokens.json` before the Next.js production build.
- The daily briefing works deterministically with no key. To enable optional model-generated wording, set `OPENAI_API_KEY` in local `.env.local` and/or Vercel's server-side environment settings. `OPENAI_MODEL` optionally overrides the default `gpt-6-luna`. Never use a `NEXT_PUBLIC_` key name. See [.env.example](.env.example).
- The server sends only the synthetic WorkRadar fixtures to the OpenAI Responses API, requests schema-constrained output, checks every section's citations and certainty rules, and falls back to the deterministic summary on provider or validation failure. It does not generate decisions or dependency links.

## Run and verify

```bash
npm ci
npm run dev
```

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run start
```

The application uses Next.js App Router, TypeScript, Tailwind CSS, Lucide React, local Fontsource fonts, and synthetic fixtures. No environment variables are required for the full deterministic demo path.

## Implemented demo features

- Today, Priority Feed, Item Details / Impact Card, and Search routes.
- Search by work, teammate, milestone, and source record; feed filters and deterministic ordering.
- PM and EM lenses over the same evidence.
- Assign, Mark Done, Snooze, Undo, and explicit local decision recording with history/receipts.
- Normal, Stale, Conflict, Partial, and Error sample scenarios.
- Responsive navigation and browser-local persistence/reset/recovery.

Visitor actions modify only local demo state. There are no live Jira/GitHub/Slack integrations, shared persistence, or autonomous write-backs. Optional AI is invoked only when the visitor requests a briefing and a server-side `OPENAI_API_KEY` is configured.

## Design references

- [Implementation plan](implementation-plan.md)
- [UX and developer handoff](handoff.md)
- [Design tokens](tokens.json)
- Visual design references were removed from the workspace during cleanup; design direction remains documented in the handoff and tokens.

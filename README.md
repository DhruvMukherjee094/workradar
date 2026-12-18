# WorkRadar

**Delivery clarity for product and engineering managers.** WorkRadar is an evidence-led decision-support MVP that brings work updates, delivery risks, and blockers into one manager-facing view.

[GitHub repository](https://github.com/DhruvMukherjee094/workradar) · **Deployment:** not yet deployed to Vercel.

## The problem

Delivery context is scattered across work items, code reviews, and conversations. Managers spend time piecing together what changed, what needs attention, and who is waiting on a decision. WorkRadar organizes that context and makes clear which statements are confirmed, inferred, or still need confirmation.

## What you can do

- **Today** (`/today`): review top work, recent changes, immediate attention, and blocked teammates.
- **Priority Feed** (`/priority`): filter a deterministic, evidence-led list by team, review reason, and sample time.
- **Search** (`/search`): find work, people, milestones, and source IDs, then open the related WorkRadar detail.
- **Impact Card** (`/items/ID-API-CONTRACT`): inspect source evidence, uncertainty, possible milestone impact, response trade-offs, and the local decision history.
- **Take local actions:** assign work, mark it done, snooze it, or record a human-confirmed decision. Changes have receipts and stay in the current browser.
- **Explore sample states:** switch between Normal, Stale, Conflict, Partial, and Error scenarios.

### Review captures

These are actual mobile-width implementation review screenshots included in the repository:

![WorkRadar Today dashboard at mobile width](screens/implementation-review/final-qa/360-today.png)

[Impact Card review capture](screens/implementation-review/final-qa/360-impact-card.png) · [Search review capture](screens/implementation-review/final-qa/360-search.png)

## AI briefing

The daily briefing works without an API key using a deterministic summary from the synthetic fixtures. Optionally, configure a server-side OpenAI API key to generate structured briefing text. WorkRadar validates the output and its source citations, enforces the confirmed-versus-inferred boundary, and falls back to the deterministic summary if the provider is unavailable or the response fails validation. AI does not create decisions or dependency relationships.

## Synthetic data and privacy

All people, projects, work items, source records, timestamps, and scenarios are synthetic. Jira, GitHub, and Slack are source labels in sample data only; **no external systems are connected and no external write-back occurs**. The demo requires no sign-in or database.

Each browser starts from the same immutable sample fixtures. That browser’s lens, scenario, assignments, snoozes, actions, and decisions are saved in versioned local storage. Visitors do not share changes with one another. Use **Reset demo** to restore the initial sample state.

## Technology and architecture

- Next.js App Router and TypeScript
- React, Tailwind CSS, and Lucide React
- Manrope, Inter, and IBM Plex Mono fonts bundled locally
- Immutable synthetic fixtures and typed domain logic
- Browser-local persistence; optional server-only OpenAI briefing endpoint
- `tokens.json` as the design-token source, with generated CSS from `scripts/generate-tokens.mjs`

```text
app/                 Routes, shared app layout, and optional briefing API
src/components/      Reusable shell, UI, dashboard, item, and search components
src/domain/          Types and deterministic business rules
src/data/            Immutable synthetic records and scenario data
src/services/        Browser-local storage and briefing validation/provider logic
tests/               Domain and service tests
scripts/             Token generation
docs/                PRD, discovery decisions, handoff, and implementation plan
screens/             Actual implementation review captures
```

## Run locally

Requirements: Node.js compatible with the Next.js version in `package.json` and npm.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000/today](http://localhost:3000/today). The demo path works with no environment variables and does not require external services.

Run the project checks:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Optional AI configuration

Copy `.env.example` to `.env.local` and set `OPENAI_API_KEY` on the server. `OPENAI_MODEL` may optionally override the configured default. Keep the key server-side: do not use a `NEXT_PUBLIC_` variable or commit `.env.local`. For a hosted deployment, configure the variable in the host’s server environment settings. AI is optional; the deterministic summary remains available without it.

## Project documents

- [PRD v1.2](docs/WorkRadar_PRD_v1.2_Final.docx)
- [Step 1 Closeout & Decision Register](docs/WorkRadar_Step_1_Final_Closeout_and_Decision_Register.docx)
- [UX and developer handoff](docs/handoff.md)
- [Implementation plan and current status](docs/implementation-plan.md)
- [Design tokens](tokens.json)

The repository is public, but **a Vercel deployment and public deployment URL have not been created**.

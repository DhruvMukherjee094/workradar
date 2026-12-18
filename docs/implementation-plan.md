# WorkRadar implementation plan

**Status: Interactive browser-local MVP implemented; public deployment has not been performed.** This plan uses PRD v1.2, the Step 1 Closeout & Decision Register, and approved designs as sources of truth. The demo works without authentication, a database, API keys, or external services. Every browser starts from the same immutable fixtures and stores only its own versioned local state.

## 1. Workspace review and current deliverables

The workspace contains the [PRD v1.2](WorkRadar_PRD_v1.2_Final.docx), [Step 1 decision register](WorkRadar_Step_1_Final_Closeout_and_Decision_Register.docx), [handoff](handoff.md), this implementation plan, root-level [`tokens.json`](../tokens.json), and a Next.js 16 App Router app with TypeScript, Tailwind CSS 4, Lucide React, local Fontsource fonts, and a lockfile. App routes are `/today`, `/priority`, `/items/[id]`, and `/search`. Shared shell/UI components live in `../src/components/`; types, fixtures, and services are separated under `../src/domain/`, `../src/data/`, and `../src/services/`. CSS tokens are generated from root-level `tokens.json` by `../scripts/generate-tokens.mjs`. Original approved raster exports were removed at the user's request; current QA captures are in `../screens/implementation-review/final-qa/`. The public GitHub repository is [DhruvMukherjee094/workradar](https://github.com/DhruvMukherjee094/workradar), with the current `main` branch published. No CI pipeline or Vercel project is configured.

The [source handoff](handoff.md) and root-level [`tokens.json`](../tokens.json) retain the approved design direction and screen specifications. The original approved UX raster exports are not packaged; actual implementation review screenshots are retained in `../screens/implementation-review/final-qa/`.

The source documents establish an assignment MVP, not validated market demand or measured delivery outcomes. All people, work, source IDs, timestamps, conflicts, and milestones in this package are synthetic. No Jira, GitHub, or Slack connection exists or is implied.

## 2. Review findings and decisions

- Retain the Premium Mixed Dark direction and Manrope / Inter / IBM Plex Mono roles. Tokens define named semantic colors and component states; [`handoff.md`](handoff.md) explains their use. The contrast audit is design-token math, not a substitute for checking rendered text, focus indicators, opacity, or actual assets.
- The dashboard must answer top work, changes, immediate attention, and blockers in that order. Do not turn this into a generic metrics dashboard.
- `WEB-482` Checkout recovery and `PR-841` Identity API are separate unless an explicit, cited fixture record links them.
- `PR-841` In Review is confirmed. Mobile beta impact is inferred. Whether the contract still blocks downstream work needs confirmation. No inferred edge may be rendered as a confirmed dependency.
- The demo date is frozen at 17 Dec 2026. Use Sample snapshot 17 Dec 2026 and Synthetic demo data Not connected ; never use live-sync wording.
- Assign, Mark Done, Snooze, search, local decisions, PM/EM lens, and all specified data states are in MVP scope. Actions alter only browser-local demo overlays and are logged. There is no external write-back.
- Optional AI can draft summaries/responses from synthetic records only. The application must work without a key, with deterministic fallback text. Model output cannot create graph edges, claims without evidence, or decisions.
- Reference exports are illustrative raster images. Do not describe them as editable source files or implementation screenshots.

## 2.1 Delivery status boundaries

| Category | Current status and implementation rule |
|---|---|
| Implemented application behavior | Shared responsive shell; four routes; interactive search/feed; PM/EM lens; five data scenarios; local Assign/Done/Snooze/Undo; confirmed local decision history; generated tokens; typed fixtures; versioned browser storage and reset/recovery. |
| Browser-local demo behavior | Each browser profile stores lens/scenario/actions/decisions in `localStorage`. A fresh or cleared browser returns to Normal sample. Controls remain inert until saved state hydrates. No cross-visitor data sharing occurs. |
| AI briefing behavior | Optional server-side OpenAI Responses integration is implemented behind `OPENAI_API_KEY`; deterministic briefing remains the default and fallback. Model text is schema-constrained and checked against fixture evidence, with no model-written actions or dependency edges. |
| External system behavior | None. No actual Jira/GitHub/Slack connection or write-back is in MVP scope. |
## 3. MoSCoW scope

### Must have (MVP)

1. Shared desktop-first shell and Today, Priority Feed, Item Details / Impact Card, Search, and state-preview screens.
2. Dashboard answers the four manager questions; rows show source and timestamp.
3. Deterministically ordered Priority Feed with a visible Need review reason per item; no numeric priority or employee score.
4. Impact Card with confirmed facts, explicit dependencies when sourced, inferred effect and confidence, missing confirmation, two response options with trade-offs, and human-confirmed local decision logging.
5. Search by work title, owner, milestone, or source ID; filters and no-results recovery.
6. Assign, Mark Done, and Snooze with confirmation, local persistence, visible receipt, and undo where practical.
7. PM and EM lenses over the same records. The lens may change framing and ordering, never remove evidence.
8. Synthetic Normal, Loading, Empty, Error, Partial, Stale, Conflict, and Success scenarios; all non-normal state scenarios clearly labeled as demonstrations.
9. Browser-local versioned persistence for lens, scenario, actions, and decisions; reset and malformed-storage recovery.
10. No API key requirement, no connector claims, no autonomous write-back, no productivity scoring.
11. Accessible keyboard interactions, AA text/control contrast, and responsive layouts preserving evidence and caveats.

### Should have

- Optional server-side LLM adapter for summaries and response drafts with structured output and factual-claim validation. Feature is off/fallback-safe when provider configuration is absent.
- Small, evidence-supported team workload context in the EM lens. Omit if fixture evidence does not support it.
- A compact decision/action history visible from relevant work details.

### Could have

- Additional response drafts or a follow-up reminder choice if the approved PRD supports it and the core interaction remains clear.
- Extra demo fixtures beyond the five reviewed screens.

### Won't have in this assignment MVP

Live Jira/GitHub/Slack integrations; external write-back; autonomous decisions; productivity/person rankings; predicted delivery dates; a numeric AI score; team-shared accounts or database; replacing a source-of-truth work tracker; unsupported dependency graphs.

## 4. Recommended application structure

```text
work-radar/
  docs/                               # PRD, Step 1 register, handoff, implementation plan
  README.md
  tokens.json                         # remains at the repository root
  public/fonts/                         # licensed font files, if available
  # Use docs/handoff.md + root tokens.json; approved raster exports were removed.
  src/app/
    layout.tsx                          # global metadata, fonts, theme
    (workspace)/layout.tsx              # shared shell
    (workspace)/page.tsx                # Today Dashboard
    (workspace)/priority/page.tsx
    (workspace)/items/[itemId]/page.tsx
    (workspace)/search/page.tsx
    (workspace)/states/page.tsx         # demo/QA, not primary navigation
    error.tsx / not-found.tsx
    api/briefing/route.ts                # optional server-only model adapter
  src/components/{shell,ui,states}/
  src/features/{dashboard,priority-feed,impact-card,search,item-actions}/
  src/domain/{types,claims,dependencies,priority}/
  src/data/fixtures/                     # immutable synthetic records
  src/services/{summaries,persistence}/
  src/styles/{tokens.css,globals.css}
  tests/{unit,components,e2e}/
  .github/workflows/ci.yml
```

Use the current supported Next.js App Router with TypeScript and one committed lockfile. Route composition and immutable fixture reads can use Server Components. Inputs, filters, lens/scenario controls, menus/dialogs, actions, and browser persistence need client boundaries. Recommended small dependencies: `lucide-react` for icons, `zod` for storage/model boundaries, Vitest for domain tests, Testing Library + `user-event` for interactions, and Playwright for a short end-to-end path. Do not add a UI kit or database without a demonstrated requirement.

## 5. Routes and hierarchy

| Route | Screen and hierarchy |
|---|---|
| `/` | Shared shell synthetic snapshot banner Top work What changed Needs attention Who is blocked |
| `/priority` | Shell filters ordered feed visible review reason row action menu |
| `/items/[itemId]` | Shell item summary/actions What we know and What could happen columns evidence/uncertainty two response choices confirmation and local decision receipt |
| `/search` | Shell search field/scope provenance-led results empty/no-results recovery |
| `/states` | Shell scenario selector loading, empty, error, partial, stale, conflict, success examples; hidden from primary nav |

Keep selected lens, search/filter context, and workspace shell consistent across routes. Returning from an item should preserve the originating query/filter where possible.

## 6. Data and behavior boundaries

Use typed synthetic `SourceRecord`, `WorkItem`, `Milestone`, explicit `DependencyEdge`, `Claim`, `ImpactAssessment`, `DemoScenario`, `ActionLogEntry`, and `DecisionLogEntry` records. Every source record includes a local ID, source label, sample external-looking ID, observed time, freshness, and normalized fields. Every factual claim cites one or more record IDs. An inferred claim also carries rationale and confidence. Do not infer a dependency from shared words or proximity.

Keep source fixtures immutable. Apply Assign/Done/Snooze and recorded decisions as validated local overlays. Store lens, scenario, overlays, action log, and decision log in versioned `localStorage`; validate on read and recover safely from invalid data. State clearly that this is local to this browser and is not shared with a team.

### AI boundary

The no-key path uses deterministic summaries and response drafts. When `OPENAI_API_KEY` is configured only in the server environment, send synthetic records only; request structured sections and record citations. Validate the schema, exact allowed source IDs, grounded entity/ID/number text, and the inferred Mobile beta uncertainty boundary before rendering. Reject invalid output, never permit model-created dependency edges or decisions, and fall back deterministically on missing configuration, timeout, provider failure, or invalid output. `OPENAI_MODEL` is an optional override; the default is `gpt-6-luna`. Do not store secrets in client code or fixtures.

## 7. Navigation and interaction requirements

- Primary nav: Today, Priority Feed, Search. Global controls: workspace, PM/EM lens, synthetic-data status, demo scenario/reset menu, profile.
- Feed filters: team, review reason, and update/freshness window. Show why each row needs review and expose deterministic sort behavior.
- Search: `/` focuses; Enter runs; Escape clears/closes. Search title, owner, milestone, source ID. Result opens WorkRadar details, never implies external navigation.
- Assign: select synthetic teammate confirm local owner overlay and actor/time log success feedback and undo.
- Mark Done: confirm local status overlay and log remove from open results undo.
- Snooze: select duration/date local overlay and log hide until time and show snoozed status undo.
- Decision: select/edit/reject one of two drafts show trade-off separate confirmation append local log; no action occurs from a draft selection alone.
- Demo menu: Normal, Stale data, Conflicting data, Source error; reset actions/decisions; restore fixture state. Explain that scenario changes are synthetic.
- Every menu, dialog, toast, and result has keyboard support, visible focus, accessible name, and appropriate status announcement.

## 8. State and responsive behavior

Loading keeps the shell and uses layout-matched skeletons without invented values. Empty states state what is empty and offer a recovery action. Error identifies a demo-source failure and last-known sample time, not a real connector outage. Partial preserves valid records and names missing information. Stale shows last-known value and age. Conflict shows both values, sources, and times without silently choosing one. Action and decision success identify the local effect, actor/time, and undo where applicable.

At 1440x1024 preserve the supplied composition. Below 1280 compact navigation if required. Below 1024 stack dashboard sections in the four-question order and use a nav drawer. On narrow screens stack Impact Card columns and keep evidence, timestamps, certainty, stale/conflict caveats, and human approval visible; do not clip tables or controls.

## 9. Accessibility and design-system implementation

Implement root-level [`tokens.json`](../tokens.json) as CSS custom properties. Use supplied type roles and licensed font files when available; otherwise use the specified fallbacks. Use semantic headings/landmarks, keyboard-operable controls, restored dialog focus, reduced-motion support, non-color certainty/severity labels, and WCAG AA contrast for actual rendered text and controls. The contrast ratios in `tokens.json` must be rechecked against the final rendered states, especially focus, disabled, hover, and overlays. Use Lucide line icons with text/accessibility labels; external brand marks are unnecessary.

## 10. Local, GitHub, and Vercel plan

After implementation approval, select and pin a currently supported Node LTS compatible with the selected Next.js release, scaffold the App Router/TypeScript project, commit a single lockfile, and document `dev`, `build`, `start`, `lint`, `typecheck`, `test`, and `test:e2e` commands. The app must run locally with no environment variables and without network access for the demo path. Keep optional model credentials in server-only environment configuration.

The public GitHub repository is [DhruvMukherjee094/workradar](https://github.com/DhruvMukherjee094/workradar), and `main` contains the implemented MVP. GitHub CI is not configured. No Vercel project is linked and no public deployment exists. Before deployment, confirm the intended Vercel account/team and project, then configure Preview and Production deployments from the chosen branch. Do not claim a public URL until a deployment has been completed and smoke-tested.

## 11. Practical test strategy

Keep assignment-time testing focused:

- Unit tests: deterministic ordering, explicit dependency graph, claim validation, PM/EM selectors, scenario transformations, action state transitions, local-storage validation/recovery.
- Component interaction tests: search/filter, lens, scenario menu, action confirmation/undo, response selection/edit/approval, accessible success/error announcements.
- A small Playwright path: Dashboard risk cited evidence select response confirm local decision; core Assign/Done/Snooze; reload persistence; Search no-results; switch stale/conflict scenarios.
- Required checks: lint, typecheck, production build.

Domain unit tests cover ordering, search, scenarios, actions, decision history, evidence validation, and local-storage recovery. Focused browser verification was performed for key user journeys. A public Vercel URL smoke test remains outstanding until a deployment exists.

## 12. Phases and phase exit criteria

| Phase | Work and dependencies | Definition of done |
|---|---|---|
| 0. Approve and resolve | Approve this plan; settle provider/model only if optional AI is enabled; decide GitHub/Vercel destination before remote work. | Scope and open decisions recorded; no unresolved blocker is silently assumed. |
| 1. Foundation | **Complete.** Existing scaffold, runtime, tokens/fonts, routes, shared shell, responsive primitives, and synthetic fixtures are in place. Visual review captured the four routes at 1440Ã—1024 and 390Ã—844. A mobile Priority Feed action-menu placement issue was corrected so the menu sits beside the row badge. | All four routes render the shared shell; synthetic/not-connected label is consistent; responsive navigation and layouts reviewed; lint, typecheck, and production build pass. No business workflow is claimed complete. |
| 2. Domain/demo data | Typed fixtures, timestamps/freshness, explicit graph, deterministic ranking, scenario transforms, storage schema. | Fixtures match the handoff; no unsupported edge; unit tests cover validators/order/scenarios/storage recovery. |
| 3. Core screens | Dashboard, feed, Impact Card, Search, PM/EM lens, all local actions and decision confirmation. | Required content and interactions work from the same fixture set; cited facts and inferred claims stay distinct; interaction tests pass. |
| 4. States and accessibility | Loading/empty/error/partial/stale/conflict/success, responsive layouts, keyboard and screen-reader behavior. | All specified scenarios are reachable and honest; no clipped evidence at target breakpoints; accessibility review and focused E2E path pass. |
| 5. Optional AI | Only after provider/model choice; server adapter and claim validation. | No-key use remains complete; invalid/model-failure path falls back; no unsupported claims or model-written edges; secrets remain server-side. Skip this phase if no provider is approved. |
| 6. Delivery | Build-ready; deployment remains external. README covers the public demo's no-login, no-secret, browser-local behavior. | Vercel deployment, public URL smoke test, and GitHub CI are not configured or claimed complete. |

## 13. Requirement screen/feature acceptance test

| Requirement | Screen/feature | Acceptance test |
|---|---|---|
| Understand top work today | Dashboard: Top work card | Shows one top item, owner, due context, source ID/time and a route to detail. |
| See what changed | Dashboard: chronological update list; Feed | Each change has source, observed time, and concise change text; stable order on repeated runs. |
| Find immediate attention | Dashboard: Needs attention; Feed | Risk explains its review reason and leads to Impact Card; priority is not an opaque score. |
| See who is blocked | Dashboard: Who is blocked | Each person row names what is awaited, how long/when known, and cited source/time; no ranking. |
| Inspect evidence/dependencies | Item Details / Impact Card | Explicit graph only contains recorded edges; unknown relationship is labeled missing/inferred, never confirmed. |
| Separate fact, inference, unknown | Impact Card and all risk summaries | PR-841 In Review is confirmed; beta effect inferred; blocker confirmation explicitly needed. |
| Choose a human response | Impact Card | Two drafts show trade-offs; selection alone does not log; separate confirmation logs locally. |
| Assign / Mark Done / Snooze | Dashboard, Feed, item action menu | Each action confirms, updates local overlay, emits receipt/log, persists after reload, and offers undo where defined. |
| Search work/owner/milestone/source | Search | Each supported field returns fixture-backed result; no result offers clear/broaden recovery. |
| Shared PM/EM data | Shared shell and all screens | Toggle changes framing/order only; both lenses retain same evidence and people. |
| No fake integrations | Shell, source records, states | UI always states synthetic/not connected; demo source error is not described as a real outage. |
| Honest freshness and conflicts | Dashboard, Feed, Search, states | Stale shows timestamp/age; conflict shows both source values/times; partial names missing source. |
| No-key usability and optional AI | Summary service | Run with no environment variables; fallback is complete; invalid optional output is rejected. |
| No employee surveillance | All screens/data | No productivity score/ranking, activity-derived judgment, or unsubstantiated workload conclusion. |
| Desktop and responsive behavior | All screens | Visual/interaction review at 1440x1024 and narrower layouts confirms readable content and reachable actions. |
| Keyboard and contrast | Shared components/states | Keyboard-only path works; focus is visible; final rendered text/control pairs meet AA. |
| Local persistence and recovery | Demo controls | Actions/lens/scenario/log survive reload; malformed stored data recovers without app crash. |
| GitHub/Vercel readiness | Delivery workflow | CI runs required checks; preview and production configuration are documented after destination is supplied. |

## 14. Unresolved decisions and risks

1. **AI provider/model:** not named in source requirements. Keep AI optional and provider-neutral until explicitly chosen; no blocker to a useful no-key MVP.
2. **Synthetic dependency edge:** no source currently confirms that PR-841 blocks the Mobile beta. Keep the relationship inferred and say confirmation is needed. Do not manufacture a record to make the risk look certain.
3. **Conflict fixture authority:** approve which system is authoritative for each conflicting field before implementing resolution guidance. Until then, show both values and timestamps without choosing.
4. **Deployment target:** the GitHub owner, repository, and `main` branch are established. Vercel team/project and production deployment settings remain to be selected before deployment.
5. **Font licensing/assets:** font files are not bundled. Confirm allowed font distribution or rely on named system fallbacks.
6. **Raster exports:** high-fidelity references are not editable design-source documents and do not prove implementation behavior. Browser-rendered comparison comes after coding approval.

## Current phase exit report

The interactive browser-local demo is implemented and published in the public GitHub repository. It includes Search and feed filters, PM/EM lenses, local Assign/Mark Done/Snooze/Undo, Impact Card decision confirmation/history, synthetic scenarios, versioned localStorage with reset and malformed-data recovery, and an optional server-only OpenAI briefing with deterministic fallback. The original approved raster exports were removed during earlier cleanup; text and token specifications remain. Browser review covered Today, Priority, and Item Details at desktop-sized viewport; all four routes were reviewed at 390×844. Prior 360px captures cover Today, Search, and Item Details; the 360×800 viewport and full mobile action/dialog paths were not completed in that review. Available screenshots are listed under `../screens/implementation-review/final-qa/`. `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd test` (13 passing), and `npm.cmd run build` passed. A configured-key live provider test, desktop Search review, complete 360×800 mobile workflow review, keyboard-only/accessibility audit, and public Vercel deployment/public URL smoke test remain outstanding.

**Next phase:** choose the Vercel account/team and project, then set up a deployment and public URL smoke test. Preserve browser-local isolation and synthetic/not-connected attribution. Live Jira/GitHub/Slack integrations remain out of scope.

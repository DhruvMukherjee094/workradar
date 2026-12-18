# WorkRadar UX and developer handoff

## Status and source of truth

Implement against the [PRD v1.2](WorkRadar_PRD_v1.2_Final.docx), [Step 1 Closeout & Decision Register](WorkRadar_Step_1_Final_Closeout_and_Decision_Register.docx), this handoff, and the root-level [`tokens.json`](../tokens.json). The assignment is a single-user manager-facing delivery visibility and decision-support MVP. Product Managers are primary; Engineering Managers are secondary. Both see the same synthetic records through different lenses.

The approved raster UX exports were removed from the workspace during cleanup. Actual mobile implementation review captures are retained under [`../screens/implementation-review/final-qa/`](../screens/implementation-review/final-qa/). This handoff and [`tokens.json`](../tokens.json) retain the design direction, content hierarchy, and interaction requirements; use these editable text/token sources for future implementation work.

All people, project names, source IDs, timestamps, and scenarios below are synthetic. GitHub, Slack, and Jira describe fixture provenance only. The application is not connected to these services.

## Product promise and language

In seconds, a manager should see the top work, material changes, the most important review, and who is blocked. The differentiator is evidence-led decision support: show what is known, what is inferred, what needs confirmation, and the human options.

Use the persistent labels **Synthetic demo data - Not connected** and **Sample snapshot - 17 Dec 2026**. Avoid live, synced, connected, or autonomous language. Do not display employee productivity scores, rankings, activity monitoring, unsupported delivery dates, or an AI priority score.

## Visual direction and typography

Use the Premium Mixed Dark tokens in [`../tokens.json`](../tokens.json): midnight-indigo navigation, layered charcoal-indigo workspace, cobalt actions, coral critical/high signals, amber due/stale, lavender inferred/conflict, and blue confirmed facts. Use semantic text labels and icons with color. Keep the supplied type roles: Manrope for display headings, Inter for UI/body, IBM Plex Mono for source IDs. No gratuitous gradients or neon. Token contrast ratios are a starting audit; final rendered text, borders, focus states, badges, and overlays still require WCAG AA checks.

## Shared application shell

At 1440x1024, use a fixed left navigation rail (260 px), compact top bar (82 px), and content max width near 1180 px. Keep these elements in the same positions on every screen:

1. WorkRadar mark and workspace selector (synthetic Northstar workspace).
2. Primary nav: Today, Priority Feed, Search. Highlight the current route.
3. Role lens toggle: PM / EM, with the current lens named accessibly.
4. Snapshot date and "Synthetic demo data - Not connected" status, always visible.
5. Profile: Maya Patel, Product Manager in PM lens; Jordan Lee, Engineering Manager in EM lens.
6. Demo controls entry for scenario switch/reset. The state-preview screen can expose the selector inline too.

The lens changes ordering and framing only. It must not remove records, people, source evidence, risk caveats, or actions. Use "Northstar" consistently as the sample workspace. The two lenses share one fixture dataset and local action log.

## Screen 1 Today Dashboard (`/`)

### Purpose and hierarchy

Answer these four questions on the first view, in order: what is top work, what changed, what needs immediate attention, who is blocked. Use one prominent top-work card, a compact chronological changes panel, a distinct attention card, and a respectful blocked-people list. Avoid vanity KPI tiles and charts without a decision purpose.

### Content contract

- **Top work today:** `Checkout recovery plan` (`WEB-482`); owner Priya Nair; due today; Jira sample record observed 8:24 AM. Show the source ID and timestamp. This item is separate from the Identity API risk below unless a cited fixture link exists.
- **What changed:** show `Identity API contract review` (`PR-841`) moved to `In Review`, with GitHub fixture label and observed time. Show the Slack fixture `SLACK-817` with its update and observed time. Each update has a source chip/ID and timestamp.
- **Needs immediate attention:** use the exact headline **Identity API contract review needs confirmation**. Supporting statement: **The Mobile beta milestone may be affected if the contract remains unresolved.** Label the milestone effect **Inferred** and state that downstream blocking status needs confirmation. The action opens the Impact Card.
- **Who is blocked:** synthetic examples include Leo Chen (awaiting schema decision; 1 day; Slack `#proj-checkout`, `SLACK-812`, 8:12 AM) and Amina Yusuf (waiting for test environment; 4 hours; Jira `WEB-517`, 8:24 AM). These durations are synthetic fixture values. Do not rank people.

### Components and interactions

`DashboardPage` -> `TopWorkCard`, `ChangeList`/`ChangeRow`, `AttentionCard`, `BlockedList`/`BlockedPersonRow`, `ItemActionMenu`, `DemoStatus`. `TopWorkCard` and `AttentionCard` open item details. Change rows open the related detail panel. Blocked rows link to cited sample item. Row action menu offers applicable Assign, Mark Done, Snooze actions with confirmation, local receipt, and undo where available. Dashboard update after an action is derived from the local overlay.

### States

Loading: stable shell plus four layout-matched skeleton sections. Empty: explain that no open work or review signal matches the selected sample scope and offer reset/broaden. Partial: render available sections with a clear Some sample data is missing note. Stale: show last-known snapshot and age. Error: use the synthetic source-error scenario label, never an integration outage message. Success: local action receipt and updated row.

## Screen 2 Priority Feed (`/priority`)

### Purpose and hierarchy

Provide a reasoned, deterministic queue of items needing a decision or evidence check. The line ** Need review = a decision or evidence check is required ** explains the label. Need review is not a priority score or a synonym for high priority.

### Layout and content

Shared shell page title and compact filters short sorting explanation stacked rows. Filters: team, review reason, freshness/updated period. Each row shows item title/ID, status/priority label where supported, owner, one-line reason, freshness/source, and overflow menu. Use the same synthetic set as Dashboard. Include five visible sample rows and reasons such as decision needed, inferred impact, stale evidence, source conflict, or blocked work; ensure each reason maps to an actual fixture/scenario, not an invented fact. The feed's top Identity API row uses `PR-841`, In Review , and an inferred mobile beta effect with an explicit Needs confirmation cue.

### Interactions and states

Filters update the list and empty result state while preserving the query in route state. Row click opens Item Details. Overflow menu offers applicable Assign, Mark Done, Snooze. Keyboard arrows move between rows where appropriate; Enter opens; menu actions have accessible labels. Loading uses row skeletons. Empty shows which filter removed results and a clear-filters action. Stale/partial/conflict states retain per-item badges and provenance. Success toast confirms local changes and offers undo where applicable.

## Screen 3 Item Details / Impact Card (`/items/[itemId]`)

### Required content and certainty

The sample Identity API card must use this exact content:

**Headline:** Identity API contract review needs confirmation 

**Supporting statement:** The Mobile beta milestone may be affected if the contract remains unresolved. 

**Confirmed:** GitHub PR `#841` moved to `In Review`.

**Inferred:** Mobile beta may be affected.

**Needs confirmation:** Whether the contract is still blocking downstream work.

Do not claim the milestone is at risk as a confirmed fact. Do not create a confirmed dependency edge. The sample must explicitly say no confirmed dependency link is recorded.

### Layout and component tree

Use a balanced two-column card below a concise title/status/action header:

- Left column, **What we know**: confirmed source fact with blue `Confirmed` label; source name/ID and observed time; explicit dependencies only when fixture-backed; a missing-information row, labeled `Needs confirmation`; compact evidence timeline/expandable source context.
- Right column, **What could happen**: possible Mobile beta effect with lavender `Inferred` label; rationale and confidence; no confirmed dependency link; two selectable response cards, each with concise action and trade-off; human decision CTA.
- Below columns: evidence timeline and local decision/action history, collapsible if space is tight.

`ItemDetailPage` -> `ItemHeader`, `ItemActionMenu`, `KnownFactsPanel`, `EvidenceRow`, `DependencyList`, `MissingInfoCallout`, `PossibleImpactPanel`, `ConfidenceLabel`, `ResponseOption` 2, `DecisionConfirmDialog`, `DecisionLog`.

The two response options are sample suggestions, not approved actions: (1) "Ask the API team to confirm contract status and timing"; trade-off: "Fast clarity - interrupts the team". (2) "Review Mobile beta scope if confirmation does not arrive"; trade-off: "Protects the milestone - may reduce scope". Do not imply either choice has been executed.

### Interaction and states

Selecting a response only selects it. Edit changes the local draft. Reject records a human rejection only after confirmation. Record decision is disabled until a response is selected/edited; it opens a separate confirmation dialog that states the record is local to WorkRadar. On confirm, append actor/time/choice to local decision log, announce success, and show undo if supported. No source system is updated. Assign/Done/Snooze remain available in the item menu when applicable.

Loading uses evidence and response skeletons. Missing source shows an explicit unknown/needs-confirmation callout. Partial preserves known facts and names absent data. Stale retains last-known fact and timestamp with amber age. Conflict shows both source assertions, IDs, and times. Error state offers return to Feed. Success shows the recorded local choice and timestamp.

## Screen 4 Search (`/search`)

### Layout and behavior

Shared shell prominent command-style search field scope chips (work, owners, milestones, source IDs) results with title, type/status, owner, relevant source, freshness/time, synthetic marker. Support title, owner, milestone, and source ID queries. `/` focuses search; Enter submits; Escape clears/closes suggestions. Back from a result retains query/scope.

Use synthetic records including `PR-841`, `WEB-482`, `WEB-517`, and the Mobile beta milestone. Example results: Identity API contract (`ID-API-CONTRACT`), Leo Chen (`P-LEO-CHEN`) waiting on the schema decision, and Mobile beta Dec 22 (`MOB-BETA-DEC22`). Show supporting records `PR-841` / `SLACK-817` / `SLACK-812` and their observed times. A possible milestone relationship remains inferred with no confirmed dependency link. Never imply a search result is fetched from a live connector.

No-results text should echo the query (e.g. No results for billing webhook ) and offer Clear query and Broaden scope. An empty-workspace scenario explains that the sample workspace has no records and offers Restore sample data. Loading shows result skeletons; errors preserve the query and offer Retry against the local demo; stale/conflict badges stay attached to the result that has the issue.

## Screen 5 Data-state gallery (`/states`, not primary navigation)

Use the shared shell and a visible Demo scenarios label. Show six scenario cards/sections, each designed as a real product state rather than a visual mood board:

1. **Loading:** skeletons for Dashboard/Feed; no fabricated values.
2. **Empty:** No work needs review in this sample scope with clear filters/restore controls.
3. **Source error (simulated):** identify the unavailable *sample source* and last-known sample time; explicitly say no external connection is active.
4. **Partial:** keep valid records visible and name missing fields/source data.
5. **Stale:** last-known value with sample timestamp and age; amber stale label.
6. **Conflict:** show two values for the same field with both fixture source IDs/times (e.g. synthetic Jira `In Review` vs synthetic Slack `In Progress` for `WEB-482`); say Conflicting sample updates and do not silently choose.

Also demonstrate a success toast: Decision recorded in WorkRadar with local actor/time. Provide a scenario selector for Normal, Stale data, Conflicting data, and Source error; Loading/Empty/Partial/Success can be previewed on this screen. Every scenario remains explicitly synthetic. The gallery controls are for QA/demo and do not imply real service state.

## PM and EM lens definitions

The PM and EM views use the exact same record IDs, source evidence, people, actions, and caveats.

- **PM lens (Maya Patel):** top-level order emphasizes delivery commitments, scope decisions, milestone context, release risk, and cross-team coordination. On the sample Dashboard, top work and Mobile beta possible impact are prominent.
- **EM lens (Jordan Lee):** order emphasizes engineering blockers, ownership, contract/test-environment dependencies, and technical follow-up. Blocked work can move higher, but the milestone inference and all source evidence remain visible.

Lens switch updates headline framing/order immediately, persists locally, and is reflected on every route. It never claims distinct permissions, separate datasets, or role-specific source connections. Do not display unsubstantiated workload conclusions.

## Shared reusable components and states

Use semantic names that map to the tokens:

- `AppShell`, `PrimaryNav`, `WorkspacePicker`, `RoleLensToggle`, `SnapshotStatus`, `DemoControlMenu`, `ProfileMenu`.
- `PageHeader`, `SurfaceCard`, `PriorityBadge`, `CertaintyBadge`, `FreshnessBadge`, `SourcePill`, `SourceAttribution`, `Timestamp`, `EmptyState`, `InlineError`, `Skeleton`, `Toast`, `Dialog`, `Menu`, `SearchField`.
- `WorkItemRow`, `ChangeRow`, `BlockedPersonRow`, `EvidenceRow`, `ResponseOption`, `DecisionReceipt`.

Button variants: primary, secondary, tertiary; default, hover, active, keyboard focus, disabled, loading. Inputs: default, focused, invalid, disabled, clearable. Navigation: default, hover, active, keyboard focus. Cards/list rows: default, hover/focus when interactive, selected, stale, conflicted. Badges always include readable labels. Dialogs trap focus, close safely, and restore focus. Menus work with keyboard and pointer. Toasts announce success/error and remain long enough to read; critical action confirmation must not rely on a transient toast alone.

Use the `componentStates` token section for state styling. Keep control borders distinct from decorative dividers. Never convey certainty, priority, stale, or conflict by color alone.

## Source/data model and synthetic record examples

Keep fixture source facts immutable and separate from local actions. Suggested fields:

```text
SourceRecord { id, sourceLabel, sampleId, itemId?, observedAt, freshness, fields }
WorkItem { id, title, status, ownerId?, dueAt?, priority?, sourceRecordIds[] }
Milestone { id, name, targetDate?, sourceRecordIds[] }
DependencyEdge { fromId, toId, relation, sourceRecordId } // explicit evidence only
Claim { text, certainty, sourceRecordIds[], rationale?, confidence? }
ImpactAssessment { itemId, milestoneId, claim, confirmationNeeded }
ActionLogEntry { id, itemId, action, actor, previousValue?, nextValue?, createdAt }
DecisionLogEntry { id, itemId, responseId, editedText?, actor, createdAt }
```

Consistent sample fixture references:

| Sample entity | Record | Meaning shown in UI |
|---|---|---|
| Checkout recovery plan | `WEB-482` | Top work; owner Priya Nair; due today; Jira sample observed 8:24 AM. Do not link to Identity API without explicit source evidence. |
| Identity API contract review | `PR-841` | Confirmed status moved to In Review; show source and observed time. |
| Identity API Slack update | `SLACK-817` | Review requested in #proj-checkout ; dashboard change; sample time 8:17 AM. Not proof of a Mobile beta dependency. |
| Contract follow-up | `SLACK-812` | Leo Chen awaiting schema decision for 1 day; Slack #proj-checkout; sample time 8:12 AM. Does not prove milestone blockage. |
| Test environment | `WEB-517` | Amina Yusuf waiting for test environment for 4 hours; Jira sample time 8:24 AM. |
| Mobile beta | `MOB-BETA-DEC22` | Mobile beta Dec 22; possible impact only; relationship to contract is inferred and needs confirmation. |

Dates use the sample snapshot 17 Dec 2026. Preserve exact timestamps from the fixture data used by the exports; do not invent new observation times in implementation. Source labels are attribution, not connection status.

## Implementation-ready UI behavior

- **Priority ordering:** deterministic rule from fixture priority, decision needed, blocked state, milestone/due relevance, and recency. Document tie-breaks. No numeric score.
- **Assign:** synthetic assignee choice; confirm previous/new owner; local overlay/log; undo.
- **Mark Done:** confirmation; local status overlay; remove from open list; log and undo.
- **Snooze:** choose duration/date; remove from active queue until then; show snoozed-until label; log and undo.
- **Decision:** select/edit/reject, then explicit confirm; local actor/time record; no external write-back.
- **Persistence:** versioned localStorage for lens, scenario, actions, decisions; validate schema and safely reset invalid values. Fixtures remain unchanged.
- **No-key fallback:** normal app functionality and sample summaries work without API/network. Optional server-only AI uses synthetic records and claim validation; if unavailable/invalid, show deterministic sample wording.

## Responsive behavior

Keep 1440x1024 as the reference. At 1280, reduce gutters and allow compact navigation. Below 1024, use a nav drawer and stack Dashboard in top-work changes attention blockers order. Stack Impact Card columns while retaining What we know before What could happen . On small widths, use labeled rows instead of clipped tables. Keep source IDs, timestamps, certainty/confidence, stale/conflict explanations, human approval, and action controls visible. Keyboard and screen-reader users must reach all controls; support reduced motion and visible focus.

## Asset and icon references

- Design source: [`../tokens.json`](../tokens.json) plus this handoff. The original approved raster references are not included in the cleaned workspace; implementation QA captures are under [`../screens/implementation-review/final-qa/`](../screens/implementation-review/final-qa/).
- Use Lucide line icons (18-20 px) with accessible names/labels. Avoid third-party logos; source name and ID text is sufficient.
- Bundle Manrope, Inter, IBM Plex Mono only if licensing/distribution is confirmed; otherwise use the declared fallbacks.

## Codex implementation brief

For future changes, continue in the existing Next.js App Router and TypeScript structure, using [`../tokens.json`](../tokens.json) and the fixture model above. Preserve the approved content and certainty labels, especially the Impact Card copy. Keep actions confirmed and browser-local; do not connect external services or write back. The briefing is a deterministic, rules-based demo feature. It must work without an API key, external model provider, or network request. Keep citations, certainty labels, and local-only action/decision caveats visible. Keep keyboard, contrast, responsive, loading/error/data-state requirements intact. Run focused checks and report remaining mismatches. Do not expand scope beyond the [PRD v1.2](WorkRadar_PRD_v1.2_Final.docx) and [Step 1 register](WorkRadar_Step_1_Final_Closeout_and_Decision_Register.docx).


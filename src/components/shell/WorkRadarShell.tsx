"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  CalendarDays,
  ChevronDown,
  CircleHelp,
  Layers3,
  Menu,
  Radar,
  RotateCcw,
  Search,
  Settings2,
  X,
} from "lucide-react";
import type { DemoScenario, PersistedDemoState, RoleLens, WorkAction } from "@/domain/models";
import { SAMPLE_SNAPSHOT, WORKSPACE_NAME } from "@/data/fixtures";
import { applyDemoAction, appendDecision, createInitialDemoState, getScenarioMessage, undoLastDemoAction } from "@/domain/logic";
import { buildSnapshot } from "@/data/scenario-snapshot";
import { readDemoState, resetDemoState, writeDemoState } from "@/services/local-demo-storage";
import type { WorkRadarSnapshot } from "@/domain/models";
import { Toast } from "@/components/ui/Toast";

const navigation = [
  { href: "/today", label: "Today", icon: CalendarDays },
  { href: "/priority", label: "Priority Feed", icon: Layers3 },
  { href: "/search", label: "Search", icon: Search },
] as const;

const scenarios: readonly { id: DemoScenario; label: string }[] = [
  { id: "normal", label: "Normal sample" },
  { id: "stale", label: "Stale data" },
  { id: "conflict", label: "Conflicting data" },
  { id: "partial", label: "Partial data" },
  { id: "error", label: "Sample source error" },
];

interface ToastState { message: string; undo?: boolean }
interface WorkRadarContextValue {
  state: PersistedDemoState;
  snapshot: WorkRadarSnapshot;
  hydrated: boolean;
  toast: ToastState | null;
  setLens(lens: RoleLens): void;
  setScenario(scenario: DemoScenario): void;
  resetDemo(): void;
  applyAction(action: WorkAction): void;
  recordDecision(entry: Parameters<typeof appendDecision>[1]): void;
  undoAction(): void;
  dismissToast(): void;
}

const WorkRadarContext = createContext<WorkRadarContextValue | null>(null);

export function useWorkRadar() {
  const context = useContext(WorkRadarContext);
  if (!context) throw new Error("useWorkRadar must be used inside WorkRadarShell");
  return context;
}

export function RoleGreeting() {
  const { state } = useWorkRadar();
  const lens = state.lens;
  return <h1 className="font-display text-3xl font-extrabold tracking-[-0.035em] text-ink sm:text-4xl">Today, {lens === "pm" ? "Maya" : "Jordan"}</h1>;
}

interface SidebarProps {
  mobile?: boolean;
  pathname: string;
  lens: RoleLens;
  setLens(lens: RoleLens): void;
  profile: { name: string; role: string; initials: string };
  onClose: () => void;
}

function Sidebar({ mobile = false, pathname, lens, setLens, profile, onClose }: SidebarProps) {
  const isActive = (href: string) => pathname === href || (href !== "/today" && pathname.startsWith(`${href}/`));
  return (
    <aside
      aria-label="WorkRadar workspace navigation"
      role={mobile ? "dialog" : undefined}
      aria-modal={mobile ? true : undefined}
      data-mobile-nav={mobile ? "true" : undefined}
      className={`${mobile ? "fixed inset-y-0 left-0 z-50 flex w-[min(84vw,300px)] shadow-popover lg:hidden" : "fixed inset-y-0 left-0 z-30 hidden w-[var(--wr-sidebar-width)] lg:flex"} flex-col border-r border-line bg-nav`}
    >
      <div className="flex h-[var(--wr-topbar-height)] items-center justify-between px-6">
        <Link href="/today" aria-label="WorkRadar home" className="flex items-center gap-2.5 font-display text-[21px] font-extrabold tracking-tight text-nav-text">
          <Radar aria-hidden="true" className="size-8 text-action-on-dark" strokeWidth={2.2} /><span>WorkRadar</span>
        </Link>
        {mobile ? <button type="button" aria-label="Close navigation" onClick={onClose} className="grid size-9 place-items-center rounded-control text-nav-muted hover:bg-nav-raised hover:text-nav-text"><X aria-hidden="true" className="size-4" /></button> : null}
      </div>

      <nav aria-label="Primary" className="grid gap-1 px-3 pt-3">
        {navigation.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return <Link key={href} href={href} aria-current={active ? "page" : undefined} onClick={() => mobile && onClose()} className={`flex min-h-12 items-center gap-3 rounded-control px-3.5 text-sm font-semibold transition-colors ${active ? "bg-nav-active text-nav-text" : "text-nav-muted hover:bg-nav-raised hover:text-nav-text"}`}><Icon aria-hidden="true" className="size-5 shrink-0" /><span>{label}</span></Link>;
        })}
      </nav>

      <div className="mx-5 my-4 h-px bg-line/80" />
      <div className="grid gap-3 px-5">
        <div className="grid gap-2"><span className="text-xs font-semibold text-nav-muted">Workspace</span><div aria-label={`Workspace: ${WORKSPACE_NAME}`} className="flex h-11 items-center justify-between rounded-control border border-control-border bg-nav-raised px-3 text-sm font-medium text-nav-text"><span>{WORKSPACE_NAME}</span><ChevronDown aria-hidden="true" className="size-4 text-nav-muted" /></div></div>
        <fieldset className="grid gap-2 border-0 p-0">
          <legend className="mb-2 text-xs font-semibold text-nav-muted">Lens</legend>
          <div role="group" aria-label="Role lens" className="grid grid-cols-2 rounded-control border border-control-border bg-nav-raised p-0.5">
            {(["pm", "em"] as const).map((value) => <button key={value} type="button" aria-pressed={lens === value} onClick={() => setLens(value)} className={`min-h-10 rounded-[8px] text-sm font-bold transition-colors ${lens === value ? "bg-action text-action-text" : "text-nav-muted hover:text-nav-text"}`}>{value.toUpperCase()}</button>)}
          </div>
        </fieldset>
      </div>

      <div className="mt-auto border-t border-line px-5 py-4">
        <div className="flex items-center gap-3"><span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-nav-active text-xs font-bold text-nav-text">{profile.initials}</span><div className="min-w-0"><p className="truncate text-sm font-bold text-nav-text">{profile.name}</p><p className="truncate text-xs text-nav-muted">{profile.role}</p></div><CircleHelp aria-label="Profile menu placeholder" className="ml-auto size-4 shrink-0 text-nav-muted" /></div>
      </div>
    </aside>
  );
}

export function WorkRadarShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [demoState, setDemoState] = useState<PersistedDemoState>(createInitialDemoState);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const wasMobileOpenRef = useRef(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const profile = demoState.lens === "pm"
    ? { name: "Maya Patel", role: "Product Manager", initials: "MP" }
    : { name: "Jordan Lee", role: "Engineering Manager", initials: "JL" };
  const snapshot = useMemo(() => buildSnapshot(demoState), [demoState]);

  const notify = useCallback((message: string, undo = false) => {
    setToast({ message, undo });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 7000);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      try {
        const result = readDemoState(window.localStorage);
        setDemoState(result.state);
        if (result.recovered) notify("Saved demo state was invalid. Sample data has been restored.");
      } catch {
        setDemoState(createInitialDemoState());
        notify("Browser storage is unavailable. The synthetic demo is running in memory.");
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [notify]);

  useEffect(() => {
    if (hydrated) writeDemoState(window.localStorage, demoState);
  }, [demoState, hydrated]);

  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  const setLens = (lens: RoleLens) => setDemoState((current) => ({ ...current, lens }));
  const setScenario = (scenario: DemoScenario) => {
    setDemoState((current) => ({ ...current, scenario }));
    notify(`${scenarios.find((entry) => entry.id === scenario)?.label ?? "Scenario"} loaded · synthetic data.`);
  };
  const resetDemo = () => {
    resetDemoState(window.localStorage);
    setDemoState(createInitialDemoState());
    setToast(null);
    notify("Sample state restored. Local actions and decisions were cleared.");
  };
  const applyAction = (action: WorkAction) => {
    const item = snapshot.workItems.find((candidate) => candidate.id === action.itemId);
    const previousValue = action.type === "assign" ? demoState.ownerOverrides[action.itemId] ?? ""
      : action.type === "mark-done" ? (item?.status === "done" ? "true" : "false")
        : item?.snoozedUntil ?? "";
    const next = applyDemoAction(demoState, action, demoState.lens === "pm" ? "maya-patel" : "jordan-lee", new Date().toISOString(), previousValue, crypto.randomUUID());
    setDemoState(next);
    const message = action.type === "assign"
      ? `${snapshot.members.find((member) => member.id === action.assigneeId)?.name ?? "Owner"} assigned · saved locally.`
      : action.type === "mark-done" ? `${item?.title ?? "Work item"} marked done · saved locally.`
        : `${item?.title ?? "Work item"} snoozed · saved locally.`;
    notify(message, true);
  };
  const recordDecision = (entry: Parameters<typeof appendDecision>[1]) => {
    setDemoState((current) => appendDecision(current, entry, new Date().toISOString(), crypto.randomUUID()));
    notify(entry.outcome === "rejected" ? "Response rejected and recorded in this browser." : "Decision recorded in this browser.");
  };
  const undoAction = () => {
    const result = undoLastDemoAction(demoState);
    if (!result.undone) { notify("There is no recent action to undo."); return; }
    setDemoState(result.state);
    notify("The last local action was undone.");
  };
  const dismissToast = () => { if (toastTimer.current) clearTimeout(toastTimer.current); setToast(null); };

  const contextValue: WorkRadarContextValue = {
    state: demoState, snapshot, hydrated, toast, setLens, setScenario, resetDemo, applyAction, recordDecision, undoAction, dismissToast,
  };

  useEffect(() => {
    if (!mobileOpen) {
      if (wasMobileOpenRef.current) mobileToggleRef.current?.focus({ preventScroll: true });
      wasMobileOpenRef.current = false;
      return;
    }
    wasMobileOpenRef.current = true;
    document.querySelector<HTMLAnchorElement>("[data-mobile-nav] a")?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <WorkRadarContext.Provider value={contextValue}>
    <div className="min-h-dvh bg-workspace text-ink" aria-busy={!hydrated} inert={hydrated ? undefined : true}>
      {mobileOpen ? <button aria-label="Close navigation menu" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-40 bg-black/70 lg:hidden" /> : null}
      <Sidebar pathname={pathname} lens={demoState.lens} setLens={setLens} profile={profile} onClose={() => setMobileOpen(false)} />
      {mobileOpen ? <Sidebar mobile pathname={pathname} lens={demoState.lens} setLens={setLens} profile={profile} onClose={() => setMobileOpen(false)} /> : null}

      <div className="min-h-dvh lg:pl-[var(--wr-sidebar-width)]">
        <header className="min-h-[var(--wr-topbar-height)] border-b border-line bg-nav-raised/80 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto flex min-h-[var(--wr-topbar-height)] max-w-content items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <button ref={mobileToggleRef} type="button" aria-label="Open navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)} className="grid size-10 shrink-0 place-items-center rounded-control text-ink-secondary hover:bg-row-hover lg:hidden">
                <Menu aria-hidden="true" className="size-5" />
              </button>
              <p className="truncate text-xs font-bold uppercase tracking-[0.08em] text-ink-secondary sm:text-sm">Sample snapshot - {SAMPLE_SNAPSHOT}</p>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-4">
              <span className="hidden items-center gap-2 text-xs text-ink-secondary md:inline-flex sm:text-sm">
                <span className="size-2 rounded-full bg-confirmed" aria-hidden="true" />
                Synthetic demo data - Not connected
              </span>
              <details className="relative">
                <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-control border border-control-border bg-surface px-3 text-xs font-semibold text-ink-secondary hover:bg-surface-raised sm:text-sm">
                  <Settings2 aria-hidden="true" className="size-4" />
                  <span className="hidden sm:inline">{scenarios.find((entry) => entry.id === demoState.scenario)?.label}</span>
                  <ChevronDown aria-hidden="true" className="size-3.5" />
                </summary>
                <div className="absolute right-0 top-12 z-30 min-w-48 rounded-control border border-control-border bg-surface-raised p-1 shadow-popover">
                  <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-ink-muted">Demo scenario</p>
                  {scenarios.map((entry) => (
                    <button key={entry.id} type="button" aria-pressed={demoState.scenario === entry.id} onClick={() => setScenario(entry.id)} className={`block w-full rounded-md px-3 py-2 text-left text-sm ${demoState.scenario === entry.id ? "bg-row-selected text-ink" : "text-ink-secondary hover:bg-row-hover hover:text-ink"}`}>{entry.label}</button>
                  ))}
                  <button type="button" onClick={resetDemo} className="mt-1 w-full rounded-md border-t border-line px-3 py-2 text-left text-sm font-semibold text-action-on-dark hover:bg-row-hover">Reset demo</button>
                </div>
              </details>
              <button type="button" onClick={resetDemo} aria-label="Reset demo" title="Reset demo" className="inline-flex min-h-10 items-center gap-2 rounded-control border border-control-border bg-surface px-2.5 text-xs font-semibold text-ink-secondary hover:bg-surface-raised hover:text-ink sm:px-3 sm:text-sm">
                <RotateCcw aria-hidden="true" className="size-4" />
                <span className="hidden sm:inline">Reset demo</span>
              </button>
            </div>
          </div>
          <p className="pb-2 text-[11px] text-ink-secondary md:hidden">Synthetic demo data - Not connected</p>
        </header>

        {getScenarioMessage(demoState.scenario) ? <div role="status" className="mx-auto mt-4 max-w-content px-4 sm:px-6 lg:px-[var(--wr-content-gutter)]"><p className="rounded-control border border-priority-due/50 bg-priority-due-surface px-4 py-3 text-sm text-ink-secondary">{getScenarioMessage(demoState.scenario)}</p></div> : null}

        <main id="main-content" className="mx-auto w-full max-w-content px-4 py-6 sm:px-6 sm:py-8 lg:px-[var(--wr-content-gutter)]">
          {children}
        </main>
      </div>
      {toast ? <div className="fixed bottom-4 right-4 z-[70] w-[min(92vw,32rem)]"><Toast tone="success">{toast.message}{toast.undo ? <button type="button" onClick={undoAction} className="ml-3 rounded-md px-2 py-1 text-ink underline underline-offset-2">Undo</button> : null}<button type="button" aria-label="Dismiss notification" onClick={dismissToast} className="ml-auto inline-flex p-1 text-ink-secondary"><X aria-hidden="true" className="size-4" /></button></Toast></div> : null}
    </div>
    {!hydrated ? <div role="status" className="fixed inset-x-0 top-0 z-[100] flex min-h-10 items-center justify-center bg-nav px-4 text-xs font-semibold text-nav-text">Loading this browser’s saved demo state…</div> : null}
    </WorkRadarContext.Provider>
  );
}

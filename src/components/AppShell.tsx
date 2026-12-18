"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DEMO_TODAY, DEMO_USER, daysInStage, fmtDate, fmtMoney } from "@/lib/seed";
import { useStore } from "@/lib/store";
import { stashOpen } from "@/lib/nav";
import { img, showToast } from "@/components/fx";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "▦" },
  { href: "/deals", label: "Deals", icon: "▤" },
  { href: "/contacts", label: "Contacts", icon: "◎" },
  { href: "/tasks", label: "Follow-ups", icon: "✓" },
  { href: "/settings", label: "Settings", icon: "⚙" },
  { href: "/", label: "Home", icon: "⌂" },
];

interface Notice { id: string; kind: "stale" | "due" | "hot"; text: string; sub: string; dealId?: string; href: string }

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { state, resetDemo } = useStore();
  const [ready, setReady] = useState(false);
  const [palette, setPalette] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [bellOpen, setBellOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const { settings } = state;
  const openTasks = state.tasks.filter((t) => !t.done);
  const overdue = openTasks.filter((t) => t.due < DEMO_TODAY);
  const dueToday = openTasks.filter((t) => t.due === DEMO_TODAY);
  const openDeals = state.deals.filter((d) => !["Won", "Lost"].includes(d.stage));
  const staleDeals = openDeals.filter((d) => daysInStage(d.stageSince) >= settings.staleDays);
  const hotDeals = openDeals.filter((d) => d.hotReason);

  const notices: Notice[] = useMemo(() => [
    ...overdue.map((t) => ({
      id: `n-${t.id}`, kind: "due" as const, href: "/tasks", dealId: t.dealId,
      text: `Overdue follow-up: ${t.title}`, sub: `${t.related} · was due ${fmtDate(t.due)}`,
    })),
    ...dueToday.map((t) => ({
      id: `n-${t.id}`, kind: "due" as const, href: "/tasks", dealId: t.dealId,
      text: `Due today: ${t.title}`, sub: t.related,
    })),
    ...staleDeals.map((d) => ({
      id: `n-stale-${d.id}`, kind: "stale" as const, href: "/deals", dealId: d.id,
      text: `${d.company} has sat in ${settings.stageNames[d.stage]} for ${daysInStage(d.stageSince)} days`,
      sub: `${d.title} · ${fmtMoney(d.value, settings.currency)} · owner ${d.owner.split(" ")[0]}`,
    })),
    ...hotDeals.map((d) => ({
      id: `n-hot-${d.id}`, kind: "hot" as const, href: "/deals", dealId: d.id,
      text: `Hot: ${d.company} — ${d.hotReason}`,
      sub: `Closes ${fmtDate(d.closeDate)} · next: ${d.nextStep ?? "call them"}`,
    })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [state]);

  useEffect(() => {
    if (localStorage.getItem("pipelinepro-auth") !== "demo") router.replace("/login");
    else setReady(true);
  }, [router]);

  /* Cmd/Ctrl+K anywhere in the app */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
        setQuery("");
        setCursor(0);
      }
      if (e.key === "Escape") { setPalette(false); setBellOpen(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => { if (palette) setTimeout(() => inputRef.current?.focus(), 40); }, [palette]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const dealHits = state.deals
      .filter((d) => !q || `${d.title} ${d.company} ${d.contact} ${d.owner} ${d.tags.join(" ")}`.toLowerCase().includes(q))
      .slice(0, 6)
      .map((d) => ({
        key: `deal-${d.id}`, kind: "Deal", title: d.title,
        sub: `${d.company} · ${settings.stageNames[d.stage]} · ${fmtMoney(d.value, settings.currency)}`,
        go: () => { stashOpen("deal", d.id); router.push("/deals"); },
      }));
    const contactHits = state.contacts
      .filter((c) => !q || `${c.name} ${c.company} ${c.role} ${c.city}`.toLowerCase().includes(q))
      .slice(0, 4)
      .map((c) => ({
        key: `contact-${c.id}`, kind: "Contact", title: c.name,
        sub: `${c.role} · ${c.company} · ${c.city}`,
        go: () => { stashOpen("contact", c.id); router.push("/contacts"); },
      }));
    const taskHits = openTasks
      .filter((t) => !q || `${t.title} ${t.related}`.toLowerCase().includes(q))
      .slice(0, 3)
      .map((t) => ({
        key: `task-${t.id}`, kind: "Follow-up", title: t.title,
        sub: `${t.related} · due ${fmtDate(t.due)}`,
        go: () => router.push("/tasks"),
      }));
    return [...dealHits, ...contactHits, ...taskHits];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, state]);

  if (!ready) {
    return (
      <main className="main loading-wrap">
        <div>
          <div className="loading-ring" aria-hidden />
          <p style={{ fontWeight: 800, textTransform: "uppercase", letterSpacing: ".12em" }}>
            Loading your pipeline…
          </p>
        </div>
      </main>
    );
  }

  const badgeFor = (href: string) =>
    href === "/tasks" && openTasks.length > 0 ? openTasks.length
    : href === "/deals" && staleDeals.length > 0 ? staleDeals.length
    : null;

  const goNotice = (n: Notice) => {
    setBellOpen(false);
    if (n.dealId && n.href === "/deals") stashOpen("deal", n.dealId);
    router.push(n.href);
  };

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link href="/" className="logo"><span className="logo-mark">P</span>PipelinePro</Link>
        <div className="side-tag">Close more · Guess less</div>
        <button className="side-search" onClick={() => { setPalette(true); setQuery(""); }}>
          <span aria-hidden>⌕</span> Search deals, people… <kbd>⌘K</kbd>
        </button>
        <nav aria-label="Main">
          {NAV.slice(0, 5).map((n) => {
            const badge = badgeFor(n.href);
            return (
              <Link key={n.href} href={n.href} className={`nav-link${pathname === n.href ? " active" : ""}`}>
                <span className="nico" aria-hidden>{n.icon}</span>{n.label}
                {badge !== null && <span className="count" title={n.href === "/deals" ? "Stale deals" : "Open follow-ups"}>{badge}</span>}
              </Link>
            );
          })}
        </nav>

        <figure className="side-photo" style={{ margin: "1.6rem 0 0" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img("1553877522-43269d4ea984", 700)} alt="Team planning the forecast at a whiteboard" loading="lazy" />
          <figcaption>Monday forecast · 9:00 sharp</figcaption>
        </figure>

        <div className="side-foot">
          <div className="side-user">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img("1573497019940-1c28c88b4f3e", 200)} alt={DEMO_USER.name} />
            <div>
              <b>{DEMO_USER.name}</b>
              {DEMO_USER.role} · Demo workspace
            </div>
          </div>
          <div className="side-actions">
            <button className="btn btn-sm" onClick={() => { resetDemo(); showToast("Demo data reset to the original board"); }}>
              Reset demo data
            </button>
            <button className="btn btn-sm" onClick={() => { localStorage.removeItem("pipelinepro-auth"); router.push("/"); }}>
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <main className="main" key={pathname}>
        <div className="app-topbar">
          <button className="top-search" onClick={() => { setPalette(true); setQuery(""); }} aria-label="Search (Cmd K)">
            <span aria-hidden>⌕</span><span className="top-search-label">Search deals, people, follow-ups…</span><kbd>⌘K</kbd>
          </button>
          <div className="bell-wrap">
            <button className="bell-btn" aria-label={`Notifications (${notices.length})`}
              aria-expanded={bellOpen} onClick={() => setBellOpen((o) => !o)}>
              <span aria-hidden>🔔</span>
              {notices.length > 0 && <span className="bell-count">{notices.length}</span>}
            </button>
            {bellOpen && (
              <div className="bell-panel" role="menu" aria-label="Notifications">
                <div className="bell-head">
                  <b>Needs attention</b>
                  <span>{notices.length} item{notices.length === 1 ? "" : "s"}</span>
                </div>
                {notices.length === 0 && <p className="bell-empty">All clear. Nothing stale, nothing overdue.</p>}
                {notices.map((n) => (
                  <button key={n.id} className={`bell-item kind-${n.kind}`} onClick={() => goNotice(n)}>
                    <span className="bell-dot" aria-hidden />
                    <span className="bell-text"><b>{n.text}</b><small>{n.sub}</small></span>
                    <span aria-hidden>→</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        {children}
      </main>

      <nav className="bottomnav" aria-label="Mobile">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={pathname === n.href ? "active" : ""}>
            <span className="nico" aria-hidden>{n.icon}</span>{n.label}
          </Link>
        ))}
      </nav>

      {palette && (
        <div className="overlay palette-overlay" role="dialog" aria-modal="true" aria-label="Search"
          onClick={(e) => { if (e.target === e.currentTarget) setPalette(false); }}>
          <div className="palette">
            <div className="palette-input">
              <span aria-hidden>⌕</span>
              <input ref={inputRef} value={query} placeholder="Search deals, companies, people, follow-ups…"
                aria-label="Search everything"
                onChange={(e) => { setQuery(e.target.value); setCursor(0); }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => Math.min(results.length - 1, c + 1)); }
                  if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => Math.max(0, c - 1)); }
                  if (e.key === "Enter" && results[cursor]) { results[cursor].go(); setPalette(false); }
                }} />
              <kbd>esc</kbd>
            </div>
            <div className="palette-results" role="listbox" aria-label="Results">
              {results.length === 0 && (
                <p className="palette-empty">Nothing matches “{query}”. Try a company, a person, or a tag like “pilot”.</p>
              )}
              {results.map((r, i) => (
                <button key={r.key} role="option" aria-selected={i === cursor}
                  className={`palette-item${i === cursor ? " cursor" : ""}`}
                  onMouseEnter={() => setCursor(i)}
                  onClick={() => { r.go(); setPalette(false); }}>
                  <span className={`palette-kind kind-${r.kind}`}>{r.kind}</span>
                  <span className="palette-main"><b>{r.title}</b><small>{r.sub}</small></span>
                  <span aria-hidden>↵</span>
                </button>
              ))}
            </div>
            <div className="palette-foot">↑↓ to move · ↵ to open · esc to close</div>
          </div>
        </div>
      )}
    </div>
  );
}

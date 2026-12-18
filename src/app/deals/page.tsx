"use client";
import { useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from "react";
import AppShell from "@/components/AppShell";
import { DEMO_TODAY, REPS, daysInStage, fmtDate, fmtMoney, repPhoto, stageLabel } from "@/lib/seed";
import { useStore } from "@/lib/store";
import { takeStashed } from "@/lib/nav";
import { downloadCsv } from "@/lib/csv";
import { ALL_STAGES, BOARD_STAGES, type Deal, type Stage } from "@/lib/types";
import { img, showToast } from "@/components/fx";

const STAGE_STYLE: Record<Stage, { dot: string; bg: string; bar: string }> = {
  Lead:        { dot: "#8fa0c9", bg: "#e9ecf6", bar: "#8fa0c9" },
  Qualified:   { dot: "#2b4bff", bg: "#e3e8ff", bar: "#2b4bff" },
  Proposal:    { dot: "#f59e0b", bg: "#fdf0d7", bar: "#f59e0b" },
  Negotiation: { dot: "#e5322d", bg: "#ffe7e4", bar: "#e5322d" },
  Won:         { dot: "#0e9f6e", bg: "#dcf4e8", bar: "#0e9f6e" },
  Lost:        { dot: "#6b7396", bg: "#ece7db", bar: "#6b7396" },
};

type SortKey = "board" | "value-desc" | "value-asc" | "close" | "stale" | "prob";

export default function Deals() {
  const { state, addDeal, moveDeal, bulkMove, updateDeal, addDealNote, addTask } = useStore();
  const { settings } = state;
  const fmt = (n: number) => fmtMoney(n, settings.currency);

  const [query, setQuery] = useState("");
  const [owner, setOwner] = useState("All owners");
  const [minValue, setMinValue] = useState("");
  const [maxValue, setMaxValue] = useState("");
  const [staleOnly, setStaleOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>("board");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [openId, setOpenId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<Stage | null>(null);
  const [justDropped, setJustDropped] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Stage>("Lead");
  const [indicator, setIndicator] = useState({ left: 6, width: 0 });
  const colRefs = useRef<Partial<Record<Stage, HTMLElement | null>>>({});
  const tabRefs = useRef<Partial<Record<Stage, HTMLButtonElement | null>>>({});

  /* deep link from Cmd+K / notifications */
  useEffect(() => {
    const stashed = takeStashed("deal");
    if (stashed) setOpenId(stashed);
    const onOpen = (e: Event) => setOpenId((e as CustomEvent<string>).detail);
    window.addEventListener("pipelinepro-open-deal", onOpen);
    return () => window.removeEventListener("pipelinepro-open-deal", onOpen);
  }, []);

  const isStale = (d: Deal) =>
    !["Won", "Lost"].includes(d.stage) && daysInStage(d.stageSince) >= settings.staleDays;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const min = minValue === "" ? null : Number(minValue);
    const max = maxValue === "" ? null : Number(maxValue);
    const list = state.deals.filter((d) =>
      (!q || `${d.title} ${d.company} ${d.contact} ${d.owner} ${d.tags.join(" ")} ${d.note ?? ""}`.toLowerCase().includes(q)) &&
      (owner === "All owners" || d.owner === owner) &&
      (min === null || d.value >= min) &&
      (max === null || d.value <= max) &&
      (!staleOnly || isStale(d)),
    );
    const sorted = [...list];
    switch (sort) {
      case "value-desc": sorted.sort((a, b) => b.value - a.value); break;
      case "value-asc": sorted.sort((a, b) => a.value - b.value); break;
      case "close": sorted.sort((a, b) => a.closeDate.localeCompare(b.closeDate)); break;
      case "stale": sorted.sort((a, b) => daysInStage(b.stageSince) - daysInStage(a.stageSince)); break;
      case "prob": sorted.sort((a, b) => b.probability - a.probability); break;
      default: break;
    }
    return sorted;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.deals, query, owner, minValue, maxValue, staleOnly, sort, settings.staleDays]);

  const lost = visible.filter((d) => d.stage === "Lost");
  const openTotal = state.deals.filter((d) => !["Won", "Lost"].includes(d.stage)).reduce((a, d) => a + d.value, 0);
  const staleCount = state.deals.filter(isStale).length;
  const openDeal = state.deals.find((d) => d.id === openId);
  const filtersActive = query || owner !== "All owners" || minValue || maxValue || staleOnly;

  useEffect(() => {
    const measure = () => {
      const el = tabRefs.current[activeTab];
      if (el) setIndicator({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [activeTab, visible.length]);

  const jumpTo = (stage: Stage) => {
    setActiveTab(stage);
    colRefs.current[stage]?.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });
  };

  const doMove = (id: string, stage: Stage) => {
    const deal = state.deals.find((d) => d.id === id);
    if (!deal || deal.stage === stage) return;
    moveDeal(id, stage);
    setJustDropped(id);
    setTimeout(() => setJustDropped((cur) => (cur === id ? null : cur)), 700);
    showToast(
      stage === "Won" ? `Won! ${deal.company} — ${fmt(deal.value)} closed`
      : stage === "Lost" ? `${deal.company} marked lost — reopen any time`
      : `${deal.company} moved to ${stageLabel(settings, stage)}`,
      { label: "Undo", onAction: () => moveDeal(id, deal.stage) },
    );
  };

  const onDrop = (e: DragEvent, stage: Stage) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain") || dragId;
    if (id) doMove(id, stage);
    setDragId(null);
    setDragOver(null);
  };

  const toggleSelect = (id: string) =>
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });

  const exportCsv = (deals: Deal[], label: string) => {
    downloadCsv(
      `pipelinepro-deals-${label}.csv`,
      ["Title", "Company", "Contact", "Value (USD)", "Stage", "Probability %", "Weighted (USD)", "Close date", "Owner", "Source", "Days in stage", "Next step", "Tags", "Note"],
      deals.map((d) => [
        d.title, d.company, d.contact, d.value, stageLabel(settings, d.stage), d.probability,
        Math.round((d.value * d.probability) / 100), d.closeDate, d.owner, d.source,
        daysInStage(d.stageSince), d.nextStep ?? "", d.tags.join("; "), d.note ?? "",
      ]),
    );
    showToast(`CSV downloaded — ${deals.length} deal${deals.length === 1 ? "" : "s"}`);
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const title = String(f.get("title")).trim();
    const company = String(f.get("company")).trim();
    const value = Number(f.get("value"));
    const probability = Number(f.get("probability"));
    if (title.length < 4) { setFormError("Give the deal a real title — at least a few words."); return; }
    if (!company) { setFormError("Company is required."); return; }
    if (!Number.isFinite(value) || value <= 0) { setFormError("Value must be more than 0."); return; }
    if (probability < 0 || probability > 100) { setFormError("Probability must be between 0 and 100."); return; }
    addDeal({
      title, company, contact: String(f.get("contact")).trim(),
      value, stage: String(f.get("stage")) as Stage, probability,
      closeDate: String(f.get("closeDate")), owner: String(f.get("owner")),
      source: String(f.get("source")),
      note: String(f.get("note")).trim() || undefined,
      nextStep: String(f.get("nextStep")).trim() || undefined,
      tags: String(f.get("tags")).split(",").map((t) => t.trim()).filter(Boolean),
    });
    setShowForm(false);
    setFormError("");
    showToast(`New deal on the board: ${company}`);
  };

  return (
    <AppShell>
      <div className="page-head">
        <div>
          <span className="eyebrow">{fmt(openTotal)} open pipeline{staleCount > 0 ? ` · ${staleCount} stale` : ""}</span>
          <h1 style={{ marginTop: ".5rem" }}>Deals <span className="serif-it">pipeline.</span></h1>
          <p>Tap a card for the full story. Drag to move it, tick the corner to bulk-move. Amber “days in stage” means it is going quiet.</p>
        </div>
        <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap" }}>
          <button className="btn" onClick={() => exportCsv(visible, "filtered")}>⇩ CSV ({visible.length})</button>
          <button className="btn btn-blue" onClick={() => setShowForm(true)}>+ Add deal</button>
        </div>
      </div>

      <div className="toolbar filters-bar">
        <div className="search">
          <input type="search" placeholder="Search deals, companies, notes, tags…" value={query}
            onChange={(e) => setQuery(e.target.value)} aria-label="Search deals" />
        </div>
        <select value={owner} onChange={(e) => setOwner(e.target.value)} aria-label="Filter by owner" className="filter-select">
          <option>All owners</option>
          {REPS.map((r) => <option key={r.name}>{r.name}</option>)}
        </select>
        <input type="number" min="0" placeholder="Min $" value={minValue} className="filter-num"
          onChange={(e) => setMinValue(e.target.value)} aria-label="Minimum value" />
        <input type="number" min="0" placeholder="Max $" value={maxValue} className="filter-num"
          onChange={(e) => setMaxValue(e.target.value)} aria-label="Maximum value" />
        <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort deals" className="filter-select">
          <option value="board">Sort: board order</option>
          <option value="value-desc">Sort: value ↓</option>
          <option value="value-asc">Sort: value ↑</option>
          <option value="close">Sort: closing soonest</option>
          <option value="stale">Sort: longest in stage</option>
          <option value="prob">Sort: probability ↓</option>
        </select>
        <button className={`chip-toggle${staleOnly ? " on" : ""}`} aria-pressed={staleOnly}
          onClick={() => setStaleOnly((v) => !v)}>
          ⏳ Stale only ({staleCount})
        </button>
        {filtersActive && (
          <button className="chip-toggle clear" onClick={() => {
            setQuery(""); setOwner("All owners"); setMinValue(""); setMaxValue(""); setStaleOnly(false);
          }}>Clear filters ✕</button>
        )}
      </div>

      {selected.size > 0 && (
        <div className="bulk-bar" role="region" aria-label="Bulk actions">
          <b>{selected.size} selected</b>
          <span className="bulk-label">Move to:</span>
          {ALL_STAGES.map((s) => (
            <button key={s} onClick={() => {
              bulkMove([...selected], s);
              showToast(`${selected.size} deal${selected.size === 1 ? "" : "s"} moved to ${stageLabel(settings, s)}`);
              setSelected(new Set());
            }}>{stageLabel(settings, s)}</button>
          ))}
          <button onClick={() => exportCsv(state.deals.filter((d) => selected.has(d.id)), "selected")}>⇩ CSV</button>
          <button className="bulk-clear" onClick={() => setSelected(new Set())}>Clear</button>
        </div>
      )}

      <div className="stage-tabs board-tabs" role="tablist" aria-label="Jump to stage">
        <span className="tab-indicator" style={{ left: indicator.left, width: indicator.width }} aria-hidden />
        {BOARD_STAGES.map((s) => (
          <button key={s} role="tab" aria-selected={activeTab === s}
            ref={(el) => { tabRefs.current[s] = el; }}
            className={`stage-tab${activeTab === s ? " active" : ""}`} onClick={() => jumpTo(s)}>
            {stageLabel(settings, s)} <span className="cnt">· {visible.filter((d) => d.stage === s).length}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 && (
        <div className="card panel empty-state">
          <div className="empty-emoji" aria-hidden>🗂️</div>
          <h2>Nothing matches those filters</h2>
          <p className="muted" style={{ fontWeight: 600 }}>
            {staleOnly && staleCount === 0
              ? "Good news — no deal has sat still long enough to count as stale."
              : "Loosen a filter or two, or clear them all and see the whole board."}
          </p>
          <button className="btn btn-blue" onClick={() => {
            setQuery(""); setOwner("All owners"); setMinValue(""); setMaxValue(""); setStaleOnly(false);
          }}>Show everything</button>
        </div>
      )}

      <div className="board">
        {BOARD_STAGES.map((stage, si) => {
          const deals = visible.filter((d) => d.stage === stage);
          const total = deals.reduce((a, d) => a + d.value, 0);
          const st = STAGE_STYLE[stage];
          return (
            <section key={stage}
              className={`column${dragOver === stage ? " drag-over" : ""}`}
              style={{ ["--col-bg" as string]: st.bg }}
              ref={(el) => { colRefs.current[stage] = el; }}
              onDragOver={(e) => { e.preventDefault(); setDragOver(stage); }}
              onDragLeave={() => setDragOver((cur) => (cur === stage ? null : cur))}
              onDrop={(e) => onDrop(e, stage)}
              aria-label={`${stageLabel(settings, stage)} deals`}>
              <div className="column-head">
                <h3><span className="stage-dot" style={{ background: st.dot }} />{stageLabel(settings, stage)}
                  <span className="muted">({deals.length})</span></h3>
                <span className="column-total num-tab">{fmt(total)}</span>
              </div>

              {deals.length === 0 && (
                <div className="empty">
                  {filtersActive ? "Nothing here matches." : "Quiet column."}<br />
                  Drag a card in, or add a deal.
                </div>
              )}

              {deals.map((d, di) => {
                const days = daysInStage(d.stageSince);
                const stale = isStale(d);
                const isSel = selected.has(d.id);
                return (
                  <article key={d.id}
                    className={`deal-card${dragId === d.id ? " dragging" : ""}${d.hotReason ? " hot" : ""}${justDropped === d.id ? " just-dropped" : ""}${isSel ? " selected" : ""}`}
                    style={{ animationDelay: `${di * 70}ms` }}
                    draggable
                    onClick={() => setOpenId(d.id)}
                    onDragStart={(e) => { setDragId(d.id); e.dataTransfer.setData("text/plain", d.id); e.dataTransfer.effectAllowed = "move"; }}
                    onDragEnd={() => { setDragId(null); setDragOver(null); }}>
                    <label className="deal-check" onClick={(e) => e.stopPropagation()}
                      title="Select for bulk move">
                      <input type="checkbox" checked={isSel} aria-label={`Select ${d.title}`}
                        onChange={() => toggleSelect(d.id)} />
                      <span aria-hidden>{isSel ? "✓" : ""}</span>
                    </label>
                    {d.hotReason && <span className="hot-chip" title={d.hotReason}>Hot — {d.hotReason.split(",")[0].toLowerCase()}</span>}
                    {stage === "Won" && <span className="stamp stamp-won">Won ✓</span>}
                    <h4>{d.title}</h4>
                    <div className="deal-company">{d.company} · <span className="deal-contact">{d.contact}</span></div>

                    {d.note && <p className="deal-note">“{d.note}”</p>}
                    {d.nextStep && (
                      <div className="deal-next">
                        <span aria-hidden>➜</span> {d.nextStep}
                        {d.nextStepDue && <b>{d.nextStepDue}</b>}
                      </div>
                    )}

                    <div className="deal-meta">
                      <span className={`stage-age${stale ? " stale" : ""}`} title={`In ${stageLabel(settings, stage)} since ${fmtDate(d.stageSince)}`}>
                        {days === 0 ? "Moved today" : `${days}d in ${stageLabel(settings, stage)}`}{stale ? " · going quiet" : ""}
                      </span>
                      <span>Closes {fmtDate(d.closeDate)}</span>
                    </div>

                    {d.tags.length > 0 && (
                      <div className="deal-tags">
                        {d.tags.map((t) => <span key={t} className="deal-tag">{t}</span>)}
                      </div>
                    )}

                    <div className="deal-foot">
                      <span className="deal-value num-tab">{fmt(d.value)}</span>
                      <span className="deal-owner" title={`Owner: ${d.owner}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img(repPhoto(d.owner), 100)} alt="" loading="lazy" />
                        {d.owner.split(" ")[0]}
                      </span>
                      <span className={`badge ${stage === "Won" ? "badge-green" : d.hotReason ? "badge-red" : "badge-amber"}`}>
                        {d.probability}%
                      </span>
                    </div>
                    <div className="prob" aria-hidden>
                      <div style={{ width: `${d.probability}%`, background: st.bar }} />
                    </div>
                    <div className="deal-actions" onClick={(e) => e.stopPropagation()}>
                      <button disabled={si === 0} onClick={() => doMove(d.id, BOARD_STAGES[si - 1])}
                        aria-label={`Move ${d.title} back`}>← Back</button>
                      {stage !== "Won" && (
                        <button className="lost-btn" onClick={() => doMove(d.id, "Lost")}
                          aria-label={`Mark ${d.title} lost`}>Lost</button>
                      )}
                      <button disabled={si === BOARD_STAGES.length - 1}
                        onClick={() => doMove(d.id, BOARD_STAGES[si + 1])}
                        aria-label={`Move ${d.title} forward`}>
                        {BOARD_STAGES[si + 1] ? `To ${stageLabel(settings, BOARD_STAGES[si + 1])} →` : "Done ✓"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>
          );
        })}
      </div>

      {lost.length > 0 && (
        <section className="card panel lost-list">
          <h2>Closed lost <span className="serif-it">({lost.length})</span></h2>
          <p className="small muted" style={{ fontWeight: 600, marginTop: "-.5rem" }}>
            Kept on the record — every loss here has a reason, and two of them are worth a June check-in.
          </p>
          {lost.map((d) => (
            <div className="task-row lost-row" key={d.id}>
              <span className="stamp stamp-lost">Lost</span>
              <div style={{ minWidth: 0 }}>
                <b>{d.title}</b>
                <div className="small muted" style={{ fontWeight: 600 }}>
                  {d.company} · {d.contact} · closed {fmtDate(d.closeDate)}
                  {d.lostReason ? <> · <i>{d.lostReason}</i></> : null}
                </div>
              </div>
              <span className="num-tab" style={{ marginLeft: "auto", fontWeight: 900, fontSize: "1.05rem" }}>{fmt(d.value)}</span>
              <button className="btn btn-sm" onClick={() => doMove(d.id, "Lead")}>Reopen</button>
            </div>
          ))}
        </section>
      )}

      {openDeal && (
        <DealDrawer
          deal={openDeal}
          onClose={() => setOpenId(null)}
          fmt={fmt}
          onSave={(patch, log) => { updateDeal(openDeal.id, patch, log); showToast(`Saved — ${openDeal.company}`); }}
          onNote={(note) => { addDealNote(openDeal.id, note); showToast("Note pinned to the deal"); }}
          onFollowUp={(title, due) => {
            addTask({
              title, related: `${openDeal.company} — ${openDeal.title}`, due,
              priority: "High", owner: openDeal.owner, dealId: openDeal.id,
            });
            showToast(`Follow-up booked for ${fmtDate(due)}`);
          }}
        />
      )}

      {showForm && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label="Add deal"
          onClick={(e) => { if (e.target === e.currentTarget) setShowForm(false); }}>
          <div className="sheet">
            <div className="sheet-head">
              <h2>Add a deal</h2>
              <button className="icon-btn" onClick={() => setShowForm(false)} aria-label="Close">✕</button>
            </div>
            <form onSubmit={submit} noValidate>
              <div className="field"><label htmlFor="title">Deal title</label>
                <input id="title" name="title" required placeholder="e.g. Booking system for 4 clinics, Salford first" /></div>
              <div className="grid2">
                <div className="field"><label htmlFor="company">Company</label>
                  <input id="company" name="company" required placeholder="Company name" /></div>
                <div className="field"><label htmlFor="contact">Contact person</label>
                  <input id="contact" name="contact" required placeholder="Full name" /></div>
                <div className="field"><label htmlFor="value">Value (USD)</label>
                  <input id="value" name="value" type="number" min="1" step="any" required placeholder="16420" /></div>
                <div className="field"><label htmlFor="closeDate">Expected close</label>
                  <input id="closeDate" name="closeDate" type="date" required defaultValue="2027-01-30" /></div>
                <div className="field"><label htmlFor="stage">Stage</label>
                  <select id="stage" name="stage" defaultValue="Lead">
                    {BOARD_STAGES.map((s) => <option key={s} value={s}>{stageLabel(settings, s)}</option>)}
                  </select></div>
                <div className="field"><label htmlFor="probability">Win probability %</label>
                  <input id="probability" name="probability" type="number" min="0" max="100" defaultValue="25" required /></div>
                <div className="field"><label htmlFor="owner">Owner</label>
                  <select id="owner" name="owner">{REPS.map((r) => <option key={r.name}>{r.name}</option>)}</select></div>
                <div className="field"><label htmlFor="source">Source</label>
                  <select id="source" name="source">
                    <option>Inbound demo</option><option>Referral</option><option>Trade show</option>
                    <option>Partner</option><option>Cold outreach</option><option>Existing customer</option>
                  </select></div>
              </div>
              <div className="field"><label htmlFor="note">What did they actually say? (note)</label>
                <input id="note" name="note" placeholder="e.g. CFO back Mon — wants install split over two invoices" /></div>
              <div className="grid2">
                <div className="field"><label htmlFor="nextStep">Next step</label>
                  <input id="nextStep" name="nextStep" placeholder="e.g. Send revised quote" /></div>
                <div className="field"><label htmlFor="tags">Tags (comma separated)</label>
                  <input id="tags" name="tags" placeholder="pilot first, multi-site" /></div>
              </div>
              {formError && <p role="alert" className="err">{formError}</p>}
              <button className="btn btn-blue" type="submit" style={{ width: "100%", justifyContent: "center" }}>
                Add to pipeline <span className="arr">→</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

/* ---------------- deal detail drawer ---------------- */

function DealDrawer({ deal, onClose, fmt, onSave, onNote, onFollowUp }: {
  deal: Deal;
  onClose: () => void;
  fmt: (n: number) => string;
  onSave: (patch: Partial<Deal>, log?: string) => void;
  onNote: (note: string) => void;
  onFollowUp: (title: string, due: string) => void;
}) {
  const { state } = useStore();
  const { settings } = state;
  const [value, setValue] = useState(String(deal.value));
  const [stage, setStage] = useState<Stage>(deal.stage);
  const [prob, setProb] = useState(deal.probability);
  const [closeDate, setCloseDate] = useState(deal.closeDate);
  const [nextStep, setNextStep] = useState(deal.nextStep ?? "");
  const [nextDue, setNextDue] = useState(deal.nextStepDue ?? "");
  const [hot, setHot] = useState(deal.hotReason ?? "");
  const [note, setNote] = useState("");
  const [fuTitle, setFuTitle] = useState("");
  const [fuDate, setFuDate] = useState("2026-12-22");
  const [error, setError] = useState("");
  const dealTasks = state.tasks.filter((t) => t.dealId === deal.id);
  const weighted = Math.round((Number(value || 0) * prob) / 100);
  const days = daysInStage(deal.stageSince);

  const save = () => {
    const v = Number(value);
    if (!Number.isFinite(v) || v <= 0) { setError("Value must be more than 0."); return; }
    if (!closeDate) { setError("Pick an expected close date."); return; }
    const changes: string[] = [];
    if (v !== deal.value) changes.push(`value ${fmt(deal.value)} → ${fmt(v)}`);
    if (stage !== deal.stage) changes.push(`stage ${stageLabel(settings, deal.stage)} → ${stageLabel(settings, stage)}`);
    if (prob !== deal.probability) changes.push(`probability ${deal.probability}% → ${prob}%`);
    if (closeDate !== deal.closeDate) changes.push(`close ${fmtDate(deal.closeDate)} → ${fmtDate(closeDate)}`);
    onSave(
      {
        value: v, stage, probability: stage === "Won" ? 100 : stage === "Lost" ? 0 : prob,
        closeDate, nextStep: nextStep.trim() || undefined,
        nextStepDue: nextDue.trim() || undefined, hotReason: hot.trim() || undefined,
      },
      changes.length ? `Edited: ${changes.join(", ")}` : undefined,
    );
    setError("");
  };

  return (
    <div className="overlay drawer" role="dialog" aria-modal="true" aria-label={`Deal ${deal.title}`}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet">
        <div className="sheet-head">
          <div>
            <span className="eyebrow">{deal.company} · {deal.contact}</span>
            <h2 style={{ marginTop: ".4rem", textTransform: "none", letterSpacing: "-.01em" }}>{deal.title}</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="drawer-stats">
          <div><span className="k">Value</span><b className="num-tab">{fmt(deal.value)}</b></div>
          <div><span className="k">Weighted</span><b className="num-tab">{fmt(Math.round((deal.value * deal.probability) / 100))}</b></div>
          <div><span className="k">In stage</span><b>{days === 0 ? "today" : `${days} day${days === 1 ? "" : "s"}`}</b></div>
          <div><span className="k">Owner</span><b>{deal.owner.split(" ")[0]}</b></div>
        </div>

        {deal.note && <div className="note">“{deal.note}”</div>}
        {deal.lostReason && <div className="note lost-note">Lost because: {deal.lostReason}</div>}

        <h3>Edit the deal</h3>
        <div className="grid2">
          <div className="field"><label htmlFor="d-value">Value (USD)</label>
            <input id="d-value" type="number" min="1" step="any" value={value}
              onChange={(e) => setValue(e.target.value)} /></div>
          <div className="field"><label htmlFor="d-stage">Stage</label>
            <select id="d-stage" value={stage} onChange={(e) => setStage(e.target.value as Stage)}>
              {ALL_STAGES.map((s) => <option key={s} value={s}>{stageLabel(settings, s)}</option>)}
            </select></div>
          <div className="field"><label htmlFor="d-close">Expected close</label>
            <input id="d-close" type="date" value={closeDate} onChange={(e) => setCloseDate(e.target.value)} /></div>
          <div className="field"><label htmlFor="d-hot">Hot reason (blank = not hot)</label>
            <input id="d-hot" value={hot} onChange={(e) => setHot(e.target.value)}
              placeholder="e.g. Budget approved, signing Fri" /></div>
        </div>
        <div className="field">
          <label htmlFor="d-prob">Win probability — {prob}% · weighted {fmt(weighted)}</label>
          <input id="d-prob" type="range" min="0" max="100" step="1" value={prob}
            className="prob-slider" onChange={(e) => setProb(Number(e.target.value))} />
          <div className="prob" aria-hidden><div style={{ width: `${prob}%`, background: STAGE_STYLE[stage].bar }} /></div>
        </div>
        <div className="grid2">
          <div className="field"><label htmlFor="d-next">Next step</label>
            <input id="d-next" value={nextStep} onChange={(e) => setNextStep(e.target.value)}
              placeholder="What happens next, in plain words" /></div>
          <div className="field"><label htmlFor="d-nextdue">When</label>
            <input id="d-nextdue" value={nextDue} onChange={(e) => setNextDue(e.target.value)}
              placeholder="Mon 10:30" /></div>
        </div>
        {error && <p role="alert" className="err">{error}</p>}
        <button className="btn btn-blue" onClick={save} style={{ width: "100%", justifyContent: "center" }}>
          Save changes <span className="arr">→</span>
        </button>

        <h3>Schedule a follow-up</h3>
        <form onSubmit={(e) => {
          e.preventDefault();
          if (!fuTitle.trim()) { setError("Give the follow-up a title first."); return; }
          onFollowUp(fuTitle.trim(), fuDate);
          setFuTitle("");
        }}>
          <div className="grid2">
            <div className="field"><label htmlFor="fu-title">What needs doing?</label>
              <input id="fu-title" value={fuTitle} onChange={(e) => setFuTitle(e.target.value)}
                placeholder={`e.g. Call ${deal.contact.split(" ")[0]} about the quote`} /></div>
            <div className="field"><label htmlFor="fu-date">Due</label>
              <input id="fu-date" type="date" min={DEMO_TODAY} value={fuDate}
                onChange={(e) => setFuDate(e.target.value)} required /></div>
          </div>
          <button className="btn btn-ink btn-sm" type="submit">Book follow-up ✓</button>
        </form>
        {dealTasks.length > 0 && (
          <div style={{ marginTop: ".9rem" }}>
            {dealTasks.map((t) => (
              <div className="task-row" key={t.id}>
                <span className={`badge ${t.done ? "badge-green" : t.due < DEMO_TODAY ? "badge-red" : "badge-amber"}`}>
                  {t.done ? "Done" : t.due < DEMO_TODAY ? "Overdue" : "Open"}
                </span>
                <div style={{ minWidth: 0 }}>
                  <b className={t.done ? "done-text" : ""}>{t.title}</b>
                  <div className="small muted" style={{ fontWeight: 600 }}>due {fmtDate(t.due)} · {t.owner}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        <h3>Add a note</h3>
        <form onSubmit={(e) => {
          e.preventDefault();
          if (note.trim()) { onNote(note.trim()); setNote(""); }
        }}>
          <div className="field">
            <label htmlFor="d-note">What was actually said?</label>
            <textarea id="d-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. CFO back Mon — send revised quote with install split" />
          </div>
          <button className="btn btn-sm" type="submit">Pin note</button>
        </form>

        <h3>History</h3>
        <ul className="timeline">
          {deal.history.map((h, i) => (
            <li key={i} style={{ animationDelay: `${i * 70}ms` }}>
              <span className="dot" />
              <div className="tl-text">
                <div style={{ fontWeight: 700 }}>{h.text}</div>
                <div className="small muted" style={{ fontWeight: 600 }}>{h.time}</div>
              </div>
            </li>
          ))}
        </ul>
        <p className="small muted" style={{ fontWeight: 600 }}>
          Source: {deal.source} · Last updated {deal.updated} · In {stageLabel(settings, deal.stage)} since {fmtDate(deal.stageSince)}
        </p>
      </div>
    </div>
  );
}

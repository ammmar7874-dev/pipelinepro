"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import AppShell from "@/components/AppShell";
import { DEMO_TODAY, REPS, daysInStage, fmtDate, fmtMoney, stageLabel } from "@/lib/seed";
import { useStore } from "@/lib/store";
import { stashOpen } from "@/lib/nav";
import { BOARD_STAGES } from "@/lib/types";
import { CheckButton, CountUp, Reveal, img, showToast } from "@/components/fx";

export default function Dashboard() {
  const { state, toggleTask } = useStore();
  const { settings } = state;
  const router = useRouter();
  const fmt = (n: number) => fmtMoney(n, settings.currency);
  const [completing, setCompleting] = useState<string | null>(null);
  const [hoverMonth, setHoverMonth] = useState<string | null>(null);

  const open = state.deals.filter((d) => !["Won", "Lost"].includes(d.stage));
  const won = state.deals.filter((d) => d.stage === "Won");
  const lost = state.deals.filter((d) => d.stage === "Lost");
  const pipeline = open.reduce((a, d) => a + d.value, 0);
  const weighted = open.reduce((a, d) => a + (d.value * d.probability) / 100, 0);
  const closed = won.length + lost.length;
  const winRate = closed ? Math.round((won.length / closed) * 100) : 0;
  const stale = open.filter((d) => daysInStage(d.stageSince) >= settings.staleDays)
    .sort((a, b) => daysInStage(b.stageSince) - daysInStage(a.stageSince));
  const dueTasks = state.tasks.filter((t) => !t.done)
    .sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5);
  const hotDeals = open.filter((d) => d.hotReason).sort((a, b) => b.value - a.value);

  /* forecast by close month — recomputed live from whatever is on the board */
  const months = new Map<string, { weighted: number; gross: number; deals: typeof open }>();
  for (const d of open) {
    const key = d.closeDate.slice(0, 7);
    const entry = months.get(key) ?? { weighted: 0, gross: 0, deals: [] };
    entry.weighted += (d.value * d.probability) / 100;
    entry.gross += d.value;
    entry.deals.push(d);
    months.set(key, entry);
  }
  const bars = [...months.entries()].sort().slice(0, 5).map(([key, v]) => ({
    key,
    label: new Date(key + "-02T00:00:00").toLocaleDateString("en-GB", { month: "short", year: "2-digit" }),
    ...v,
  }));
  const max = Math.max(...bars.map((b) => b.weighted), 1);
  const hovered = bars.find((b) => b.key === hoverMonth);

  /* rep leaderboard from real board data */
  const leaderboard = REPS.map((rep) => {
    const mine = state.deals.filter((d) => d.owner === rep.name);
    const myWon = mine.filter((d) => d.stage === "Won");
    const myLost = mine.filter((d) => d.stage === "Lost");
    const myOpen = mine.filter((d) => !["Won", "Lost"].includes(d.stage));
    const wonValue = myWon.reduce((a, d) => a + d.value, 0);
    return {
      ...rep,
      wonValue,
      wonCount: myWon.length,
      openWeighted: myOpen.reduce((a, d) => a + (d.value * d.probability) / 100, 0),
      openCount: myOpen.length,
      winRate: myWon.length + myLost.length
        ? Math.round((myWon.length / (myWon.length + myLost.length)) * 100) : null,
      quotaPct: Math.min(100, Math.round((wonValue / rep.quota) * 100)),
    };
  }).sort((a, b) => b.wonValue + b.openWeighted - (a.wonValue + a.openWeighted));

  /* stage funnel with conversion between stages */
  const funnel = BOARD_STAGES.map((stage) => {
    const inStage = state.deals.filter((d) => d.stage === stage);
    return { stage, count: inStage.length, value: inStage.reduce((a, d) => a + d.value, 0) };
  });
  const funnelMax = Math.max(...funnel.map((f) => f.count), 1);

  const completeTask = (id: string, title: string) => {
    if (completing) return;
    setCompleting(id);
    setTimeout(() => {
      toggleTask(id);
      setCompleting(null);
      showToast(`Follow-up done: ${title}`, { label: "Undo", onAction: () => toggleTask(id) });
    }, 480);
  };

  const openDeal = (id: string) => { stashOpen("deal", id); router.push("/deals"); };

  return (
    <AppShell>
      <div className="page-head">
        <div>
          <span className="eyebrow">Thursday 17 December 2026 · Sales floor</span>
          <h1 style={{ marginTop: ".5rem" }}>The board, <span className="serif-it">this morning.</span></h1>
          <p>{open.length} open deals across {new Set(open.map((d) => d.company)).size} companies
            {hotDeals.length > 0 && <> · <span style={{ color: "var(--red)", fontWeight: 900 }}>{hotDeals.length} hot</span></>}
            {stale.length > 0 && <> · <span style={{ color: "var(--amber-dark)", fontWeight: 900 }}>{stale.length} going quiet</span></>}
          </p>
        </div>
        <Link href="/deals" className="btn btn-red">Open pipeline board <span className="arr">→</span></Link>
      </div>

      <section className="kpis" aria-label="Key numbers">
        <Reveal><div className="card kpi k-blue">
          <div className="label">Open pipeline</div>
          <div className="num"><CountUp value={pipeline} prefix={settings.currency === "PKR" ? "Rs " : settings.currency === "EUR" ? "€" : settings.currency === "GBP" ? "£" : "$"} /></div>
          <span className="small sub">{open.length} deals in play</span>
        </div></Reveal>
        <Reveal delay={80}><div className="card kpi">
          <div className="label">Weighted forecast</div>
          <div className="num">{fmt(Math.round(weighted))}</div>
          <span className="small muted sub">probability-adjusted, live from the board</span>
        </div></Reveal>
        <Reveal delay={160}><div className="card kpi k-ink">
          <div className="label">Won / Lost</div>
          <div className="num"><CountUp value={won.length} /> / <CountUp value={lost.length} /></div>
          <span className="small sub">{fmt(won.reduce((a, d) => a + d.value, 0))} closed won</span>
        </div></Reveal>
        <Reveal delay={240}><div className="card kpi k-red">
          <div className="label">Win rate vs target</div>
          <div className="num"><CountUp value={winRate} suffix="%" /></div>
          <div className="target-bar" role="img" aria-label={`Win rate ${winRate} percent, target ${settings.winTarget} percent`}>
            <div style={{ width: `${Math.min(100, winRate)}%` }} />
            <i style={{ left: `${settings.winTarget}%` }} title={`Target ${settings.winTarget}%`} />
          </div>
          <span className="small sub">target {settings.winTarget}% · {closed} closed deals</span>
        </div></Reveal>
      </section>

      <div className="dash-grid">
        <Reveal variant="reveal-l">
          <section className="card panel" style={{ height: "100%" }}>
            <h2>Forecast by close month <span className="serif-it">weighted</span></h2>
            <div className="forecast-bars dash-forecast" role="img"
              aria-label="Bar chart of weighted forecast by month. Hover a bar for the deals inside it.">
              {bars.map((b, i) => (
                <div className={`fbar${i === 0 ? " hot" : ""}${hoverMonth === b.key ? " hovered" : ""}`} key={b.key}
                  onMouseEnter={() => setHoverMonth(b.key)} onMouseLeave={() => setHoverMonth(null)}
                  onClick={() => setHoverMonth(hoverMonth === b.key ? null : b.key)}
                  title={`${b.label}: ${fmt(Math.round(b.weighted))} weighted of ${fmt(b.gross)} gross`}>
                  <span className="fv">{fmt(Math.round(b.weighted))}</span>
                  <div className="bar" style={{
                    height: `${Math.max(9, (b.weighted / max) * 78)}%`,
                    animation: `barGrow 1.05s ${0.15 + i * 0.16}s var(--ease) both`,
                  }} />
                  <span className="fk">{b.label}</span>
                </div>
              ))}
            </div>
            {hovered ? (
              <div className="forecast-detail">
                <b>{hovered.label}</b> — {fmt(Math.round(hovered.weighted))} weighted of {fmt(hovered.gross)} gross:
                {hovered.deals.map((d) => (
                  <button key={d.id} className="forecast-deal" onClick={() => openDeal(d.id)}>
                    {d.company} {fmt(d.value)} × {d.probability}%
                  </button>
                ))}
              </div>
            ) : (
              <p className="small muted" style={{ margin: "1rem 0 0", fontWeight: 600 }}>
                Hover a month to see exactly which deals make the number. Move a card or
                change a probability and this chart moves with it.
              </p>
            )}
          </section>
        </Reveal>

        <Reveal variant="reveal-r" delay={110}>
          <section className="card panel" style={{ height: "100%" }}>
            <h2>Call these <span className="serif-it">today</span></h2>
            {dueTasks.length === 0 && <p className="muted" style={{ fontWeight: 700 }}>All caught up. Every follow-up is done — nice work.</p>}
            {dueTasks.map((t) => (
              <div className={`task-row${completing === t.id ? " completing" : ""}`} key={t.id}>
                <CheckButton done={completing === t.id} label={`Mark done: ${t.title}`}
                  onToggle={() => completeTask(t.id, t.title)} />
                <div style={{ minWidth: 0 }}>
                  <span className="task-title">{t.title}</span>
                  <div className="small muted" style={{ fontWeight: 600 }}>
                    {t.related} · {t.due < DEMO_TODAY ? <span className="overdue-text">overdue since {fmtDate(t.due)}</span>
                      : t.due === DEMO_TODAY ? "due today" : `due ${fmtDate(t.due)}`}
                  </div>
                </div>
                <span className={`badge ${t.priority === "High" ? "badge-red" : t.priority === "Medium" ? "badge-amber" : "badge-slate"}`}
                  style={{ marginLeft: "auto", flex: "none" }}>{t.priority}</span>
              </div>
            ))}
            <Link href="/tasks" className="btn btn-sm" style={{ marginTop: "1rem" }}>All follow-ups <span className="arr">→</span></Link>
          </section>
        </Reveal>
      </div>

      <div className="dash-grid" style={{ marginTop: "1rem" }}>
        <Reveal variant="reveal-l">
          <section className="card panel" style={{ height: "100%" }}>
            <h2>Rep leaderboard <span className="serif-it">December</span></h2>
            {leaderboard.map((rep, i) => (
              <div className="rep-row" key={rep.name}>
                <span className={`rep-rank rank-${i + 1}`}>{i + 1}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img(rep.photo, 200)} alt={rep.name} loading="lazy" />
                <div className="rep-main">
                  <b>{rep.name}</b>
                  <span className="small muted" style={{ fontWeight: 600 }}>
                    {rep.territory} · {rep.openCount} open · {rep.winRate === null ? "no closes yet" : `${rep.winRate}% win rate`}
                  </span>
                  <div className="quota-bar" role="img" aria-label={`${rep.name} at ${rep.quotaPct} percent of quota`}>
                    <div style={{ width: `${rep.quotaPct}%`, animationDelay: `${i * 160}ms` }} />
                  </div>
                </div>
                <div className="rep-nums">
                  <b className="num-tab">{fmt(rep.wonValue)}</b>
                  <span className="small muted">won · {rep.quotaPct}% of {fmt(rep.quota)}</span>
                  <span className="small" style={{ fontWeight: 800, color: "var(--blue-dark)" }}>
                    +{fmt(Math.round(rep.openWeighted))} weighted open
                  </span>
                </div>
              </div>
            ))}
            <p className="small muted" style={{ fontWeight: 600, margin: ".8rem 0 0" }}>
              Ranked on won + weighted open. Move a deal and the table reshuffles itself.
            </p>
          </section>
        </Reveal>

        <Reveal variant="reveal-r" delay={110}>
          <section className="card panel" style={{ height: "100%" }}>
            <h2>Stage funnel <span className="serif-it">where it narrows</span></h2>
            <div className="funnel">
              {funnel.map((f, i) => {
                const prev = funnel[i - 1];
                const conv = prev && prev.count > 0 ? Math.round((f.count / prev.count) * 100) : null;
                return (
                  <div className="funnel-row" key={f.stage}>
                    <span className="funnel-label">{stageLabel(settings, f.stage)}</span>
                    <div className="funnel-track">
                      <div className={`funnel-bar stage-${f.stage.toLowerCase()}`}
                        style={{ width: `${Math.max(7, (f.count / funnelMax) * 100)}%`, animationDelay: `${i * 130}ms` }}>
                        <b>{f.count}</b>
                      </div>
                    </div>
                    <span className="funnel-val num-tab">{fmt(f.value)}</span>
                    <span className="funnel-conv">{conv === null ? "—" : `${conv}% of prev`}</span>
                  </div>
                );
              })}
            </div>
            <p className="small muted" style={{ fontWeight: 600, margin: ".8rem 0 0" }}>
              {lost.length} lost so far — reasons are on the board, not buried.
            </p>
          </section>
        </Reveal>
      </div>

      {hotDeals.length > 0 && (
        <Reveal>
          <section className="card panel" style={{ marginTop: "1rem" }}>
            <h2><span className="hot-flame" aria-hidden>!</span> Hot — and why</h2>
            {hotDeals.map((d) => (
              <button className="hot-row hot-row-btn" key={d.id} onClick={() => openDeal(d.id)}>
                <div style={{ minWidth: 0, flex: 1, textAlign: "left" }}>
                  <b>{d.title}</b>
                  <div className="small muted" style={{ fontWeight: 600 }}>
                    {d.company} · {d.contact} · {stageLabel(settings, d.stage)} · closes {fmtDate(d.closeDate)}
                  </div>
                  <div className="hot-reason">🔥 {d.hotReason}{d.nextStep ? <> · Next: {d.nextStep} {d.nextStepDue ?? ""}</> : null}</div>
                </div>
                <span className="badge badge-red" style={{ flex: "none" }}>{d.probability}% likely</span>
                <b className="num-tab" style={{ fontSize: "1.15rem", flex: "none" }}>{fmt(d.value)}</b>
              </button>
            ))}
          </section>
        </Reveal>
      )}

      {stale.length > 0 && (
        <Reveal>
          <section className="card panel stale-panel" style={{ marginTop: "1rem" }}>
            <h2>⏳ Going quiet <span className="serif-it">({stale.length})</span></h2>
            <p className="small muted" style={{ fontWeight: 600, marginTop: "-.5rem" }}>
              In one stage for {settings.staleDays}+ days. Silence is where deals go to die — nudge one.
            </p>
            {stale.map((d) => (
              <button className="hot-row hot-row-btn" key={d.id} onClick={() => openDeal(d.id)}>
                <span className="stage-age stale">{daysInStage(d.stageSince)}d in {stageLabel(settings, d.stage)}</span>
                <div style={{ minWidth: 0, flex: 1, textAlign: "left" }}>
                  <b>{d.title}</b>
                  <div className="small muted" style={{ fontWeight: 600 }}>
                    {d.company} · {d.contact} · owner {d.owner}{d.nextStep ? ` · next: ${d.nextStep}` : " · no next step set"}
                  </div>
                </div>
                <b className="num-tab" style={{ fontSize: "1.05rem", flex: "none" }}>{fmt(d.value)}</b>
              </button>
            ))}
          </section>
        </Reveal>
      )}

      <Reveal>
        <section className="card panel" style={{ marginTop: "1rem" }}>
          <h2>Recent activity <span className="serif-it">from the floor</span></h2>
          {state.activities.length === 0 && (
            <p className="muted" style={{ fontWeight: 700 }}>Nothing yet. Move a deal or tick a follow-up and it lands here.</p>
          )}
          <ul className="timeline">
            {state.activities.slice(0, 8).map((a, i) => (
              <li key={a.id} style={{ animationDelay: `${i * 90}ms` }}>
                <span className={`dot dot-${a.kind}`} />
                <div className="tl-text">
                  <div style={{ fontWeight: 700 }}>{a.text}</div>
                  <div className="small muted" style={{ fontWeight: 600 }}>{a.time}</div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </Reveal>
    </AppShell>
  );
}

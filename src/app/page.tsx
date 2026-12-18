"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { CountUp, Reveal, img } from "@/components/fx";
import { REPS, daysInStage, fmtMoney, seedState } from "@/lib/seed";
import type { Deal } from "@/lib/types";

const money = (n: number) => fmtMoney(n, "USD");
const open = seedState.deals.filter((d) => !["Won", "Lost"].includes(d.stage));
const pipelineTotal = open.reduce((a, d) => a + d.value, 0);
const weightedTotal = Math.round(open.reduce((a, d) => a + (d.value * d.probability) / 100, 0));
const wonDeals = seedState.deals.filter((d) => d.stage === "Won");
const lostDeals = seedState.deals.filter((d) => d.stage === "Lost");
const winRate = Math.round((wonDeals.length / (wonDeals.length + lostDeals.length)) * 100);

const BOARD_COLS: { stage: Deal["stage"]; color: string }[] = [
  { stage: "Qualified", color: "#2b4bff" },
  { stage: "Proposal", color: "#f59e0b" },
  { stage: "Negotiation", color: "#e5322d" },
];
const spotlightPool = open.filter((d) => d.note).slice(0, 5);

const STRIP = [
  { id: "1552664730-d307ca884978", title: "Monday, 9:00 — pipeline stand-up", sub: "15 minutes. Every deal, out loud." },
  { id: "1600880292203-757bb62b4baf", title: "The handshake", sub: "Negotiation → Won. Stamp it." },
  { id: "1553877522-43269d4ea984", title: "Forecast on the whiteboard", sub: "Weighted, not wished for." },
  { id: "1556761175-b413da4baf72", title: "QBR with the customer", sub: "Last call's notes, already open." },
  { id: "1497366216548-37526070297c", title: "The floor at 9am", sub: "Who needs a call today?" },
];

export default function Landing() {
  const router = useRouter();
  const [spot, setSpot] = useState(0);
  const [spotPaused, setSpotPaused] = useState(false);
  const [closeRate, setCloseRate] = useState(46);
  const [seats, setSeats] = useState(6);
  const [yearly, setYearly] = useState(false);

  const openDemo = () => {
    localStorage.setItem("pipelinepro-auth", "demo");
    router.push("/dashboard");
  };

  /* rotating deal spotlight — pauses on hover / reduced motion */
  useEffect(() => {
    if (spotPaused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setSpot((s) => (s + 1) % spotlightPool.length), 3400);
    return () => clearInterval(t);
  }, [spotPaused]);

  const spotlight = spotlightPool[spot];
  const forecastAtRate = Math.round((pipelineTotal * closeRate) / 100);
  const seatPrice = yearly ? 9.6 : 12;
  const seatTotal = seats * seatPrice;

  const leaderboard = useMemo(() => REPS.map((rep) => {
    const mine = seedState.deals.filter((d) => d.owner === rep.name);
    const wonValue = mine.filter((d) => d.stage === "Won").reduce((a, d) => a + d.value, 0);
    const openWeighted = mine.filter((d) => !["Won", "Lost"].includes(d.stage))
      .reduce((a, d) => a + (d.value * d.probability) / 100, 0);
    return { ...rep, wonValue, openWeighted, quotaPct: Math.min(100, Math.round((wonValue / rep.quota) * 100)) };
  }).sort((a, b) => b.wonValue + b.openWeighted - (a.wonValue + a.openWeighted)), []);

  return (
    <>
      <header className="topbar">
        <div className="topbar-in">
          <Link href="/" className="logo"><span className="logo-mark">P</span>PipelinePro</Link>
          <nav className="topnav" aria-label="Landing">
            <a href="#board">The board</a>
            <a href="#forecast">Forecast</a>
            <a href="#floor">The floor</a>
            <a href="#pricing">Pricing</a>
          </nav>
          <nav style={{ display: "flex", gap: ".6rem", alignItems: "center" }}>
            <Link href="/login" className="btn btn-ghost btn-sm">Sign in</Link>
            <button className="btn btn-blue btn-sm" onClick={openDemo}>Open live demo <span className="arr">→</span></button>
          </nav>
        </div>
      </header>

      {/* ---------- HERO: the floor board ---------- */}
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow rise">For teams who sell on the phone, not in slides</span>
          <h1>
            <span className="line"><span style={{ animationDelay: ".05s" }}>Close more.</span></span>
            <span className="line"><span style={{ animationDelay: ".18s" }}>Guess <span className="serif-it">less.</span></span></span>
            <span className="line"><span style={{ animationDelay: ".31s" }}>Follow up <span className="red">first.</span></span></span>
          </h1>
          <p className="lead rise" style={{ animationDelay: ".45s" }}>
            This is the actual demo board — Ruth&apos;s telematics deal, Clara&apos;s portal,
            the till refresh Bea keeps moving. Every card carries what was really said,
            what happens next, and how long it has sat still.
          </p>
          <div className="hero-cta rise" style={{ animationDelay: ".58s" }}>
            <button className="btn btn-red" onClick={openDemo}>Work the live board <span className="arr">→</span></button>
            <Link href="/login" className="btn">Sign in as Dana</Link>
          </div>
          <div className="hero-points rise" style={{ animationDelay: ".7s" }}>
            <span><i className="dotlive" /> {open.filter((d) => d.hotReason).length} hot deals, reasons attached</span>
            <span>⌘K search</span>
            <span>CSV out, any time</span>
            <span>No card, no install</span>
          </div>

          <div className="big-number rise" style={{ animationDelay: ".82s" }}>
            <div>
              <div className="amt"><sup>$</sup><CountUp value={pipelineTotal} duration={1800} /></div>
              <div className="cap">Open pipeline · {open.length} deals</div>
            </div>
            <div className="mini-stat">
              <div className="v">{money(weightedTotal)}</div>
              <div className="k">Weighted forecast</div>
            </div>
            <div className="mini-stat">
              <div className="v"><CountUp value={winRate} suffix="%" /></div>
              <div className="k">Win rate, closed deals</div>
            </div>
          </div>
        </div>

        <div className="hero-visual rise" style={{ animationDelay: ".35s" }} id="board">
          <svg className="hero-badge-spin" viewBox="0 0 120 120" aria-hidden>
            <defs><path id="circ" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" /></defs>
            <circle cx="60" cy="60" r="59" fill="#ffd166" stroke="#0a1633" strokeWidth="2.5" />
            <text fontSize="12.5" fontWeight="900" letterSpacing="2.5" fill="#0a1633">
              <textPath href="#circ">LIVE BOARD · REAL DEMO · LIVE BOARD · REAL DEMO ·</textPath>
            </text>
            <text x="60" y="70" textAnchor="middle" fontSize="30" fontWeight="900" fill="#e5322d">→</text>
          </svg>

          <div className="board-preview" aria-label="Live pipeline board preview">
            <div className="bp-head">
              <b>December board — as the floor left it</b>
              <span className="bp-live"><i /> Live</span>
            </div>
            <div className="bp-cols">
              {BOARD_COLS.map((col) => (
                <div className="bp-col" key={col.stage}>
                  <h4><i style={{ background: col.color }} />{col.stage}</h4>
                  {open.filter((d) => d.stage === col.stage).slice(0, 2).map((d) => (
                    <div className="bp-card" key={d.id} onClick={openDemo} role="button" tabIndex={0}
                      onKeyDown={(e) => { if (e.key === "Enter") openDemo(); }}>
                      {d.hotReason && <span className="hot-tag">Hot</span>}
                      <b>{d.title}</b>
                      <span className="who">{d.company} · {d.contact}</span>
                      {d.note && <span className="bp-note">“{d.note}”</span>}
                      <div className="bp-card-foot">
                        <span className="val">{money(d.value)}</span>
                        <span className={`bp-age${daysInStage(d.stageSince) >= 7 ? " stale" : ""}`}>
                          {daysInStage(d.stageSince)}d in {col.stage}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div className="bp-foot">
              <span>Weighted <b>{money(weightedTotal)}</b></span>
              <span><b>{seedState.tasks.filter((t) => !t.done).length}</b> follow-ups open</span>
              <span>Next close <b>29 Dec</b> — Kestrel</span>
            </div>
          </div>

          {/* rotating spotlight: one deal, its real story */}
          <div className="spotlight" onMouseEnter={() => setSpotPaused(true)} onMouseLeave={() => setSpotPaused(false)}
            aria-live="polite">
            <div className="spotlight-head">
              <span>🔦 Deal spotlight</span>
              <span className="spot-dots">
                {spotlightPool.map((d, i) => (
                  <button key={d.id} aria-label={`Spotlight ${d.company}`}
                    className={i === spot ? "on" : ""} onClick={() => setSpot(i)} />
                ))}
              </span>
            </div>
            <div className="spotlight-body" key={spotlight.id}>
              <b>{spotlight.title}</b>
              <span className="spotlight-who">{spotlight.company} · {spotlight.contact} · {money(spotlight.value)} · {spotlight.probability}%</span>
              <p>“{spotlight.note}”</p>
              {spotlight.nextStep && (
                <span className="spotlight-next">➜ {spotlight.nextStep} <b>{spotlight.nextStepDue}</b></span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- SCOREBOARD STRIP (not a marquee) ---------- */}
      <div className="scoreboard" aria-label="December scoreboard">
        <div className="scoreboard-in">
          <span className="score-cell"><small>Open pipeline</small><b>{money(pipelineTotal)}</b></span>
          <span className="score-cell"><small>Weighted</small><b>{money(weightedTotal)}</b></span>
          <span className="score-cell hot"><small>Hot, with reasons</small><b>{open.filter((d) => d.hotReason).length} deals</b></span>
          <span className="score-cell"><small>Going quiet</small><b>{open.filter((d) => daysInStage(d.stageSince) >= 7).length} deals</b></span>
          <span className="score-cell"><small>Won in Dec</small><b>{money(wonDeals.reduce((a, d) => a + d.value, 0))}</b></span>
          <span className="score-cell"><small>Next close</small><b>29 Dec</b></span>
        </div>
      </div>

      {/* ---------- FORECAST, EXPLAINED WITH A SLIDER ---------- */}
      <section className="section" id="forecast">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">The forecast, honestly</span>
            <h2>Weighted, <span className="serif-it">not wished for.</span></h2>
            <p className="sub">
              A forecast is just pipeline × how often you actually close. Drag the close
              rate and watch December change its mind. Inside the app, every deal carries
              its own probability, so the number rebuilds itself as cards move.
            </p>
          </Reveal>
        </div>
        <Reveal>
          <div className="forecast-lab card">
            <div className="forecast-lab-main">
              <label htmlFor="close-rate">
                If we close <b>{closeRate}%</b> of the {money(pipelineTotal)} open pipeline…
              </label>
              <input id="close-rate" type="range" min="5" max="90" step="1" value={closeRate}
                className="prob-slider big-slider" onChange={(e) => setCloseRate(Number(e.target.value))} />
              <div className="forecast-scale" aria-hidden>
                <span>5% — a bad month</span><span>46% — our weighted reality</span><span>90% — fantasy</span>
              </div>
            </div>
            <div className="forecast-lab-out">
              <span className="k">December lands at</span>
              <b className="num-tab">{money(forecastAtRate)}</b>
              <span className="small" style={{ fontWeight: 700 }}>
                {closeRate < 40 && "Below the weighted number — someone is sandbagging."}
                {closeRate >= 40 && closeRate <= 55 && "Right where the board says. Defensible in the Monday meeting."}
                {closeRate > 55 && "Above weighted. Finance will ask questions. Good ones."}
              </span>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ---------- THE FLOOR: leaderboard + how cards work ---------- */}
      <section className="section" id="floor" style={{ paddingTop: ".6rem" }}>
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Three reps, one board</span>
            <h2>Who is carrying <span className="serif-it">December?</span></h2>
            <p className="sub">The leaderboard is computed from the same deals you see above — won money,
              weighted open pipeline, quota pace. No separate spreadsheet to keep in sync.</p>
          </Reveal>
        </div>
        <div className="dash-grid">
          <Reveal variant="reveal-l">
            <section className="card panel" style={{ height: "100%" }}>
              <h2>Rep leaderboard <span className="serif-it">live from the board</span></h2>
              {leaderboard.map((rep, i) => (
                <div className="rep-row" key={rep.name}>
                  <span className={`rep-rank rank-${i + 1}`}>{i + 1}</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img(rep.photo, 200)} alt={rep.name} loading="lazy" />
                  <div className="rep-main">
                    <b>{rep.name}</b>
                    <span className="small muted" style={{ fontWeight: 600 }}>{rep.territory}</span>
                    <div className="quota-bar"><div style={{ width: `${rep.quotaPct}%`, animationDelay: `${i * 160}ms` }} /></div>
                  </div>
                  <div className="rep-nums">
                    <b className="num-tab">{money(rep.wonValue)}</b>
                    <span className="small muted">won · {rep.quotaPct}% of quota</span>
                    <span className="small" style={{ fontWeight: 800, color: "var(--blue-dark)" }}>
                      +{money(Math.round(rep.openWeighted))} weighted open
                    </span>
                  </div>
                </div>
              ))}
              <button className="btn btn-sm" style={{ marginTop: "1rem" }} onClick={openDemo}>
                See it move in the demo <span className="arr">→</span>
              </button>
            </section>
          </Reveal>

          <Reveal variant="reveal-r" delay={110}>
            <section className="card panel" style={{ height: "100%" }}>
              <h2>What a card <span className="serif-it">actually tells you</span></h2>
              <ul className="card-anatomy">
                <li><b>The note</b> — “CFO back Mon, send revised quote.” Not “follow up soon.”</li>
                <li><b>The next step + when</b> — a verb and a time, or it is not a next step.</li>
                <li><b>Days in stage</b> — amber after a week. Silence is where deals die.</li>
                <li><b>Hot, with a reason</b> — “budget signed off”, never just a red sticker.</li>
                <li><b>Irregular money</b> — $48,250, because real quotes have install splits.</li>
                <li><b>An owner with a face</b> — Dana, Marcus or Ingrid. Somebody to ask.</li>
              </ul>
              <div className="face-stack" aria-hidden>
                {leaderboard.map((r) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={r.name} src={img(r.photo, 200)} alt="" loading="lazy" />
                ))}
              </div>
            </section>
          </Reveal>
        </div>

        <Reveal>
          <div className="photo-strip" style={{ marginTop: "1.6rem" }}>
            {STRIP.map((s) => (
              <figure className="strip-card" key={s.id} style={{ margin: 0 }}>
                <div className="ph">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img(s.id, 800)} alt={s.title} loading="lazy" />
                </div>
                <figcaption><b>{s.title}</b><span>{s.sub}</span></figcaption>
              </figure>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ---------- LOST-DEAL POST-MORTEM ---------- */}
      <section className="quote-band postmortem">
        <div className="quote-in">
          <Reveal variant="reveal-l">
            <span className="eyebrow" style={{ color: "#ffd166" }}>The honest section</span>
            <blockquote style={{ marginTop: "1rem" }}>
              We lost two in December. <span className="serif-it">Here is why.</span>
            </blockquote>
            <cite>Most CRMs hide losses. PipelinePro keeps the reasons on the board.</cite>
          </Reveal>
          <Reveal variant="reveal-r" delay={120}>
            <div className="lost-cards">
              {lostDeals.map((d) => (
                <article className="lost-card" key={d.id}>
                  <span className="stamp stamp-lost">Lost</span>
                  <b>{d.title}</b>
                  <span className="lost-who">{d.company} · {money(d.value)} · owner {d.owner.split(" ")[0]}</span>
                  <p>{d.lostReason}.</p>
                  {d.note && <p className="lost-note">“{d.note}”</p>}
                </article>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------- PRICING AS A SEAT CALCULATOR ---------- */}
      <section className="section" id="pricing">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Pricing</span>
            <h2>Count your seats. <span className="serif-it">That is the price.</span></h2>
            <p className="sub">No “contact sales” maze. The demo and self-hosted builds are $0 forever;
              the hosted team plan is per seat, with a yearly discount that actually shows.</p>
          </Reveal>
        </div>
        <Reveal>
          <div className="seat-calc card">
            <div className="seat-calc-main">
              <label htmlFor="seats">How many reps on the floor? <b>{seats}</b></label>
              <input id="seats" type="range" min="1" max="40" step="1" value={seats}
                className="prob-slider big-slider" onChange={(e) => setSeats(Number(e.target.value))} />
              <div className="billing-toggle" role="group" aria-label="Billing period">
                <button className={!yearly ? "on" : ""} aria-pressed={!yearly} onClick={() => setYearly(false)}>
                  Monthly · $12/seat
                </button>
                <button className={yearly ? "on" : ""} aria-pressed={yearly} onClick={() => setYearly(true)}>
                  Yearly · $9.60/seat <span className="save-tag">save 20%</span>
                </button>
              </div>
              <ul className="seat-includes">
                <li>Shared PostgreSQL workspace, roles &amp; permissions</li>
                <li>⌘K search, stale-deal alerts, CSV in/out</li>
                <li>Forecast, leaderboard and funnel — computed live</li>
              </ul>
            </div>
            <div className="seat-calc-out">
              <span className="k">{seats} seat{seats === 1 ? "" : "s"} · {yearly ? "billed yearly" : "billed monthly"}</span>
              <b className="num-tab">${seatTotal.toFixed(seatTotal % 1 ? 2 : 0)}<small>/mo</small></b>
              <span className="small" style={{ fontWeight: 700 }}>
                {yearly ? `$${(seatTotal * 12).toFixed(0)} a year — two months on us.` : "Switch to yearly and keep 20%."}
              </span>
              <button className="btn btn-red" onClick={openDemo}>Start with the free demo <span className="arr">→</span></button>
              <span className="small muted" style={{ fontWeight: 600 }}>
                Or self-host the Next.js + PostgreSQL source for $0.
              </span>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="cta-band">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="cta-photo" src={img("1556761175-b413da4baf72")} alt="" loading="lazy" aria-hidden />
        <div className="cta-in">
          <Reveal>
            <span className="eyebrow" style={{ color: "#ffd166" }}>Your move</span>
            <h2 style={{ marginTop: "1rem" }}>Open the board.<br /><span className="serif-it">Close something.</span></h2>
            <p>{open.length} open deals, {seedState.tasks.filter((t) => !t.done).length} follow-ups and a
              forecast meeting on Monday. Drag Kestrel to Won — it feels good, and the
              leaderboard reshuffles.</p>
            <button className="btn btn-red" onClick={openDemo}>Open the live demo <span className="arr">→</span></button>
          </Reveal>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-in">
          <span><b>PipelinePro</b> — a portfolio project by Muhammad Ammar Amjad</span>
          <span>Next.js · TypeScript · PostgreSQL · Demo data is fictional</span>
        </div>
      </footer>
    </>
  );
}

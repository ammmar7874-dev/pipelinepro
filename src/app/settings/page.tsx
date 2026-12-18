"use client";
import { useState } from "react";
import AppShell from "@/components/AppShell";
import { CURRENCY_LABEL, fmtMoney } from "@/lib/seed";
import { useStore } from "@/lib/store";
import { downloadCsv } from "@/lib/csv";
import { ALL_STAGES, type Currency, type Stage } from "@/lib/types";
import { Reveal, showToast } from "@/components/fx";

export default function Settings() {
  const { state, updateSettings, resetDemo } = useStore();
  const { settings } = state;
  const [stageNames, setStageNames] = useState(settings.stageNames);
  const [confirmReset, setConfirmReset] = useState(false);

  const open = state.deals.filter((d) => !["Won", "Lost"].includes(d.stage));
  const pipeline = open.reduce((a, d) => a + d.value, 0);
  const won = state.deals.filter((d) => d.stage === "Won").length;
  const lost = state.deals.filter((d) => d.stage === "Lost").length;
  const winRate = won + lost ? Math.round((won / (won + lost)) * 100) : 0;

  const exportAll = () => {
    downloadCsv(
      "pipelinepro-everything.csv",
      ["Type", "Title / Name", "Company", "Stage / Status", "Value (USD)", "Owner / Role", "Date"],
      [
        ...state.deals.map((d) => ["Deal", d.title, d.company, settings.stageNames[d.stage], d.value, d.owner, d.closeDate]),
        ...state.contacts.map((c) => ["Contact", c.name, c.company, c.status, "", c.role, c.lastTouch]),
        ...state.tasks.map((t) => ["Follow-up", t.title, t.related, t.done ? "Done" : "Open", "", t.owner, t.due]),
      ],
    );
    showToast("Full workspace CSV downloaded");
  };

  return (
    <AppShell>
      <div className="page-head">
        <div>
          <span className="eyebrow">Workspace settings · saved in your browser</span>
          <h1 style={{ marginTop: ".5rem" }}>Make it <span className="serif-it">yours.</span></h1>
          <p>Every setting here changes the live board immediately — currency, targets, even what the stages are called.</p>
        </div>
      </div>

      <div className="dash-grid">
        <Reveal variant="reveal-l">
          <section className="card panel" style={{ height: "100%" }}>
            <h2>Display currency</h2>
            <p className="small muted" style={{ fontWeight: 600, marginTop: "-.5rem" }}>
              Deals are stored in USD; the whole floor converts for display.
            </p>
            <div className="currency-grid" role="radiogroup" aria-label="Display currency">
              {(Object.keys(CURRENCY_LABEL) as Currency[]).map((c) => (
                <button key={c} role="radio" aria-checked={settings.currency === c}
                  className={`currency-card${settings.currency === c ? " on" : ""}`}
                  onClick={() => { updateSettings({ currency: c }); showToast(`Currency set to ${CURRENCY_LABEL[c]}`); }}>
                  <b>{c}</b>
                  <span>{CURRENCY_LABEL[c]}</span>
                  <small>Pipeline: {fmtMoney(pipeline, c)}</small>
                </button>
              ))}
            </div>

            <h2 style={{ marginTop: "1.8rem" }}>Win-rate target</h2>
            <div className="field">
              <label htmlFor="win-target">
                Target {settings.winTarget}% · you are at {winRate}% ({won}W / {lost}L)
              </label>
              <input id="win-target" type="range" min="10" max="95" step="1"
                className="prob-slider" value={settings.winTarget}
                onChange={(e) => updateSettings({ winTarget: Number(e.target.value) })} />
              <div className="target-bar big" role="img" aria-label={`Win rate ${winRate} percent against target ${settings.winTarget} percent`}>
                <div style={{ width: `${Math.min(100, winRate)}%` }} />
                <i style={{ left: `${settings.winTarget}%` }} />
              </div>
              <span className="small muted" style={{ fontWeight: 600 }}>
                {winRate >= settings.winTarget
                  ? "Above target. The Monday meeting will be short."
                  : `${settings.winTarget - winRate} points to go. The funnel on the dashboard shows where it leaks.`}
              </span>
            </div>

            <h2 style={{ marginTop: "1.8rem" }}>Stale-deal threshold</h2>
            <div className="field">
              <label htmlFor="stale-days">Flag a deal after {settings.staleDays} days in one stage</label>
              <input id="stale-days" type="range" min="2" max="30" step="1"
                className="prob-slider" value={settings.staleDays}
                onChange={(e) => updateSettings({ staleDays: Number(e.target.value) })} />
              <span className="small muted" style={{ fontWeight: 600 }}>
                Drives the amber “going quiet” chips, the bell, and the dashboard stale list.
              </span>
            </div>
          </section>
        </Reveal>

        <Reveal variant="reveal-r" delay={110}>
          <section className="card panel" style={{ height: "100%" }}>
            <h2>Stage names</h2>
            <p className="small muted" style={{ fontWeight: 600, marginTop: "-.5rem" }}>
              Call them what your floor calls them. “Proposal” could be “Quote out” — the board, tabs and funnel follow.
            </p>
            {ALL_STAGES.map((s: Stage) => (
              <div className="field stage-name-field" key={s}>
                <label htmlFor={`stage-${s}`}>{s}</label>
                <input id={`stage-${s}`} value={stageNames[s]} maxLength={24}
                  onChange={(e) => setStageNames((cur) => ({ ...cur, [s]: e.target.value }))} />
              </div>
            ))}
            <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap" }}>
              <button className="btn btn-blue btn-sm" onClick={() => {
                const cleaned = Object.fromEntries(
                  ALL_STAGES.map((s) => [s, stageNames[s].trim() || s]),
                ) as typeof stageNames;
                setStageNames(cleaned);
                updateSettings({ stageNames: cleaned });
                showToast("Stage names saved — check the board");
              }}>Save stage names ✓</button>
              <button className="btn btn-sm" onClick={() => {
                const defaults = Object.fromEntries(ALL_STAGES.map((s) => [s, s])) as typeof stageNames;
                setStageNames(defaults);
                updateSettings({ stageNames: defaults });
                showToast("Stage names back to defaults");
              }}>Reset names</button>
            </div>

            <h2 style={{ marginTop: "1.8rem" }}>Your data</h2>
            <p className="small muted" style={{ fontWeight: 600, marginTop: "-.5rem" }}>
              Demo data lives in this browser only. Take it with you, or start the floor over.
            </p>
            <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap" }}>
              <button className="btn btn-sm" onClick={exportAll}>⇩ Export everything (CSV)</button>
              {!confirmReset ? (
                <button className="btn btn-sm" onClick={() => setConfirmReset(true)}>Reset demo data…</button>
              ) : (
                <>
                  <button className="btn btn-sm btn-red" onClick={() => {
                    resetDemo();
                    setConfirmReset(false);
                    setStageNames({ Lead: "Lead", Qualified: "Qualified", Proposal: "Proposal", Negotiation: "Negotiation", Won: "Won", Lost: "Lost" });
                    showToast("Demo reset — fresh board, original deals");
                  }}>Yes, wipe my changes</button>
                  <button className="btn btn-sm" onClick={() => setConfirmReset(false)}>Keep my data</button>
                </>
              )}
            </div>
          </section>
        </Reveal>
      </div>
    </AppShell>
  );
}

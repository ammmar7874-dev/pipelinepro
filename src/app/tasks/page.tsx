"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import AppShell from "@/components/AppShell";
import { DEMO_TODAY, REPS, fmtDate } from "@/lib/seed";
import { useStore } from "@/lib/store";
import { stashOpen } from "@/lib/nav";
import type { Task } from "@/lib/types";
import { CheckButton, Reveal, showToast } from "@/components/fx";

type Group = "overdue" | "today" | "upcoming" | "done";
const GROUP_META: { key: Group; title: string; hint: string }[] = [
  { key: "overdue", title: "Overdue", hint: "These were promised. Clear them first." },
  { key: "today", title: "Today — Thu 17 Dec", hint: "Before you log off." },
  { key: "upcoming", title: "Coming up", hint: "Booked and breathing." },
  { key: "done", title: "Done", hint: "Proof of work." },
];

const groupOf = (t: Task): Group =>
  t.done ? "done" : t.due < DEMO_TODAY ? "overdue" : t.due === DEMO_TODAY ? "today" : "upcoming";

export default function Tasks() {
  const { state, addTask, toggleTask, snoozeTask, setTaskPriority } = useStore();
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [completing, setCompleting] = useState<string | null>(null);
  const [error, setError] = useState("");

  const sorted = state.tasks.slice().sort((a, b) =>
    a.due.localeCompare(b.due) ||
    ({ High: 0, Medium: 1, Low: 2 }[a.priority] - { High: 0, Medium: 1, Low: 2 }[b.priority]));
  const openCount = state.tasks.filter((t) => !t.done).length;
  const overdueCount = state.tasks.filter((t) => groupOf(t) === "overdue").length;

  const onToggle = (t: Task) => {
    if (completing) return;
    if (!t.done) {
      setCompleting(t.id);
      setTimeout(() => {
        toggleTask(t.id);
        setCompleting(null);
        showToast(`Follow-up done: ${t.title}`, { label: "Undo", onAction: () => toggleTask(t.id) });
      }, 500);
    } else {
      toggleTask(t.id);
      showToast(`Reopened: ${t.title}`);
    }
  };

  const snooze = (t: Task, days: number, label: string) => {
    const newDue = snoozeTask(t.id, days);
    showToast(`Snoozed ${label} — now due ${newDue ? fmtDate(newDue) : "later"}`);
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const title = String(f.get("title")).trim();
    const related = String(f.get("related")).trim();
    if (title.length < 4) { setError("Say what actually needs doing — a few words minimum."); return; }
    if (!related) { setError("Link it to a deal or company so future-you knows why."); return; }
    addTask({
      title, related, due: String(f.get("due")),
      priority: String(f.get("priority")) as Task["priority"], owner: String(f.get("owner")),
    });
    setShowForm(false);
    setError("");
    showToast(`Follow-up added: ${title}`);
  };

  return (
    <AppShell>
      <div className="page-head">
        <div>
          <span className="eyebrow">{openCount} open{overdueCount > 0 ? ` · ${overdueCount} overdue` : " · nothing overdue"}</span>
          <h1 style={{ marginTop: ".5rem" }}>Follow-ups, <span className="serif-it">first.</span></h1>
          <p>Grouped by when they bite. Snooze honestly, bump priority, tick one off — undo is right there if you misclick.</p>
        </div>
        <button className="btn btn-blue" onClick={() => setShowForm(true)}>+ Add follow-up</button>
      </div>

      {GROUP_META.map((group, gi) => {
        const items = sorted.filter((t) => groupOf(t) === group.key);
        return (
          <Reveal key={group.key} delay={gi * 70}>
            <section className={`card panel task-group group-${group.key}`} style={{ marginBottom: "1rem" }}>
              <h2>
                {group.title} <span className="group-count">({items.length})</span>
                <span className="group-hint">{group.hint}</span>
              </h2>
              {items.length === 0 && (
                <p className="muted" style={{ fontWeight: 700, margin: 0 }}>
                  {group.key === "overdue" && "Nothing overdue. The floor is honest today."}
                  {group.key === "today" && "Nothing due today — get ahead on tomorrow's list."}
                  {group.key === "upcoming" && "Nothing booked ahead. Suspiciously quiet."}
                  {group.key === "done" && "Nothing ticked off yet. First one feels best."}
                </p>
              )}
              {items.map((t) => {
                const isCompleting = completing === t.id;
                const shownDone = t.done || isCompleting;
                return (
                  <div className={`task-row task-row-rich${isCompleting ? " completing" : ""}${shownDone ? " is-done" : ""}`} key={t.id}>
                    <CheckButton done={shownDone}
                      label={t.done ? `Reopen: ${t.title}` : `Mark done: ${t.title}`}
                      onToggle={() => onToggle(t)} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <span className="task-title">{t.title}</span>
                      <div className="small muted" style={{ fontWeight: 600 }}>
                        {t.related} · {t.owner} ·{" "}
                        {group.key === "overdue"
                          ? <span className="overdue-text">was due {fmtDate(t.due)}</span>
                          : `due ${fmtDate(t.due)}`}
                        {(t.snoozes ?? 0) > 0 && <> · snoozed {t.snoozes}×</>}
                        {t.dealId && (
                          <> · <button className="inline-link" onClick={() => { stashOpen("deal", t.dealId as string); router.push("/deals"); }}>
                            open deal →
                          </button></>
                        )}
                      </div>
                      {!t.done && (
                        <div className="task-controls">
                          <span className="snooze-label">Snooze:</span>
                          <button onClick={() => snooze(t, 1, "to tomorrow")}>+1d</button>
                          <button onClick={() => snooze(t, 3, "3 days")}>+3d</button>
                          <button onClick={() => snooze(t, 7, "a week")}>+1wk</button>
                          <span className="snooze-label" style={{ marginLeft: ".6rem" }}>Priority:</span>
                          {(["High", "Medium", "Low"] as Task["priority"][]).map((p) => (
                            <button key={p} aria-pressed={t.priority === p}
                              className={`prio-btn prio-${p.toLowerCase()}${t.priority === p ? " on" : ""}`}
                              onClick={() => { setTaskPriority(t.id, p); showToast(`Priority set to ${p}: ${t.title}`); }}>
                              {p}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <span className={`badge ${t.priority === "High" ? "badge-red" : t.priority === "Medium" ? "badge-amber" : "badge-slate"}`}
                      style={{ flex: "none" }}>{t.priority}</span>
                  </div>
                );
              })}
            </section>
          </Reveal>
        );
      })}

      <Reveal delay={110}>
        <section className="card panel">
          <h2>Activity <span className="serif-it">timeline</span></h2>
          <ul className="timeline">
            {state.activities.slice(0, 8).map((a, i) => (
              <li key={a.id} style={{ animationDelay: `${i * 80}ms` }}>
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

      {showForm && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label="Add follow-up"
          onClick={(e) => { if (e.target === e.currentTarget) setShowForm(false); }}>
          <div className="sheet">
            <div className="sheet-head">
              <h2>Add a follow-up</h2>
              <button className="icon-btn" onClick={() => setShowForm(false)} aria-label="Close">✕</button>
            </div>
            <form onSubmit={submit} noValidate>
              <div className="field"><label htmlFor="title">What needs doing?</label>
                <input id="title" name="title" required placeholder="e.g. Call Bea about rollout dates" /></div>
              <div className="field"><label htmlFor="related">Related deal / company</label>
                <input id="related" name="related" required placeholder="Company — deal name" /></div>
              <div className="grid2">
                <div className="field"><label htmlFor="due">Due date</label>
                  <input id="due" name="due" type="date" required defaultValue="2026-12-22" /></div>
                <div className="field"><label htmlFor="priority">Priority</label>
                  <select id="priority" name="priority"><option>High</option><option>Medium</option><option>Low</option></select></div>
                <div className="field"><label htmlFor="owner">Owner</label>
                  <select id="owner" name="owner">{REPS.map((r) => <option key={r.name}>{r.name}</option>)}</select></div>
              </div>
              {error && <p role="alert" className="err">{error}</p>}
              <button className="btn btn-blue" type="submit" style={{ width: "100%", justifyContent: "center" }}>
                Add follow-up <span className="arr">→</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

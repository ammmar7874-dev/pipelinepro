"use client";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import AppShell from "@/components/AppShell";
import { fmtMoney, stageLabel } from "@/lib/seed";
import { useStore } from "@/lib/store";
import { takeStashed } from "@/lib/nav";
import { downloadCsv } from "@/lib/csv";
import type { Contact } from "@/lib/types";
import { img, showToast } from "@/components/fx";

/* one face per person, kept stable by contact id */
const PORTRAITS: Record<string, string> = {
  c1: "1544005313-94ddf0286df2",
  c1b: "1544005313-94ddf0286df2",
  c2: "1507003211169-0a1dd7228f2d",
  c3: "1531123897727-8f129e1688ce",
  c4: "1438761681033-6461ffad8d80",
  c5: "1472099645785-5658abf4ff4e",
  c6: "1494790108377-be9c29b29330",
  c7: "1500648767791-00dcc994a43e",
  c8: "1534528741775-53994a69daeb",
  c9: "1519085360753-af0119f7cbe7",
};
const FALLBACK = ["1544005313-94ddf0286df2", "1507003211169-0a1dd7228f2d", "1531123897727-8f129e1688ce", "1438761681033-6461ffad8d80"];
const portraitFor = (id: string) => {
  if (PORTRAITS[id]) return PORTRAITS[id];
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return FALLBACK[h % FALLBACK.length];
};

const surname = (name: string) => name.trim().split(/\s+/).pop()?.toLowerCase() ?? "";
const emailLocal = (email: string) => email.split("@")[0].toLowerCase().replace(/[^a-z]/g, "");

/** Likely-duplicate pairs: same surname + company, same phone, or near-identical email. */
function duplicatePairs(contacts: Contact[]): [Contact, Contact][] {
  const pairs: [Contact, Contact][] = [];
  for (let i = 0; i < contacts.length; i++) {
    for (let j = i + 1; j < contacts.length; j++) {
      const a = contacts[i], b = contacts[j];
      const samePhone = a.phone.replace(/\D/g, "") === b.phone.replace(/\D/g, "") && a.phone.length > 6;
      const sameSurnameCompany = surname(a.name) === surname(b.name) && a.company === b.company;
      const la = emailLocal(a.email), lb = emailLocal(b.email);
      const similarEmail = a.email.split("@")[1] === b.email.split("@")[1] &&
        (la.includes(lb) || lb.includes(la)) && Math.min(la.length, lb.length) >= 4;
      if (samePhone || sameSurnameCompany || similarEmail) pairs.push([a, b]);
    }
  }
  return pairs;
}

export default function Contacts() {
  const { state, addContact, updateContact, mergeContacts, addNote } = useStore();
  const { settings } = state;
  const fmt = (n: number) => fmtMoney(n, settings.currency);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [editError, setEditError] = useState("");

  useEffect(() => {
    const stashed = takeStashed("contact");
    if (stashed) setSelectedId(stashed);
    const onOpen = (e: Event) => setSelectedId((e as CustomEvent<string>).detail);
    window.addEventListener("pipelinepro-open-contact", onOpen);
    return () => window.removeEventListener("pipelinepro-open-contact", onOpen);
  }, []);

  const q = query.trim().toLowerCase();
  const visible = state.contacts.filter((c) =>
    (status === "All" || c.status === status) &&
    (!q || `${c.name} ${c.company} ${c.role} ${c.city}`.toLowerCase().includes(q)));
  const selected: Contact | undefined = state.contacts.find((c) => c.id === selectedId);
  const selectedDeals = selected ? state.deals.filter((d) => d.company === selected.company) : [];
  const dupes = useMemo(() => duplicatePairs(state.contacts), [state.contacts]);
  const dupeIds = new Set(dupes.flatMap(([a, b]) => [a.id, b.id]));

  const exportCsv = () => {
    downloadCsv(
      "pipelinepro-contacts.csv",
      ["Name", "Role", "Company", "Email", "Phone", "City", "Status", "Last touch", "Open deals", "Notes"],
      visible.map((c) => [
        c.name, c.role, c.company, c.email, c.phone, c.city, c.status, c.lastTouch,
        state.deals.filter((d) => d.company === c.company && !["Won", "Lost"].includes(d.stage)).length,
        c.notes.join(" | "),
      ]),
    );
    showToast(`CSV downloaded — ${visible.length} contact${visible.length === 1 ? "" : "s"}`);
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name")).trim();
    const email = String(f.get("email")).trim();
    const company = String(f.get("company")).trim();
    if (name.split(/\s+/).length < 2) { setError("Full name, please — first and last."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError("That email does not look right."); return; }
    const clash = state.contacts.find((c) => c.email.toLowerCase() === email.toLowerCase());
    if (clash) { setError(`${clash.name} already has that email. Open their card instead of adding a duplicate.`); return; }
    const maybeDupe = state.contacts.find((c) => surname(c.name) === surname(name) && c.company === company);
    addContact({
      name, role: String(f.get("role")).trim(), company, email,
      phone: String(f.get("phone")).trim(), city: String(f.get("city")).trim(),
      status: String(f.get("status")) as Contact["status"],
    });
    setShowForm(false);
    setError("");
    showToast(maybeDupe
      ? `Added — but check: ${maybeDupe.name} at ${company} might be the same person`
      : `Contact added: ${name}`);
  };

  const submitEdit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selected) return;
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name")).trim();
    const email = String(f.get("email")).trim();
    if (name.split(/\s+/).length < 2) { setEditError("Full name, please — first and last."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setEditError("That email does not look right."); return; }
    const clash = state.contacts.find((c) => c.id !== selected.id && c.email.toLowerCase() === email.toLowerCase());
    if (clash) { setEditError(`${clash.name} already uses that email.`); return; }
    updateContact(selected.id, {
      name, email,
      role: String(f.get("role")).trim(), company: String(f.get("company")).trim(),
      phone: String(f.get("phone")).trim(), city: String(f.get("city")).trim(),
      status: String(f.get("status")) as Contact["status"],
    });
    setEditing(false);
    setEditError("");
    showToast(`Saved — ${name}`);
  };

  return (
    <AppShell>
      <div className="page-head">
        <div>
          <span className="eyebrow">{state.contacts.length} people · {new Set(state.contacts.map((c) => c.company)).size} companies</span>
          <h1 style={{ marginTop: ".5rem" }}>Contacts &amp; <span className="serif-it">companies.</span></h1>
          <p>Know them before you dial. Tap a person for deals, notes and last touch — edit anything that is wrong.</p>
        </div>
        <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap" }}>
          <button className="btn" onClick={exportCsv}>⇩ CSV ({visible.length})</button>
          <button className="btn btn-blue" onClick={() => setShowForm(true)}>+ Add contact</button>
        </div>
      </div>

      {dupes.length > 0 && (
        <section className="card panel dupe-panel" aria-label="Possible duplicates">
          <h2>👥 Possible duplicate{dupes.length === 1 ? "" : "s"} <span className="serif-it">({dupes.length})</span></h2>
          {dupes.map(([a, b]) => (
            <div className="dupe-row" key={`${a.id}-${b.id}`}>
              <div className="dupe-who">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img(portraitFor(a.id), 120)} alt="" loading="lazy" />
                <div><b>{a.name}</b><span>{a.role} · {a.email}</span></div>
              </div>
              <span className="dupe-vs" aria-hidden>≈</span>
              <div className="dupe-who">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img(portraitFor(b.id), 120)} alt="" loading="lazy" />
                <div><b>{b.name}</b><span>{b.role} · {b.email}</span></div>
              </div>
              <div className="dupe-actions">
                <button className="btn btn-sm btn-ink" onClick={() => {
                  mergeContacts(a.id, b.id);
                  if (selectedId === b.id) setSelectedId(a.id);
                  showToast(`Merged ${b.name} into ${a.name} — notes and deals kept`);
                }}>Merge into {a.name.split(" ")[0]}</button>
                <button className="btn btn-sm" onClick={() => setSelectedId(b.id)}>Inspect</button>
              </div>
            </div>
          ))}
          <p className="small muted" style={{ fontWeight: 600, margin: ".6rem 0 0" }}>
            Same surname, company and phone. Merging keeps every note and re-points their deals — nothing is deleted quietly.
          </p>
        </section>
      )}

      <div className="toolbar">
        <div className="search">
          <input type="search" placeholder="Search name, company, role, city…" value={query}
            onChange={(e) => setQuery(e.target.value)} aria-label="Search contacts" />
        </div>
        <div style={{ flex: "0 1 190px" }}>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option>All</option><option>Customer</option><option>Prospect</option><option>Partner</option>
          </select>
        </div>
      </div>

      <section className="card list-card">
        {visible.length === 0 && (
          <div className="empty-state" style={{ padding: "1.6rem" }}>
            <div className="empty-emoji" aria-hidden>📇</div>
            <b>Nobody matches that.</b>
            <p className="muted" style={{ fontWeight: 600 }}>Try a different search, or add the person properly.</p>
            <button className="btn btn-sm" onClick={() => { setQuery(""); setStatus("All"); }}>Clear search</button>
          </div>
        )}
        {visible.map((c, i) => {
          const openDeals = state.deals.filter((d) => d.company === c.company && !["Won", "Lost"].includes(d.stage));
          return (
            <button key={c.id} className="row-item" style={{ animationDelay: `${i * 60}ms` }}
              onClick={() => { setSelectedId(c.id); setEditing(false); }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="ph" src={img(portraitFor(c.id), 300)} alt="" loading="lazy" />
              <span className="row-main">
                <b>{c.name} {dupeIds.has(c.id) && <span className="dupe-flag" title="Possible duplicate">≈ dupe?</span>}</b>
                <span className="row-sub">
                  {c.role} · {c.company} · {c.city}
                  {openDeals.length > 0 && <> · {openDeals.length} open deal{openDeals.length === 1 ? "" : "s"} ({fmt(openDeals.reduce((a, d) => a + d.value, 0))})</>}
                </span>
              </span>
              <span className={`badge ${c.status === "Customer" ? "badge-green" : c.status === "Partner" ? "badge-blue" : "badge-amber"}`}>
                {c.status}
              </span>
              <span className="small muted row-touch" style={{ minWidth: "4.6rem", textAlign: "right", fontWeight: 700 }}>
                {c.lastTouch}
              </span>
              <span className="row-arrow" aria-hidden>→</span>
            </button>
          );
        })}
      </section>

      {selected && (
        <div className="overlay drawer" role="dialog" aria-modal="true" aria-label={`Contact ${selected.name}`}
          onClick={(e) => { if (e.target === e.currentTarget) setSelectedId(null); }}>
          <div className="sheet">
            <div className="sheet-head">
              <h2>{selected.name.split(" ")[0]}&apos;s <span className="serif-it" style={{ color: "var(--blue)", textTransform: "none" }}>card</span></h2>
              <button className="icon-btn" onClick={() => setSelectedId(null)} aria-label="Close">✕</button>
            </div>

            <div className="drawer-hero">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img(portraitFor(selected.id), 900)} alt={selected.name} />
              <div className="cap">
                <b>{selected.name}</b>
                <span>{selected.role} · {selected.company}</span>
              </div>
            </div>

            {!editing ? (
              <>
                <div className="info-grid">
                  <div className="info-cell"><div className="k">Email</div><div className="v">{selected.email}</div></div>
                  <div className="info-cell"><div className="k">Phone</div><div className="v">{selected.phone}</div></div>
                  <div className="info-cell"><div className="k">City</div><div className="v">{selected.city}</div></div>
                  <div className="info-cell"><div className="k">Status · Last touch</div>
                    <div className="v">{selected.status} · {selected.lastTouch}</div></div>
                </div>
                <button className="btn btn-sm" onClick={() => setEditing(true)}>✎ Edit details</button>
              </>
            ) : (
              <form onSubmit={submitEdit} noValidate>
                <div className="grid2">
                  <div className="field"><label htmlFor="e-name">Full name</label>
                    <input id="e-name" name="name" required defaultValue={selected.name} /></div>
                  <div className="field"><label htmlFor="e-role">Job title</label>
                    <input id="e-role" name="role" required defaultValue={selected.role} /></div>
                  <div className="field"><label htmlFor="e-company">Company</label>
                    <input id="e-company" name="company" required defaultValue={selected.company} /></div>
                  <div className="field"><label htmlFor="e-city">City</label>
                    <input id="e-city" name="city" required defaultValue={selected.city} /></div>
                  <div className="field"><label htmlFor="e-email">Email</label>
                    <input id="e-email" name="email" type="email" required defaultValue={selected.email} /></div>
                  <div className="field"><label htmlFor="e-phone">Phone</label>
                    <input id="e-phone" name="phone" required defaultValue={selected.phone} /></div>
                  <div className="field"><label htmlFor="e-status">Status</label>
                    <select id="e-status" name="status" defaultValue={selected.status}>
                      <option>Prospect</option><option>Customer</option><option>Partner</option>
                    </select></div>
                </div>
                {editError && <p role="alert" className="err">{editError}</p>}
                <div style={{ display: "flex", gap: ".6rem" }}>
                  <button className="btn btn-blue btn-sm" type="submit">Save changes ✓</button>
                  <button className="btn btn-sm" type="button" onClick={() => { setEditing(false); setEditError(""); }}>Cancel</button>
                </div>
              </form>
            )}

            <h3>Deals with {selected.company}</h3>
            {selectedDeals.length === 0 && <p className="muted small" style={{ fontWeight: 600 }}>No deals yet for this company. First one is the hardest.</p>}
            {selectedDeals.map((d) => (
              <div className="task-row" key={d.id}>
                <div style={{ minWidth: 0 }}>
                  <b>{d.title}</b>
                  <div className="small muted" style={{ fontWeight: 600 }}>
                    {stageLabel(settings, d.stage)} · {d.probability}% likely · owner {d.owner.split(" ")[0]}
                  </div>
                </div>
                {d.stage === "Won" && <span className="badge badge-green">Won ✓</span>}
                {d.hotReason && <span className="badge badge-red">Hot</span>}
                <b className="num-tab" style={{ marginLeft: "auto", fontSize: "1.05rem" }}>{fmt(d.value)}</b>
              </div>
            ))}

            <h3>Notes</h3>
            {selected.notes.length === 0 && <p className="muted small" style={{ fontWeight: 600 }}>No notes yet. Add the first one below — future-you says thanks.</p>}
            {selected.notes.map((n, i) => <div className="note" key={i} style={{ animationDelay: `${i * 70}ms` }}>{n}</div>)}
            <form onSubmit={(e) => {
              e.preventDefault();
              if (note.trim()) {
                addNote(selected.id, note.trim());
                setNote("");
                showToast(`Note saved on ${selected.name}`);
              }
            }}>
              <div className="field">
                <label htmlFor="note">Add a note</label>
                <textarea id="note" rows={3} value={note} onChange={(e) => setNote(e.target.value)}
                  placeholder="What was agreed, what to remember next time…" />
              </div>
              <button className="btn btn-ink" type="submit">Save note <span className="arr">→</span></button>
            </form>
          </div>
        </div>
      )}

      {showForm && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label="Add contact"
          onClick={(e) => { if (e.target === e.currentTarget) setShowForm(false); }}>
          <div className="sheet">
            <div className="sheet-head">
              <h2>Add a contact</h2>
              <button className="icon-btn" onClick={() => setShowForm(false)} aria-label="Close">✕</button>
            </div>
            <form onSubmit={submit} noValidate>
              <div className="grid2">
                <div className="field"><label htmlFor="name">Full name</label>
                  <input id="name" name="name" required placeholder="Alex Morgan" /></div>
                <div className="field"><label htmlFor="role">Job title</label>
                  <input id="role" name="role" required placeholder="Operations Manager" /></div>
                <div className="field"><label htmlFor="company">Company</label>
                  <input id="company" name="company" required placeholder="Company name" /></div>
                <div className="field"><label htmlFor="city">City</label>
                  <input id="city" name="city" required placeholder="City" /></div>
                <div className="field"><label htmlFor="email">Email</label>
                  <input id="email" name="email" type="email" required placeholder="alex@company.com" /></div>
                <div className="field"><label htmlFor="phone">Phone</label>
                  <input id="phone" name="phone" required placeholder="+44 20 7946 0000" /></div>
                <div className="field"><label htmlFor="status">Status</label>
                  <select id="status" name="status"><option>Prospect</option><option>Customer</option><option>Partner</option></select></div>
              </div>
              {error && <p role="alert" className="err">{error}</p>}
              <button className="btn btn-blue" type="submit" style={{ width: "100%", justifyContent: "center" }}>
                Add contact <span className="arr">→</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

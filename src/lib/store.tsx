"use client";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEMO_TODAY, defaultSettings, seedState } from "./seed";
import type { Activity, Contact, CrmState, Deal, Settings, Stage, Task } from "./types";

const KEY = "pipelinepro-demo-v3";
const uid = () => Math.random().toString(36).slice(2, 9);
const act = (text: string, kind: Activity["kind"] = "deal"): Activity => ({ id: uid(), text, time: "Just now", kind });

interface Store {
  state: CrmState;
  addDeal: (d: Omit<Deal, "id" | "updated" | "history" | "stageSince" | "tags"> & Partial<Pick<Deal, "tags" | "note" | "nextStep" | "nextStepDue" | "hotReason">>) => string;
  moveDeal: (id: string, stage: Stage) => void;
  bulkMove: (ids: string[], stage: Stage) => void;
  updateDeal: (id: string, patch: Partial<Deal>, logText?: string) => void;
  addDealNote: (id: string, note: string) => void;
  addContact: (c: Omit<Contact, "id" | "notes" | "lastTouch">) => void;
  updateContact: (id: string, patch: Partial<Contact>) => void;
  mergeContacts: (keepId: string, dropId: string) => void;
  addNote: (contactId: string, note: string) => void;
  addTask: (t: Omit<Task, "id" | "done">) => void;
  toggleTask: (id: string) => void;
  snoozeTask: (id: string, days: number) => string;
  setTaskPriority: (id: string, priority: Task["priority"]) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  resetDemo: () => void;
}

const Ctx = createContext<Store | null>(null);

function normalise(raw: unknown): CrmState | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Partial<CrmState>;
  if (!Array.isArray(s.deals) || !Array.isArray(s.contacts) || !Array.isArray(s.tasks)) return null;
  return {
    deals: s.deals.map((d) => ({
      ...d,
      tags: d.tags ?? [],
      history: d.history ?? [],
      stageSince: d.stageSince ?? DEMO_TODAY,
    })),
    contacts: s.contacts,
    tasks: s.tasks,
    activities: Array.isArray(s.activities) ? s.activities : [],
    settings: {
      ...defaultSettings,
      ...(s.settings ?? {}),
      stageNames: { ...defaultSettings.stageNames, ...(s.settings?.stageNames ?? {}) },
    },
  };
}

const moveOne = (s: CrmState, id: string, stage: Stage): CrmState => {
  const deal = s.deals.find((x) => x.id === id);
  if (!deal || deal.stage === stage) return s;
  const prob = stage === "Won" ? 100 : stage === "Lost" ? 0 : deal.probability;
  return {
    ...s,
    deals: s.deals.map((x) => x.id === id ? {
      ...x, stage, probability: prob, updated: "Just now", stageSince: DEMO_TODAY,
      history: [{ text: `Moved ${deal.stage} → ${stage}`, time: "Just now" }, ...x.history],
    } : x),
    activities: [act(`${deal.company} — ${deal.title} moved to ${stage}`), ...s.activities],
  };
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CrmState>(seedState);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = normalise(JSON.parse(raw));
        if (parsed) setState(parsed);
      }
    } catch { /* demo mode: fall back to seed */ }
  }, []);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
  }, [state]);

  const value = useMemo<Store>(() => ({
    state,
    addDeal: (d) => {
      const id = uid();
      setState((s) => ({
        ...s,
        deals: [{
          ...d, id, tags: d.tags ?? [], updated: "Just now", stageSince: DEMO_TODAY,
          history: [{ text: `Deal created in ${d.stage} (${d.source})`, time: "Just now" }],
        }, ...s.deals],
        activities: [act(`New deal on the board: ${d.title} (${d.company})`), ...s.activities],
      }));
      return id;
    },
    moveDeal: (id, stage) => setState((s) => moveOne(s, id, stage)),
    bulkMove: (ids, stage) => setState((s) => {
      let next = s;
      for (const id of ids) next = moveOne(next, id, stage);
      if (next !== s) {
        next = { ...next, activities: [act(`${ids.length} deal${ids.length === 1 ? "" : "s"} bulk-moved to ${stage}`, "system"), ...next.activities] };
      }
      return next;
    }),
    updateDeal: (id, patch, logText) => setState((s) => {
      const deal = s.deals.find((x) => x.id === id);
      if (!deal) return s;
      const stageChanged = patch.stage && patch.stage !== deal.stage;
      return {
        ...s,
        deals: s.deals.map((x) => x.id === id ? {
          ...x, ...patch, updated: "Just now",
          stageSince: stageChanged ? DEMO_TODAY : x.stageSince,
          history: logText ? [{ text: logText, time: "Just now" }, ...x.history] : x.history,
        } : x),
        activities: logText ? [act(`${deal.company}: ${logText}`), ...s.activities] : s.activities,
      };
    }),
    addDealNote: (id, note) => setState((s) => {
      const deal = s.deals.find((x) => x.id === id);
      if (!deal) return s;
      return {
        ...s,
        deals: s.deals.map((x) => x.id === id ? {
          ...x, note, updated: "Just now",
          history: [{ text: `Note: ${note}`, time: "Just now" }, ...x.history],
        } : x),
        activities: [act(`Note on ${deal.company}: ${note}`, "note"), ...s.activities],
      };
    }),
    addContact: (c) => setState((s) => ({
      ...s,
      contacts: [{ ...c, id: uid(), notes: [], lastTouch: "Just now" }, ...s.contacts],
      activities: [act(`New contact added: ${c.name} (${c.company})`, "contact"), ...s.activities],
    })),
    updateContact: (id, patch) => setState((s) => {
      const before = s.contacts.find((c) => c.id === id);
      return {
        ...s,
        contacts: s.contacts.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        // keep deal contact names in step when a person is renamed
        deals: before && patch.name && patch.name !== before.name
          ? s.deals.map((d) => (d.contact === before.name ? { ...d, contact: patch.name as string } : d))
          : s.deals,
        activities: [act(`Contact updated: ${patch.name ?? before?.name ?? "contact"}`, "contact"), ...s.activities],
      };
    }),
    mergeContacts: (keepId, dropId) => setState((s) => {
      const keep = s.contacts.find((c) => c.id === keepId);
      const drop = s.contacts.find((c) => c.id === dropId);
      if (!keep || !drop) return s;
      return {
        ...s,
        contacts: s.contacts
          .filter((c) => c.id !== dropId)
          .map((c) => c.id === keepId ? {
            ...c,
            notes: [...c.notes, ...drop.notes.filter((n) => !c.notes.includes(n))],
            lastTouch: "Just now",
          } : c),
        deals: s.deals.map((d) => (d.contact === drop.name ? { ...d, contact: keep.name } : d)),
        activities: [act(`Merged duplicate ${drop.name} into ${keep.name}`, "contact"), ...s.activities],
      };
    }),
    addNote: (contactId, note) => setState((s) => ({
      ...s,
      contacts: s.contacts.map((c) => (c.id === contactId ? { ...c, notes: [note, ...c.notes], lastTouch: "Just now" } : c)),
      activities: [act(`Note added on ${s.contacts.find((c) => c.id === contactId)?.name ?? "contact"}`, "note"), ...s.activities],
    })),
    addTask: (t) => setState((s) => ({
      ...s,
      tasks: [{ ...t, id: uid(), done: false }, ...s.tasks],
      activities: [act(`Follow-up created: ${t.title}`, "task"), ...s.activities],
    })),
    toggleTask: (id) => setState((s) => {
      const task = s.tasks.find((t) => t.id === id);
      if (!task) return s;
      return {
        ...s,
        tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
        activities: [act(task.done ? `Follow-up reopened: ${task.title}` : `Follow-up done: ${task.title}`, "task"), ...s.activities],
      };
    }),
    snoozeTask: (id, days) => {
      let newDue = "";
      setState((s) => ({
        ...s,
        tasks: s.tasks.map((t) => {
          if (t.id !== id) return t;
          const base = t.due < DEMO_TODAY ? DEMO_TODAY : t.due;
          const d = new Date(base + "T00:00:00");
          d.setDate(d.getDate() + days);
          newDue = d.toISOString().slice(0, 10);
          return { ...t, due: newDue, snoozes: (t.snoozes ?? 0) + 1 };
        }),
      }));
      return newDue;
    },
    setTaskPriority: (id, priority) => setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, priority } : t)),
    })),
    updateSettings: (patch) => setState((s) => ({
      ...s,
      settings: { ...s.settings, ...patch, stageNames: { ...s.settings.stageNames, ...(patch.stageNames ?? {}) } },
    })),
    resetDemo: () => setState(seedState),
  }), [state]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

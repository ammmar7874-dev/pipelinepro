import type { CrmState, Currency, Settings, Stage } from "./types";

export const DEMO_USER = { name: "Dana Whitfield", email: "demo@pipelinepro.app", password: "demo1234", role: "Sales Manager" };

/** The demo floor is frozen on this Thursday so stale/overdue maths stays honest. */
export const DEMO_TODAY = "2026-12-17";

export const REPS = [
  { name: "Dana Whitfield", role: "Sales Manager", photo: "1573497019940-1c28c88b4f3e", quota: 95000, territory: "Logistics & retail" },
  { name: "Marcus Bell", role: "Account Executive", photo: "1506794778202-cad84cf45f1d", quota: 80000, territory: "Clinics & legal" },
  { name: "Ingrid Solberg", role: "Account Executive", photo: "1580489944761-15a19d654956", quota: 80000, territory: "Homeware & food" },
] as const;

export const repPhoto = (name: string) =>
  REPS.find((r) => r.name === name)?.photo ?? "1544005313-94ddf0286df2";

export const defaultSettings: Settings = {
  currency: "USD",
  winTarget: 55,
  staleDays: 7,
  stageNames: {
    Lead: "Lead", Qualified: "Qualified", Proposal: "Proposal",
    Negotiation: "Negotiation", Won: "Won", Lost: "Lost",
  },
};

export const seedState: CrmState = {
  settings: defaultSettings,
  deals: [
    {
      id: "d1", title: "Telematics for 118 rigs, depots in Leeds + Hull", company: "Kestrel Freight Lines",
      contact: "Ruth Callaghan", value: 48250, stage: "Negotiation", probability: 73,
      closeDate: "2026-12-29", owner: "Dana Whitfield", source: "Referral", updated: "Today, 09:14",
      note: "CFO back Mon — send revised quote with install split over two invoices.",
      nextStep: "Revised quote to Ruth + CFO", nextStepDue: "Mon 10:30",
      stageSince: "2026-12-11", tags: ["multi-site", "install"],
      hotReason: "Budget signed off, only install dates left",
      history: [
        { text: "Ruth confirmed budget sign-off on the call", time: "Today, 09:14" },
        { text: "Moved to Negotiation after depot walkthrough", time: "11 Dec" },
        { text: "Proposal v2 sent (118 rigs, not 140)", time: "4 Dec" },
      ],
    },
    {
      id: "d2", title: "Warehouse picking app — replaces paper lists", company: "Thornbury Grocers",
      contact: "Tomas Lindqvist", value: 31940, stage: "Proposal", probability: 54,
      closeDate: "2027-01-12", owner: "Marcus Bell", source: "Inbound demo", updated: "Yesterday, 16:40",
      note: "Night-shift lead is the real decision maker. Demo at 22:00, not 10:00.",
      nextStep: "Night-shift demo, bring scanner", nextStepDue: "Tue 22:00",
      stageSince: "2026-12-08", tags: ["pilot first"],
      history: [
        { text: "Proposal sent, read twice by Tomas", time: "Yesterday, 16:40" },
        { text: "Qualified: 3 warehouses, 41 pickers", time: "2 Dec" },
      ],
    },
    {
      id: "d3", title: "Till refresh, 14 shops (2 still on XP, no judgement)", company: "Thornbury Grocers",
      contact: "Bea Okonkwo", value: 27450, stage: "Qualified", probability: 38,
      closeDate: "2027-01-20", owner: "Dana Whitfield", source: "Trade show", updated: "Yesterday, 11:02",
      note: "Bea wants phased rollout — busiest shops last, after January sale.",
      nextStep: "Phased rollout one-pager", nextStepDue: "Fri 09:00",
      stageSince: "2026-12-14", tags: ["phased", "hardware"],
      history: [{ text: "Met at RetailTech stand, 20-min chat", time: "Yesterday, 11:02" }],
    },
    {
      id: "d4", title: "Support & SLA renewal, 3 years", company: "Fenwick Dental Group",
      contact: "Henrik Voss", value: 18760, stage: "Won", probability: 100,
      closeDate: "2026-12-10", owner: "Marcus Bell", source: "Existing customer", updated: "10 Dec 2026",
      note: "Henrik signed between patients. Invoice to practice manager, not Henrik.",
      stageSince: "2026-12-10", tags: ["renewal"],
      history: [
        { text: "Marked Won — countersigned PDF received", time: "10 Dec" },
        { text: "Renewal quote sent", time: "24 Nov" },
      ],
    },
    {
      id: "d5", title: "Checkout rebuild before spring catalogue", company: "Loom & Ledger Homeware",
      contact: "Marta Delaney", value: 41900, stage: "Proposal", probability: 61,
      closeDate: "2027-01-08", owner: "Ingrid Solberg", source: "Inbound demo", updated: "Today, 08:31",
      note: "Conversion stuck at 1.7%. Marta's boss cares about returns flow, not homepage.",
      nextStep: "Returns-flow mockup to Marta", nextStepDue: "Thu 15:00",
      stageSince: "2026-12-15", tags: ["e-commerce"],
      history: [
        { text: "Marta opened proposal 4 times this morning", time: "Today, 08:31" },
        { text: "Discovery call — returns are 23% of orders", time: "9 Dec" },
      ],
    },
    {
      id: "d6", title: "Driver app phase 2 — proof-of-delivery photos", company: "Kestrel Freight Lines",
      contact: "Ruth Callaghan", value: 21380, stage: "Lead", probability: 22,
      closeDate: "2027-02-03", owner: "Dana Whitfield", source: "Existing customer", updated: "15 Dec 2026",
      note: "Only if telematics lands. Don't pitch until rigs are fitted.",
      stageSince: "2026-12-15", tags: ["expansion"],
      history: [{ text: "Ruth mentioned it unprompted on the depot tour", time: "15 Dec" }],
    },
    {
      id: "d7", title: "Class booking for 6 physio clinics", company: "Pinnacle Physio",
      contact: "Yusuf Adeyemi", value: 16420, stage: "Qualified", probability: 44,
      closeDate: "2027-01-16", owner: "Ingrid Solberg", source: "Partner", updated: "14 Dec 2026",
      note: "Two clinics still take bookings by phone. Receptionists need convincing, not Yusuf.",
      nextStep: "Call with clinic manager, Salford", nextStepDue: "Wed 11:15",
      stageSince: "2026-12-06", tags: ["multi-site"],
      history: [{ text: "Qualified — 6 sites, 9k bookings/mo", time: "6 Dec" }],
    },
    {
      id: "d8", title: "Handheld scanners ×26 + stock app", company: "Thornbury Grocers",
      contact: "Tomas Lindqvist", value: 12175, stage: "Lead", probability: 17,
      closeDate: "2027-02-10", owner: "Marcus Bell", source: "Cold outreach", updated: "13 Dec 2026",
      stageSince: "2026-12-13", tags: ["hardware"],
      history: [{ text: "Tomas replied to cold email: 'talk in Jan'", time: "13 Dec" }],
    },
    {
      id: "d9", title: "Policyholder portal — claims without the phone queue", company: "Corvid Mutual",
      contact: "Clara Beaumont", value: 53720, stage: "Negotiation", probability: 79,
      closeDate: "2026-12-31", owner: "Dana Whitfield", source: "Referral", updated: "Today, 10:05",
      note: "Legal has the DPA. Clara chasing them daily — don't add pressure.",
      nextStep: "DPA check-in (gentle)", nextStepDue: "Fri 16:00",
      stageSince: "2026-12-16", tags: ["legal review"],
      hotReason: "Board approved; go-live tied to March renewals",
      history: [
        { text: "Clara: 'board said yes, legal is the bottleneck'", time: "Today, 10:05" },
        { text: "Moved to Negotiation", time: "16 Dec" },
        { text: "Security questionnaire returned", time: "8 Dec" },
      ],
    },
    {
      id: "d10", title: "Onboarding workflow for trainee solicitors", company: "Vantage Legal",
      contact: "Nils Bergström", value: 9640, stage: "Won", probability: 100,
      closeDate: "2026-12-04", owner: "Ingrid Solberg", source: "Inbound demo", updated: "4 Dec 2026",
      note: "Small deal, big logo. Nils offered a reference call in Feb.",
      stageSince: "2026-12-04", tags: ["logo"],
      history: [{ text: "Marked Won", time: "4 Dec" }],
    },
    {
      id: "d11", title: "Loyalty app — points at the till, not another card", company: "Thornbury Grocers",
      contact: "Bea Okonkwo", value: 19285, stage: "Lead", probability: 26,
      closeDate: "2027-02-18", owner: "Marcus Bell", source: "Trade show", updated: "12 Dec 2026",
      note: "Bea: 'only if it works offline, our basement shop has no signal.'",
      stageSince: "2026-12-12", tags: ["offline-first"],
      history: [{ text: "Trade-show conversation logged", time: "12 Dec" }],
    },
    {
      id: "d12", title: "Route pilot — 18 vans, expand if fuel drops 8%", company: "Saltmarsh Foods",
      contact: "Fatima Noor", value: 24560, stage: "Qualified", probability: 47,
      closeDate: "2027-01-23", owner: "Dana Whitfield", source: "Partner", updated: "Yesterday, 15:18",
      note: "Fatima measures everything. Agree the 8% maths before pilot starts.",
      nextStep: "Agree pilot success metrics", nextStepDue: "Mon 14:00",
      stageSince: "2026-12-09", tags: ["pilot first", "measured"],
      history: [{ text: "Pilot scope agreed: 18 vans, 6 weeks", time: "Yesterday, 15:18" }],
    },
    {
      id: "d13", title: "Legacy CRM migration off the 2009 system", company: "Halloway Manufacturing",
      contact: "Graeme Pruitt", value: 31240, stage: "Lost", probability: 0,
      closeDate: "2026-11-28", owner: "Marcus Bell", source: "Cold outreach", updated: "28 Nov 2026",
      note: "Went with the incumbent's 'free' upgrade. It isn't free. Check back in June.",
      stageSince: "2026-11-28", tags: [],
      lostReason: "Incumbent bundled it into renewal — price, not product",
      history: [{ text: "Marked Lost — incumbent renewal bundle", time: "28 Nov" }],
    },
    {
      id: "d14", title: "Website + booking widget", company: "Pinnacle Physio",
      contact: "Yusuf Adeyemi", value: 7180, stage: "Lost", probability: 0,
      closeDate: "2026-12-02", owner: "Ingrid Solberg", source: "Inbound demo", updated: "2 Dec 2026",
      note: "Yusuf's cousin 'does websites'. Fair enough. Booking system still alive.",
      stageSince: "2026-12-02", tags: [],
      lostReason: "Went with a freelancer — relationship, not features",
      history: [{ text: "Marked Lost", time: "2 Dec" }],
    },
    {
      id: "d15", title: "Reporting across 9 dental practices", company: "Fenwick Dental Group",
      contact: "Henrik Voss", value: 22340, stage: "Proposal", probability: 64,
      closeDate: "2027-01-06", owner: "Dana Whitfield", source: "Existing customer", updated: "Today, 07:52",
      note: "Henrik wants chair-utilisation by dentist. Slightly political — tread carefully.",
      nextStep: "Sample report with dummy names", nextStepDue: "Thu 08:30",
      stageSince: "2026-12-05", tags: ["expansion"],
      history: [
        { text: "Proposal opened by practice manager", time: "Today, 07:52" },
        { text: "Scoped: 9 practices, nightly sync", time: "5 Dec" },
      ],
    },
    {
      id: "d16", title: "Returns portal for trade accounts", company: "Loom & Ledger Homeware",
      contact: "Marta Delaney", value: 13960, stage: "Lead", probability: 19,
      closeDate: "2027-02-24", owner: "Ingrid Solberg", source: "Existing customer", updated: "11 Dec 2026",
      stageSince: "2026-12-11", tags: ["expansion"],
      history: [{ text: "Marta flagged it during checkout discovery", time: "11 Dec" }],
    },
  ],
  contacts: [
    { id: "c1", name: "Ruth Callaghan", role: "Operations Director", company: "Kestrel Freight Lines", email: "ruth.callaghan@kestrelfreight.example", phone: "+44 113 555 0148", city: "Leeds", status: "Customer", lastTouch: "Today", notes: ["Prefers 8am calls before the depot gets loud. CFO sign-off needed before year end.", "Phase 2 driver app budget approved in principle for February."] },
    { id: "c1b", name: "R. Callaghan", role: "Ops (from trade show badge)", company: "Kestrel Freight Lines", email: "r.callaghan@kestrelfreight.example", phone: "+44 113 555 0148", city: "Leeds", status: "Prospect", lastTouch: "12 Dec 2026", notes: ["Badge scan from FleetExpo — probably Ruth, check before emailing twice."] },
    { id: "c2", name: "Tomas Lindqvist", role: "Head of Supply Chain", company: "Thornbury Grocers", email: "tomas.l@thornbury.example", phone: "+46 8 555 0192", city: "Gothenburg", status: "Prospect", lastTouch: "Yesterday", notes: ["Comparing two vendors; decision criteria are onboarding time and scanner compatibility."] },
    { id: "c3", name: "Bea Okonkwo", role: "Retail Systems Manager", company: "Thornbury Grocers", email: "bea.o@thornbury.example", phone: "+44 20 7946 0117", city: "London", status: "Prospect", lastTouch: "Yesterday", notes: ["14 shops, two legacy tills. Asked for a phased rollout plan, busiest shops last."] },
    { id: "c4", name: "Clara Beaumont", role: "Chief Operating Officer", company: "Corvid Mutual", email: "clara.b@corvidmutual.example", phone: "+44 20 7946 0821", city: "London", status: "Prospect", lastTouch: "Today", notes: ["Legal review of DPA in progress. Wants go-live before renewal season in March."] },
    { id: "c5", name: "Henrik Voss", role: "Clinical Director", company: "Fenwick Dental Group", email: "h.voss@fenwickdental.example", phone: "+49 30 555 0163", city: "Berlin", status: "Customer", lastTouch: "10 Dec 2026", notes: ["Support contract renewed. Reporting across 9 practices is next."] },
    { id: "c6", name: "Marta Delaney", role: "E-commerce Lead", company: "Loom & Ledger Homeware", email: "marta@loomledger.example", phone: "+353 1 555 0139", city: "Dublin", status: "Prospect", lastTouch: "Today", notes: ["Store conversion 1.7%. Returns flow matters more than the homepage."] },
    { id: "c7", name: "Yusuf Adeyemi", role: "Franchise Owner", company: "Pinnacle Physio", email: "yusuf@pinnaclephysio.example", phone: "+44 161 555 0144", city: "Manchester", status: "Prospect", lastTouch: "14 Dec 2026", notes: ["6 clinics, class bookings still by phone at two of them."] },
    { id: "c8", name: "Fatima Noor", role: "Logistics Manager", company: "Saltmarsh Foods", email: "fatima.n@saltmarsh.example", phone: "+31 20 555 0176", city: "Rotterdam", status: "Partner", lastTouch: "Yesterday", notes: ["Pilot on 18 vans first, expand to 90 if fuel saving beats 8%."] },
    { id: "c9", name: "Nils Bergström", role: "Head of People", company: "Vantage Legal", email: "nils.b@vantagelegal.example", phone: "+46 31 555 0120", city: "Gothenburg", status: "Customer", lastTouch: "4 Dec 2026", notes: ["Offered a reference call in February once trainees are onboarded."] },
  ],
  tasks: [
    { id: "t1", title: "Send revised quote (install split) to Ruth + CFO", related: "Kestrel Freight — Telematics", due: "2026-12-21", priority: "High", done: false, owner: "Dana Whitfield", dealId: "d1" },
    { id: "t2", title: "Gentle DPA check-in with Clara", related: "Corvid Mutual — Portal", due: "2026-12-18", priority: "High", done: false, owner: "Dana Whitfield", dealId: "d9" },
    { id: "t3", title: "Book 22:00 night-shift demo for Tomas", related: "Thornbury — Picking app", due: "2026-12-16", priority: "Medium", done: false, owner: "Marcus Bell", dealId: "d2" },
    { id: "t4", title: "Phased till-rollout one-pager for Bea", related: "Thornbury — Till refresh", due: "2026-12-18", priority: "Medium", done: false, owner: "Dana Whitfield", dealId: "d3" },
    { id: "t5", title: "Returns-flow mockup to Marta", related: "Loom & Ledger — Checkout", due: "2026-12-17", priority: "High", done: false, owner: "Ingrid Solberg", dealId: "d5" },
    { id: "t6", title: "Agree pilot success metrics with Fatima", related: "Saltmarsh — Route pilot", due: "2026-12-21", priority: "Low", done: false, owner: "Dana Whitfield", dealId: "d12" },
    { id: "t7", title: "Send countersigned SLA copy to practice manager", related: "Fenwick Dental — SLA", due: "2026-12-15", priority: "Medium", done: true, owner: "Marcus Bell", dealId: "d4" },
    { id: "t8", title: "Log FleetExpo badge scans (dedupe!)", related: "Kestrel Freight — Telematics", due: "2026-12-12", priority: "Low", done: true, owner: "Marcus Bell" },
    { id: "t9", title: "Sample chair-utilisation report, dummy names", related: "Fenwick Dental — Reporting", due: "2026-12-17", priority: "Medium", done: false, owner: "Dana Whitfield", dealId: "d15" },
  ],
  activities: [
    { id: "a1", text: "Clara Beaumont: board approved the Corvid portal — legal is the bottleneck", time: "Today, 10:05", kind: "deal" },
    { id: "a2", text: "Dana Whitfield added a note on Ruth Callaghan", time: "Today, 09:14", kind: "note" },
    { id: "a3", text: "Marta Delaney opened the checkout proposal (4th time)", time: "Today, 08:31", kind: "deal" },
    { id: "a4", text: "Marcus Bell completed: Send countersigned SLA copy", time: "15 Dec 2026", kind: "task" },
    { id: "a5", text: "Badge scan added: R. Callaghan (possible duplicate)", time: "12 Dec 2026", kind: "contact" },
    { id: "a6", text: "Fenwick Dental deal marked Won — $18,760", time: "10 Dec 2026", kind: "deal" },
  ],
};

/* ---------------- money / dates ---------------- */

const RATES: Record<Currency, number> = { USD: 1, EUR: 0.92, GBP: 0.79, PKR: 278 };
export const CURRENCY_LABEL: Record<Currency, string> = {
  USD: "US Dollar ($)", EUR: "Euro (€)", GBP: "British Pound (£)", PKR: "Pakistani Rupee (Rs)",
};

/** Format a USD-base amount in the workspace display currency. */
export const fmtMoney = (usd: number, currency: Currency = "USD") =>
  (usd * RATES[currency]).toLocaleString(currency === "PKR" ? "en-PK" : "en-US", {
    style: "currency", currency, maximumFractionDigits: 0,
  });

/** Back-compat USD formatter (landing / API copy). */
export const money = (n: number) => fmtMoney(n, "USD");

export const fmtDate = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const daysBetween = (fromIso: string, toIso: string) =>
  Math.round((new Date(toIso + "T00:00:00").getTime() - new Date(fromIso + "T00:00:00").getTime()) / 86400000);

/** Days a deal has sat in its current stage, against the demo clock. */
export const daysInStage = (stageSince: string) => Math.max(0, daysBetween(stageSince, DEMO_TODAY));

export const stageLabel = (settings: Settings, stage: Stage) => settings.stageNames[stage] || stage;

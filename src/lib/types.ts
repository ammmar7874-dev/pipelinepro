export type Stage = "Lead" | "Qualified" | "Proposal" | "Negotiation" | "Won" | "Lost";
export const BOARD_STAGES: Stage[] = ["Lead", "Qualified", "Proposal", "Negotiation", "Won"];
export const ALL_STAGES: Stage[] = [...BOARD_STAGES, "Lost"];

export interface DealEvent {
  text: string;
  time: string;
}

export interface Deal {
  id: string;
  title: string;
  company: string;
  contact: string;
  value: number; // USD base; display currency converts from this
  stage: Stage;
  probability: number; // 0-100
  closeDate: string; // ISO date
  owner: string;
  source: string;
  updated: string;
  /** The scruffy human bit: what was actually said last. */
  note?: string;
  nextStep?: string;
  nextStepDue?: string; // human label, e.g. "Mon 10:30"
  /** ISO date the deal entered its current stage — drives "6d in Proposal". */
  stageSince: string;
  tags: string[];
  /** Only set when a deal is genuinely hot, with the reason why. */
  hotReason?: string;
  lostReason?: string;
  history: DealEvent[];
}

export interface Contact {
  id: string;
  name: string;
  role: string;
  company: string;
  email: string;
  phone: string;
  city: string;
  status: "Customer" | "Prospect" | "Partner";
  lastTouch: string;
  notes: string[];
}

export interface Task {
  id: string;
  title: string;
  related: string;
  due: string; // ISO date
  priority: "High" | "Medium" | "Low";
  done: boolean;
  owner: string;
  dealId?: string;
  snoozes?: number;
}

export interface Activity {
  id: string;
  text: string;
  time: string;
  kind: "deal" | "contact" | "task" | "note" | "system";
}

export type Currency = "USD" | "EUR" | "GBP" | "PKR";

export interface Settings {
  currency: Currency;
  /** Win-rate target % shown against actuals on the dashboard. */
  winTarget: number;
  /** Days in one stage before a deal counts as stale. */
  staleDays: number;
  /** Display names per stage — rename them to match how your floor talks. */
  stageNames: Record<Stage, string>;
}

export interface CrmState {
  deals: Deal[];
  contacts: Contact[];
  tasks: Task[];
  activities: Activity[];
  settings: Settings;
}

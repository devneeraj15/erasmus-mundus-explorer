/** Filtering, sorting and URL state for the programme list. Pure, so it can be tested without a browser. */
import type { Chances } from "./chances";
import type { DeadlineInfo } from "./program-info";
import { fundingInfo } from "./program-info";
import { PROGRAM_TYPE_LABEL, type Program, type ProgramType } from "./types";

export type SortKey = "deadline" | "chances" | "name";

export interface Filters {
  q: string;
  field: string;
  /** "YYYY-MM", "none" (no known date), "closed", or "" for any. */
  month: string;
  funding: "" | "scholarship";
  openOnly: boolean;
  type: "" | ProgramType;
  confirmedOnly: boolean;
  newOnly: boolean;
  sort: SortKey;
}

export const EMPTY_FILTERS: Filters = {
  q: "",
  field: "",
  month: "",
  funding: "",
  openOnly: false,
  type: "",
  confirmedOnly: false,
  newOnly: false,
  sort: "deadline",
};

export interface Item {
  p: Program;
  deadline: DeadlineInfo;
  chances: Chances;
}

export function monthKey(d: DeadlineInfo): string {
  if (!d.date) return "none";
  return d.passed ? "closed" : d.date.slice(0, 7);
}

/** Every word must appear somewhere, in any order. */
function matchesText(p: Program, q: string): boolean {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const text = [p.acronym, p.name, p.discipline_cluster, PROGRAM_TYPE_LABEL[p.program_type], ...p.keywords, ...(p.research_pillars ?? [])].join(" ").toLowerCase();
  return words.every((w) => text.includes(w));
}

export function filterItems(items: Item[], f: Filters): Item[] {
  return items.filter(
    ({ p, deadline }) =>
      (!f.field || p.discipline_cluster === f.field) &&
      (!f.month || monthKey(deadline) === f.month) &&
      (!f.funding || fundingInfo(p).tone === "good") &&
      (!f.openOnly || !deadline.passed) &&
      (!f.type || p.program_type === f.type) &&
      (!f.confirmedOnly || deadline.confirmed) &&
      (!f.newOnly || p.new_for_2027) &&
      matchesText(p, f.q),
  );
}

/** Upcoming dates first, then unknown dates, then closed. */
const urgency = (d: DeadlineInfo) => (d.date && !d.passed ? 0 : d.date ? 2 : 1);

export function sortItems(items: Item[], sort: SortKey): Item[] {
  const byName = (a: Item, b: Item) => a.p.name.localeCompare(b.p.name);
  const byDeadline = (a: Item, b: Item) =>
    urgency(a.deadline) - urgency(b.deadline) || (a.deadline.date ?? "").localeCompare(b.deadline.date ?? "") || byName(a, b);
  const byChances = (a: Item, b: Item) => (b.chances.index ?? -1) - (a.chances.index ?? -1) || byDeadline(a, b);
  return [...items].sort(sort === "name" ? byName : sort === "chances" ? byChances : byDeadline);
}

/** Counts per closing month, ignoring the month filter itself. Months stay listed when other filters empty them. */
export function countByMonth(items: Item[], f: Filters) {
  const counts = new Map<string, number>();
  for (const i of items) {
    const k = monthKey(i.deadline);
    if (k !== "none" && k !== "closed") counts.set(k, 0);
  }
  let none = 0;
  let closed = 0;
  for (const i of filterItems(items, { ...f, month: "" })) {
    const k = monthKey(i.deadline);
    if (k === "none") none++;
    else if (k === "closed") closed++;
    else counts.set(k, counts.get(k)! + 1);
  }
  return { dated: [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([month, count]) => ({ month, count })), none, closed };
}

export function countByField(items: Item[], f: Filters): Record<string, number> {
  const out: Record<string, number> = {};
  for (const { p } of filterItems(items, { ...f, field: "" })) out[p.discipline_cluster] = (out[p.discipline_cluster] ?? 0) + 1;
  return out;
}

export function activeFilterCount(f: Filters): number {
  return (Object.keys(EMPTY_FILTERS) as (keyof Filters)[]).filter((k) => k !== "sort" && f[k] !== EMPTY_FILTERS[k]).length;
}

export function filtersToQuery(f: Filters): string {
  const q = new URLSearchParams();
  for (const k of Object.keys(EMPTY_FILTERS) as (keyof Filters)[]) {
    if (f[k] !== EMPTY_FILTERS[k]) q.set(k, f[k] === true ? "1" : String(f[k]));
  }
  return q.toString();
}

export function filtersFromQuery(search: string): Filters {
  const q = new URLSearchParams(search);
  const type = q.get("type") ?? "";
  const sort = q.get("sort");
  const month = q.get("month") ?? "";
  return {
    q: q.get("q") ?? "",
    field: q.get("field") ?? "",
    month: /^(\d{4}-(0[1-9]|1[0-2])|none|closed)$/.test(month) ? month : "",
    funding: q.get("funding") === "scholarship" ? "scholarship" : "",
    openOnly: q.get("openOnly") === "1",
    type: type in PROGRAM_TYPE_LABEL ? (type as ProgramType) : "",
    confirmedOnly: q.get("confirmedOnly") === "1",
    newOnly: q.get("newOnly") === "1",
    sort: sort === "chances" || sort === "name" ? sort : "deadline",
  };
}

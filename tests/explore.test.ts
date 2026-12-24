import { describe, expect, it } from "vitest";
import { computeChances } from "@/lib/chances";
import { PROGRAMS } from "@/lib/data";
import { DEFAULT_PROFILE, generalAnswers } from "@/lib/eligibility";
import { countByMonth, EMPTY_FILTERS, filterItems, filtersFromQuery, filtersToQuery, sortItems, type Item } from "@/lib/explore";
import { daysLeftText, deadlineInfo, fundingInfo } from "@/lib/program-info";
import type { DeadlineCheck, Deadlines, Program } from "@/lib/types";

const TODAY = "2026-12-24";
const base = PROGRAMS.find((p) => p.id === "bioceb")!;
const check = (c: Partial<DeadlineCheck>): DeadlineCheck => ({ ...base.deadlines.check!, ...c });
const make = (d: Partial<Deadlines>, extra: Partial<Program> = {}): Program => ({
  ...base,
  ...extra,
  deadlines: { ...base.deadlines, scholarship_deadline: null, self_funded_deadline: null, next_deadline: null, ...d },
});
const items = (ps: Program[]): Item[] => ps.map((p) => ({ p, deadline: deadlineInfo(p, TODAY), chances: computeChances(p, null, TODAY) }));

describe("deadlineInfo", () => {
  it("shows the scholarship deadline while it is ahead, even if another date is sooner", () => {
    const p = make({ scholarship_deadline: "2027-01-20", self_funded_deadline: "2027-01-05", check: check({ status: "CONFIRMED", date: "2027-01-20" }) });
    expect(deadlineInfo(p, TODAY)).toMatchObject({ date: "2027-01-20", label: "Scholarship deadline", confirmed: true, passed: false, daysLeft: 27 });
  });
  it("moves on to the self-funded date once the scholarship deadline has passed", () => {
    const p = make({ scholarship_deadline: "2026-12-01", self_funded_deadline: "2027-03-01", check: check({ status: "CONFIRMED", date: "2026-12-01" }) });
    expect(deadlineInfo(p, TODAY)).toMatchObject({ date: "2027-03-01", label: "Self-funded deadline", confirmed: false, passed: false });
  });
  it("is still open on the deadline day and closed the day after", () => {
    const p = make({ next_deadline: TODAY });
    expect(deadlineInfo(p, TODAY)).toMatchObject({ passed: false, daysLeft: 0 });
    expect(deadlineInfo(p, "2026-12-25").passed).toBe(true);
    expect(daysLeftText(0)).toBe("Closes today");
    expect(daysLeftText(1)).toBe("1 day left");
  });
  it("never calls a catalogue-only date confirmed", () => {
    expect(deadlineInfo(make({ next_deadline: "2027-02-01", check: check({ status: "NOT_FOUND", date: null }) }), TODAY).confirmed).toBe(false);
  });
  it("explains a missing date", () => {
    expect(deadlineInfo(make({ check: check({ status: "NOT_PUBLISHED" }) }), TODAY)).toMatchObject({ date: null, passed: false, label: "Date not announced yet" });
  });
});

describe("fundingInfo", () => {
  it("lets the official site override the catalogue", () => {
    expect(fundingInfo(make({ check: check({ status: "NO_SCHOLARSHIP" }) })).label).toBe("No scholarship for 2027");
  });
});

describe("programme list", () => {
  const all = items(PROGRAMS);
  it("puts every programme in exactly one month bucket", () => {
    const m = countByMonth(all, EMPTY_FILTERS);
    expect(m.dated.reduce((n, x) => n + x.count, 0) + m.none + m.closed).toBe(PROGRAMS.length);
    for (const { month, count } of m.dated) expect(filterItems(all, { ...EMPTY_FILTERS, month })).toHaveLength(count);
  });
  it("sorts upcoming first, then undated, then closed", () => {
    const order = sortItems(all, "deadline").map((i) => (i.deadline.passed ? 2 : i.deadline.date ? 0 : 1));
    expect(order).toEqual([...order].sort());
  });
  it("matches search words in any order", () => {
    const found = filterItems(all, { ...EMPTY_FILTERS, q: "intelligence data engineering" }).map((i) => i.p.id);
    expect(found).toContain("deai");
  });
  it("round-trips filters through the URL and drops invalid values", () => {
    const f = { ...EMPTY_FILTERS, q: "public health", month: "2027-01", openOnly: true, type: "EIT" as const, sort: "chances" as const };
    expect(filtersFromQuery(filtersToQuery(f))).toEqual(f);
    expect(filtersFromQuery("?month=2027-13&type=nope&sort=x")).toEqual(EMPTY_FILTERS);
  });
});

describe("generalAnswers", () => {
  it("tells past scholars they can't get a second scholarship", () => {
    const a = generalAnswers({ ...DEFAULT_PROFILE, priorEmjmScholarship: true });
    expect(a.find((x) => x.key === "scholarship")?.status).toBe("fail");
  });
});

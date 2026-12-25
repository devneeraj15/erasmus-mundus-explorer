import { describe, expect, it } from "vitest";
import { PROGRAMS, PROGRAM_BY_ID } from "../src/lib/data";
import { computeChances } from "../src/lib/chances";
import { DEFAULT_PROFILE } from "../src/lib/eligibility";

const TODAY = "2026-11-27";

describe("My chances", () => {
  it("gives every programme a result", () => {
    for (const p of PROGRAMS) expect(computeChances(p, null, TODAY).reasons.length).toBeGreaterThan(0);
  });

  it("labels programmes with no scholarship instead of scoring them", () => {
    const c = computeChances(PROGRAM_BY_ID.get("imete")!, 90, TODAY);
    expect(c.tier).toBe("NO_SCHOLARSHIP");
    expect(c.index).toBeNull();
  });

  it("labels passed deadlines as closed", () => {
    const c = computeChances(PROGRAM_BY_ID.get("deai")!, 90, "2027-02-01");
    expect(c.tier).toBe("CLOSED");
  });

  it("does not score doctoral networks or traineeships", () => {
    expect(computeChances(PROGRAM_BY_ID.get("msca-dn")!, 90, TODAY).tier).toBe("NOT_APPLICABLE");
  });

  it("rises with CV fit and says when fit was not measured", () => {
    const p = PROGRAM_BY_ID.get("deai")!;
    const none = computeChances(p, null, TODAY);
    const low = computeChances(p, 10, TODAY);
    const high = computeChances(p, 95, TODAY);
    expect(none.fitMeasured).toBe(false);
    expect(high.fitMeasured).toBe(true);
    expect(high.index!).toBeGreaterThan(none.index!);
    expect(none.index!).toBeGreaterThan(low.index!);
  });

  it("uses published applicant numbers when available", () => {
    const c = computeChances(PROGRAM_BY_ID.get("ipcvai")!, null, TODAY);
    expect(c.reasons[0]).toMatch(/1 in 64/);
  });

  it("penalises an unconfirmed call", () => {
    const deai = PROGRAM_BY_ID.get("deai")!;
    const unconfirmed = { ...deai, deadlines: { ...deai.deadlines, check: { ...deai.deadlines.check!, status: "NOT_FOUND" as const } } };
    expect(computeChances(unconfirmed, 50, TODAY).index).toBe(computeChances(deai, 50, TODAY).index! - 5);
  });
});

describe("My chances with a profile", () => {
  const base = { ...DEFAULT_PROFILE, major: "Computer Science" };
  const deai = () => PROGRAM_BY_ID.get("deai")!;

  it("uses the subject when no CV score exists", () => {
    const inField = computeChances(deai(), null, TODAY, base);
    const outField = computeChances(deai(), null, TODAY, { ...base, major: "History" });
    expect(inField.fitMeasured).toBe(true);
    expect(inField.index!).toBeGreaterThan(outField.index!);
  });

  it("prefers the CV score over the subject", () => {
    expect(computeChances(deai(), 90, TODAY, { ...base, major: "History" }).reasons.join(" ")).toMatch(/CV fit 90/);
  });

  it("adds grade points", () => {
    const top = computeChances(deai(), 50, TODAY, { ...base, gradeBand: "top" });
    const lower = computeChances(deai(), 50, TODAY, { ...base, gradeBand: "lower" });
    expect(top.index! - lower.index!).toBe(14);
  });

  it("rules out a second Erasmus Mundus scholarship", () => {
    expect(computeChances(deai(), 90, TODAY, { ...base, priorEmjmScholarship: true }).tier).toBe("NO_SCHOLARSHIP");
  });
});

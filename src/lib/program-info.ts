/** Turns raw programme fields into the plain-language facts the UI shows. */
import { daysUntil } from "./deadlines";
import type { DeadlineCheckStatus, Program } from "./types";

export type Tone = "good" | "warn" | "bad" | "neutral";

export interface DeadlineInfo {
  /** YYYY-MM-DD, or null when no date is known. */
  date: string | null;
  passed: boolean;
  daysLeft: number | null;
  /** True when the official site states this date for the coming intake. */
  confirmed: boolean;
  /** What the date is for, or why there is none. */
  label: string;
}

const NO_DATE: Record<DeadlineCheckStatus, string> = {
  CONFIRMED: "No upcoming date",
  NO_SCHOLARSHIP: "No date published",
  NOT_PUBLISHED: "Date not announced yet",
  ANNUAL_RULE: "Site gives a yearly date without the year",
  PREVIOUS_CYCLE: "Site still shows an earlier intake",
  UNCONFIRMED: "Site gives unclear dates",
  NOT_FOUND: "No date found on the site",
  UNREACHABLE: "Site couldn't be checked",
  NOT_APPLICABLE: "No single deadline, varies by position",
};

/**
 * The date that matters most to an applicant now: the scholarship deadline
 * while it is ahead, then the next other deadline, then the last one that passed.
 */
export function deadlineInfo(p: Program, today: string): DeadlineInfo {
  const d = p.deadlines;
  const check = d.check;
  const siteStatesDate = check?.status === "CONFIRMED" || check?.status === "NO_SCHOLARSHIP";
  const describe = (date: string): Pick<DeadlineInfo, "confirmed" | "label"> => {
    const confirmed = siteStatesDate && check?.date === date;
    if (date === d.scholarship_deadline) return { confirmed, label: "Scholarship deadline" };
    if (date === d.self_funded_deadline) return { confirmed, label: "Self-funded deadline" };
    return { confirmed, label: "Application deadline" };
  };

  const dates = [d.scholarship_deadline, d.next_deadline, d.self_funded_deadline].filter((x): x is string => !!x).sort();
  if (!dates.length) {
    return { date: null, passed: false, daysLeft: null, confirmed: false, label: check ? NO_DATE[check.status] : "Not checked yet" };
  }
  const ahead = dates.filter((x) => x >= today);
  const date =
    d.scholarship_deadline && d.scholarship_deadline >= today ? d.scholarship_deadline : (ahead[0] ?? dates[dates.length - 1]);
  return { date, passed: date < today, daysLeft: daysUntil(date, today), ...describe(date) };
}

export interface FundingInfo {
  label: string;
  tone: Tone;
  detail: string;
}

export function fundingInfo(p: Program): FundingInfo {
  const check = p.deadlines.check;
  if (check?.status === "NO_SCHOLARSHIP")
    return { label: "No scholarship for 2027", tone: "bad", detail: "The official site says there are no Erasmus Mundus scholarships for this intake. You may still be able to pay your own way." };
  switch (p.funding.scholarship_status) {
    case "EU_SCHOLARSHIP":
      return { label: "EU scholarship, €1,400 a month", tone: "good", detail: "The best-ranked applicants get the EU scholarship. At most 10% of a programme's scholarships can go to one nationality, so apply to several." };
    case "YES":
      return { label: "Funding available", tone: "good", detail: "Funding exists, but the catalogue doesn't say which kind. Check the official site." };
    case "OLDER_GRANT":
      if (check?.status === "CONFIRMED" && check.kind === "scholarship")
        return { label: "Scholarship, check the amount", tone: "good", detail: "The official site gives a scholarship deadline for this intake. The catalogue doesn't confirm the amount, so check it with the programme." };
      return { label: "Scholarship not certain", tone: "warn", detail: "Funded under an older EU call. Ask the programme whether scholarships are offered for this intake." };
    default:
      return { label: "Self-funded only", tone: "neutral", detail: "The catalogue lists no scholarship for this programme." };
  }
}

const part = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...o, timeZone: "UTC" }).format(new Date(iso));

/** "11 January 2027" */
export const formatDate = (iso: string) => part(iso, { day: "numeric", month: "long", year: "numeric" });
export const formatDay = (iso: string) => part(iso, { day: "numeric" });
export const formatWeekday = (iso: string) => part(iso, { weekday: "long" });
/** Accepts YYYY-MM or a full date. */
export const formatMonth = (iso: string, style: "short" | "long" = "long") => part(`${iso.slice(0, 7)}-01`, { month: style });

export function daysLeftText(days: number): string {
  if (days < 0) return "Closed";
  if (days === 0) return "Closes today";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

/** Personal to-do list for one programme, from the viewer's saved answers. Only general EU rules and the verified deadline are used. */
import type { Profile } from "./eligibility";
import { formatDate, type DeadlineInfo } from "./program-info";
import type { Program } from "./types";

export function nextSteps(p: Program, info: DeadlineInfo, prof: Profile): string[] {
  const steps: string[] = [];
  if (info.date && !info.passed) {
    steps.push(`Submit by ${formatDate(info.date)}${info.confirmed ? "" : " (not confirmed yet, so check the official site)"}.`);
    if (info.daysLeft !== null && info.daysLeft <= 21) steps.push("That is soon: ask for your reference letters this week.");
  } else if (!info.date) {
    steps.push("No 2027 date yet. Save it so you see when the date appears here.");
  }
  if (prof.priorEmjmScholarship && p.program_type === "EMJM") steps.push("You can't get a second Erasmus Mundus scholarship, so budget for fees and living costs or look for other funding.");
  if (prof.english === "none") steps.push("Book an English test now. Results can take two weeks and most programmes want them by the deadline.");
  if (prof.english === "moi") steps.push("Ask the programme whether a letter saying your degree was taught in English replaces a test.");
  if (prof.degreeLevel === "bachelor_final_year") steps.push("You're in your final year: get a letter from your university with your expected graduation date.");
  if (prof.degreeLevel === "other") steps.push("Email the programme to ask whether your qualification counts as a first degree.");
  if (p.program_type === "EMJM" && !prof.priorEmjmScholarship)
    steps.push("At most 10% of a programme's scholarships go to one nationality, so apply to up to three programmes.");
  return steps;
}

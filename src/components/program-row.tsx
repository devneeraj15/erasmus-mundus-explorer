"use client";
import Link from "next/link";
import { BadgeEuro, CircleCheck, CircleHelp } from "lucide-react";
import { CompareButton, SaveButton } from "@/components/program-actions";
import { TIER_LABEL, type Chances } from "@/lib/chances";
import { daysLeftText, deadlineInfo, formatDate, formatDay, formatMonth, fundingInfo, type DeadlineInfo, type Tone } from "@/lib/program-info";
import { PROGRAM_TYPE_LABEL, type Program } from "@/lib/types";
import { cn } from "@/lib/utils";

export const TONE: Record<Tone, string> = { good: "text-good", warn: "text-warn", bad: "text-bad", neutral: "text-muted-foreground" };
export const SOON_DAYS = 14;

/** Calendar leaf: the date you have to act by. */
export function DateLeaf({ info }: { info: DeadlineInfo }) {
  if (!info.date)
    return (
      <div className="flex size-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-input text-center text-sm leading-tight text-muted-foreground">
        No date yet
      </div>
    );
  return (
    <div
      className={cn("flex size-16 shrink-0 flex-col items-center justify-center rounded-lg", info.passed ? "bg-muted text-muted-foreground" : "bg-sign text-sign-ink")}
      title={formatDate(info.date)}
    >
      <span className={cn("text-2xl font-bold leading-none", info.passed && "line-through")}>{formatDay(info.date)}</span>
      <span className="text-sm font-semibold">{formatMonth(info.date, "short")}</span>
    </div>
  );
}

export function DeadlineLine({ info }: { info: DeadlineInfo }) {
  if (!info.date) return <span className="text-muted-foreground">{info.label}</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2">
      <span className={cn("font-semibold", info.passed ? "text-muted-foreground" : info.daysLeft! <= SOON_DAYS && "text-bad")}>{daysLeftText(info.daysLeft!)}</span>
      <span className={cn("inline-flex items-center gap-1", info.confirmed ? "text-muted-foreground" : "text-warn")}>
        {info.confirmed ? <CircleCheck className="size-4 text-good" /> : <CircleHelp className="size-4" />}
        {info.label}
        {info.confirmed ? ", confirmed" : ", not confirmed"}
      </span>
    </span>
  );
}

export function FundingLine({ p }: { p: Program }) {
  const f = fundingInfo(p);
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-semibold", TONE[f.tone])}>
      <BadgeEuro className="size-4 shrink-0" /> {f.label}
    </span>
  );
}

export function ChancesMeter({ c, className, heading = true }: { c: Chances; className?: string; heading?: boolean }) {
  return (
    <div className={cn("text-sm", className)} title={c.reasons.join("\n")}>
      {heading && <div className="text-muted-foreground">My chances</div>}
      {c.index === null ? (
        <div className="text-muted-foreground">Not scored</div>
      ) : (
        <>
          <div>
            <span className="font-semibold">{TIER_LABEL[c.tier]}</span> <span className="text-muted-foreground">{c.index}/100</span>
          </div>
          <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-secondary" aria-hidden>
            <div className="h-full rounded-full bg-primary" style={{ width: `${c.index}%` }} />
          </div>
        </>
      )}
    </div>
  );
}

export function ProgramRow({ p, today, chances, children }: { p: Program; today: string; chances?: Chances; children?: React.ReactNode }) {
  const info = deadlineInfo(p, today);
  return (
    <li className="flex gap-4 py-5">
      <DateLeaf info={info} />
      <div className="flex min-w-0 flex-1 flex-col gap-3 md:flex-row md:items-start md:gap-6">
        <div className="min-w-0 flex-1 space-y-1.5">
          <h3 className="text-lg font-bold leading-snug">
            <Link href={`/programs/${p.id}`} className="underline-offset-4 hover:underline">
              {p.name}
            </Link>
          </h3>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
            <span className="font-semibold text-foreground">{p.acronym}</span>
            <span>{p.discipline_cluster}</span>
            {p.program_type !== "EMJM" && <span>{PROGRAM_TYPE_LABEL[p.program_type]}</span>}
            {p.new_for_2027 && <span className="rounded bg-secondary px-1.5 text-sm font-semibold text-secondary-foreground">New for 2027</span>}
          </p>
          <div className="flex flex-col gap-1 text-[0.9375rem]">
            <FundingLine p={p} />
            <DeadlineLine info={info} />
          </div>
          {children}
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 md:flex-nowrap">
          {chances && <ChancesMeter c={chances} className="w-28" />}
          <div className="flex gap-1.5 md:w-32 md:flex-col">
            <SaveButton id={p.id} />
            <CompareButton id={p.id} />
          </div>
        </div>
      </div>
    </li>
  );
}

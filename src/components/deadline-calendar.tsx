"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CircleHelp } from "lucide-react";
import { SaveButton } from "@/components/program-actions";
import { DateLeaf, FundingLine, SOON_DAYS } from "@/components/program-row";
import { useToday } from "@/hooks/use-today";
import { useTracker } from "@/hooks/use-tracker";
import { PROGRAMS } from "@/lib/data";
import { daysLeftText, deadlineInfo, formatMonth, formatWeekday, fundingInfo, type DeadlineInfo } from "@/lib/program-info";
import type { Program } from "@/lib/types";
import { cn } from "@/lib/utils";

type Entry = { p: Program; info: DeadlineInfo };
type View = "all" | "scholarship" | "saved";

function groupBy(entries: Entry[], key: (e: Entry) => string): [string, Entry[]][] {
  const m = new Map<string, Entry[]>();
  for (const e of entries) m.set(key(e), [...(m.get(key(e)) ?? []), e]);
  return [...m].sort(([a], [b]) => a.localeCompare(b));
}

export function DeadlineCalendar() {
  const today = useToday();
  const { state } = useTracker();
  const [view, setView] = useState<View>("all");

  const { months, undated, closed } = useMemo(() => {
    const entries = PROGRAMS.map((p) => ({ p, info: deadlineInfo(p, today) })).filter(
      ({ p }) => view === "all" || (view === "saved" ? state.targets.includes(p.id) : fundingInfo(p).tone === "good"),
    );
    const ahead = entries.filter((e) => e.info.date && !e.info.passed);
    return {
      months: groupBy(ahead, (e) => e.info.date!.slice(0, 7)),
      undated: groupBy(entries.filter((e) => !e.info.date), (e) => e.info.label),
      closed: entries.filter((e) => e.info.passed),
    };
  }, [today, view, state.targets]);

  const tabs: { key: View; label: string }[] = [
    { key: "all", label: "All" },
    { key: "scholarship", label: "With a scholarship" },
    { key: "saved", label: `My list (${state.targets.length})` },
  ];
  const empty = !months.length && !undated.length && !closed.length;

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Deadlines</h1>
        <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.key}
              aria-pressed={view === t.key}
              onClick={() => setView(t.key)}
              className={cn("h-10 rounded-full border px-4 font-semibold", view === t.key ? "border-foreground bg-foreground text-background" : "border-input hover:bg-accent")}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {empty && (
        <p className="rounded-lg bg-muted p-6">
          Nothing saved yet.{" "}
          <Link href="/" className="font-semibold text-primary underline">
            Find programmes
          </Link>{" "}
          and press Save to see their deadlines here.
        </p>
      )}

      {months.map(([month, entries]) => (
        <section key={month}>
          <h2 className="border-b-2 border-foreground pb-2 text-2xl font-bold">
            {formatMonth(month)} {month.slice(0, 4)}
          </h2>
          <ul className="divide-y">
            {groupBy(entries, (e) => e.info.date!).map(([date, day]) => {
              const days = day[0].info.daysLeft!;
              return (
                <li key={date} className="flex flex-col gap-3 py-5 sm:flex-row sm:gap-6">
                  <div className="flex items-center gap-3 sm:w-52 sm:items-start">
                    <DateLeaf info={day[0].info} />
                    <div className="sm:pt-1.5">
                      <div>{formatWeekday(date)}</div>
                      <div className={cn("font-semibold", days <= SOON_DAYS && "text-bad")}>{daysLeftText(days)}</div>
                    </div>
                  </div>
                  <ul className="min-w-0 flex-1 space-y-4">
                    {day.map(({ p, info }) => (
                      <li key={p.id} className="flex items-start gap-4">
                        <div className="min-w-0 flex-1">
                          <Link href={`/programs/${p.id}`} className="font-bold underline-offset-4 hover:underline">
                            {p.name}
                          </Link>
                          <div className="flex flex-wrap gap-x-4 text-[0.9375rem]">
                            <span className="text-muted-foreground">{p.acronym}</span>
                            <FundingLine p={p} />
                            <span className={cn("inline-flex items-center gap-1", info.confirmed ? "text-muted-foreground" : "text-warn")}>
                              {!info.confirmed && <CircleHelp className="size-4" />}
                              {info.label}
                              {!info.confirmed && ", not confirmed"}
                            </span>
                          </div>
                        </div>
                        <SaveButton id={p.id} />
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {undated.length > 0 && (
        <section className="space-y-3">
          <h2 className="border-b-2 border-foreground pb-2 text-2xl font-bold">No date yet</h2>
          <p className="text-muted-foreground">We couldn&apos;t confirm a date for these. Open a programme to find its official site.</p>
          {undated.map(([reason, entries]) => (
            <NameList key={reason} title={reason} entries={entries} />
          ))}
        </section>
      )}
      {closed.length > 0 && <NameList title="Already closed" entries={closed} />}
    </div>
  );
}

function NameList({ title, entries }: { title: string; entries: Entry[] }) {
  return (
    <details className="rounded-lg border p-4">
      <summary className="font-semibold">
        {title} ({entries.length})
      </summary>
      <ul className="mt-3 gap-x-8 md:columns-2">
        {entries.map(({ p }) => (
          <li key={p.id} className="break-inside-avoid py-1.5">
            <Link href={`/programs/${p.id}`} className="text-primary underline underline-offset-4">
              {p.name}
            </Link>{" "}
            <span className="text-muted-foreground">{p.acronym}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

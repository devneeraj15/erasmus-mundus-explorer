"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { ProgramRow } from "@/components/program-row";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { useLocalStore } from "@/hooks/use-local-store";
import { useToday } from "@/hooks/use-today";
import { EMPTY_FIT, FIT_STORE_KEY, type FitStore } from "@/lib/chances";
import { useChances } from "@/hooks/use-chances";
import { PROGRAMS } from "@/lib/data";
import {
  activeFilterCount,
  countByField,
  countByMonth,
  EMPTY_FILTERS,
  filterItems,
  filtersFromQuery,
  filtersToQuery,
  sortItems,
  type Filters,
  type Item,
  type SortKey,
} from "@/lib/explore";
import { deadlineInfo, formatDate, formatMonth } from "@/lib/program-info";
import { PROGRAM_TYPE_LABEL, type ProgramType } from "@/lib/types";
import { cn } from "@/lib/utils";

const PAGE = 30;
const CHECKED_ON = PROGRAMS.find((p) => p.deadlines.check)?.deadlines.check?.checked_on ?? null;
const FIELDS = Array.from(new Set(PROGRAMS.map((p) => p.discipline_cluster))).sort();
const TYPES = Object.keys(PROGRAM_TYPE_LABEL) as ProgramType[];

export function Explorer() {
  const today = useToday();
  const [, setFit] = useLocalStore<FitStore>(FIT_STORE_KEY, EMPTY_FIT);
  const { chancesFor, fit, profile } = useChances(today);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [limit, setLimit] = useState(PAGE);
  const [showMore, setShowMore] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Filters live in the URL so Back and shared links keep them. Read after mount: the page is static.
  useEffect(() => {
    const fromUrl = filtersFromQuery(window.location.search);
    setFilters(fromUrl);
    setShowMore(!!(fromUrl.type || fromUrl.newOnly || fromUrl.confirmedOnly));
  }, []);

  const update = (patch: Partial<Filters>) => {
    const next = { ...filters, ...patch };
    setFilters(next);
    setLimit(PAGE);
    const query = filtersToQuery(next);
    window.history.replaceState(window.history.state, "", query ? `?${query}` : window.location.pathname);
  };

  const items: Item[] = useMemo(
    () =>
      PROGRAMS.map((p) => ({
        p,
        deadline: deadlineInfo(p, today),
        chances: chancesFor(p),
      })),
    [chancesFor, today],
  );

  const shown = useMemo(() => sortItems(filterItems(items, filters), filters.sort), [items, filters]);
  const months = useMemo(() => countByMonth(items, filters), [items, filters]);
  const fieldCounts = useMemo(() => countByField(items, filters), [items, filters]);
  const active = activeFilterCount(filters);
  const clear = () => update({ ...EMPTY_FILTERS, sort: filters.sort });

  return (
    <div>
      <section className="-mt-6 bg-sign text-sign-ink [margin-inline:calc(50%-50vw)] sm:-mt-8">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-6 pt-8 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-14 lg:pb-8 lg:pt-10">
          <div className="space-y-4">
            <h1 className="max-w-[16ch] text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">Find your Erasmus Mundus master&apos;s</h1>
            <p className="max-w-prose text-lg">
              Study in two or more countries, often with a scholarship. Search {PROGRAMS.length} programmes and see which ones you can still apply to.
            </p>
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                resultsRef.current?.scrollIntoView({ behavior: "smooth" });
              }}
              className="flex max-w-xl gap-2"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-4 size-5 text-[#535b7a]" aria-hidden />
                <Input
                  type="search"
                  value={filters.q}
                  onChange={(e) => update({ q: e.target.value })}
                  placeholder="Try “robotics”"
                  aria-label="Search programmes"
                  className="h-13 border-sign-ink bg-white pl-11 text-lg text-sign-ink placeholder:text-[#535b7a]"
                />
              </div>
              <button type="submit" className="h-13 rounded-lg bg-sign-ink px-5 text-lg font-semibold text-white hover:bg-[#24306b]">
                Search
              </button>
            </form>
          </div>
          <MonthPicker months={months} value={filters.month} onChange={(month) => update({ month })} />
        </div>
      </section>

      <nav aria-label="Help choosing" className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b py-3 sm:gap-x-8">
        <span className="w-full text-muted-foreground sm:w-auto">Not sure where to start?</span>
        <HelpLink href="/cv-match">Match my CV</HelpLink>
        <HelpLink href="/eligibility">Check if I can apply</HelpLink>
        <HelpLink href="/about">How Erasmus works</HelpLink>
      </nav>

      <div ref={resultsRef} className="scroll-mt-20 space-y-4 pt-6">
        <fieldset className="min-w-0">
          <legend className="mb-2 font-semibold">Subject</legend>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
            <Chip on={!filters.field} onClick={() => update({ field: "" })}>
              All subjects
            </Chip>
            {FIELDS.map((f) => (
              <Chip key={f} on={filters.field === f} onClick={() => update({ field: filters.field === f ? "" : f })}>
                {f} <span className="font-normal opacity-75">{fieldCounts[f] ?? 0}</span>
              </Chip>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Toggle checked={filters.funding === "scholarship"} onChange={(on) => update({ funding: on ? "scholarship" : "" })}>
            With a scholarship
          </Toggle>
          <Toggle checked={filters.openOnly} onChange={(openOnly) => update({ openOnly })}>
            Hide closed
          </Toggle>
          <Button variant="ghost" size="sm" aria-expanded={showMore} onClick={() => setShowMore((v) => !v)}>
            <SlidersHorizontal /> {showMore ? "Fewer filters" : "More filters"}
          </Button>
          <label className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">
            <span className="shrink-0 text-muted-foreground">Sort by</span>
            <NativeSelect value={filters.sort} onChange={(e) => update({ sort: e.target.value as SortKey })}>
              <option value="deadline">Closing soonest</option>
              <option value="chances">My best chances</option>
              <option value="name">Name, A to Z</option>
            </NativeSelect>
          </label>
        </div>

        {showMore && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-lg bg-muted p-4">
            <label className="flex w-full items-center gap-2 sm:w-auto">
              <span className="shrink-0">Type</span>
              <NativeSelect value={filters.type} onChange={(e) => update({ type: e.target.value as Filters["type"] })}>
                <option value="">All types</option>
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {PROGRAM_TYPE_LABEL[t]}
                  </option>
                ))}
              </NativeSelect>
            </label>
            <Toggle checked={filters.confirmedOnly} onChange={(confirmedOnly) => update({ confirmedOnly })}>
              Deadline confirmed on official site
            </Toggle>
            <Toggle checked={filters.newOnly} onChange={(newOnly) => update({ newOnly })}>
              New for 2027
            </Toggle>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b pb-3">
          <h2 className="text-xl font-bold" aria-live="polite">
            {shown.length} {shown.length === 1 ? "programme" : "programmes"}
            {filters.month && <MonthSuffix month={filters.month} />}
          </h2>
          {active > 0 && (
            <Button variant="ghost" size="sm" onClick={clear}>
              <X /> Clear filters
            </Button>
          )}
          <HowItWorks fit={fit} hasProfile={!!profile} onForget={() => setFit(EMPTY_FIT)} />
        </div>

        {shown.length ? (
          <ul className="!mt-0 divide-y">
            {shown.slice(0, limit).map((i) => (
              <ProgramRow key={i.p.id} p={i.p} today={today} chances={i.chances} />
            ))}
          </ul>
        ) : (
          <div className="space-y-3 py-14 text-center">
            <p className="text-lg font-semibold">No programmes match these filters.</p>
            <p className="text-muted-foreground">Try a broader word, another subject, or start again.</p>
            <Button onClick={clear}>Clear filters</Button>
          </div>
        )}
        {shown.length > limit && (
          <div className="flex justify-center border-t pt-6">
            <Button variant="outline" onClick={() => setLimit((n) => n + PAGE)}>
              Show {Math.min(PAGE, shown.length - limit)} more
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function MonthSuffix({ month }: { month: string }) {
  if (month === "none") return <> with no date yet</>;
  if (month === "closed") return <> already closed</>;
  return <> closing in {formatMonth(month)}</>;
}

/** When applications close: a small bar chart that doubles as the month filter. */
function MonthPicker({ months, value, onChange }: { months: ReturnType<typeof countByMonth>; value: string; onChange: (m: string) => void }) {
  const max = Math.max(1, ...months.dated.map((m) => m.count));
  const pick = (m: string) => onChange(value === m ? "" : m);
  const quiet = (m: string) => cn("h-10 rounded-lg border border-sign-ink px-3 text-sm font-semibold", value === m ? "bg-sign-ink text-white" : "hover:bg-sign-deep");
  return (
    <fieldset className="min-w-0 self-end">
      <legend className="text-lg font-bold">When do applications close?</legend>
      <div className="mt-2 flex items-end gap-1.5 border-b-2 border-sign-ink">
        {months.dated.map(({ month, count }) => {
          const on = value === month;
          return (
            <button
              key={month}
              type="button"
              aria-pressed={on}
              aria-label={`${formatMonth(month)}: ${count} programmes`}
              onClick={() => pick(month)}
              className="group flex h-26 flex-1 flex-col items-center justify-end gap-1 sm:h-36"
            >
              <span className="font-bold">{count}</span>
              <span
                className={cn("w-full rounded-t-md transition-[height]", "bg-sign-ink", value && !on && "opacity-35 group-hover:opacity-70")}
                style={{ height: `${Math.max(3, (count / max) * 62)}%` }}
              />
            </button>
          );
        })}
      </div>
      <div className="flex gap-1.5" aria-hidden>
        {months.dated.map(({ month }) => (
          <span key={month} className={cn("flex-1 pt-1 text-center", value === month && "font-bold")}>
            {formatMonth(month, "short")}
          </span>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" aria-pressed={value === "none"} onClick={() => pick("none")} className={quiet("none")}>
          No date yet: {months.none}
        </button>
        <button type="button" aria-pressed={value === "closed"} onClick={() => pick("closed")} className={quiet("closed")}>
          Already closed: {months.closed}
        </button>
      </div>
    </fieldset>
  );
}

function HelpLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="py-1.5 font-semibold text-primary underline underline-offset-4 hover:no-underline">
      {children}
    </Link>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn("h-10 shrink-0 rounded-full border px-4 font-semibold", on ? "border-foreground bg-foreground text-background" : "border-input hover:bg-accent")}
    >
      {children}
    </button>
  );
}

function Toggle({ checked, onChange, children }: { checked: boolean; onChange: (on: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-2">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /> {children}
    </label>
  );
}

function HowItWorks({ fit, hasProfile, onForget }: { fit: FitStore; hasProfile: boolean; onForget: () => void }) {
  return (
    <details className="w-full sm:ml-auto sm:w-auto sm:open:w-full">
      <summary className="font-semibold text-primary underline underline-offset-4">How dates and “My chances” work</summary>
      <div className="mt-3 max-w-prose space-y-3 rounded-lg bg-muted p-4">
        <p>
          <strong>Dates.</strong> We looked at every programme&apos;s official site{CHECKED_ON && <> on {formatDate(CHECKED_ON)}</>}. “Confirmed” means the site
          states that date. “Not confirmed” means the date only comes from the catalogue. Check the official site before you apply.
        </p>
        <p>
          <strong>My chances</strong> is a score from 0 to 100 for ordering your shortlist. <strong>It is not a probability</strong>, and it doesn&apos;t know
          your references or how strong your letter is. It adds:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Up to 40 points for competition. If the programme publishes how many people apply and how many get in, 1 in 10 or better earns 32, 1 in 20 earns
            22, 1 in 50 earns 12 and anything tougher 5. With only a scholarship count, 15 or more earns 16 and 8 or fewer earns 7. Otherwise it gets 12.
          </li>
          <li>
            Up to 60 points for how well you fit the subject. A matched CV sets this. Without one, your subject from “Can I apply?” does: 42 points in the
            programme&apos;s own field, 33 for multidisciplinary programmes, 15 otherwise. With neither, everyone gets an average 30.
          </li>
          <li>From your “Can I apply?” answers: top grades add 8, upper grades 4, lower grades take off 6. If you&apos;ve had an Erasmus Mundus scholarship before, joint masters aren&apos;t scored, because you can&apos;t get a second one.</li>
          <li>Minus 5 when the 2027 scholarship call isn&apos;t confirmed on the official site.</li>
        </ul>
        <p>55 or more is a “Good shot”, 35 to 54 is “Possible” and lower is a “Long shot”. Closed programmes and those without a scholarship aren&apos;t scored.</p>
        <p>
          {fit.saved_on ? (
            <>
              Your scores use the CV match you saved on {formatDate(fit.saved_on)}. Only the scores are stored, in this browser.{" "}
              <button className="font-semibold text-primary underline" onClick={onForget}>
                Forget my CV scores
              </button>
            </>
          ) : hasProfile ? (
            <>
              Your scores use your answers from{" "}
              <Link href="/eligibility" className="font-semibold text-primary underline">
                Can I apply?
              </Link>
              , kept only in this browser. Matching your CV makes the subject fit more precise:{" "}
              <Link href="/cv-match" className="font-semibold text-primary underline">
                match your CV
              </Link>
              .
            </>
          ) : (
            <>
              To make the score personal, answer{" "}
              <Link href="/eligibility" className="font-semibold text-primary underline">
                Can I apply?
              </Link>{" "}
              or{" "}
              <Link href="/cv-match" className="font-semibold text-primary underline">
                match your CV
              </Link>{" "}
              and choose “Use for My chances”.
            </>
          )}
        </p>
      </div>
    </details>
  );
}

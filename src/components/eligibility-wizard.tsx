"use client";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { Check as CheckIcon, CircleHelp, Compass, TriangleAlert, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Input, NativeSelect } from "@/components/ui/input";
import { ProvenanceBadge, TypeBadge } from "@/components/program-badges";
import { ProgramRow } from "@/components/program-row";
import { SampleNotice } from "@/components/sample-notice";
import { useLocalStore } from "@/hooks/use-local-store";
import { useToday } from "@/hooks/use-today";
import { PROFILE_KEY, useChances } from "@/hooks/use-chances";
import { COUNTRY_OPTIONS } from "@/lib/countries";
import { DEMO_IDS, PROGRAM_BY_ID, PROGRAMS } from "@/lib/data";
import { EMPTY_FILTERS, filterItems, filtersToQuery, sortItems } from "@/lib/explore";
import { deadlineInfo } from "@/lib/program-info";
import { DEFAULT_PROFILE, evaluate, generalAnswers, MAJORS, type CheckStatus, type Evaluation, type Profile, type Verdict } from "@/lib/eligibility";
import { cn } from "@/lib/utils";

const VERDICT: Record<Verdict, { label: string; variant: "green" | "amber" | "red" | "muted"; blurb: string }> = {
  green: { label: "Direct match", variant: "green", blurb: "Meets every recorded prerequisite." },
  amber: { label: "Alternative route possible", variant: "amber", blurb: "Eligible through a waiver, adjacent degree or other route." },
  red: { label: "Not eligible as recorded", variant: "red", blurb: "At least one recorded rule is not met." },
  unverified: { label: "Can't tell yet", variant: "muted", blurb: "Key requirements are not recorded for this programme." },
};

const STATUS_ICON: Record<CheckStatus, React.ReactNode> = {
  pass: <CheckIcon className="size-5 text-good" />,
  alt: <Compass className="size-5 text-warn" />,
  fail: <X className="size-5 text-bad" />,
  unknown: <CircleHelp className="size-5 text-muted-foreground" />,
};

const STEPS = ["Degree", "Subject", "English", "Experience"] as const;

export function EligibilityWizard() {
  const [profile, setProfile] = useLocalStore<Profile>(PROFILE_KEY, DEFAULT_PROFILE);
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setProfile((p) => ({ ...p, [k]: v }));
  const show = (next: () => void) => {
    next();
    topRef.current?.scrollIntoView({ block: "start" });
  };

  return (
    <div ref={topRef} className="scroll-mt-24 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Can I apply?</h1>
        <p className="max-w-prose text-lg text-muted-foreground">
          {done ? "Here is what the general Erasmus Mundus rules mean for you." : "Answer four short steps. Your answers stay in this browser."}
        </p>
      </div>

      {done ? (
        <Results profile={profile} onEdit={() => show(() => { setStep(0); setDone(false); })} />
      ) : (
        <form
          className="max-w-xl space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            show(() => (step < STEPS.length - 1 ? setStep(step + 1) : setDone(true)));
          }}
        >
          <ol className="grid grid-cols-4 gap-2">
            {STEPS.map((s, i) => (
              <li key={s}>
                <button type="button" onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined} className={cn("w-full text-left text-sm", i === step ? "font-bold" : "text-muted-foreground")}>
                  <span className={cn("mb-1.5 block h-2 rounded-full", i <= step ? "bg-sign" : "bg-secondary")} />
                  {s}
                </button>
              </li>
            ))}
          </ol>
          <div className="space-y-5">
          {step === 0 && (
            <>
              <Field label="What is your highest qualification?">
                <NativeSelect value={profile.degreeLevel} onChange={(e) => set("degreeLevel", e.target.value as Profile["degreeLevel"])}>
                  <option value="bachelor_final_year">Bachelor, final year</option>
                  <option value="bachelor">Bachelor, completed</option>
                  <option value="master">Master&apos;s completed</option>
                  <option value="phd">PhD</option>
                  <option value="other">Other / non-standard qualification</option>
                </NativeSelect>
              </Field>
              <Field label="How long was your degree?">
                <NativeSelect value={profile.degreeEcts ?? ""} onChange={(e) => set("degreeEcts", e.target.value ? Number(e.target.value) : null)}>
                  <option value="">Don&apos;t know</option>
                  <option value="180">3 years (about 180 ECTS)</option>
                  <option value="210">3.5 years (about 210 ECTS)</option>
                  <option value="240">4 years (about 240 ECTS)</option>
                  <option value="300">5 years or more (300+ ECTS)</option>
                </NativeSelect>
              </Field>
              <Field label="Where did you study?">
                <CountrySelect value={profile.graduationCountry} onChange={(v) => set("graduationCountry", v)} />
              </Field>
              <Field label="What is your nationality?">
                <CountrySelect value={profile.nationality} onChange={(v) => set("nationality", v)} />
              </Field>
            </>
          )}
          {step === 1 && (
            <>
              <Field label="What did you study?">
                <NativeSelect value={profile.major} onChange={(e) => set("major", e.target.value)}>
                  {Object.keys(MAJORS)
                    .sort()
                    .map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                </NativeSelect>
              </Field>
              <Field label="What were your grades like?" hint="This never rules you out. Few programmes publish a minimum grade.">
                <NativeSelect value={profile.gradeBand} onChange={(e) => set("gradeBand", e.target.value as Profile["gradeBand"])}>
                  <option value="unknown">Prefer not to say</option>
                  <option value="top">Top 10% / First class / ≥ 3.7 GPA</option>
                  <option value="upper">Upper / 2:1 / 3.3–3.7</option>
                  <option value="middle">Middle / 2:2 / 2.8–3.3</option>
                  <option value="lower">Below 2.8</option>
                </NativeSelect>
              </Field>
            </>
          )}
          {step === 2 && (
            <>
              <Field label="How can you prove your English?">
                <NativeSelect value={profile.english} onChange={(e) => set("english", e.target.value as Profile["english"])}>
                  <option value="ielts">I have an IELTS score</option>
                  <option value="toefl">I have a TOEFL iBT score</option>
                  <option value="moi">No test, but my degree was taught in English</option>
                  <option value="native">I am a native speaker</option>
                  <option value="none">I have no test yet</option>
                </NativeSelect>
              </Field>
              {(profile.english === "ielts" || profile.english === "toefl") && (
                <Field label={profile.english === "ielts" ? "Your overall IELTS score" : "Your total TOEFL iBT score"}>
                  <Input
                    type="number"
                    step={profile.english === "ielts" ? 0.5 : 1}
                    min={0}
                    max={profile.english === "ielts" ? 9 : 120}
                    value={profile.englishScore ?? ""}
                    onChange={(e) => set("englishScore", e.target.value ? Number(e.target.value) : null)}
                  />
                </Field>
              )}
            </>
          )}
          {step === 3 && (
            <>
              <Field label="How many years of related work or research do you have?">
                <Input type="number" min={0} max={40} value={profile.workYears} onChange={(e) => set("workYears", Number(e.target.value) || 0)} />
              </Field>
              <label className="flex items-start gap-2">
                <input type="checkbox" className="mt-0.5" checked={profile.priorEmjmScholarship} onChange={(e) => set("priorEmjmScholarship", e.target.checked)} />
                I have already received an Erasmus Mundus Joint Master scholarship
              </label>
            </>
          )}
          </div>
          <div className="flex gap-2">
            {step > 0 && (
              <Button type="button" variant="outline" onClick={() => setStep(step - 1)}>
                Back
              </Button>
            )}
            <Button type="submit">{step < STEPS.length - 1 ? "Next" : "See my result"}</Button>
          </div>
        </form>
      )}
    </div>
  );
}

function Results({ profile, onEdit }: { profile: Profile; onEdit: () => void }) {
  const today = useToday();
  const { chancesFor } = useChances(today);
  const field = MAJORS[profile.major];
  const matches = useMemo(() => {
    const items = PROGRAMS.map((p) => ({ p, deadline: deadlineInfo(p, today), chances: chancesFor(p) }));
    return sortItems(filterItems(items, { ...EMPTY_FILTERS, field, openOnly: true, type: "EMJM", funding: profile.priorEmjmScholarship ? "" : "scholarship" }), "deadline");
  }, [field, today, profile.priorEmjmScholarship, chancesFor]);
  const query = filtersToQuery({ ...EMPTY_FILTERS, field, openOnly: true, type: "EMJM", funding: profile.priorEmjmScholarship ? "" : "scholarship" });

  return (
    <>
      <section className="space-y-4">
        <ul className="grid gap-x-10 gap-y-5 md:grid-cols-2">
          {generalAnswers(profile).map((a) => (
            <li key={a.key} className="flex gap-3">
              <span className="mt-1">{STATUS_ICON[a.status]}</span>
              <div>
                <h2 className="text-lg font-bold">{a.title}</h2>
                <p className="text-muted-foreground">{a.detail}</p>
              </div>
            </li>
          ))}
        </ul>
        <Button variant="outline" onClick={onEdit}>
          Change my answers
        </Button>
      </section>

      <section>
        <h2 className="text-2xl font-bold">
          {matches.length} joint masters in {field} you could look at
        </h2>
        <p className="mt-1 max-w-prose text-muted-foreground">
          These match the subject area of {profile.major}, haven&apos;t closed
          {!profile.priorEmjmScholarship && " and list a scholarship"}. Each programme decides which degrees it accepts, so check its site.
        </p>
        <ul className="divide-y">
          {matches.slice(0, 5).map((m) => (
            <ProgramRow key={m.p.id} p={m.p} today={today} />
          ))}
        </ul>
        {matches.length > 5 && (
          <Button asChild>
            <Link href={`/?${query}`}>See all {matches.length}</Link>
          </Button>
        )}
      </section>

      <DetailedCheck profile={profile} />
    </>
  );
}

/** Rule-by-rule check. Only the demo programmes have recorded requirements, and those are sample data. */
function DetailedCheck({ profile }: { profile: Profile }) {
  const [scope, setScope] = useState<"demo" | "all">("demo");
  const results = useMemo(() => {
    const pool = scope === "demo" ? DEMO_IDS.map((id) => PROGRAM_BY_ID.get(id)!) : PROGRAMS;
    const order: Record<Verdict, number> = { green: 0, amber: 1, unverified: 2, red: 3 };
    return pool.map((p) => evaluate(p, profile, PROGRAMS)).sort((a, b) => order[a.verdict] - order[b.verdict]);
  }, [scope, profile]);

  return (
    <details className="border-t pt-5">
      <summary className="text-lg font-bold">Preview the rule-by-rule check</summary>
      <div className="mt-4 space-y-4">
        <SampleNotice>
          This check compares you with each programme&apos;s own rules. So far only {DEMO_IDS.length} programmes have rules recorded, and those are made-up examples. Use it to
          see how the check works, not to decide where to apply.
        </SampleNotice>
        <NativeSelect value={scope} onChange={(e) => setScope(e.target.value as "demo" | "all")} className="max-w-md" aria-label="Programmes to check">
          <option value="demo">{DEMO_IDS.length} example programmes</option>
          <option value="all">All {PROGRAMS.length} programmes (most can&apos;t be checked yet)</option>
        </NativeSelect>
        {results.map((r) => (
          <ResultCard key={r.programId} r={r} />
        ))}
      </div>
    </details>
  );
}

function ResultCard({ r }: { r: Evaluation }) {
  const p = PROGRAM_BY_ID.get(r.programId)!;
  const v = VERDICT[r.verdict];
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link href={`/programs/${p.id}`} className="font-semibold hover:underline">
              {p.acronym}
            </Link>
            <TypeBadge type={p.program_type} />
          </div>
          <Badge variant={v.variant} title={v.blurb}>
            {v.label}
          </Badge>
        </div>
        <CardDescription className="line-clamp-1">{p.name}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <ul className="space-y-1.5">
          {r.checks.map((c) => (
            <li key={c.key} className="flex items-start gap-2">
              <span className="mt-0.5">{STATUS_ICON[c.status]}</span>
              <span className="flex-1">
                <span className="font-medium">{c.label}:</span> {c.detail}
              </span>
              {c.source !== "unknown" && <ProvenanceBadge source={c.source} />}
            </li>
          ))}
        </ul>
        {r.advisories.length > 0 && (
          <div className="space-y-2 rounded-lg bg-muted/60 p-3 text-sm">
            <div className="flex items-center gap-1.5 font-medium">
              <TriangleAlert className="size-4" /> Good to know
            </div>
            {r.advisories.map((a, i) => (
              <div key={i}>
                <p className="text-muted-foreground">{a.text}</p>
                {a.relatedIds && a.relatedIds.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <span className="text-xs text-muted-foreground">Related:</span>
                    {a.relatedIds.map((id) => (
                      <Link key={id} href={`/programs/${id}`} className="text-xs font-medium text-primary hover:underline">
                        {PROGRAM_BY_ID.get(id)?.acronym}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-2">
      <span className="font-semibold">{label}</span>
      {children}
      {hint && <span className="block text-muted-foreground">{hint}</span>}
    </label>
  );
}

function CountrySelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <NativeSelect value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Select…</option>
      {COUNTRY_OPTIONS.map((c) => (
        <option key={c.code} value={c.code}>
          {c.name}
        </option>
      ))}
    </NativeSelect>
  );
}

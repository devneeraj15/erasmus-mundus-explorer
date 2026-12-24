import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { SampleNotice } from "@/components/sample-notice";
import { ProvenanceBadge } from "@/components/program-badges";
import { ProgramSummary } from "@/components/program-summary";
import { countryName } from "@/lib/countries";
import { getProgram, PROGRAMS } from "@/lib/data";
import { documentsFor } from "@/lib/documents";
import { formatDate } from "@/lib/program-info";
import { PROGRAM_TYPE_LABEL, type EnrichableSection, type Program } from "@/lib/types";

export function generateStaticParams() {
  return PROGRAMS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const p = getProgram((await params).id);
  return { title: p ? `${p.acronym} · Mobility Explorer` : "Not found" };
}

type Fact = { label: string; value: React.ReactNode | null };
type FactSection = { title: string; source: EnrichableSection; facts: Fact[] };

const yesNo = (v: boolean | null | undefined) => (v == null ? null : v ? "Yes" : "No");
const euros = (n: number) => `€${n.toLocaleString("en")}`;
const joined = (xs: string[] | null | undefined, sep = ", ") => (xs?.length ? xs.join(sep) : null);

function factSections(p: Program): FactSection[] {
  const e = p.eligibility_criteria;
  const lang = p.document_checklist.language_proficiency;
  const alt = p.alternative_pathways;
  const fee = p.funding.application_fee_eur;
  const c = p.coordinating_institution;
  return [
    {
      title: "Universities and degree",
      source: "institutions",
      facts: [
        { label: "Coordinator", value: c && `${c.name}, ${countryName(c.country)}` },
        {
          label: "Partners",
          value: p.partner_institutions?.length ? (
            <ul>
              {p.partner_institutions.map((x) => (
                <li key={x.name}>
                  {x.name}, {countryName(x.country)}
                  {x.role && <span className="text-muted-foreground"> ({x.role.toLowerCase()})</span>}
                </li>
              ))}
            </ul>
          ) : null,
        },
        { label: "Degree you get", value: p.degree_awarded },
        { label: "Length", value: p.duration_months && `${p.duration_months} months` },
        { label: "Credits", value: p.ects_credits && `${p.ects_credits} ECTS` },
      ],
    },
    {
      title: "Who can apply",
      source: "eligibility",
      facts: [
        { label: "Degree needed", value: e.min_degree_level },
        { label: "Accepted subjects", value: joined(e.allowed_disciplines) },
        { label: "Related subjects", value: joined(e.adjacent_disciplines) },
        { label: "Final-year students", value: yesNo(e.final_year_students_allowed) },
        { label: "Work experience", value: e.work_experience_requirement },
        { label: "Nationality rules", value: e.nationality_considerations },
      ],
    },
    {
      title: "English",
      source: "documents",
      facts: [
        { label: "Accepted tests", value: joined(lang?.accepted_tests) },
        { label: "Minimum IELTS", value: lang?.minimum_scores?.ielts ?? null },
        { label: "Minimum TOEFL", value: lang?.minimum_scores?.toefl ?? null },
        { label: "Letter proving your degree was in English", value: lang?.moi_waiver_accepted == null ? null : lang.moi_waiver_accepted ? "Accepted instead of a test" : "Not accepted" },
        { label: "Who can skip the test", value: joined(lang?.waiver_conditions, "; ") },
      ],
    },
    {
      title: "Fees and extra funding",
      source: "funding_detail",
      facts: [
        { label: "Application fee", value: fee == null ? null : fee === 0 ? "Free" : euros(fee) },
        { label: "Tuition covered for scholars", value: yesNo(p.funding.tuition_waiver) },
        { label: "Other scholarships", value: p.funding.consortium_scholarships },
      ],
    },
    {
      title: "Other ways in",
      source: "pathways",
      facts: [
        { label: "Without a directly related degree", value: alt.non_direct_degree_admission },
        { label: "How easy a language waiver is", value: alt.language_waiver_feasibility },
        { label: "Self-funded tuition", value: alt.self_funded_fee_tier_eur && `${euros(alt.self_funded_fee_tier_eur)} a year` },
      ],
    },
  ];
}

function Section({ title, sample, children }: { title: string; sample?: boolean; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 flex flex-wrap items-center gap-3 text-xl font-bold">
        {title} {sample && <ProvenanceBadge source="sample" />}
      </h2>
      {children}
    </section>
  );
}

export default async function ProgramPage({ params }: { params: Promise<{ id: string }> }) {
  const p = getProgram((await params).id);
  if (!p) notFound();
  const isSample = (s: EnrichableSection) => p.data_quality.sections[s] === "sample";
  const hasSample = Object.values(p.data_quality.sections).includes("sample");
  const docs = documentsFor(p);
  const genericDocs = docs.some((d) => !d.fromProgramData);

  const sections = factSections(p).map((s) => ({ ...s, known: s.facts.filter((f) => f.value !== null && f.value !== "") }));
  const filled = sections.filter((s) => s.known.length);
  const missing = [...sections.filter((s) => !s.known.length).map((s) => s.title), ...(p.mobility_tracks ? [] : ["Countries you study in"])];

  return (
    <div className="space-y-8">
      <div className="space-y-5">
        <Link href="/" className="inline-flex h-10 items-center gap-1.5 font-semibold text-primary hover:underline">
          <ArrowLeft className="size-4" /> All programmes
        </Link>
        <div className="space-y-2">
          <h1 className="max-w-4xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{p.name}</h1>
          <p className="flex flex-wrap gap-x-4 text-lg text-muted-foreground">
            <span className="font-semibold text-foreground">{p.acronym}</span>
            <span>{p.discipline_cluster}</span>
            <span>{PROGRAM_TYPE_LABEL[p.program_type]}</span>
            {p.new_for_2027 && <span>New for 2027</span>}
          </p>
        </div>
        <ProgramSummary id={p.id} />
      </div>

      {hasSample && (
        <SampleNotice>
          Parts marked “Sample data” are made-up examples that show how this page will look. Don&apos;t rely on them. The name, subject, funding status, deadline and
          website are real.
        </SampleNotice>
      )}

      {p.mobility_tracks && (
        <Section title="Where you study" sample={isSample("mobility")}>
          <ol className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-stretch">
            {p.mobility_tracks.map((m, i) => (
              <li key={m.period} className="flex items-center gap-2">
                {i > 0 && <ArrowRight className="hidden size-5 text-muted-foreground sm:block" aria-hidden />}
                <div className="flex-1 rounded-lg bg-muted px-4 py-3">
                  <div className="text-sm text-muted-foreground">{m.period}</div>
                  <div className="font-semibold">{m.countries.map(countryName).join(" or ")}</div>
                  {m.note && <div className="text-sm text-muted-foreground">{m.note}</div>}
                </div>
              </li>
            ))}
          </ol>
        </Section>
      )}

      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-2">
        {filled.map((s) => (
          <Section key={s.title} title={s.title} sample={isSample(s.source)}>
            <dl className="divide-y border-t">
              {s.known.map((f) => (
                <div key={f.label} className="grid gap-x-4 py-2.5 sm:grid-cols-[11rem_1fr]">
                  <dt className="text-muted-foreground">{f.label}</dt>
                  <dd className="min-w-0">{f.value}</dd>
                </div>
              ))}
            </dl>
          </Section>
        ))}

        <Section title={genericDocs ? "Documents you'll usually need" : "Documents you need"} sample={!genericDocs && isSample("documents")}>
          <ul className="divide-y border-t">
            {docs.map((d) => (
              <li key={d.key} className="py-2.5">
                {d.label}
                {d.note && <div className="text-sm text-muted-foreground">{d.note}</div>}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-muted-foreground">
            {genericDocs && "This is the usual list for Erasmus Mundus. This programme may ask for something different. "}
            Save the programme to tick these off in{" "}
            <Link href="/tracker" className="font-semibold text-primary underline">
              My list
            </Link>
            .
          </p>
        </Section>

        {missing.length > 0 && (
          <Section title="Check on the official site">
            <p>We don&apos;t have these details for {p.acronym} yet:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {missing.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
            {p.website_url && (
              <a href={p.website_url} target="_blank" rel="noreferrer" className="mt-3 inline-block font-semibold text-primary underline underline-offset-4">
                Open the {p.acronym} website
              </a>
            )}
          </Section>
        )}
      </div>

      <details className="border-t pt-4 text-muted-foreground">
        <summary className="font-semibold text-foreground">Where this information comes from</summary>
        <div className="mt-3 max-w-prose space-y-2">
          <p>
            Name, subject, funding status and website come from the Erasmus Mundus catalogue, imported on {formatDate(p.data_quality.last_imported)}.
            {p.deadlines.check && ` The deadline was checked by hand on ${formatDate(p.deadlines.check.checked_on)}.`}
          </p>
          {p.competition && (
            <p>
              Intake numbers:{" "}
              <a href={p.competition.source_url} target="_blank" rel="noreferrer" className="text-primary underline">
                {p.competition.note}
              </a>
            </p>
          )}
          {p.data_quality.notes.map((n) => (
            <p key={n}>{n}</p>
          ))}
        </div>
      </details>
    </div>
  );
}

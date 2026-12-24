"use client";
import Link from "next/link";
import { Fragment, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProvenanceBadge } from "@/components/program-badges";
import { DeadlineLine, FundingLine } from "@/components/program-row";
import { SampleNotice } from "@/components/sample-notice";
import { useCompare } from "@/hooks/use-compare";
import { useToday } from "@/hooks/use-today";
import { MAX_COMPARE } from "@/hooks/use-local-store";
import { countryName } from "@/lib/countries";
import { DEMO_IDS, PROGRAM_BY_ID } from "@/lib/data";
import { deadlineInfo, formatDate } from "@/lib/program-info";
import { PROGRAM_TYPE_LABEL, type EnrichableSection, type Program } from "@/lib/types";
import { cn } from "@/lib/utils";

type Cell = (p: Program) => React.ReactNode;
interface MatrixRow {
  label: string;
  section: EnrichableSection | null; // null = catalogue field
  cell: Cell;
}

const show = (v: string | number | boolean | null | undefined, suffix = "") => (v == null || v === "" ? null : typeof v === "boolean" ? (v ? "Yes" : "No") : `${v}${suffix}`);

const list = (xs: string[] | null | undefined) =>
  xs == null ? null : xs.length ? <ul className="list-disc space-y-0.5 pl-4">{xs.map((x) => <li key={x}>{x}</li>)}</ul> : <span>None</span>;

const GROUPS: { title: string; rows: MatrixRow[] }[] = [
  {
    title: "Overview",
    rows: [
      { label: "Type", section: null, cell: (p) => PROGRAM_TYPE_LABEL[p.program_type] },
      { label: "Subject", section: null, cell: (p) => p.discipline_cluster },
      { label: "Degree awarded", section: "institutions", cell: (p) => show(p.degree_awarded) },
      { label: "Length", section: "institutions", cell: (p) => show(p.duration_months, " months") },
      { label: "Credits (ECTS)", section: "institutions", cell: (p) => show(p.ects_credits) },
      { label: "Coordinator", section: "institutions", cell: (p) => (p.coordinating_institution ? `${p.coordinating_institution.name} (${countryName(p.coordinating_institution.country)})` : null) },
    ],
  },
  {
    title: "Money and deadlines",
    rows: [
      { label: "Scholarship", section: null, cell: (p) => <FundingLine p={p} /> },
      { label: "Tuition waiver (scholars)", section: "funding_detail", cell: (p) => show(p.funding.tuition_waiver) },
      { label: "Other scholarships", section: "funding_detail", cell: (p) => show(p.funding.consortium_scholarships) },
      { label: "Self-funded tuition", section: "pathways", cell: (p) => show(p.alternative_pathways.self_funded_fee_tier_eur ? `€${p.alternative_pathways.self_funded_fee_tier_eur.toLocaleString("en")} a year` : null) },
      { label: "Application fee", section: "funding_detail", cell: (p) => show(p.funding.application_fee_eur == null ? null : p.funding.application_fee_eur === 0 ? "Free" : `€${p.funding.application_fee_eur}`) },
      { label: "Deadline", section: null, cell: (p) => <Deadline p={p} /> },
    ],
  },
  {
    title: "Where you study",
    rows: [
      {
        label: "Route",
        section: "mobility",
        cell: (p) =>
          p.mobility_tracks ? (
            <ol className="space-y-1">
              {p.mobility_tracks.map((m) => (
                <li key={m.period}>
                  <span className="font-medium">{m.period}:</span> {m.countries.map(countryName).join(" / ")}
                  {m.note && <span className="text-muted-foreground"> ({m.note})</span>}
                </li>
              ))}
            </ol>
          ) : (
            null
          ),
      },
    ],
  },
  {
    title: "English",
    rows: [
      { label: "Accepted tests", section: "documents", cell: (p) => list(p.document_checklist.language_proficiency?.accepted_tests) },
      { label: "IELTS minimum", section: "documents", cell: (p) => show(p.document_checklist.language_proficiency?.minimum_scores?.ielts) },
      { label: "TOEFL iBT minimum", section: "documents", cell: (p) => show(p.document_checklist.language_proficiency?.minimum_scores?.toefl) },
      { label: "Letter instead of a test", section: "documents", cell: (p) => show(p.document_checklist.language_proficiency?.moi_waiver_accepted) },
      { label: "Who can skip the test", section: "documents", cell: (p) => list(p.document_checklist.language_proficiency?.waiver_conditions) },
      { label: "How easy a waiver is", section: "pathways", cell: (p) => show(p.alternative_pathways.language_waiver_feasibility) },
    ],
  },
  {
    title: "Motivation letter",
    rows: [
      { label: "Length", section: "documents", cell: (p) => show(p.document_checklist.motivation_letter?.max_words_or_pages) },
      { label: "Questions to answer", section: "documents", cell: (p) => list(p.document_checklist.motivation_letter?.specific_prompts) },
    ],
  },
  {
    title: "Documents",
    rows: [
      { label: "Reference letters", section: "documents", cell: (p) => show(p.document_checklist.recommendation_letters?.count) },
      { label: "How they are sent", section: "documents", cell: (p) => show(p.document_checklist.recommendation_letters?.method) },
      { label: "Who can write them", section: "documents", cell: (p) => show(p.document_checklist.recommendation_letters?.type) },
      { label: "Certified translation needed", section: "documents", cell: (p) => show(p.document_checklist.academic_transcripts?.certified_translation) },
      { label: "Provisional degree accepted", section: "documents", cell: (p) => show(p.document_checklist.degree_certificate?.conditional_provisional_allowed) },
      { label: "CV format", section: "documents", cell: (p) => show(p.document_checklist.cv_format) },
      { label: "Additional documents", section: "documents", cell: (p) => list(p.document_checklist.additional_documents) },
    ],
  },
  {
    title: "Who can apply",
    rows: [
      { label: "Minimum degree", section: "eligibility", cell: (p) => show(p.eligibility_criteria.min_degree_level) },
      { label: "Accepted subjects", section: "eligibility", cell: (p) => list(p.eligibility_criteria.allowed_disciplines) },
      { label: "Related subjects", section: "eligibility", cell: (p) => list(p.eligibility_criteria.adjacent_disciplines) },
      { label: "Final-year students", section: "eligibility", cell: (p) => show(p.eligibility_criteria.final_year_students_allowed) },
      { label: "Work experience", section: "eligibility", cell: (p) => show(p.eligibility_criteria.work_experience_requirement) },
      { label: "Open to past scholars", section: "eligibility", cell: (p) => show(p.eligibility_criteria.prior_erasmus_scholarship_allowed) },
      { label: "Without a related degree", section: "pathways", cell: (p) => show(p.alternative_pathways.non_direct_degree_admission) },
    ],
  },
];

export function CompareMatrix() {
  const params = useSearchParams();
  const { ids, setIds, toggle } = useCompare();
  const [showAll, setShowAll] = useState(false);

  // A shared link (?ids=a,b) replaces the local pin list once.
  const fromUrl = params.get("ids");
  useEffect(() => {
    if (!fromUrl) return;
    const wanted = fromUrl.split(",").filter((id) => PROGRAM_BY_ID.has(id)).slice(0, MAX_COMPARE);
    if (wanted.length) setIds(wanted);
  }, [fromUrl, setIds]);

  const programs = ids.map((id) => PROGRAM_BY_ID.get(id)).filter((p): p is Program => !!p);
  const anySample = programs.some((p) => Object.values(p.data_quality.sections).includes("sample"));

  if (programs.length < 2) {
    return (
      <div className="max-w-xl space-y-5">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Compare programmes</h1>
        <p className="text-lg">
          {programs.length === 1 ? `You picked ${programs[0].acronym}. Add at least one more to see them side by side.` : "Press Compare on 2 to 5 programmes to see them side by side."}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/">Find programmes</Link>
          </Button>
          <Button variant="outline" onClick={() => setIds(["deai", "eit-digital-ds", "jemaro", "cde"].filter((id) => DEMO_IDS.includes(id)))}>
            Show an example
          </Button>
        </div>
      </div>
    );
  }

  const groups = GROUPS.map((g) => ({ title: g.title, rows: g.rows.map((r) => ({ ...r, values: programs.map((p) => r.cell(p)) })) }));
  const isKnown = (r: { values: React.ReactNode[] }) => r.values.some((v) => v !== null);
  const hidden = groups.flatMap((g) => g.rows).filter((r) => !isKnown(r)).length;
  const visible = groups.map((g) => ({ ...g, rows: showAll ? g.rows : g.rows.filter(isKnown) })).filter((g) => g.rows.length);

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Compare programmes</h1>
      {anySample && (
        <SampleNotice>
          Values marked “Sample data” are made-up examples, not real requirements. Check each programme&apos;s official site before you decide.
        </SampleNotice>
      )}
      {/* Focusable so keyboard users can scroll it sideways. */}
      <div className="-mx-4 overflow-x-auto px-4" tabIndex={0} role="region" aria-label="Comparison table">
        <table className="w-full table-fixed border-collapse" style={{ minWidth: `${7.5 + programs.length * 12}rem` }}>
          <colgroup>
            <col className="w-30 sm:w-48" />
            {programs.map((p) => (
              <col key={p.id} />
            ))}
          </colgroup>
          <thead>
            <tr className="border-b-2 border-foreground">
              <th className={STICKY}>
                <span className="sr-only">Detail</span>
              </th>
              {programs.map((p) => (
                <th key={p.id} scope="col" className="p-3 text-left align-top font-normal">
                  <Link href={`/programs/${p.id}`} className="text-lg font-bold underline-offset-4 hover:underline">
                    {p.acronym}
                  </Link>
                  <div className="text-sm text-muted-foreground">{p.name}</div>
                  <div className="-ml-3 mt-1">
                    <Button variant="ghost" size="sm" onClick={() => toggle(p.id)} aria-label={`Remove ${p.acronym}`}>
                      <X /> Remove
                    </Button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((g) => (
              <Fragment key={g.title}>
                <tr>
                  <th scope="rowgroup" className="sticky left-0 bg-background pb-2 pt-7 text-left text-xl font-bold" colSpan={2}>
                    {g.title}
                  </th>
                </tr>
                {g.rows.map((r) => (
                  <tr key={r.label} className="border-t">
                    <th scope="row" className={cn(STICKY, "py-3 pr-3 font-normal text-muted-foreground")}>
                      {r.label}
                    </th>
                    {programs.map((p, i) => (
                      <td key={p.id} className="space-y-1.5 p-3 align-top">
                        {r.values[i] === null ? <span className="text-muted-foreground">Not known</span> : <div>{r.values[i]}</div>}
                        {r.values[i] !== null && r.section && p.data_quality.sections[r.section] === "sample" && <ProvenanceBadge source="sample" />}
                      </td>
                    ))}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      {(hidden > 0 || showAll) && (
        <p className="text-muted-foreground">
          {showAll ? "Showing every row." : `${hidden} rows are hidden because we don't have that detail for any of these programmes.`}{" "}
          <button className="font-semibold text-primary underline" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Hide empty rows" : "Show them"}
          </button>
        </p>
      )}
    </div>
  );
}

const STICKY = "sticky left-0 z-10 bg-background text-left align-top";

function Deadline({ p }: { p: Program }) {
  const info = deadlineInfo(p, useToday());
  return (
    <div>
      {info.date && <div className="font-semibold">{formatDate(info.date)}</div>}
      <DeadlineLine info={info} />
    </div>
  );
}

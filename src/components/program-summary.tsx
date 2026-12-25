"use client";
import { ExternalLink } from "lucide-react";
import { CompareButton, SaveButton } from "@/components/program-actions";
import { ChancesMeter, DateLeaf, DeadlineLine, FundingLine } from "@/components/program-row";
import { Button } from "@/components/ui/button";
import { useToday } from "@/hooks/use-today";
import Link from "next/link";
import { useChances } from "@/hooks/use-chances";
import { nextSteps } from "@/lib/next-steps";
import { getProgram } from "@/lib/data";
import { deadlineInfo, formatDate, fundingInfo } from "@/lib/program-info";

/** The three things an applicant asks first: until when, who pays, and is it worth trying. */
export function ProgramSummary({ id }: { id: string }) {
  const today = useToday();
  const p = getProgram(id)!;
  const info = deadlineInfo(p, today);
  const { chancesFor, profile } = useChances(today);
  const chances = chancesFor(p);
  const check = p.deadlines.check;

  // For these the stored text is our own note about the visit, not something the site says.
  const siteSilent = check?.status === "UNREACHABLE" || check?.status === "NOT_FOUND";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {p.website_url && (
          <Button asChild>
            <a href={p.website_url} target="_blank" rel="noreferrer">
              Official website <ExternalLink />
            </a>
          </Button>
        )}
        <SaveButton id={id} size="default" />
        <CompareButton id={id} size="default" />
      </div>

      <div className="grid divide-y border-y md:grid-cols-3 md:divide-x md:divide-y-0">
        <section className="space-y-2 py-5 md:pr-6">
          <h2 className="text-lg font-bold">When to apply</h2>
          <div className="flex items-start gap-3">
            <DateLeaf info={info} />
            <div className="min-w-0">
              {info.date && <div className="font-semibold">{formatDate(info.date)}</div>}
              <DeadlineLine info={info} />
            </div>
          </div>
          {check?.quote && !siteSilent && <blockquote className="border-l-4 border-sign pl-3 text-muted-foreground [overflow-wrap:anywhere]">{check.quote}</blockquote>}
          {check && (
            <p className="text-sm text-muted-foreground">
              Checked {formatDate(check.checked_on)}. {siteSilent && check.quote && <>{check.quote}. </>}
              {check.source_url && (
                <a href={check.source_url} target="_blank" rel="noreferrer" className="text-primary underline">
                  See the source
                </a>
              )}
              {check.catalogue_deadline && <> The catalogue gave a different date, {formatDate(check.catalogue_deadline)}.</>}
            </p>
          )}
        </section>
        <section className="space-y-2 py-5 md:px-6">
          <h2 className="text-lg font-bold">Who pays</h2>
          <FundingLine p={p} />
          <p className="text-muted-foreground">{fundingInfo(p).detail}</p>
        </section>
        <section className="space-y-2 py-5 md:pl-6">
          <h2 className="text-lg font-bold">My chances</h2>
          <ChancesMeter c={chances} heading={false} className="text-base" />
          <ul className="space-y-1 text-muted-foreground">
            {chances.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          {chances.index !== null && <p className="text-sm text-muted-foreground">A score for ordering your shortlist, not a probability.</p>}
        </section>
      </div>

      <section className="space-y-2">
        <h2 className="text-lg font-bold">Your next steps</h2>
        {profile ? (
          <ol className="list-decimal space-y-1 pl-5">
            {nextSteps(p, info, profile).map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        ) : (
          <p className="text-muted-foreground">
            Answer{" "}
            <Link href="/eligibility" className="font-semibold text-primary underline">
              Can I apply?
            </Link>{" "}
            to see a to-do list for you. Your answers stay in this browser.
          </p>
        )}
      </section>
    </div>
  );
}

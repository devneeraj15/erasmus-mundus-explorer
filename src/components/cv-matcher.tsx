"use client";
import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";
import { FileText, Loader2, ShieldCheck, Upload, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label, Textarea } from "@/components/ui/input";
import { CompareButton, SaveButton } from "@/components/program-actions";
import { DeadlineLine, FundingLine } from "@/components/program-row";
import { useToday } from "@/hooks/use-today";
import { PROGRAMS } from "@/lib/data";
import { deadlineInfo, formatDate, fundingInfo } from "@/lib/program-info";
import { ACCEPT, CvReadError, extractCvText } from "@/lib/cv-extract";
import { matchCv } from "@/lib/cv-match";
import { EMPTY_FIT, FIT_STORE_KEY, type FitStore } from "@/lib/chances";
import { todayIso } from "@/lib/deadlines";
import { useLocalStore } from "@/hooks/use-local-store";
import type { Program } from "@/lib/types";
import { cn } from "@/lib/utils";

const MIN_WORDS = 15;

export function CvMatcher() {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [emjmOnly, setEmjmOnly] = useState(true);
  const [fundedOnly, setFundedOnly] = useState(false);
  const [dragging, setDragging] = useState(false);
  const today = useToday();
  const inputRef = useRef<HTMLInputElement>(null);

  const onFile = useCallback(async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setReading(true);
    setFileName(file.name);
    try {
      const t = await extractCvText(file);
      setText(t);
      setSubmitted(t);
    } catch (e) {
      setError(e instanceof CvReadError ? e.message : "Couldn't read that file. Try another format, or paste the text below.");
      setFileName(null);
    } finally {
      setReading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }, []);

  const filter = useCallback(
    (p: Program) =>
      (!emjmOnly || p.program_type === "EMJM") &&
      (!fundedOnly || fundingInfo(p).tone === "good"),
    [emjmOnly, fundedOnly],
  );

  const result = useMemo(() => (submitted ? matchCv(submitted, PROGRAMS, { filter, limit: 5 }) : null), [submitted, filter]);
  const tooShort = result && result.profile.wordCount < MIN_WORDS;
  const [fit, setFit] = useLocalStore<FitStore>(FIT_STORE_KEY, EMPTY_FIT);

  /** Saves one number per programme (0-100). The CV text itself is never stored. */
  const saveFit = () => {
    if (!submitted) return;
    const all = matchCv(submitted, PROGRAMS, { limit: PROGRAMS.length });
    setFit({ saved_on: todayIso(), scores: Object.fromEntries(all.matches.map((m) => [m.program.id, m.score])) });
  };

  const clear = () => {
    setText("");
    setSubmitted(null);
    setFileName(null);
    setError(null);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Match my CV</h1>
        <p className="max-w-prose text-lg text-muted-foreground">Add your CV and get the 5 programmes that fit your subjects and skills best.</p>
        <p className="flex max-w-prose items-start gap-2">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-good" />
          <span>
            <strong>Your CV never leaves this browser.</strong> It is read on your own device, never uploaded and never saved.
          </span>
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[24rem_minmax(0,1fr)] lg:gap-12">
        <Card className="h-fit lg:sticky lg:top-20">
          <CardHeader>
            <CardTitle>Your CV</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void onFile(e.dataTransfer.files[0]);
              }}
              className={cn(
                "flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-input p-6 text-muted-foreground transition-colors hover:border-primary hover:text-foreground",
                dragging && "border-primary bg-accent text-foreground",
              )}
            >
              {reading ? <Loader2 className="size-6 animate-spin" /> : <Upload className="size-6" />}
              <span className="font-medium text-foreground">{reading ? "Reading your CV…" : "Choose a file or drop it here"}</span>
              <span className="text-sm">PDF, Word or text, up to 10 MB</span>
            </button>
            <input ref={inputRef} type="file" accept={ACCEPT} className="sr-only" aria-label="Upload CV" onChange={(e) => void onFile(e.target.files?.[0])} />

            {fileName && !error && (
              <div className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <FileText className="size-4 shrink-0" />
                  <span className="truncate">{fileName}</span>
                </span>
                <button onClick={clear} aria-label="Remove CV" className="text-muted-foreground hover:text-foreground">
                  <X className="size-4" />
                </button>
              </div>
            )}
            {error && <p className="font-semibold text-bad">{error}</p>}

            <div className="grid gap-2">
              <Label htmlFor="cv-text">Or paste the text</Label>
              <Textarea
                id="cv-text"
                rows={8}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Education, projects, skills, work experience…"
              />
            </div>

            <div className="space-y-2.5">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={emjmOnly} onChange={(e) => setEmjmOnly(e.target.checked)} />
                Joint masters only
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={fundedOnly} onChange={(e) => setFundedOnly(e.target.checked)} />
                Only with a scholarship
              </label>
            </div>

            <div className="flex gap-2">
              <Button className="flex-1" disabled={!text.trim() || reading} onClick={() => setSubmitted(text)}>
                Find my top 5
              </Button>
              {(text || submitted) && (
                <Button variant="outline" onClick={clear}>
                  Clear
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {!result && <EmptyState />}

          {result && tooShort && (
            <Card>
              <CardContent className="p-5 text-sm text-muted-foreground">
                There isn&apos;t enough text to match yet. Add your degree, main subjects, projects and skills, then try again.
              </CardContent>
            </Card>
          )}

          {result && !tooShort && (
            <>
              {result.profile.concepts.length > 0 && (
                <div className="space-y-2">
                  <h2 className="text-xl font-bold">What we found in your CV</h2>
                  <div className="flex flex-wrap gap-1.5">
                    {result.profile.concepts.slice(0, 8).map((c) => (
                      <Badge key={c.label} variant="secondary">
                        {c.label}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {result.matches.length === 0 ? (
                <Card>
                  <CardContent className="p-5 text-sm text-muted-foreground">
                    No programme titles overlap with your CV. Try adding your degree subject and key skills, or turn off the filters.
                  </CardContent>
                </Card>
              ) : (
                <ol className="divide-y border-y">
                  {result.matches.map((m, i) => (
                    <Match key={m.program.id} rank={i + 1} m={m} today={today} />
                  ))}
                </ol>
              )}

              <div className="flex flex-col items-start gap-3 rounded-lg bg-muted p-4 sm:flex-row sm:items-center">
                <Button onClick={saveFit}>
                  Use for My chances
                </Button>
                <span className="text-muted-foreground">
                  {fit.saved_on ? (
                    <>
                      Saved on {formatDate(fit.saved_on)}.{" "}
                      <Link href="/?sort=chances" className="font-semibold text-primary underline">
                        See my best chances
                      </Link>{" "}
                      or{" "}
                      <button className="font-semibold text-primary underline" onClick={() => setFit(EMPTY_FIT)}>
                        forget these scores
                      </button>
                    </>
                  ) : (
                    "Makes the “My chances” score personal on every programme. Only the scores are kept in this browser, not your CV."
                  )}
                </span>
              </div>

              <p className="max-w-prose text-muted-foreground">
                We compare the subjects and skills in your CV with each programme&apos;s title and field from the official catalogue, giving
                more weight to specific topics than to common words. It&apos;s a starting point for your shortlist, not a prediction of admission. Check
                each programme&apos;s{" "}
                <Link href="/eligibility" className="underline">
                  eligibility
                </Link>{" "}
                and official website before applying.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Match({ rank, m, today }: { rank: number; m: ReturnType<typeof matchCv>["matches"][number]; today: string }) {
  const p = m.program;
  return (
    <li className="flex gap-4 py-5">
      <div className="w-16 shrink-0 text-center">
        <div className="text-2xl font-bold">{m.score}%</div>
        <div className="text-sm text-muted-foreground">fit</div>
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <h3 className="text-lg font-bold leading-snug">
          {rank}.{" "}
          <Link href={`/programs/${p.id}`} className="underline-offset-4 hover:underline">
            {p.name}
          </Link>
        </h3>
        <div className="flex flex-col gap-1 text-[0.9375rem]">
          <FundingLine p={p} />
          <DeadlineLine info={deadlineInfo(p, today)} />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-muted-foreground">Matches your CV on</span>
          {m.matchedTerms.slice(0, 6).map((t) => (
            <Badge key={t} variant="secondary">
              {t}
            </Badge>
          ))}
          {m.fieldFit >= 0.5 && <Badge variant="secondary">{p.discipline_cluster}</Badge>}
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1">
          <SaveButton id={p.id} />
          <CompareButton id={p.id} />
        </div>
      </div>
    </li>
  );
}

function EmptyState() {
  return (
    <div className="space-y-3 lg:pt-5">
      <h2 className="text-xl font-bold">For a better match</h2>
      <ul className="max-w-prose list-disc space-y-2 pl-5">
        <li>Include your degree subject, final project and technical skills. They count the most.</li>
        <li>If your PDF is a scan, paste the text instead. Scans have no text we can read.</li>
      </ul>
    </div>
  );
}

"use client";
import Link from "next/link";
import { Download, Scale } from "lucide-react";
import { SaveButton } from "@/components/program-actions";
import { ProvenanceBadge } from "@/components/program-badges";
import { DateLeaf, DeadlineLine } from "@/components/program-row";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { MAX_COMPARE, useLocalStore } from "@/hooks/use-local-store";
import { useToday } from "@/hooks/use-today";
import { useTracker } from "@/hooks/use-tracker";
import { useChances } from "@/hooks/use-chances";
import { PROGRAM_BY_ID } from "@/lib/data";
import { documentsFor, sopPrompts, type DocStatus, type SopContext } from "@/lib/documents";
import { sortItems } from "@/lib/explore";
import { deadlineInfo } from "@/lib/program-info";
import type { Program } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<DocStatus, string> = { todo: "To do", in_progress: "In progress", ready: "Ready", submitted: "Submitted" };
const EMPTY_CTX: SopContext = { major: "", experience: "", goal: "" };

export function Tracker() {
  const { state, setDoc, setNote } = useTracker();
  const today = useToday();
  const { chancesFor } = useChances(today);
  const [ctx, setCtx] = useLocalStore<SopContext>("em:sop:v1", EMPTY_CTX);
  const targets = sortItems(
    state.targets
      .map((id) => PROGRAM_BY_ID.get(id))
      .filter((p): p is Program => !!p)
      .map((p) => ({ p, deadline: deadlineInfo(p, today), chances: chancesFor(p) })),
    "deadline",
  ).map(({ p, deadline }) => ({ p, info: deadline }));

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ tracker: state, sop: ctx }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "application-tracker.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  if (!targets.length)
    return (
      <div className="max-w-xl space-y-5">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">My list</h1>
        <p className="text-lg">Press Save on any programme to keep it here, with its deadline and a checklist of documents to prepare.</p>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/">Find programmes</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/cv-match">Match my CV</Link>
          </Button>
        </div>
      </div>
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">My list</h1>
          <p className="text-muted-foreground">Closing soonest first. Saved in this browser only, so it won&apos;t appear on your other devices.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {targets.length > 1 && (
            <Button asChild>
              <Link href={`/compare?ids=${targets.slice(0, MAX_COMPARE).map((t) => t.p.id).join(",")}`}>
                <Scale /> Compare {targets.length > MAX_COMPARE ? `first ${MAX_COMPARE}` : "these"}
              </Link>
            </Button>
          )}
          <Button variant="outline" onClick={exportJson}>
            <Download /> Download a copy
          </Button>
        </div>
      </div>

      <ul className="divide-y border-y">
        {targets.map(({ p, info }) => {
          const docs = documentsFor(p);
          const st = state.status[p.id] ?? {};
          const readyCount = docs.filter((d) => st[d.key] === "ready" || st[d.key] === "submitted").length;
          const sample = p.data_quality.sections.documents === "sample";
          return (
            <li key={p.id} className="py-6">
              <div className="flex gap-4">
                <DateLeaf info={info} />
                <div className="min-w-0 flex-1 space-y-1">
                  <h2 className="text-xl font-bold leading-snug">
                    <Link href={`/programs/${p.id}`} className="underline-offset-4 hover:underline">
                      {p.name}
                    </Link>
                  </h2>
                  <p className="text-muted-foreground">{p.acronym}</p>
                  <DeadlineLine info={info} />
                </div>
                <SaveButton id={p.id} className="hidden sm:inline-flex" />
              </div>
              <details className="mt-4 sm:ml-20" open={targets.length === 1 || undefined}>
                <summary>
                  <span className="font-semibold">Documents and notes</span>
                  <span className="ml-3 text-muted-foreground">
                    {readyCount} of {docs.length} documents ready
                  </span>
                  <span className="mt-2 block h-2 max-w-md overflow-hidden rounded-full bg-secondary" aria-hidden>
                    <span className="block h-full rounded-full bg-primary transition-all" style={{ width: `${(readyCount / docs.length) * 100}%` }} />
                  </span>
                </summary>
                <div className="mt-5 grid gap-x-12 gap-y-6 lg:grid-cols-2">
                  <div>
                    <p className="mb-2 flex flex-wrap items-center gap-2 text-muted-foreground">
                      {docs.some((d) => !d.fromProgramData) ? "The usual Erasmus Mundus list. Check what this programme asks for." : "What this programme asks for."}
                      {sample && <ProvenanceBadge source="sample" />}
                    </p>
                    <ul className="divide-y border-y">
                      {docs.map((d) => (
                        <li key={d.key} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="min-w-0">
                            {d.label}
                            {d.note && <div className="text-sm text-muted-foreground">{d.note}</div>}
                          </div>
                          <NativeSelect
                            value={st[d.key] ?? "todo"}
                            onChange={(e) => setDoc(p.id, d.key, e.target.value as DocStatus)}
                            className={cn("w-36 shrink-0", (st[d.key] === "ready" || st[d.key] === "submitted") && "border-good font-semibold text-good")}
                            aria-label={`${d.label} status`}
                          >
                            {(Object.keys(STATUS_LABEL) as DocStatus[]).map((s) => (
                              <option key={s} value={s}>
                                {STATUS_LABEL[s]}
                              </option>
                            ))}
                          </NativeSelect>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-6">
                    <label className="grid gap-2">
                      <span className="font-semibold">Notes</span>
                      <Textarea value={state.notes[p.id] ?? ""} onChange={(e) => setNote(p.id, e.target.value)} placeholder="Referee names, questions to ask the programme" />
                    </label>
                    <div>
                      <h3 className="font-semibold">Ideas for your motivation letter</h3>
                      <ol className="mt-2 list-decimal space-y-2 pl-5">
                        {sopPrompts(p, ctx).map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </div>
                <SaveButton id={p.id} className="mt-5 sm:hidden" />
              </details>
            </li>
          );
        })}
      </ul>

      <details className="rounded-lg bg-muted p-4">
        <summary className="font-semibold">Make the motivation letter ideas about you</summary>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <label className="grid gap-2">
            <span className="font-semibold">What you studied</span>
            <Input value={ctx.major} onChange={(e) => setCtx({ ...ctx, major: e.target.value })} placeholder="Physics" />
          </label>
          <label className="grid gap-2">
            <span className="font-semibold">Your best experience</span>
            <Input value={ctx.experience} onChange={(e) => setCtx({ ...ctx, experience: e.target.value })} placeholder="Thesis on satellite images" />
          </label>
          <label className="grid gap-2">
            <span className="font-semibold">Your career goal</span>
            <Input value={ctx.goal} onChange={(e) => setCtx({ ...ctx, goal: e.target.value })} placeholder="Climate risk analyst" />
          </label>
        </div>
      </details>
    </div>
  );
}

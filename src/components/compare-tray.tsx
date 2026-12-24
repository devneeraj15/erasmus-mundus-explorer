"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCompare } from "@/hooks/use-compare";
import { PROGRAM_BY_ID } from "@/lib/data";

export function CompareTray() {
  const { ids, toggle, clear } = useCompare();
  const pathname = usePathname();
  if (!ids.length || pathname.startsWith("/compare")) return null;
  const ready = ids.length >= 2;
  return (
    <section aria-label="Programmes to compare" className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t bg-card lg:bottom-0">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
        <div className="hidden flex-1 flex-wrap gap-2 md:flex">
          {ids.map((id) => {
            const name = PROGRAM_BY_ID.get(id)?.acronym ?? id;
            return (
              <button key={id} onClick={() => toggle(id)} aria-label={`Remove ${name} from comparison`} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-secondary px-3 text-sm font-semibold hover:bg-border">
                {name} <X className="size-3.5" />
              </button>
            );
          })}
        </div>
        <span className="flex-1 text-sm md:flex-none">{ready ? `${ids.length} of 5 selected` : "Pick one more to compare"}</span>
        <Button variant="ghost" size="sm" onClick={clear}>
          Clear
        </Button>
        {ready && (
          <Button asChild size="sm">
            <Link href={`/compare?ids=${ids.join(",")}`}>Compare {ids.length}</Link>
          </Button>
        )}
      </div>
    </section>
  );
}

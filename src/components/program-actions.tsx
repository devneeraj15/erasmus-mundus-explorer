"use client";
import { Bookmark, Scale } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { useCompare } from "@/hooks/use-compare";
import { useTracker } from "@/hooks/use-tracker";
import { PROGRAM_BY_ID } from "@/lib/data";

type Props = { id: string; size?: ButtonProps["size"]; className?: string };
const nameOf = (id: string) => PROGRAM_BY_ID.get(id)?.acronym ?? id;

export function SaveButton({ id, size = "sm", className }: Props) {
  const { state, addTarget, removeTarget } = useTracker();
  const saved = state.targets.includes(id);
  const toggle = () => {
    if (!saved) return addTarget(id);
    const started = Object.values(state.status[id] ?? {}).some((s) => s !== "todo");
    if (started && !window.confirm(`Remove ${nameOf(id)} from your list? Your document progress for it will be lost.`)) return;
    removeTarget(id);
  };
  return (
    <Button variant={saved ? "saved" : "outline"} size={size} className={className} onClick={toggle} aria-pressed={saved} aria-label={`Save ${nameOf(id)} to my list`}>
      <Bookmark className={saved ? "fill-current" : ""} /> {saved ? "Saved" : "Save"}
    </Button>
  );
}

export function CompareButton({ id, size = "sm", className }: Props) {
  const { ids, toggle, full } = useCompare();
  const on = ids.includes(id);
  return (
    <Button
      variant={on ? "secondary" : "ghost"}
      size={size}
      className={className}
      onClick={() => toggle(id)}
      disabled={!on && full}
      aria-pressed={on}
      aria-label={`Compare ${nameOf(id)}`}
      title={!on && full ? "You can compare up to 5 programmes" : undefined}
    >
      <Scale /> {on ? "Comparing" : "Compare"}
    </Button>
  );
}

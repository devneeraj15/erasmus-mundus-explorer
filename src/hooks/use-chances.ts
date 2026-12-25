"use client";
import { useCallback } from "react";
import { useLocalStore } from "@/hooks/use-local-store";
import { computeChances, EMPTY_FIT, FIT_STORE_KEY, type Chances, type FitStore } from "@/lib/chances";
import type { Profile } from "@/lib/eligibility";
import type { Program } from "@/lib/types";

/** Key written by "Can I apply?". Absent until the person saves their answers. */
export const PROFILE_KEY = "em:profile:v1";

/** My chances for the viewer: uses their saved CV fit and "Can I apply?" answers, both kept in this browser only. */
export function useChances(today: string) {
  const [fit] = useLocalStore<FitStore>(FIT_STORE_KEY, EMPTY_FIT);
  const [profile] = useLocalStore<Profile | null>(PROFILE_KEY, null);
  const chancesFor = useCallback(
    (p: Program): Chances => computeChances(p, fit.saved_on ? (fit.scores[p.id] ?? 0) : null, today, profile),
    [fit, profile, today],
  );
  return { chancesFor, fit, profile };
}

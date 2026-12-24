"use client";
import { useSyncExternalStore } from "react";
import { todayIso } from "@/lib/deadlines";

const noop = () => () => {};
const buildDate = () => process.env.NEXT_PUBLIC_BUILD_DATE ?? todayIso();

/** The viewer's date. Pages are prerendered, so the first render uses the build date. */
export function useToday(): string {
  return useSyncExternalStore(noop, todayIso, buildDate);
}

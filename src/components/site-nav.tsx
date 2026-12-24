"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, CalendarDays, CircleCheck, FileUser, GraduationCap, Search } from "lucide-react";
import { useTracker } from "@/hooks/use-tracker";
import { cn } from "@/lib/utils";

const FIND = { href: "/", label: "Find programmes", short: "Find", icon: Search };
const DEADLINES = { href: "/deadlines", label: "Deadlines", short: "Deadlines", icon: CalendarDays };
const MATCH = { href: "/cv-match", label: "Match my CV", short: "Match CV", icon: FileUser };
const ELIGIBLE = { href: "/eligibility", label: "Can I apply?", short: "Can I apply?", icon: CircleCheck };
const LIST = { href: "/tracker", label: "My list", short: "My list", icon: Bookmark };
const TABS = [FIND, DEADLINES, MATCH, ELIGIBLE];

function useActive() {
  const path = usePathname().replace(/\/$/, "") || "/";
  return (href: string) =>
    href === "/" ? path === "/" || path.startsWith("/programs") : href === "/tracker" ? path === "/tracker" || path === "/compare" : path === href;
}

export function SiteHeader() {
  const active = useActive();
  const { state } = useTracker();
  const link = "flex h-11 items-center rounded-lg px-3 font-semibold hover:bg-accent";
  const on = "underline decoration-sign-deep decoration-4 underline-offset-8";
  return (
    <header className="border-b bg-background lg:sticky lg:top-0 lg:z-30">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2.5">
        <Link href="/" className="mr-auto flex h-11 items-center gap-2 whitespace-nowrap font-bold sm:gap-2.5 sm:text-lg lg:mr-4">
          <span className="flex size-9 items-center justify-center rounded-lg bg-sign text-sign-ink">
            <GraduationCap className="size-5" />
          </span>
          Mobility Explorer
        </Link>
        <nav aria-label="Main" className="hidden items-center lg:flex lg:mr-auto">
          {TABS.map((t) => (
            <Link key={t.href} href={t.href} aria-current={active(t.href) ? "page" : undefined} className={cn(link, active(t.href) && on)}>
              {t.label}
            </Link>
          ))}
        </nav>
        <Link href="/about" aria-current={active("/about") ? "page" : undefined} className={cn(link, "whitespace-nowrap px-1 text-sm sm:px-3 sm:text-base", active("/about") && on)}>
          What is Erasmus?
        </Link>
        <Link
          href={LIST.href}
          aria-current={active(LIST.href) ? "page" : undefined}
          className={cn("hidden h-11 items-center gap-2 rounded-lg border border-input px-4 font-semibold hover:bg-accent lg:flex", active(LIST.href) && "border-foreground")}
        >
          <Bookmark className="size-4" /> My list
          {state.targets.length > 0 && <Count n={state.targets.length} />}
        </Link>
      </div>
    </header>
  );
}

/** Thumb-reach navigation on phones. */
export function MobileTabs() {
  const active = useActive();
  const { state } = useTracker();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t bg-background pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="grid h-16 grid-cols-5">
        {[...TABS, LIST].map((t) => {
          const on = active(t.href);
          return (
            <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} className={cn("flex flex-col items-center justify-center gap-1 text-xs", on ? "font-bold" : "text-muted-foreground")}>
              <span className={cn("relative flex h-7 w-12 items-center justify-center rounded-full", on && "bg-sign text-sign-ink")}>
                <t.icon className="size-5" />
                {t === LIST && state.targets.length > 0 && (
                  <span className="absolute -right-1 -top-1">
                    <Count n={state.targets.length} />
                  </span>
                )}
              </span>
              {t.short}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function Count({ n }: { n: number }) {
  return <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-bold text-primary-foreground">{n}</span>;
}

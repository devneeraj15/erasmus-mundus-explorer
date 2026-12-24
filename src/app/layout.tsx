import type { Metadata } from "next";
import { IMPORTED_ON } from "@/lib/data";
import { CompareTray } from "@/components/compare-tray";
import { MobileTabs, SiteHeader } from "@/components/site-nav";
import { formatDate } from "@/lib/program-info";
import "./globals.css";

export const metadata: Metadata = {
  title: "Erasmus Mundus Explorer",
  description: "Explore, compare and check eligibility for Erasmus Mundus, MSCA, EIT and other European mobility programmes.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen overflow-x-clip antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-sign focus:px-4 focus:py-2 focus:text-sign-ink">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:pt-8">
          {children}
        </main>
        <footer className="border-t bg-muted pb-40 lg:pb-24">
          <p className="mx-auto max-w-6xl px-4 py-6 text-sm text-muted-foreground">
            This is not an official EU service. Programme data was imported on {formatDate(IMPORTED_ON)}. Always confirm requirements and deadlines on the
            programme&apos;s own website before you apply.
          </p>
        </footer>
        <CompareTray />
        <MobileTabs />
      </body>
    </html>
  );
}

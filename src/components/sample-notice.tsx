import { TriangleAlert } from "lucide-react";

export function SampleNotice({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-3 rounded-lg border-2 border-dashed border-warn p-4">
      <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warn" />
      <p>{children}</p>
    </div>
  );
}

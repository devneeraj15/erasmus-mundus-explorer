import { Badge } from "@/components/ui/badge";
import { PROGRAM_TYPE_LABEL, type ProgramType, type Provenance } from "@/lib/types";

export function TypeBadge({ type }: { type: ProgramType }) {
  return <Badge variant="secondary">{PROGRAM_TYPE_LABEL[type]}</Badge>;
}

export function ProvenanceBadge({ source }: { source: Provenance | "programme_rule" }) {
  switch (source) {
    case "sample":
      return <Badge variant="sample" title="Illustrative demo data. Not verified.">Sample data</Badge>;
    case "hand_checked":
      return <Badge variant="green">Hand-checked</Badge>;
    case "crawler":
      return <Badge variant="amber" title="Extracted automatically, awaiting review">Not reviewed yet</Badge>;
    case "catalogue":
      return <Badge variant="outline">Catalogue</Badge>;
    case "programme_rule":
      return <Badge variant="outline" title="General programme rule, not specific to this programme">General rule</Badge>;
    default:
      return <Badge variant="muted">Unverified</Badge>;
  }
}

import { cn } from "@/lib/utils";
import type { Enums } from "@/lib/supabase/database.types";

const STATUS_LABEL = { activo: "Activo", suspendido: "Suspendido" } as const;

export function StatusBadge({ status }: { status: Enums<"organization_status"> }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium",
        status === "activo"
          ? "bg-primary/10 text-primary"
          : "bg-destructive/10 text-destructive",
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

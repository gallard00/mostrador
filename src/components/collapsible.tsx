import type { ReactNode } from "react";

type CollapsibleProps = { title: string; open?: boolean; children: ReactNode };

/** Algo que se usa poco: se ve el título y se abre al tocarlo. */
export function Collapsible({ title, open, children }: CollapsibleProps) {
  return (
    <details open={open} className="rounded-lg border bg-card">
      <summary className="cursor-pointer rounded-lg p-4 font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
        {title}
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}

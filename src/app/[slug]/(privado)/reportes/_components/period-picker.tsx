import Link from "next/link";

import {
  PERIOD_KEYS,
  PERIOD_LABEL,
  type PeriodKey,
} from "@/app/[slug]/(privado)/reportes/period";

type PeriodPickerProps = { basePath: string; selected: PeriodKey };

export function PeriodPicker({ basePath, selected }: PeriodPickerProps) {
  return (
    <nav aria-label="Período" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {PERIOD_KEYS.map((key) => (
        <Link
          key={key}
          href={`${basePath}?periodo=${key}`}
          aria-current={key === selected ? "page" : undefined}
          className="flex h-12 items-center justify-center rounded-md border border-input bg-background px-3 font-medium transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=page]:border-primary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
        >
          {PERIOD_LABEL[key]}
        </Link>
      ))}
    </nav>
  );
}

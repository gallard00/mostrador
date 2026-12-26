import type { ComponentProps } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Un Input para pesos: abre el teclado numérico. Se lee con parseMoney(). */
export function MoneyInput({ className, ...props }: Omit<ComponentProps<"input">, "type">) {
  return (
    <div className="relative">
      <span
        className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-xl text-muted-foreground"
        aria-hidden
      >
        $
      </span>
      <Input
        inputMode="decimal"
        autoComplete="off"
        placeholder="0"
        className={cn("h-14 pl-10 text-2xl font-semibold tabular-nums", className)}
        {...props}
      />
    </div>
  );
}

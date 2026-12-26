"use client";

import { X } from "lucide-react";
import { useState } from "react";

import { SearchPicker } from "@/components/search-picker";
import { Button } from "@/components/ui/button";
import type { CustomerListItem } from "@/lib/customers/queries";

type CustomerPickerProps = {
  customers: readonly CustomerListItem[];
  label?: string;
  error?: string;
};

/** Elegir un cliente. El formulario recibe `customerId`. */
export function CustomerPicker({ customers, label = "Cliente", error }: CustomerPickerProps) {
  const [selected, setSelected] = useState<CustomerListItem | null>(null);

  if (!selected) {
    return (
      <SearchPicker
        name="customerSearch"
        label={label}
        error={error}
        items={customers}
        emptyMessage="No hay clientes con ese nombre."
        onSelect={setSelected}
      />
    );
  }

  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex h-12 items-center justify-between gap-2 rounded-md border border-input bg-background pr-1 pl-3">
        <span className="truncate">{selected.name}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Quitar a ${selected.name}`}
          onClick={() => setSelected(null)}
        >
          <X className="size-5" />
        </Button>
      </div>
      <input type="hidden" name="customerId" value={selected.id} />
    </div>
  );
}

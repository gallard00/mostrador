"use client";

import { X } from "lucide-react";
import { useState } from "react";

import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CustomerListItem } from "@/lib/customers/queries";
import { matchesSearch } from "@/lib/text";

const MAX_SUGGESTIONS = 5;

/** Elegir un cliente escribiendo parte del nombre. El formulario recibe `customerId`. */
export function CustomerPicker({ customers }: { customers: readonly CustomerListItem[] }) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<CustomerListItem | null>(null);

  if (selected) {
    return (
      <div className="grid gap-2">
        <p className="text-sm font-medium">Cliente</p>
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

  const suggestions = search.trim()
    ? customers.filter(({ name }) => matchesSearch(name, search)).slice(0, MAX_SUGGESTIONS)
    : [];

  return (
    <div>
      <FormField name="customerSearch" label="Cliente">
        {(field) => (
          <Input
            {...field}
            type="search"
            autoComplete="off"
            placeholder="Buscar por nombre"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              // Enter acá es buscar. Si no, cobraría la venta antes de elegir el cliente.
              if (event.key === "Enter") event.preventDefault();
            }}
          />
        )}
      </FormField>
      {suggestions.length > 0 && (
        <ul className="mt-2 divide-y overflow-hidden rounded-md border bg-card">
          {suggestions.map((customer) => (
            <li key={customer.id}>
              <button
                type="button"
                className="min-h-12 w-full px-3 text-left hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                onClick={() => {
                  setSelected(customer);
                  setSearch("");
                }}
              >
                {customer.name}
              </button>
            </li>
          ))}
        </ul>
      )}
      {search.trim() && suggestions.length === 0 && (
        <p className="mt-2 text-sm text-muted-foreground">No hay clientes con ese nombre.</p>
      )}
    </div>
  );
}

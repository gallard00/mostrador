"use client";

import { useState, type ReactNode } from "react";

import { FormField } from "@/components/form-field";
import { Input } from "@/components/ui/input";
import { matchesSearch } from "@/lib/text";

const MAX_SUGGESTIONS = 5;

type SearchPickerProps<Item> = {
  name: string;
  label: string;
  items: readonly Item[];
  emptyMessage: string;
  error?: string;
  autoFocus?: boolean;
  onSelect: (item: Item) => void;
  /** Lo que va a la derecha del nombre. */
  renderAside?: (item: Item) => ReactNode;
};

/** Elegir de una lista larga escribiendo parte del nombre. */
export function SearchPicker<Item extends { id: string; name: string }>({
  name,
  label,
  items,
  emptyMessage,
  error,
  autoFocus,
  onSelect,
  renderAside,
}: SearchPickerProps<Item>) {
  const [search, setSearch] = useState("");
  const suggestions = search.trim()
    ? items.filter((item) => matchesSearch(item.name, search)).slice(0, MAX_SUGGESTIONS)
    : [];

  return (
    <div>
      <FormField name={name} label={label} error={error}>
        {(field) => (
          <Input
            {...field}
            type="search"
            autoComplete="off"
            autoFocus={autoFocus}
            placeholder="Buscar por nombre"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              // Enter acá es buscar. Si no, cobraría la venta antes de elegir.
              if (event.key === "Enter") event.preventDefault();
            }}
          />
        )}
      </FormField>
      {suggestions.length > 0 && (
        <ul className="mt-2 divide-y overflow-hidden rounded-md border bg-card">
          {suggestions.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="flex min-h-12 w-full items-center justify-between gap-3 px-3 text-left hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                onClick={() => {
                  onSelect(item);
                  setSearch("");
                }}
              >
                <span className="min-w-0 truncate">{item.name}</span>
                {renderAside?.(item)}
              </button>
            </li>
          ))}
        </ul>
      )}
      {search.trim() && suggestions.length === 0 && (
        <p className="mt-2 text-sm text-muted-foreground">{emptyMessage}</p>
      )}
    </div>
  );
}

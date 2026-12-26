"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Input } from "@/components/ui/input";
import type { CustomerListItem } from "@/lib/customers/queries";
import { matchesSearch } from "@/lib/text";

/** Con más, la lista tarda en dibujarse en un celular y nadie la recorre entera. */
const MAX_VISIBLE = 100;

type CustomerListProps = { basePath: string; customers: readonly CustomerListItem[] };

export function CustomerList({ basePath, customers }: CustomerListProps) {
  const [search, setSearch] = useState("");
  const found = customers.filter(({ name, phone }) => matchesSearch(`${name} ${phone ?? ""}`, search));

  return (
    <>
      <Input
        type="search"
        aria-label="Buscar cliente"
        placeholder="Buscar por nombre o teléfono"
        autoComplete="off"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {found.length === 0 ? (
        <p className="mt-6 text-muted-foreground">No hay clientes que coincidan.</p>
      ) : (
        <ul className="mt-4 divide-y overflow-hidden rounded-lg border bg-card">
          {found.slice(0, MAX_VISIBLE).map(({ id, name, phone }) => (
            <li key={id}>
              <Link
                href={`${basePath}/${id}`}
                className="flex min-h-14 items-center gap-3 px-4 py-2.5 transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{name}</p>
                  {phone && <p className="truncate text-sm text-muted-foreground">{phone}</p>}
                </div>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {found.length > MAX_VISIBLE && (
        <p className="mt-3 text-sm text-muted-foreground">
          Mostramos {MAX_VISIBLE} de {found.length}. Buscá por nombre para ver el resto.
        </p>
      )}
    </>
  );
}

"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { Input } from "@/components/ui/input";
import { matchesSearch } from "@/lib/text";

/** Con más, la lista tarda en dibujarse en un celular y nadie la recorre entera. */
const MAX_VISIBLE = 100;

type Row = {
  id: string;
  href: string;
  title: string;
  /** Segunda línea. También se busca por este texto. */
  detail?: string | null;
  /** Lo que va a la derecha, antes de la flecha. */
  aside?: ReactNode;
};

type SearchableListProps = {
  rows: readonly Row[];
  searchLabel: string;
  placeholder: string;
  emptyMessage: string;
};

/** Una lista de links con buscador. */
export function SearchableList({
  rows,
  searchLabel,
  placeholder,
  emptyMessage,
}: SearchableListProps) {
  const [search, setSearch] = useState("");
  const found = rows.filter(({ title, detail }) => matchesSearch(`${title} ${detail ?? ""}`, search));

  return (
    <>
      <Input
        type="search"
        aria-label={searchLabel}
        placeholder={placeholder}
        autoComplete="off"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {found.length === 0 ? (
        <p className="mt-6 text-muted-foreground">{emptyMessage}</p>
      ) : (
        <ul className="mt-4 divide-y overflow-hidden rounded-lg border bg-card">
          {found.slice(0, MAX_VISIBLE).map(({ id, href, title, detail, aside }) => (
            <li key={id}>
              <Link
                href={href}
                className="flex min-h-14 items-center gap-3 px-4 py-2.5 transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{title}</p>
                  {detail && <p className="truncate text-sm text-muted-foreground">{detail}</p>}
                </div>
                {aside}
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

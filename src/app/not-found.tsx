import type { Metadata } from "next";

import { NotFoundMessage } from "@/components/not-found-message";

export const metadata: Metadata = { title: "Página no disponible" };

/** Rutas que no existen en la app. */
export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-sm flex-1 px-5 pt-[12vh] pb-10">
      <NotFoundMessage />
    </main>
  );
}

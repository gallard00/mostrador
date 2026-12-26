"use client";

import { useRouter } from "next/navigation";
import { Fragment, type ReactNode } from "react";

/**
 * Empieza de cero cada vez que se entra a la pantalla. Next la conserva al salir, y
 * al volver reaparecerían los datos y los avisos de la vez anterior.
 */
export function ResetOnVisit({ children }: { children: ReactNode }) {
  const { bfcacheId } = useRouter();
  return <Fragment key={bfcacheId}>{children}</Fragment>;
}

"use client";

import { useActionState } from "react";

import { changeStatus } from "@/app/(superadmin)/admin/negocios/[id]/actions";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { Enums } from "@/lib/supabase/database.types";

type StatusFormProps = { organizationId: string; status: Enums<"organization_status"> };

export function StatusForm({ organizationId, status }: StatusFormProps) {
  const isActive = status === "activo";
  const [state, action, pending] = useActionState(
    () => changeStatus(organizationId, isActive ? "suspendido" : "activo"),
    {},
  );

  return (
    <form action={action} className="grid gap-3">
      <p className="text-muted-foreground">
        {isActive
          ? "Si lo suspendés, el dueño y sus empleados no van a poder operar. Los datos no se borran."
          : "Está suspendido: nadie puede operar. Al reactivarlo vuelve todo como estaba."}
      </p>
      {state.message && !pending && <FormMessage>{state.message}</FormMessage>}
      <SubmitButton pending={pending} pendingLabel="Guardando…" variant="outline">
        {isActive ? "Suspender negocio" : "Reactivar negocio"}
      </SubmitButton>
    </form>
  );
}

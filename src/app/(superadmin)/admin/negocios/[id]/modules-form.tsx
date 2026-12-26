"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";

import { ModulePicker } from "@/app/(superadmin)/admin/_components/module-picker";
import { saveModules } from "@/app/(superadmin)/admin/negocios/[id]/actions";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { Module } from "@/lib/organizations/modules";

type ModulesFormProps = {
  organizationId: string;
  catalog: readonly Module[];
  enabledModules: string[];
};

export function ModulesForm({ organizationId, catalog, enabledModules }: ModulesFormProps) {
  const [state, submit, pending] = useActionState(saveModules.bind(null, organizationId), {});
  const [selected, setSelected] = useState(enabledModules);

  const hasChanges =
    selected.length !== enabledModules.length ||
    selected.some((key) => !enabledModules.includes(key));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => submit(formData));
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <ModulePicker catalog={catalog} selected={selected} onChange={setSelected} />
      {state.message && !pending && <FormMessage>{state.message}</FormMessage>}
      <SubmitButton pending={pending} pendingLabel="Guardando…" disabled={pending || !hasChanges}>
        {state.saved && !hasChanges ? "Guardado" : "Guardar módulos"}
      </SubmitButton>
    </form>
  );
}

"use client";

import { useActionState } from "react";

import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";

type RestoreAccessFormProps = {
  /** setEmployeeAccess, con todos sus datos ya puestos. */
  action: () => Promise<{ message?: string }>;
};

export function RestoreAccessForm({ action }: RestoreAccessFormProps) {
  const [state, submit, pending] = useActionState(action, {});

  return (
    <form action={submit} className="grid gap-3">
      {state.message && !pending && <FormMessage>{state.message}</FormMessage>}
      <SubmitButton pending={pending} pendingLabel="Un momento…">
        Devolver el acceso
      </SubmitButton>
    </form>
  );
}

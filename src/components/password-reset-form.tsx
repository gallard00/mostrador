"use client";

import { useActionState } from "react";

import { AccessCard } from "@/components/access-card";
import { FormMessage } from "@/components/form-message";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { SubmitButton } from "@/components/submit-button";
import type { AccountAccess } from "@/lib/organizations/access";

export type PasswordResetState = { access?: AccountAccess; message?: string };

type PasswordResetFormProps = {
  /** La Server Action, con el negocio y la cuenta ya puestos. */
  action: () => Promise<PasswordResetState>;
};

/** Genera otra contraseña temporal y la muestra una sola vez. */
export function PasswordResetForm({ action }: PasswordResetFormProps) {
  // Al salir y volver a entrar se empieza de cero, para no dejar la contraseña a la vista.
  return (
    <ResetOnVisit>
      <PasswordForm action={action} />
    </ResetOnVisit>
  );
}

function PasswordForm({ action }: PasswordResetFormProps) {
  const [state, submit, pending] = useActionState(action, {});

  if (state.access) return <AccessCard access={state.access} />;

  return (
    <form action={submit} className="grid gap-3">
      <p className="text-sm text-muted-foreground">
        ¿Se olvidó la contraseña? Generá una temporal. La que tiene deja de funcionar.
      </p>
      {state.message && !pending && <FormMessage>{state.message}</FormMessage>}
      <SubmitButton pending={pending} pendingLabel="Generando…" variant="outline">
        Generar contraseña nueva
      </SubmitButton>
    </form>
  );
}

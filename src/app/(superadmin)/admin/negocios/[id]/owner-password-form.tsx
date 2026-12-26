"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";

import { OwnerAccessCard } from "@/app/(superadmin)/admin/_components/owner-access-card";
import { resetOwnerPassword } from "@/app/(superadmin)/admin/negocios/[id]/actions";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";

type OwnerPasswordFormProps = { organizationId: string; ownerId: string };

export function OwnerPasswordForm(props: OwnerPasswordFormProps) {
  // Al salir y volver a entrar se empieza de cero, para no dejar la contraseña a la vista.
  const { bfcacheId } = useRouter();
  return <PasswordForm key={bfcacheId} {...props} />;
}

function PasswordForm({ organizationId, ownerId }: OwnerPasswordFormProps) {
  const [state, action, pending] = useActionState(
    () => resetOwnerPassword(organizationId, ownerId),
    {},
  );

  if (state.access) {
    return (
      <div className="mt-3">
        <OwnerAccessCard access={state.access} />
      </div>
    );
  }

  return (
    <form action={action} className="mt-3 grid gap-3">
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

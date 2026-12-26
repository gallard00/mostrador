"use client";

import { useActionState, useState, type FormEvent } from "react";

import { changePassword } from "@/app/login/contrasena/actions";
import { parseNewPassword } from "@/app/login/contrasena/schema";
import { FormField } from "@/components/form-field";
import { FormMessage } from "@/components/form-message";
import { PasswordInput } from "@/components/password-input";
import { SubmitButton } from "@/components/submit-button";

export function ChangePasswordForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState(changePassword, {});
  const [clientError, setClientError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const { error } = parseNewPassword(new FormData(event.currentTarget));
    setClientError(error);
    if (error !== null) event.preventDefault();
  }

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="grid gap-5">
      {next && <input type="hidden" name="next" value={next} />}

      <FormField name="password" label="Contraseña nueva" error={clientError ?? state.error}>
        {(field) => <PasswordInput {...field} autoComplete="new-password" />}
      </FormField>

      {state.message && !pending && !clientError && <FormMessage>{state.message}</FormMessage>}

      <SubmitButton pending={pending} pendingLabel="Guardando…">
        Guardar y entrar
      </SubmitButton>
    </form>
  );
}

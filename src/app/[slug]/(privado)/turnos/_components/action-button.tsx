"use client";

import { useActionState, type ComponentProps } from "react";

import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";

type ActionButtonProps = {
  /** Una Server Action con todos sus datos ya puestos. */
  action: () => Promise<{ message?: string }>;
  variant?: ComponentProps<typeof SubmitButton>["variant"];
  children: React.ReactNode;
};

/** Un botón que hace una sola cosa, sin preguntar: se puede deshacer o no hace daño. */
export function ActionButton({ action, variant, children }: ActionButtonProps) {
  const [state, submit, pending] = useActionState(action, {});

  return (
    <form action={submit} className="grid gap-3">
      {state.message && !pending && <FormMessage>{state.message}</FormMessage>}
      <SubmitButton pending={pending} pendingLabel="Un momento…" variant={variant}>
        {children}
      </SubmitButton>
    </form>
  );
}

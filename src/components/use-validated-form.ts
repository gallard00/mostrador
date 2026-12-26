import { startTransition, useActionState, useState, type FormEvent } from "react";

type FormState<Errors> = { errors?: Errors; message?: string };

/**
 * Conecta un formulario con su Server Action: valida en el celular antes de enviar y
 * junta esos errores con los que devuelve el servidor.
 */
export function useValidatedForm<State extends FormState<Errors>, Errors>(
  action: (previous: State, formData: FormData) => Promise<State>,
  initialState: Awaited<State>,
  parse: (formData: FormData) => { errors: Errors | null },
) {
  const [state, submit, pending] = useActionState(action, initialState);
  const [clientErrors, setClientErrors] = useState<Errors | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Se envía a mano y no con action={...} porque React vacía el formulario al
    // terminar, y si hubo un error habría que cargar todo de nuevo.
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const { errors } = parse(formData);
    setClientErrors(errors);
    if (!errors) startTransition(() => submit(formData));
  }

  return {
    state,
    pending,
    handleSubmit,
    errors: clientErrors ?? state.errors,
    message: pending || clientErrors ? undefined : state.message,
  };
}

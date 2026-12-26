/** Error general de un formulario, el que no corresponde a un campo en particular. */
export function FormMessage({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
      {children}
    </p>
  );
}

/** Ocupa el lugar de un módulo hasta que se construya su pantalla. */
export function ComingSoon({ name }: { name: string }) {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">{name}</h1>
      <p className="mt-2 text-muted-foreground">
        Estamos preparando esta parte. Muy pronto la vas a poder usar.
      </p>
    </>
  );
}

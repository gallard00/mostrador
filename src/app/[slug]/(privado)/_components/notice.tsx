type NoticeProps = { title: string; children: React.ReactNode };

/** Pantalla completa para quien no puede operar el negocio: el motivo y qué puede hacer. */
export function Notice({ title, children }: NoticeProps) {
  return (
    <main className="mx-auto grid w-full max-w-sm flex-1 content-start justify-items-start gap-4 px-5 pt-[12vh] pb-10">
      <h1 className="text-2xl font-semibold tracking-tight break-words">{title}</h1>
      {children}
    </main>
  );
}

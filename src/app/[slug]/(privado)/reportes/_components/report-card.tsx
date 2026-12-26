type ReportCardProps = { title: string; children: React.ReactNode };

export function ReportCard({ title, children }: ReportCardProps) {
  return (
    <section className="rounded-lg border bg-card p-4">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

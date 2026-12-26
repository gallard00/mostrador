type RankingItem = {
  key: string;
  name: string;
  /** Lo que mide la barra. */
  value: number;
  /** El mismo valor, como se lee: "$ 1.500" o "12". */
  text: string;
  detail?: string;
};

/** Una lista de mayor a menor, con una barra que compara cada uno con el primero. */
export function Ranking({ items }: { items: readonly RankingItem[] }) {
  const highest = Math.max(...items.map(({ value }) => value));
  return (
    <ol className="grid gap-3.5">
      {items.map(({ key, name, value, text, detail }) => (
        <li key={key}>
          <div className="flex items-baseline justify-between gap-4">
            <span className="min-w-0 break-words">{name}</span>
            <span className="shrink-0 font-semibold tabular-nums">{text}</span>
          </div>
          <div
            aria-hidden
            className="mt-1.5 h-2 min-w-1 rounded-r bg-primary"
            style={{ width: `${(value / highest) * 100}%` }}
          />
          {detail && <p className="mt-1 text-sm text-muted-foreground">{detail}</p>}
        </li>
      ))}
    </ol>
  );
}

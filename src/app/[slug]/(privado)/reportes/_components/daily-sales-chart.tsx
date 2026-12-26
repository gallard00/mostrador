import type { DaySales } from "@/app/[slug]/(privado)/reportes/queries";
import { formatDay, formatShortDay, formatWeekday } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

const DAYS_IN_WEEK = 7;

type DailySalesChartProps = { days: readonly DaySales[] };

/**
 * Una columna por día. Arriba se lee el mejor día, o el que se toca. No necesita
 * JavaScript en el celular: tocar una columna le da el foco, y el resto es CSS.
 */
export function DailySalesChart({ days }: DailySalesChartProps) {
  const best = days.reduce((a, b) => (b.sales_total > a.sales_total ? b : a));
  const isWeek = days.length <= DAYS_IN_WEEK;

  return (
    <>
      <div aria-hidden className="relative pt-14">
        <DayReadout title={`Mejor día: ${formatDay(best.day)}`} total={best.sales_total} />
        <div className="flex h-36 border-b">
          {days.map((sales) => (
            <div
              key={sales.day}
              // Se puede tocar, pero no suma una parada por día al recorrer con el teclado:
              // para eso está la tabla de abajo.
              tabIndex={-1}
              className="group flex h-full flex-1 items-end justify-center px-px outline-none"
            >
              <div
                className="w-full max-w-6 rounded-t bg-primary transition-opacity group-hover:opacity-70 group-focus:opacity-70"
                style={{ height: `${(sales.sales_total / best.sales_total) * 100}%` }}
              />
              <div className="hidden group-hover:block group-focus:block">
                <DayReadout title={formatDay(sales.day)} total={sales.sales_total} />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex h-5 text-xs text-muted-foreground">
          {days.map(({ day }, index) => (
            <div key={day} className="flex w-0 flex-1 justify-center whitespace-nowrap">
              {isWeek ? formatWeekday(day) : index % DAYS_IN_WEEK === 0 && formatShortDay(day)}
            </div>
          ))}
        </div>
      </div>
      <DailySalesTable days={days} />
    </>
  );
}

function DayReadout({ title, total }: { title: string; total: number }) {
  return (
    <div className="absolute inset-x-0 top-0 bg-card">
      <p className="text-sm text-muted-foreground first-letter:uppercase">{title}</p>
      <p className="font-semibold">{formatMoney(total)}</p>
    </div>
  );
}

function DailySalesTable({ days }: DailySalesChartProps) {
  return (
    <details className="mt-3">
      <summary className="cursor-pointer py-2 text-sm text-primary underline underline-offset-4">
        Ver día por día
      </summary>
      <table className="mt-2 w-full text-left">
        <thead className="text-sm text-muted-foreground">
          <tr>
            <th className="font-normal">Día</th>
            <th className="text-right font-normal">Ventas</th>
            <th className="text-right font-normal">Vendido</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {days.map(({ day, sales_count, sales_total }) => (
            <tr key={day} className="border-t">
              <td className="py-2">
                {formatWeekday(day)} {formatShortDay(day)}
              </td>
              <td className="text-right">{sales_count}</td>
              <td className="text-right">{formatMoney(sales_total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

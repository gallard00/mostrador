import { DailySalesChart } from "@/app/[slug]/(privado)/reportes/_components/daily-sales-chart";
import { Ranking } from "@/app/[slug]/(privado)/reportes/_components/ranking";
import { ReportCard } from "@/app/[slug]/(privado)/reportes/_components/report-card";
import { describeRange, type DayRange } from "@/app/[slug]/(privado)/reportes/period";
import {
  getSalesSummary,
  listPaymentTotals,
  listSalesByDay,
  listTopProducts,
} from "@/app/[slug]/(privado)/reportes/queries";
import { formatMoney } from "@/lib/money";
import { PAYMENT_METHOD_LABEL } from "@/lib/payments/methods";
import { formatQuantity, type ProductUnit } from "@/lib/products/quantity";

type SalesReportProps = {
  organizationId: string;
  current: DayRange;
  previous: DayRange;
  showProducts: boolean;
};

export async function SalesReport({
  organizationId,
  current,
  previous,
  showProducts,
}: SalesReportProps) {
  const [summary, previousSummary, days, payments, products] = await Promise.all([
    getSalesSummary(organizationId, current),
    getSalesSummary(organizationId, previous),
    listSalesByDay(organizationId, current),
    listPaymentTotals(organizationId, current),
    showProducts ? listTopProducts(organizationId, current) : [],
  ]);
  const hasSales = summary.sales_count > 0;

  return (
    <>
      <ReportCard title="Vendido">
        <p className="text-4xl font-semibold tracking-tight">{formatMoney(summary.sales_total)}</p>
        {hasSales && (
          <p className="mt-1">
            {summary.sales_count === 1 ? "1 venta" : `${summary.sales_count} ventas`}, en promedio{" "}
            {formatMoney(summary.sales_average)}
          </p>
        )}
        <p className="mt-3 border-t pt-3 text-sm text-muted-foreground">
          Para comparar, {describeRange(previous)}: {formatMoney(previousSummary.sales_total)}
        </p>
      </ReportCard>
      {hasSales && days.length > 1 && (
        <ReportCard title="Ventas por día">
          <DailySalesChart days={days} />
        </ReportCard>
      )}
      {hasSales && (
        <ReportCard title="Cómo se cobró">
          <Ranking
            items={payments.map(({ method, amount }) => ({
              key: method,
              name: PAYMENT_METHOD_LABEL[method],
              value: amount,
              text: formatMoney(amount),
            }))}
          />
        </ReportCard>
      )}
      {hasSales && showProducts && (
        <ReportCard title="Productos más vendidos">
          {products.length > 0 ? (
            <Ranking
              items={products.map(({ product_id, name, unit, quantity, amount }) => ({
                key: `${product_id}-${unit}`,
                name,
                value: amount,
                text: formatMoney(amount),
                detail: describeQuantity(quantity, unit),
              }))}
            />
          ) : (
            <p className="text-muted-foreground">
              Las ventas de este período no tienen productos cargados.
            </p>
          )}
        </ReportCard>
      )}
    </>
  );
}

/** "1 unidad", "12 unidades" o "2,5 kg" */
function describeQuantity(quantity: number, unit: ProductUnit) {
  if (unit === "kilo") return formatQuantity(quantity, unit);
  return quantity === 1 ? "1 unidad" : `${formatQuantity(quantity, unit)} unidades`;
}

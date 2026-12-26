"use client";

import { Minus, Plus, X } from "lucide-react";

import { SearchPicker } from "@/app/[slug]/(privado)/caja/_components/search-picker";
import {
  addToCart,
  changeQuantity,
  lineTotal,
  removeFromCart,
  type CartLine,
} from "@/app/[slug]/(privado)/caja/cart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/money";
import { formatPrice } from "@/lib/products/quantity";
import type { ProductListItem } from "@/lib/products/queries";

type CartEditorProps = {
  products: readonly ProductListItem[];
  lines: readonly CartLine[];
  onChange: (lines: CartLine[]) => void;
  error?: string;
  autoFocus: boolean;
};

/**
 * Los productos de la venta. El formulario recibe un `productId` y un `quantity` por
 * cada uno, en el mismo orden.
 */
export function CartEditor({ products, lines, onChange, error, autoFocus }: CartEditorProps) {
  return (
    <div className="grid gap-3">
      <SearchPicker
        name="productSearch"
        label="Productos"
        items={products}
        emptyMessage="No hay productos con ese nombre. Podés cobrar escribiendo el monto."
        autoFocus={autoFocus}
        onSelect={(product) => onChange(addToCart(lines, product))}
        renderAside={({ price, unit }) => (
          <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
            {formatPrice(price, unit)}
          </span>
        )}
      />
      {lines.length > 0 && (
        <ul className="divide-y rounded-lg border bg-card">
          {lines.map((line) => (
            <li key={line.product.id} className="flex items-center gap-2 py-2 pr-1 pl-3">
              <input type="hidden" name="productId" value={line.product.id} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{line.product.name}</p>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {formatMoney(lineTotal(line))}
                </p>
              </div>
              <QuantityControl
                line={line}
                onChange={(quantity) => onChange(changeQuantity(lines, line.product.id, quantity))}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Quitar ${line.product.name}`}
                onClick={() => onChange(removeFromCart(lines, line.product.id))}
              >
                <X className="size-5" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {/* Se va apenas se completa el peso, sin esperar a que se vuelva a cobrar. */}
      {error && lines.some((line) => lineTotal(line) === 0) && (
        <p className="text-sm text-destructive">{error}</p>
      )}
    </div>
  );
}

type QuantityControlProps = { line: CartLine; onChange: (quantity: string) => void };

/** Botones para las unidades; un campo para el peso. */
function QuantityControl({ line: { product, quantity }, onChange }: QuantityControlProps) {
  if (product.unit === "kilo") {
    return (
      <div className="relative w-28 shrink-0">
        <Input
          name="quantity"
          inputMode="decimal"
          autoComplete="off"
          autoFocus
          aria-label={`Kilos de ${product.name}`}
          placeholder="0,250"
          className="pr-9 text-right tabular-nums"
          value={quantity}
          onChange={(event) => onChange(event.target.value)}
        />
        <span
          className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground"
          aria-hidden
        >
          kg
        </span>
      </div>
    );
  }

  const units = Number(quantity);
  return (
    <div className="flex shrink-0 items-center">
      <input type="hidden" name="quantity" value={quantity} />
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={`Uno menos de ${product.name}`}
        disabled={units <= 1}
        onClick={() => onChange(String(units - 1))}
      >
        <Minus />
      </Button>
      <span className="min-w-9 text-center font-semibold tabular-nums">{quantity}</span>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={`Uno más de ${product.name}`}
        onClick={() => onChange(String(units + 1))}
      >
        <Plus />
      </Button>
    </div>
  );
}

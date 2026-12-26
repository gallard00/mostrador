import { expect, test } from "vitest";

import { addToCart, cartTotal, changeQuantity, removeFromCart } from "@/app/[slug]/(privado)/caja/cart";
import type { ProductListItem } from "@/lib/products/queries";

const milk: ProductListItem = { id: "1", name: "Leche", unit: "unidad", price: 1500.1 };
const cheese: ProductListItem = { id: "2", name: "Queso", unit: "kilo", price: 12999 };

test("tocar dos veces un producto suma una unidad", () => {
  const cart = addToCart(addToCart([], milk), milk);
  expect(cart).toEqual([{ product: milk, quantity: "2" }]);
  expect(cartTotal(cart)).toBe(3000.2);
});

test("lo que va por kilo espera el peso y se redondea al centavo", () => {
  const cart = addToCart(addToCart([], cheese), cheese);
  expect(cart).toEqual([{ product: cheese, quantity: "" }]);
  expect(cartTotal(cart)).toBe(0);
  expect(cartTotal(changeQuantity(cart, cheese.id, "0,255"))).toBe(3314.75);
});

test("sacar un producto deja los demás", () => {
  const cart = addToCart(addToCart([], milk), cheese);
  expect(removeFromCart(cart, milk.id).map(({ product }) => product.name)).toEqual(["Queso"]);
});

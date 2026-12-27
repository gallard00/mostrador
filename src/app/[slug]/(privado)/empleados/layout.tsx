import type { Metadata } from "next";

import { requireOwner } from "@/lib/organizations/membership";

export const metadata: Metadata = { title: "Empleados" };

export default async function EmployeesLayout({
  children,
  params,
}: LayoutProps<"/[slug]/empleados">) {
  const { slug } = await params;
  await requireOwner(slug);
  return children;
}

import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth";

export default async function StoreLayout({ children }: { children: ReactNode }) {
  await requireRole(["donor", "recipient"], "/dashboard/store");
  return children;
}

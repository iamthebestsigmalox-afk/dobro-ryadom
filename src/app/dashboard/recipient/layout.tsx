import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth";

export default async function RecipientLayout({ children }: { children: ReactNode }) {
  await requireRole(["recipient"], "/dashboard/recipient");
  return children;
}

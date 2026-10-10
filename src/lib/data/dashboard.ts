import "server-only";
import { createClient } from "@/lib/supabase/server";

export const ACTIVE_RESERVATION = ["pending", "confirmed", "in_transit", "delivered"] as const;

export const RESERVATION_SELECT =
  "*, product:products(id, title, unit, photos, city, pickup_address, storage, temp_min, temp_max, expiry_date, quantity, weight_kg, status), donor:organizations!reservations_donor_org_id_fkey(id, name, city, address), recipient:organizations!reservations_recipient_org_id_fkey(id, name, city, address), delivery:deliveries(id, status, volunteer_id, boxes_count)";

export async function getOrgReservations(orgId: string, side: "donor" | "recipient", statuses?: readonly string[]) {
  const supabase = await createClient();
  let query = supabase
    .from("reservations")
    .select(RESERVATION_SELECT)
    .eq(side === "donor" ? "donor_org_id" : "recipient_org_id", orgId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (statuses) query = query.in("status", statuses as never);
  const { data, error } = await query;
  if (error) console.error("getOrgReservations", error.message);
  return data ?? [];
}

export type OrgReservation = Awaited<ReturnType<typeof getOrgReservations>>[number];

// Контакты контрагентов (RLS отдаёт только после подтверждения брони)
export async function getContacts(orgIds: string[]) {
  if (!orgIds.length) return {};
  const supabase = await createClient();
  const { data } = await supabase
    .from("organization_private")
    .select("organization_id, contact_name, contact_phone, contact_email")
    .in("organization_id", [...new Set(orgIds)]);
  return Object.fromEntries((data ?? []).map((c) => [c.organization_id, c]));
}

export async function getVolunteerContact(reservationId: string) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("delivery_volunteer_contact", { p_reservation_id: reservationId });
  return data?.[0] ?? null;
}

// Сохранённые килограммы по завершённым броням
export function savedKg(rows: OrgReservation[]): number {
  return rows
    .filter((r) => r.status === "completed" && r.product)
    .reduce((sum, r) => {
      const p = r.product!;
      if (p.unit === "kg" || p.unit === "l") return sum + Number(r.quantity);
      if (p.weight_kg) return sum + (Number(p.weight_kg) * Number(r.quantity)) / Number(p.quantity);
      return sum;
    }, 0);
}

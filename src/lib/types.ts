import type { Database } from "@/lib/supabase/database.types";

type Tables = Database["public"]["Tables"];
type Enums = Database["public"]["Enums"];

export type Profile = Tables["profiles"]["Row"];
export type Organization = Tables["organizations"]["Row"];
export type OrganizationPrivate = Tables["organization_private"]["Row"];
export type Category = Tables["categories"]["Row"];
export type Product = Tables["products"]["Row"];
export type Reservation = Tables["reservations"]["Row"];
export type Delivery = Tables["deliveries"]["Row"];
export type Notification = Tables["notifications"]["Row"];
export type Complaint = Tables["complaints"]["Row"];
export type ModerationLog = Tables["moderation_logs"]["Row"];
export type ContactRequest = Tables["contact_requests"]["Row"];

export type UserRole = Enums["user_role"];
export type OrgStatus = Enums["org_status"];
export type ProductStatus = Enums["product_status"];
export type ReservationStatus = Enums["reservation_status"];
export type DeliveryStatus = Enums["delivery_status"];
export type ComplaintStatus = Enums["complaint_status"];
export type ComplaintReason = Enums["complaint_reason"];
export type OrgType = Enums["org_type"];

export type PublicStats = {
  transfers: number;
  saved_kg: number;
  active_offers: number;
  donors: number;
  recipients: number;
  volunteers: number;
  has_demo: boolean;
};

// Результат Server Action для useActionState
export type ActionState = {
  ok: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
  data?: Record<string, unknown>;
};

export const initialActionState: ActionState = { ok: false };

import type { Organization } from "@/lib/types";
import { toDateTimeLocal, toTashkentDate } from "@/lib/format";
import type { ProductFormDefaults } from "@/components/forms/product-form";

export function productFormDefaults(org: Organization): ProductFormDefaults {
  const now = new Date();
  now.setMinutes(Math.ceil(now.getMinutes() / 15) * 15, 0, 0);
  const expiry = toTashkentDate(new Date(Date.now() + 86_400_000));
  // По умолчанию окно получения открыто до конца срока годности.
  // pickup_until описывает только время выдачи и не сокращает жизнь объявления.
  const until = new Date(`${expiry}T23:59:00+05:00`);
  return {
    city: org.city,
    address: org.address,
    lat: org.lat,
    lng: org.lng,
    today: toTashkentDate(),
    expiry,
    pickupFrom: toDateTimeLocal(now),
    pickupUntil: toDateTimeLocal(until),
  };
}

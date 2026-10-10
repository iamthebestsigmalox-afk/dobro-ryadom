import type { Organization } from "@/lib/types";
import { toDateTimeLocal, toTashkentDate } from "@/lib/format";
import type { ProductFormDefaults } from "@/components/forms/product-form";

export function productFormDefaults(org: Organization): ProductFormDefaults {
  const now = new Date();
  now.setMinutes(Math.ceil(now.getMinutes() / 15) * 15, 0, 0);
  const until = new Date(now.getTime() + 8 * 3_600_000);
  return {
    city: org.city,
    address: org.address,
    lat: org.lat,
    lng: org.lng,
    today: toTashkentDate(),
    expiry: toTashkentDate(new Date(Date.now() + 86_400_000)),
    pickupFrom: toDateTimeLocal(now),
    pickupUntil: toDateTimeLocal(until),
  };
}

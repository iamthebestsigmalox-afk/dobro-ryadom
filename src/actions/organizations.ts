"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { errorText } from "@/lib/errors";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors, formToObject, orgSchema, PHONE_RE } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

export async function saveOrganization(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { t } = await getI18n();
  const user = await getSessionUser();
  if (!user) return { ok: false, error: t.errors.AUTH_REQUIRED };
  const role = user.profile.role;
  if (role !== "donor" && role !== "recipient") return { ok: false, error: t.errors.FORBIDDEN };

  const data = formToObject(formData);
  const pub = orgSchema(t, role).safeParse(data);
  const priv = z
    .object({
      contact_name: z.string().min(2, t.validation.min).max(120, t.validation.max),
      contact_phone: z.string().regex(PHONE_RE, t.validation.phone),
      contact_email: z.union([z.literal(""), z.email(t.validation.email)]).optional(),
      sanitary_info: z.string().max(300, t.validation.max).optional(),
    })
    .safeParse(data);
  if (!pub.success || !priv.success) {
    return {
      ok: false,
      error: t.errors.VALIDATION,
      fieldErrors: { ...(pub.success ? {} : fieldErrors(pub.error)), ...(priv.success ? {} : fieldErrors(priv.error)) },
    };
  }

  const supabase = await createClient();
  const orgRow = {
    org_type: pub.data.org_type as never,
    name: pub.data.org_name,
    city: pub.data.city,
    address: pub.data.address,
    working_hours: pub.data.working_hours,
    description: pub.data.description,
    lat: pub.data.lat,
    lng: pub.data.lng,
  };

  let orgId = user.org?.id;
  if (orgId) {
    const { error } = await supabase.from("organizations").update(orgRow).eq("id", orgId);
    if (error) return { ok: false, error: errorText(error, t) };
  } else {
    const { data: created, error } = await supabase
      .from("organizations")
      .insert({ ...orgRow, owner_id: user.id, kind: role })
      .select("id")
      .single();
    if (error) return { ok: false, error: errorText(error, t) };
    orgId = created.id;
  }

  const { error: privError } = await supabase.from("organization_private").upsert({
    organization_id: orgId,
    legal_name: pub.data.legal_name,
    tax_id: pub.data.tax_id,
    contact_name: priv.data.contact_name,
    contact_phone: priv.data.contact_phone,
    contact_email: priv.data.contact_email || null,
    sanitary_info: priv.data.sanitary_info || null,
  });
  if (privError) return { ok: false, error: errorText(privError, t) };

  revalidatePath("/dashboard", "layout");
  return { ok: true, message: t.orgForm.saved };
}

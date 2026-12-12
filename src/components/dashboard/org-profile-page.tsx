import { requireRole } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/ui/status-badge";
import { OrgForm } from "@/components/forms/org-form";
import { OrgStatusBanner } from "./org-status-banner";
import { PageHeader } from "./page-header";

export async function OrgProfilePage({
  kind,
  profileHref,
}: {
  kind?: "donor" | "recipient";
  profileHref?: string;
} = {}) {
  const user = await requireRole(kind ? [kind] : ["donor", "recipient"]);
  const resolvedKind: "donor" | "recipient" =
    kind ?? user.org?.kind ?? (user.profile.role === "recipient" ? "recipient" : "donor");
  const { t, locale } = await getI18n();
  const supabase = await createClient();
  const { data: priv } = user.org
    ? await supabase.from("organization_private").select("*").eq("organization_id", user.org.id).maybeSingle()
    : { data: null };
  const org = user.org;
  const resolvedProfileHref = profileHref ?? (resolvedKind === "recipient" ? "/dashboard/recipient/profile" : "/dashboard/store/profile");

  return (
    <div className="mx-auto w-full max-w-4xl">
      <PageHeader
        title={t.orgForm.title}
        subtitle={
          org ? (
            <span className="inline-flex flex-wrap items-center gap-2">
              {t.orgForm.status}: <StatusBadge kind="org" status={org.status} t={t} />
              {org.verified_at && org.status === "verified" ? fmt(t.orgForm.verifiedAt, { date: formatDate(org.verified_at, locale) }) : null}
              {resolvedKind === "recipient" ? ` · ${fmt(t.orgForm.limit, { n: org.reservation_limit })}` : null}
            </span>
          ) : undefined
        }
      />
      <div className="space-y-6">
        <OrgStatusBanner org={org} t={t} profileHref={resolvedProfileHref} />
        <OrgForm
          kind={resolvedKind}
          org={org}
          priv={priv}
          defaults={{ name: user.profile.full_name, phone: user.profile.phone ?? "", email: user.email, city: user.profile.city ?? "tashkent" }}
        />
      </div>
    </div>
  );
}

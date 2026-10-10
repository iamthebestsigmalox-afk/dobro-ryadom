import Link from "next/link";
import { fmt, type Dictionary } from "@/lib/i18n";
import type { Organization } from "@/lib/types";
import { Alert } from "@/components/ui/alert";

export function OrgStatusBanner({ org, t, profileHref }: { org: Organization | null; t: Dictionary; profileHref: string }) {
  if (!org) {
    return (
      <Alert tone="warning" action={<Link href={profileHref} className="font-semibold underline">{t.dashboard.fillOrg}</Link>}>
        {t.dashboard.noOrg}
      </Alert>
    );
  }
  if (org.status === "pending") {
    return (
      <Alert tone="info">
        {fmt(t.dashboard.orgPending, {
          name: org.name,
          action: org.kind === "donor" ? t.dashboard.orgPendingDonor : t.dashboard.orgPendingRecipient,
        })}
      </Alert>
    );
  }
  if (org.status === "rejected") {
    return (
      <Alert tone="danger" action={<Link href={profileHref} className="font-semibold underline">{t.dashboard.orgProfile}</Link>}>
        {fmt(t.dashboard.orgRejected, { reason: org.status_reason ?? "—" })}
      </Alert>
    );
  }
  if (org.status === "suspended") {
    return <Alert tone="danger">{fmt(t.dashboard.orgSuspended, { reason: org.status_reason ?? "—" })}</Alert>;
  }
  return null;
}

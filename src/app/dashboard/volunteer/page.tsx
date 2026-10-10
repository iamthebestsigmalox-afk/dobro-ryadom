import { ArrowDown, Boxes, CalendarClock, MapPin, Navigation, Phone, Snowflake, Truck } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { cityName } from "@/lib/constants";
import { formatDateTime, formatNumber, formatTime } from "@/lib/format";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { StatCard } from "@/components/ui/stat-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { DeliveryActions } from "@/components/dashboard/delivery-actions";
import { PageHeader } from "@/components/dashboard/page-header";
import { Tabs } from "@/components/dashboard/tabs";
import { PointsMap } from "@/components/map";

export default async function VolunteerPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab: rawTab } = await searchParams;
  const tab = rawTab === "mine" || rawTab === "done" ? rawTab : "available";
  const user = await requireRole(["volunteer"], "/dashboard/volunteer");
  const { t, locale } = await getI18n();
  const v = t.volunteer;
  const supabase = await createClient();
  const verified = user.profile.is_verified && !user.profile.is_blocked;

  const [{ data: open }, { data: mine }] = await Promise.all([
    verified
      ? (user.profile.city
          ? supabase.from("deliveries").select("*").eq("status", "open").eq("city", user.profile.city)
          : supabase.from("deliveries").select("*").eq("status", "open")
        )
          .order("window_start")
          .limit(100)
      : Promise.resolve({ data: [] as never[] }),
    supabase.from("deliveries").select("*").eq("volunteer_id", user.id).order("window_start", { ascending: false }).limit(100),
  ]);

  const myActive = (mine ?? []).filter((d) => ["assigned", "picked_up"].includes(d.status));
  const myDone = (mine ?? []).filter((d) => d.status === "delivered");
  const list = tab === "available" ? (open ?? []) : tab === "mine" ? myActive : myDone;

  // Контакты сторон доступны волонтёру только после того, как он взял задачу (RLS)
  const orgIds = myActive.flatMap((d) => [d.donor_org_id, d.recipient_org_id]);
  const { data: contacts } = orgIds.length
    ? await supabase.from("organization_private").select("organization_id, contact_name, contact_phone").in("organization_id", orgIds)
    : { data: [] };
  const contactOf = (id: string) => contacts?.find((c) => c.organization_id === id);

  return (
    <>
      <PageHeader title={t.dashboard.tasks} subtitle={v.limitNote} />
      {!verified ? <Alert tone="info">{v.pending}</Alert> : null}
      {verified && !user.profile.city ? <Alert tone="warning">{v.setCity}</Alert> : null}
      <div className="grid grid-cols-2 gap-4">
        <StatCard icon={<Truck className="size-5" />} value={formatNumber(myActive.length, locale)} label={v.statsActive} />
        <StatCard accent icon={<Boxes className="size-5" />} value={formatNumber(myDone.length, locale)} label={v.statsDone} />
      </div>
      <Tabs
        active={tab}
        tabs={[
          { key: "available", label: v.tabAvailable, href: "/dashboard/volunteer", count: open?.length ?? 0 },
          { key: "mine", label: v.tabMine, href: "/dashboard/volunteer?tab=mine", count: myActive.length },
          { key: "done", label: v.tabDone, href: "/dashboard/volunteer?tab=done", count: myDone.length },
        ]}
      />

      {list.length === 0 ? (
        <EmptyState icon={<Truck className="size-6" />} title={tab === "available" ? v.emptyAvailable : v.empty} />
      ) : (
        <div className="space-y-4">
          {list.map((d) => {
            const isMine = d.volunteer_id === user.id;
            const donor = isMine ? contactOf(d.donor_org_id) : undefined;
            const recipient = isMine ? contactOf(d.recipient_org_id) : undefined;
            const points = [
              d.pickup_lat && d.pickup_lng ? { id: `${d.id}-a`, lat: d.pickup_lat, lng: d.pickup_lng, title: d.donor_name, subtitle: d.pickup_address, tone: "green" as const } : null,
              d.dropoff_lat && d.dropoff_lng ? { id: `${d.id}-b`, lat: d.dropoff_lat, lng: d.dropoff_lng, title: d.recipient_name, subtitle: d.dropoff_address, tone: "navy" as const } : null,
            ].filter((p) => p !== null);
            const routeUrl =
              d.pickup_lat && d.pickup_lng && d.dropoff_lat && d.dropoff_lng
                ? `https://www.openstreetmap.org/directions?route=${d.pickup_lat}%2C${d.pickup_lng}%3B${d.dropoff_lat}%2C${d.dropoff_lng}`
                : null;
            return (
              <article key={d.id} className="overflow-hidden rounded-2xl border border-line bg-surface shadow-soft">
                <div className="grid gap-0 md:grid-cols-[1fr_18rem]">
                  <div className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-lg font-bold text-fg">{d.product_title}</p>
                        <p className="text-sm text-muted">{cityName(d.city, locale)}</p>
                      </div>
                      <div className="flex gap-1.5">
                        {d.is_demo ? <Badge tone="navy">{t.common.demo}</Badge> : null}
                        <StatusBadge kind="delivery" status={d.status} t={t} />
                      </div>
                    </div>
                    <ol className="mt-4 space-y-1">
                      <li className="flex gap-3">
                        <MapPin className="mt-0.5 size-5 shrink-0 text-brand-500" aria-hidden />
                        <div className="text-sm">
                          <p className="text-xs font-semibold uppercase tracking-wide text-subtle">{v.pickup}</p>
                          <p className="font-semibold text-fg">{d.donor_name}</p>
                          <p className="text-muted">{d.pickup_address}</p>
                          {donor ? (
                            <a href={`tel:${donor.contact_phone.replace(/[^+\d]/g, "")}`} className="mt-0.5 inline-flex items-center gap-1.5 text-accent-text hover:underline">
                              <Phone className="size-3.5" aria-hidden /> {donor.contact_name}, {donor.contact_phone}
                            </a>
                          ) : null}
                        </div>
                      </li>
                      <li className="pl-1 text-subtle">
                        <ArrowDown className="size-4" aria-hidden />
                      </li>
                      <li className="flex gap-3">
                        <MapPin className="mt-0.5 size-5 shrink-0 text-navy-700 dark:text-navy-300" aria-hidden />
                        <div className="text-sm">
                          <p className="text-xs font-semibold uppercase tracking-wide text-subtle">{v.dropoff}</p>
                          <p className="font-semibold text-fg">{d.recipient_name}</p>
                          <p className="text-muted">{d.dropoff_address}</p>
                          {recipient ? (
                            <a href={`tel:${recipient.contact_phone.replace(/[^+\d]/g, "")}`} className="mt-0.5 inline-flex items-center gap-1.5 text-accent-text hover:underline">
                              <Phone className="size-3.5" aria-hidden /> {recipient.contact_name}, {recipient.contact_phone}
                            </a>
                          ) : null}
                        </div>
                      </li>
                    </ol>
                    <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                      <span className="inline-flex items-center gap-1.5 text-fg">
                        <CalendarClock className="size-4 text-subtle" aria-hidden />
                        {v.window}: {formatDateTime(d.window_start, locale)} — {formatTime(d.window_end, locale)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-fg">
                        <Boxes className="size-4 text-subtle" aria-hidden />
                        {fmt(v.boxes, { n: d.boxes_count })}
                      </span>
                    </div>
                    {d.requires_cold_chain ? (
                      <p className="mt-3 inline-flex items-center gap-2 rounded-xl bg-sky-50 px-3 py-2 text-sm font-medium text-sky-800 dark:bg-sky-400/10 dark:text-sky-200">
                        <Snowflake className="size-4" aria-hidden /> {v.coldChain}
                      </p>
                    ) : null}
                    {d.notes ? <p className="mt-3 text-sm text-muted">{d.notes}</p> : null}
                    {d.volunteer_note ? <p className="mt-2 text-sm italic text-muted">«{d.volunteer_note}»</p> : null}
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <DeliveryActions id={d.id} status={d.status} mine={isMine} />
                      {routeUrl && isMine ? (
                        <a href={routeUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-text hover:underline">
                          <Navigation className="size-4" aria-hidden /> OpenStreetMap
                        </a>
                      ) : null}
                    </div>
                  </div>
                  {points.length ? (
                    <div className="h-56 border-t border-line md:h-auto md:border-l md:border-t-0">
                      <PointsMap points={points} center={{ lat: points[0].lat, lng: points[0].lng }} zoom={12} />
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}

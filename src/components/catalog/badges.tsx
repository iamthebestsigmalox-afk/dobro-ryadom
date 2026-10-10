import { CalendarClock, Snowflake, Sun, Thermometer } from "lucide-react";
import { expiryInfo, temperatureLabel } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";

export function ExpiryBadge({ date, t, solid = false }: { date: string; t: Dictionary; solid?: boolean }) {
  const info = expiryInfo(date, t);
  const tone = info.tone === "danger" ? "red" : info.tone === "warning" ? "amber" : "green";
  return (
    <Badge
      tone={tone}
      icon={<CalendarClock className="size-3.5" aria-hidden />}
      className={solid ? "bg-white/95 shadow-soft backdrop-blur dark:bg-navy-950/85" : undefined}
    >
      {info.label}
    </Badge>
  );
}

export function StorageBadge({
  storage,
  min,
  max,
  t,
}: {
  storage: string;
  min: number | null;
  max: number | null;
  t: Dictionary;
}) {
  const Icon = storage === "frozen" ? Snowflake : storage === "chilled" ? Thermometer : Sun;
  const temp = temperatureLabel(storage, min, max);
  return (
    <Badge tone={storage === "ambient" ? "neutral" : "blue"} icon={<Icon className="size-3.5" aria-hidden />}>
      {t.storage[storage as keyof Dictionary["storage"]] ?? storage}
      {temp ? ` · ${temp}` : ""}
    </Badge>
  );
}

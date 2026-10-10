"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { LocateFixed, MapPin, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import type { MapPoint } from "./leaflet-map";

export type { MapPoint };

function MapLoading() {
  const { t } = useI18n();
  return <div className="grid size-full animate-pulse-soft place-items-center bg-surface-2 text-sm text-subtle">{t.map.loading}</div>;
}

// Leaflet работает только в браузере
const LeafletMap = dynamic(() => import("./leaflet-map"), { ssr: false, loading: () => <MapLoading /> });
const PickerMap = dynamic(() => import("./leaflet-map").then((m) => m.PickerMap), { ssr: false, loading: () => <MapLoading /> });

export function PointsMap(props: { points: MapPoint[]; center: { lat: number; lng: number }; zoom?: number; fit?: boolean }) {
  return <LeafletMap {...props} />;
}

// Выбор точки на карте: значения уходят в форму через скрытые поля lat/lng
export function LocationPicker({
  defaultValue,
  center,
}: {
  defaultValue: { lat: number; lng: number } | null;
  center: { lat: number; lng: number };
}) {
  const { t } = useI18n();
  const [value, setValue] = useState(defaultValue);
  return (
    <div className="space-y-2">
      <div className="relative h-64 overflow-hidden rounded-xl border border-line-strong">
        <PickerMap value={value} center={center} onPick={(lat, lng) => setValue({ lat, lng })} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-subtle">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="size-3.5" aria-hidden />
          {value ? `${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}` : t.map.pickHint}
        </span>
        <span className="flex gap-3">
          <button type="button" onClick={() => setValue(center)} className="inline-flex items-center gap-1 font-semibold text-accent-text hover:underline">
            <LocateFixed className="size-3.5" aria-hidden />
            {t.map.useCity}
          </button>
          {value ? (
            <button type="button" onClick={() => setValue(null)} className="inline-flex items-center gap-1 font-semibold text-muted hover:text-fg">
              <X className="size-3.5" aria-hidden />
              {t.map.clear}
            </button>
          ) : null}
        </span>
      </div>
      <input type="hidden" name="lat" value={value?.lat ?? ""} />
      <input type="hidden" name="lng" value={value?.lng ?? ""} />
    </div>
  );
}

"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";

export type MapPoint = {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  meta?: string;
  href?: string;
  linkLabel?: string;
  tone?: "green" | "amber" | "navy";
};

const TILE_URL = process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

const colors = { green: "#12b76a", amber: "#f59e0b", navy: "#172742" };

function pinIcon(tone: MapPoint["tone"] = "green") {
  const color = colors[tone];
  return L.divIcon({
    className: "",
    iconSize: [34, 44],
    iconAnchor: [17, 42],
    popupAnchor: [0, -38],
    html: `<svg width="34" height="44" viewBox="0 0 34 44" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 6px 10px rgba(15,29,51,.35))"><path d="M17 43s15-14.6 15-26A15 15 0 0 0 2 17c0 11.4 15 26 15 26Z" fill="${color}" stroke="#fff" stroke-width="2.5"/><circle cx="17" cy="17" r="5.5" fill="#fff"/></svg>`,
  });
}

function FitBounds({ points }: { points: MapPoint[] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length > 1) {
      map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), { padding: [40, 40], maxZoom: 15 });
    }
  }, [map, points]);
  return null;
}

export default function LeafletMap({
  points,
  center,
  zoom = 12,
  className,
  fit = true,
}: {
  points: MapPoint[];
  center: { lat: number; lng: number };
  zoom?: number;
  className?: string;
  fit?: boolean;
}) {
  const icons = useMemo(() => ({ green: pinIcon("green"), amber: pinIcon("amber"), navy: pinIcon("navy") }), []);
  return (
    <MapContainer center={[center.lat, center.lng]} zoom={zoom} scrollWheelZoom={false} className={className} style={{ height: "100%", width: "100%" }}>
      <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
      {fit ? <FitBounds points={points} /> : null}
      {points.map((p) => (
        <Marker key={p.id} position={[p.lat, p.lng]} icon={icons[p.tone ?? "green"]}>
          <Popup>
            <div style={{ minWidth: 180 }}>
              <p style={{ fontWeight: 700, margin: 0, fontSize: 14 }}>{p.title}</p>
              {p.subtitle ? <p style={{ margin: "4px 0 0", fontSize: 12, opacity: 0.75 }}>{p.subtitle}</p> : null}
              {p.meta ? <p style={{ margin: "4px 0 0", fontSize: 12, fontWeight: 600, color: "#039855" }}>{p.meta}</p> : null}
              {p.href ? (
                <a href={p.href} style={{ display: "inline-block", marginTop: 8, fontSize: 12, fontWeight: 700, color: "#039855" }}>
                  {p.linkLabel ?? "→"}
                </a>
              ) : null}
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

function Recenter({ center }: { center: { lat: number; lng: number } }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng]);
  }, [map, center.lat, center.lng]);
  return null;
}

export function PickerMap({
  value,
  center,
  onPick,
}: {
  value: { lat: number; lng: number } | null;
  center: { lat: number; lng: number };
  onPick: (lat: number, lng: number) => void;
}) {
  const icon = useMemo(() => pinIcon("green"), []);
  const focus = value ?? center;
  return (
    <MapContainer center={[focus.lat, focus.lng]} zoom={13} scrollWheelZoom={false} style={{ height: "100%", width: "100%" }}>
      <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
      <Recenter center={focus} />
      <ClickHandler onPick={onPick} />
      {value ? <Marker position={[value.lat, value.lng]} icon={icon} /> : null}
    </MapContainer>
  );
}

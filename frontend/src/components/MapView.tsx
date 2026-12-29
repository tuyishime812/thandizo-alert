"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, Circle, Polyline, useMap } from "react-leaflet";
import L from "leaflet";

export type MapMarker = {
  position: [number, number];
  title: string;
  description?: string;
  tone?: "danger" | "warn" | "safe" | "info";
};

export type MapLine = {
  positions: [number, number][];
  color?: string;
  label?: string;
};

const toneColor: Record<string, string> = {
  danger: "#d92d20",
  warn: "#d97706",
  safe: "#12805c",
  info: "#1259c3",
};

function makeIcon(color: string) {
  const svg = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="40" viewBox="0 0 28 40">
      <path d="M14 1C7.4 1 2 6.4 2 13c0 9 12 25 12 25s12-16 12-25C26 6.4 20.6 1 14 1z" fill="${color}" stroke="white" stroke-width="2"/>
      <circle cx="14" cy="13" r="5" fill="white"/>
    </svg>`
  );
  return L.icon({
    iconUrl: `data:image/svg+xml;charset=UTF-8,${svg}`,
    iconSize: [28, 40],
    iconAnchor: [14, 40],
    popupAnchor: [0, -34],
  });
}

function makeUserIcon() {
  const svg = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">
      <circle cx="14" cy="14" r="10" fill="#1259c3" fill-opacity="0.2" stroke="#1259c3" stroke-width="2"/>
      <circle cx="14" cy="14" r="5" fill="#1259c3" stroke="white" stroke-width="2"/>
    </svg>`
  );
  return L.icon({
    iconUrl: `data:image/svg+xml;charset=UTF-8,${svg}`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -10],
  });
}

function Recenter({ center, zoom, recenterKey }: { center: [number, number]; zoom: number; recenterKey: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom, { animate: true });
  }, [center, zoom, recenterKey, map]);
  return null;
}

export default function MapView({
  center = [-13.9626, 33.7741],
  zoom = 12,
  markers = [],
  lines = [],
  height = 320,
  showRadius = false,
  userLocation = null,
  userAccuracy = null,
  recenterKey = 0,
}: {
  center?: [number, number];
  zoom?: number;
  markers?: MapMarker[];
  lines?: MapLine[];
  height?: number;
  showRadius?: boolean;
  userLocation?: [number, number] | null;
  userAccuracy?: number | null;
  recenterKey?: number;
}) {
  return (
    <div style={{ height, width: "100%", borderRadius: 14, overflow: "hidden", border: "1px solid var(--line)" }}>
      <MapContainer center={center} zoom={zoom} style={{ height: "100%", width: "100%" }} scrollWheelZoom={false}>
        <Recenter center={center} zoom={zoom} recenterKey={recenterKey} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {lines.map((line, i) => (
          <Polyline
            key={`line-${i}`}
            positions={line.positions}
            pathOptions={{ color: line.color || "#1259c3", weight: 5, opacity: 0.85 }}
          />
        ))}
        {userLocation && (
          <>
            <Marker position={userLocation} icon={makeUserIcon()}>
              <Popup>
                <strong>Your location</strong>
                <div style={{ marginTop: 4 }}>Live GPS position</div>
              </Popup>
            </Marker>
            {userAccuracy ? (
              <Circle
                center={userLocation}
                radius={Math.min(userAccuracy, 2000)}
                pathOptions={{ color: "#1259c3", fillColor: "#1259c3", fillOpacity: 0.08, weight: 1.5 }}
              />
            ) : null}
          </>
        )}
        {markers.map((m, i) => {
          const color = toneColor[m.tone || "info"] || toneColor.info;
          return (
            <span key={`${m.title}-${i}`}>
              <Marker position={m.position} icon={makeIcon(color)}>
                <Popup>
                  <strong>{m.title}</strong>
                  {m.description ? <div style={{ marginTop: 4 }}>{m.description}</div> : null}
                </Popup>
              </Marker>
              {showRadius && (
                <Circle
                  center={m.position}
                  radius={700}
                  pathOptions={{ color, fillColor: color, fillOpacity: 0.08, weight: 1.5 }}
                />
              )}
            </span>
          );
        })}
      </MapContainer>
    </div>
  );
}

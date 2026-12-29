"use client";

import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import { useStore } from "@/lib/store";
import type { MapMarker } from "@/components/MapView";

const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => <div className="skeleton" style={{ height: 340, borderRadius: 14 }} />,
});

const AREAS = [
  { name: "Area 23", risk: "High", count: 18, note: "Theft reports most common between 18:00-22:00.", color: "badge-danger", position: [-14.0035, 33.7835] as [number, number], tone: "danger" as const },
  { name: "Kawale", risk: "Medium", count: 11, note: "Night break-ins reported. Stay alert after dark.", color: "badge-warn", position: [-13.9830, 33.8030] as [number, number], tone: "warn" as const },
  { name: "City Centre", risk: "Medium", count: 6, note: "Phone snatching reported in busy areas.", color: "badge-warn", position: [-13.9626, 33.7741] as [number, number], tone: "warn" as const },
  { name: "Area 25", risk: "Low", count: 2, note: "Few reports this period.", color: "badge-safe", position: [-13.8930, 33.7745] as [number, number], tone: "safe" as const },
];

const markers: MapMarker[] = AREAS.map((a) => ({
  position: a.position,
  title: a.name,
  description: `${a.risk} risk • ${a.count} reports (sample)`,
  tone: a.tone,
}));

export default function SafetyPage() {
  const { user } = useStore();
  const back = user?.role === "official" ? "/dashboard" : "/home";
  const [center, setCenter] = useState<[number, number]>([-13.9626, 33.7850]);
  const [zoom, setZoom] = useState(12);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [locStatus, setLocStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [locError, setLocError] = useState<string | null>(null);
  const [recenterKey, setRecenterKey] = useState(0);

  const useMyLocation = () => {
    setLocError(null);
    if (!("geolocation" in navigator)) {
      setLocStatus("error");
      setLocError("GPS/location is not supported on this device.");
      return;
    }
    setLocStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserLocation(next);
        setAccuracy(pos.coords.accuracy);
        setCenter(next);
        setZoom(15);
        setRecenterKey((k) => k + 1);
        setLocStatus("ready");
      },
      (err) => {
        setLocStatus("error");
        if (err.code === err.PERMISSION_DENIED) {
          setLocError("Location permission denied. Please allow location access and try again.");
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setLocError("Your location could not be determined. Please try again.");
        } else if (err.code === err.TIMEOUT) {
          setLocError("Location request timed out. Please try again.");
        } else {
          setLocError("Unable to get your location. Please try again.");
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    );
  };

  return (
    <AppShell title="Safe places" subtitle="Community safety information based on sample report data.">
      <BackButton fallback={back} label="Back" />

      <div className="c">
        <p className="fw-700 mb-0">Data period: July - December (sample)</p>
        <p className="field-hint mb-0">
          Confidence: low. This is demonstration data only. No area is guaranteed safe or dangerous.
        </p>
      </div>

      <div className="c map-card">
        <div className="section-head" style={{ marginTop: 0 }}>
          <h2 className="mt-0 mb-0">Live area map</h2>
          <span className="pill">Lilongwe</span>
        </div>
        <p className="field-hint" style={{ marginTop: 0, marginBottom: 10 }}>
          Real map (OpenStreetMap). Uses your phone&apos;s GPS for your live location (not IP location).
        </p>

        <MapView
          center={center}
          zoom={zoom}
          markers={markers}
          height={340}
          showRadius
          userLocation={userLocation}
          userAccuracy={accuracy}
          recenterKey={recenterKey}
        />

        <div className="row mt-8">
          <button type="button" className="p" onClick={useMyLocation} disabled={locStatus === "loading"} style={{ marginTop: 0 }}>
            {locStatus === "loading" ? "Locating..." : "Use my location"}
          </button>
          <button
            type="button"
            className="btn-secondary"
            style={{ marginTop: 0 }}
            onClick={() => { setCenter([-13.9626, 33.7850]); setZoom(12); setRecenterKey((k) => k + 1); }}
          >
            Reset view
          </button>
        </div>

        {locStatus === "ready" && userLocation && (
          <p className="field-hint" style={{ marginBottom: 0 }}>
            <span className="fw-700" style={{ color: "var(--green)" }}>Location found.</span>{" "}
            {accuracy ? `Accuracy ~${Math.round(accuracy)} m.` : ""}
          </p>
        )}
        {locError && <p className="error-text" style={{ marginBottom: 0 }}>{locError}</p>}

        <div className="row mt-8">
          <Link href="/routes" className="tile-link" style={{ display: "inline-flex", flex: 1, padding: 12, textAlign: "center", justifyContent: "center", border: "1px solid var(--line)", borderRadius: 12, textDecoration: "none", color: "var(--ink)", fontWeight: 700 }}>Find a safer route</Link>
          <Link href="/nearby" className="tile-link" style={{ display: "inline-flex", flex: 1, padding: 12, textAlign: "center", justifyContent: "center", border: "1px solid var(--line)", borderRadius: 12, textDecoration: "none", color: "var(--ink)", fontWeight: 700 }}>Police & hospitals</Link>
        </div>
      </div>

      {AREAS.map((a) => (
        <div className="c" key={a.name}>
          <div className="status-line">
            <div>
              <div className="fw-700">{a.name}</div>
              <div className="meta">{a.count} reports this period</div>
            </div>
            <span className={`fw-700 ${a.color}`}>{a.risk} risk</span>
          </div>
          <p className="m small" style={{ marginTop: 8, marginBottom: 0 }}>{a.note}</p>
        </div>
      ))}
    </AppShell>
  );
}

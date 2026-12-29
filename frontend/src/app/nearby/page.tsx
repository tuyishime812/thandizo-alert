"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import type { MapMarker } from "@/components/MapView";

const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => <div className="skeleton" style={{ height: 320, borderRadius: 14 }} />,
});

const PLACES = [
  { name: "Lilongwe Police Station", area: "Area 3 / City Centre", type: "Police", position: [-13.9589, 33.7872] as [number, number], tone: "info" as const },
  { name: "Kawale Police Post", area: "Kawale", type: "Police", position: [-13.9824, 33.8008] as [number, number], tone: "info" as const },
  { name: "Kamuzu Central Hospital", area: "City Centre", type: "Hospital", position: [-13.9763, 33.7866] as [number, number], tone: "safe" as const },
  { name: "Area 25 Health Centre", area: "Area 25", type: "Clinic", position: [-13.8925, 33.7718] as [number, number], tone: "safe" as const },
];

const markers: MapMarker[] = PLACES.map((p) => ({
  position: p.position,
  title: p.name,
  description: `${p.type} • ${p.area}`,
  tone: p.tone,
}));

export default function NearbyPage() {
  const [center, setCenter] = useState<[number, number]>([-13.955, 33.785]);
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
        setZoom(14);
        setRecenterKey((k) => k + 1);
        setLocStatus("ready");
      },
      (err) => {
        setLocStatus("error");
        setLocError(
          err.code === err.PERMISSION_DENIED
            ? "Location permission denied. Please allow location access and try again."
            : "Unable to get your location. Please try again."
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    );
  };

  return (
    <AppShell title="Police & hospitals" subtitle="Nearby emergency services (sample directory).">
      <BackButton fallback="/safety" label="Back" />

      <div className="c">
        <div className="section-head" style={{ marginTop: 0 }}>
          <h2 className="mt-0 mb-0">Map</h2>
          <span className="pill">Lilongwe</span>
        </div>
        <p className="field-hint" style={{ marginTop: 0, marginBottom: 10 }}>
          Real map showing key service locations. Uses your phone&apos;s GPS for your live location (not IP location).
        </p>
        <MapView center={center} zoom={zoom} markers={markers} height={320} userLocation={userLocation} userAccuracy={accuracy} recenterKey={recenterKey} />
        <div className="row mt-8">
          <button type="button" className="p" onClick={useMyLocation} disabled={locStatus === "loading"} style={{ marginTop: 0 }}>
            {locStatus === "loading" ? "Locating..." : "Use my location"}
          </button>
          <button type="button" className="btn-secondary" style={{ marginTop: 0 }} onClick={() => { setCenter([-13.955, 33.785]); setZoom(12); setRecenterKey((k) => k + 1); }}>
            Reset view
          </button>
        </div>
        {locStatus === "ready" && <p className="field-hint mb-0"><span className="fw-700" style={{ color: "var(--green)" }}>Location found.</span>{accuracy ? ` Accuracy ~${Math.round(accuracy)} m.` : ""}</p>}
        {locError && <p className="error-text mb-0">{locError}</p>}
      </div>

      {PLACES.map((p) => (
        <div className="c" key={p.name}>
          <div className="fw-700">{p.name}</div>
          <div className="meta">{p.type} • {p.area}</div>
          <p className="field-hint mb-0">Contact details will be available in the production version.</p>
        </div>
      ))}

      <div className="c">
        <p className="field-hint mb-0">
          <strong>Note:</strong> This is a sample directory. Production deployment should integrate verified facility data from relevant authorities.
        </p>
      </div>
    </AppShell>
  );
}

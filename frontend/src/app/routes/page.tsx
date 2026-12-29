"use client";

import dynamic from "next/dynamic";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import type { MapLine, MapMarker } from "@/components/MapView";

const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => <div className="skeleton" style={{ height: 320, borderRadius: 14 }} />,
});

const markers: MapMarker[] = [
  { position: [-13.9830, 33.8030], title: "Start: Kawale", description: "Starting point", tone: "info" },
  { position: [-13.9589, 33.7872], title: "Destination: City Centre", description: "Destination", tone: "safe" },
  { position: [-14.0035, 33.7835], title: "Higher-risk area (sample)", description: "Area 23 - use caution", tone: "danger" },
];

const lines: MapLine[] = [
  {
    label: "Route A (recommended)",
    color: "#12805c",
    positions: [
      [-13.9830, 33.8030],
      [-13.9750, 33.7920],
      [-13.9665, 33.7890],
      [-13.9589, 33.7872],
    ],
  },
  {
    label: "Route B (shortcut)",
    color: "#d97706",
    positions: [
      [-13.9830, 33.8030],
      [-13.9920, 33.7920],
      [-13.9950, 33.7850],
      [-13.9750, 33.7830],
      [-13.9589, 33.7872],
    ],
  },
];

export default function RoutesPage() {
  return (
    <AppShell title="Safer routes" subtitle="Sample route suggestions based on reported incidents.">
      <BackButton fallback="/safety" label="Back" />

      <div className="c">
        <div className="section-head" style={{ marginTop: 0 }}>
          <h2 className="mt-0 mb-0">Route map</h2>
          <span className="pill">Lilongwe</span>
        </div>
        <p className="field-hint" style={{ marginTop: 0, marginBottom: 10 }}>
          Real map with sample route suggestions. Green = recommended, amber = shorter but higher risk.
        </p>
        <MapView center={[-13.9785, 33.7910]} zoom={13} markers={markers} lines={lines} height={340} />
      </div>

      <div className="c">
        <p className="fw-700 mb-0">Route A - Main road (recommended)</p>
        <p className="m small" style={{ marginTop: 6, marginBottom: 0 }}>
          Estimated time: 14 min. Fewer incidents reported along this route in the sample period.
        </p>
        <div className="chip-row">
          <span className="chip">Lower risk</span>
          <span className="chip">Well lit</span>
        </div>
      </div>

      <div className="c">
        <p className="fw-700 mb-0">Route B - Shortcut</p>
        <p className="m small" style={{ marginTop: 6, marginBottom: 0 }}>
          Estimated time: 9 min. Passes near an area with higher reported incidents in the sample period.
        </p>
        <div className="chip-row">
          <span className="chip">Faster</span>
          <span className="chip">Higher risk area</span>
        </div>
      </div>

      <div className="c">
        <p className="field-hint mb-0">
          <strong>Note:</strong> Routes are illustrative samples only. In production, this feature will use verified map data and real-time safety indicators.
        </p>
      </div>
    </AppShell>
  );
}

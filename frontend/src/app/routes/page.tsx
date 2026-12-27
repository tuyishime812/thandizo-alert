"use client";

import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";

export default function RoutesPage() {
  return (
    <AppShell title="Safer routes" subtitle="Sample route suggestions based on reported incidents.">
      <BackButton fallback="/safety" label="Back" />

      <div className="c">
        <p className="fw-700 mb-0">Route A — Main road (recommended)</p>
        <p className="m small" style={{ marginTop: 6, marginBottom: 0 }}>
          Estimated time: 14 min. Fewer incidents reported along this route in the sample period.
        </p>
        <div className="chip-row">
          <span className="chip">Lower risk</span>
          <span className="chip">Well lit</span>
        </div>
      </div>

      <div className="c">
        <p className="fw-700 mb-0">Route B — Shortcut</p>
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

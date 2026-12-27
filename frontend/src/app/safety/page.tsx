"use client";

import Link from "next/link";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import { useStore } from "@/lib/store";

const AREAS = [
  { name: "Area 23", risk: "High", count: 18, note: "Theft reports most common between 18:00–22:00.", color: "badge-danger" },
  { name: "Kawale", risk: "Medium", count: 11, note: "Night break-ins reported. Stay alert after dark.", color: "badge-warn" },
  { name: "City Centre", risk: "Medium", count: 6, note: "Phone snatching reported in busy areas.", color: "badge-warn" },
  { name: "Area 25", risk: "Low", count: 2, note: "Few reports this period.", color: "badge-safe" },
];

export default function SafetyPage() {
  const { user } = useStore();
  const back = user?.role === "official" ? "/dashboard" : "/home";
  return (
    <AppShell title="Safe places" subtitle="Community safety information based on sample report data.">
      <BackButton fallback={back} label="Back" />

      <div className="c">
        <p className="fw-700 mb-0">Data period: July – December (sample)</p>
        <p className="field-hint mb-0">
          Confidence: low. This is demonstration data only. No area is guaranteed safe or dangerous.
        </p>
      </div>

      <div className="c map-card">
        <h2 className="mt-0">Area overview (schematic)</h2>
        <svg viewBox="0 0 320 190" role="img" aria-label="Schematic safety map showing sample risk levels by area">
          <rect x="0" y="0" width="320" height="190" rx="12" fill="transparent" />
          <path d="M25 155L95 65L185 115L285 45" fill="none" stroke="var(--line)" strokeWidth="8" strokeLinecap="round" />
          {[
            { x: 25, y: 155, color: "var(--green)", label: "Area 25" },
            { x: 95, y: 65, color: "var(--red)", label: "Area 23" },
            { x: 185, y: 115, color: "var(--amber)", label: "Kawale" },
            { x: 285, y: 45, color: "var(--amber)", label: "City Centre" },
          ].map((p) => (
            <g key={p.label}>
              <circle cx={p.x} cy={p.y} r="16" fill={p.color} opacity="0.85" />
              <text x={p.x} y={p.y + 30} textAnchor="middle" fontSize="11" fill="var(--ink)">{p.label}</text>
            </g>
          ))}
          <text x="135" y="58" fontSize="18" aria-hidden="true">🚓</text>
          <text x="225" y="132" fontSize="18" aria-hidden="true">🏥</text>
        </svg>
        <p className="field-hint">Schematic only — not a real map or real-time location data.</p>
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

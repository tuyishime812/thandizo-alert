"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import { useStore } from "@/lib/store";
import { get, post } from "@/lib/api";
import type { Report, Stats } from "@/lib/types";

export default function StatisticsPage() {
  const { user, say } = useStore();
  const [reports, setReports] = useState<Report[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  const isPolice = user?.role === "official" && user.department === "Police";
  const isAdmin = user?.role === "official" && user.department === "Administrator";
  const canVerify = isPolice || isAdmin;
  const isDistrict = user?.department === "District admin";

  const load = async () => {
    setLoading(true);
    try {
      const [r, s] = await Promise.all([get<Report[]>("/reports"), get<Stats>("/stats")]);
      setReports(r);
      setStats(s);
    } catch (err: any) {
      say(err?.message || "Failed to load statistics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line

  const verify = async (id: number) => {
    setBusyId(id);
    try {
      await post(`/reports/${id}/verify`);
      say("Report verified.");
      await load();
    } catch (err: any) {
      say(err?.message || "Could not verify report.");
    } finally {
      setBusyId(null);
    }
  };

  const maxKind = Math.max(1, ...(stats?.reports_by_kind.map((k) => k.count) || [1]));
  const maxMonth = Math.max(1, ...(stats?.monthly_trend.map((m) => m.count) || [1]));

  return (
    <AppShell title="Statistics" subtitle="Incident reports and trends (aggregated).">
      <BackButton fallback="/dashboard" label="Back" />

      {loading ? <div className="loading">Loading statistics...</div> : (
        <>
          <div className="c">
            <h2 className="mt-0">6-month report trend</h2>
            {stats && stats.monthly_trend.length > 0 ? (
              <div style={{ display: "flex", gap: 8, alignItems: "end", height: 140, marginTop: 12 }}>
                {stats.monthly_trend.map((m) => (
                  <div key={m.label} style={{ flex: 1, textAlign: "center", fontSize: 11 }}>
                    <div className="small m" style={{ marginBottom: 4 }}>{m.count}</div>
                    <div style={{ height: Math.max(4, (m.count / maxMonth) * 100), background: "var(--blue)", borderRadius: 6 }} aria-label={`${m.label}: ${m.count}`} />
                    <div style={{ marginTop: 6, color: "var(--mute)" }}>{m.label}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="m small">No trend data yet.</p>
            )}
            <p className="field-hint mb-0">Based on submitted reports by month.</p>
          </div>

          <div className="c">
            <h2 className="mt-0">Reports by type</h2>
            {(!stats || stats.reports_by_kind.length === 0) && <p className="m small">No reports yet.</p>}
            {stats?.reports_by_kind.map((k) => (
              <div key={k.kind} style={{ marginTop: 10 }}>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <span className="small">{k.kind}</span>
                  <span className="small m">{k.count}</span>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${(k.count / maxKind) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="c">
            <h2 className="mt-0">Reports by area</h2>
            {(!stats || stats.reports_by_area.length === 0) && <p className="m small">No reports yet.</p>}
            {stats?.reports_by_area.map((a) => (
              <div key={a.area} className="list-item" style={{ display: "flex", justifyContent: "space-between" }}>
                <span>{a.area}</span>
                <span className="fw-700">{a.count}</span>
              </div>
            ))}
          </div>

          <h2>Recent reports</h2>
          {reports.length === 0 && <div className="c empty"><p className="fw-700">No reports submitted yet.</p></div>}
          {reports.map((r) => (
            <div className="c" key={r.id}>
              <div className="status-line">
                <div>
                  <div className="fw-700">{r.kind} — {r.area}</div>
                  <div className="meta">{new Date(r.created_at).toLocaleString()}{r.anonymous ? " · Anonymous" : ""}</div>
                </div>
                {r.verified && <span className="tag resolved">Verified</span>}
              </div>
              {!isDistrict && <p className="small" style={{ marginTop: 8, marginBottom: 0 }}>{r.description}</p>}
              {isDistrict && <p className="small m" style={{ marginTop: 8, marginBottom: 0 }}>Details hidden in district aggregate view.</p>}
              {canVerify && !r.verified && (
                <button className="btn-secondary mt-8" disabled={busyId === r.id} onClick={() => verify(r.id)}>
                  {busyId === r.id ? "Verifying..." : "Mark as verified"}
                </button>
              )}
            </div>
          ))}
        </>
      )}
    </AppShell>
  );
}

"use client";

import { useEffect, useState, useCallback } from "react";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import { useStore } from "@/lib/store";
import { get, post } from "@/lib/api";
import type { Alert } from "@/lib/types";

function statusClass(s: string) {
  return s.toLowerCase();
}

function progressValue(s: string) {
  if (s === "Dispatched") return 2;
  if (s === "Resolved") return 3;
  if (s === "Cancelled") return 0;
  return 1; // New
}

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export default function AlertsPage() {
  const { user, say } = useStore();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await get<Alert[]>("/alerts");
      setAlerts(data);
    } catch (err: any) {
      setError(err?.message || "Failed to load alerts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const act = async (id: number, action: "dispatch" | "resolve" | "cancel") => {
    setBusyId(id);
    try {
      if (action === "cancel") {
        await post(`/alerts/${id}/cancel`);
        say("Request cancelled.");
      } else if (action === "dispatch") {
        await post(`/alerts/${id}/status`, { status: "Dispatched" });
        say("Team dispatched.");
      } else {
        await post(`/alerts/${id}/status`, { status: "Resolved" });
        say("Alert marked as resolved.");
      }
      await load();
    } catch (err: any) {
      say(err?.message || "Action failed.");
    } finally {
      setBusyId(null);
    }
  };

  const isOfficial = user?.role === "official";

  return (
    <AppShell title={isOfficial ? "Alerts" : "My requests"} subtitle={isOfficial ? "Review and respond to incoming requests." : "Track the status of your requests."}>
      <BackButton fallback={isOfficial ? "/dashboard" : "/home"} label="Back" />

      <div className="row" style={{ marginBottom: 10 }}>
        <div />
        <button className="btn-secondary auto" onClick={() => { setLoading(true); load(); }} style={{ width: "auto" }}>
          Refresh
        </button>
      </div>

      {loading && <div className="loading">Loading requests...</div>}
      {error && <p className="error-text" role="alert">{error}</p>}

      {!loading && alerts.length === 0 && (
        <div className="c empty">
          <p className="fw-700">No requests yet.</p>
          <p className="m small mb-0">
            {isOfficial ? "New requests assigned to your department will appear here." : "When you submit a request, you will be able to track it here."}
          </p>
        </div>
      )}

      {alerts.map((a) => (
        <div className="c" key={a.id}>
          <div className="status-line">
            <div className="left">
              <span className={`tag ${statusClass(a.status)}`}>{a.status}</span>
              <div className="fw-700" style={{ fontSize: 16 }}>{a.type}</div>
              <div className="meta">{a.ref} · {a.location} · {formatTime(a.created_at)}</div>
            </div>
          </div>

          {a.note && <p style={{ marginTop: 10, marginBottom: 0 }}>{a.note}</p>}

          <div style={{ marginTop: 10 }}>
            <div className="small m">Progress</div>
            <progress className="progress" max={3} value={progressValue(a.status)} aria-label={`Progress: ${a.status}`} />
            <div className="chip-row">
              <span className="chip">1. Received</span>
              <span className="chip">2. Dispatched</span>
              <span className="chip">3. Resolved</span>
            </div>
          </div>

          {a.wait_seconds != null && (
            <p className="field-hint">Dispatch time: {a.wait_seconds} seconds</p>
          )}

          {isOfficial && a.status === "New" && (
            <button className="p mt-8" disabled={busyId === a.id} onClick={() => act(a.id, "dispatch")}>
              {busyId === a.id ? "Updating..." : "Dispatch team"}
            </button>
          )}
          {isOfficial && a.status === "Dispatched" && (
            <button className="p mt-8" disabled={busyId === a.id} onClick={() => act(a.id, "resolve")}>
              {busyId === a.id ? "Updating..." : "Mark as resolved"}
            </button>
          )}
          {!isOfficial && a.status === "New" && (
            <button className="btn-danger mt-8" disabled={busyId === a.id} onClick={() => act(a.id, "cancel")}>
              {busyId === a.id ? "Cancelling..." : "Cancel request"}
            </button>
          )}

          {!isOfficial && a.status === "Dispatched" && (
            <div className="notice-box" style={{ marginTop: 12 }}>
              <strong>Team on the way</strong>
              <div style={{ position: "relative", height: 28, borderBottom: "3px dashed var(--line)", marginTop: 8, overflow: "hidden" }}>
                <span className="drive-icon" aria-hidden="true">🚗</span>
              </div>
              <p className="field-hint mb-0">Simulated tracking for demonstration only — not a real location.</p>
            </div>
          )}
        </div>
      ))}
    </AppShell>
  );
}

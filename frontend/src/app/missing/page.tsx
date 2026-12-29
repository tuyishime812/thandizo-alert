"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import { useStore } from "@/lib/store";
import { get, post, patch } from "@/lib/api";
import type { MissingPerson } from "@/lib/types";

function fmt(iso: string) {
  try { return new Date(iso).toLocaleString(); } catch { return iso; }
}

const STATUS_OPTIONS = ["Awaiting verification", "Verified", "Found", "Closed"] as const;

export default function MissingPage() {
  const { user, say } = useStore();
  const [items, setItems] = useState<MissingPerson[]>([]);
  const [name, setName] = useState("");
  const [lastSeen, setLastSeen] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canManage = user?.role === "official" && (user.department === "Police" || user.department === "Administrator");

  const load = async () => {
    try { setItems(await get<MissingPerson[]>("/missing")); }
    catch (err: any) { setError(err?.message || "Failed to load reports."); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !lastSeen.trim()) { setError("Please enter the person's name and last seen details."); return; }
    setBusy(true);
    try {
      await post("/missing", { name: name.trim(), last_seen: lastSeen.trim() });
      setName(""); setLastSeen("");
      say("Missing person report submitted for police verification.");
      await load();
    } catch (err: any) {
      setError(err?.message || "Could not submit report.");
    } finally { setBusy(false); }
  };

  const updateStatus = async (id: number, status: string) => {
    setBusyId(id);
    try {
      await patch(`/missing/${id}/status`, { status });
      say(`Status updated to ${status}.`);
      await load();
    } catch (err: any) {
      say(err?.message || "Could not update status.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AppShell title="Missing persons" subtitle="Report a missing person. Reports are reviewed by police.">
      <BackButton fallback={user?.role === "official" ? "/dashboard" : "/home"} label="Back" />

      {!canManage && (
        <form className="c" onSubmit={submit}>
          <h2 className="mt-0">Report a missing person</h2>
          <p className="m small">Provide accurate details. Reports are sent for police verification.</p>
          <label htmlFor="mname">Full name of missing person</label>
          <input id="mname" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" maxLength={200} />
          <label htmlFor="mlast">Last seen (place and date/time)</label>
          <input id="mlast" value={lastSeen} onChange={(e) => setLastSeen(e.target.value)} placeholder="e.g. Kawale market, 25 Dec 2026, 4:00 PM" maxLength={300} />
          <p className="field-hint">False reports may be investigated.</p>
          {error && <p className="error-text" role="alert">{error}</p>}
          <button type="submit" className="p mt-16" disabled={busy}>{busy ? "Submitting..." : "Submit for police verification"}</button>
        </form>
      )}

      <div className="section-head">
        <h2>Submitted reports</h2>
        <button className="btn-secondary btn-sm" onClick={() => { setLoading(true); load(); }}>Refresh</button>
      </div>

      {loading && <div className="loading">Loading...</div>}
      {!loading && items.length === 0 && (
        <div className="c empty">
          <p className="fw-700">No missing person reports.</p>
          <p className="m small mb-0">Submitted reports will appear here.</p>
        </div>
      )}
      {items.map((m) => (
        <div className="c" key={m.id}>
          <div className="status-line">
            <div>
              <div className="fw-700">{m.name}</div>
              <div className="meta">Last seen: {m.last_seen}</div>
            </div>
            <span className="chip">{m.status}</span>
          </div>
          <p className="field-hint">Reported {fmt(m.created_at)}</p>

          {canManage && (
            <div style={{ marginTop: 10 }}>
              <label htmlFor={`status-${m.id}`} className="small m">Update status</label>
              <div className="row">
                <select id={`status-${m.id}`} defaultValue={m.status} disabled={busyId === m.id} onChange={(e) => updateStatus(m.id, e.target.value)}>
                  {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
          )}
        </div>
      ))}
    </AppShell>
  );
}

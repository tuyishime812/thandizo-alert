"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import { useStore } from "@/lib/store";
import { get, post } from "@/lib/api";
import type { Patrol } from "@/lib/types";

const AREAS = ["Area 23", "Area 25", "Kawale", "City Centre", "Old Town"];

export default function PatrolsPage() {
  const { user, say } = useStore();
  const [items, setItems] = useState<Patrol[]>([]);
  const [area, setArea] = useState(AREAS[0]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allowed = user?.role === "official" && (user.department === "Police" || user.department === "Administrator");

  const load = async () => {
    if (!allowed) { setLoading(false); return; }
    try { setItems(await get<Patrol[]>("/patrols")); }
    catch (err: any) { setError(err?.message || "Failed to load patrols."); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await post("/patrols", { area });
      say(`Patrol assigned to ${area}.`);
      await load();
    } catch (err: any) { setError(err?.message || "Could not assign patrol."); }
    finally { setBusy(false); }
  };

  return (
    <AppShell title="Patrols" subtitle="Assign and view patrol areas.">
      <BackButton fallback="/dashboard" label="Back" />
      {!allowed ? (
        <div className="c"><p className="error-text">Access restricted.</p></div>
      ) : (
        <>
          <form className="c" onSubmit={submit}>
            <h2 className="mt-0">Assign a patrol</h2>
            <label htmlFor="area">Patrol area</label>
            <select id="area" value={area} onChange={(e) => setArea(e.target.value)}>
              {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
            {error && <p className="error-text" role="alert">{error}</p>}
            <button type="submit" className="p mt-16" disabled={busy}>{busy ? "Assigning..." : "Assign patrol"}</button>
          </form>

          <h2>Assigned patrols</h2>
          {loading && <div className="loading">Loading...</div>}
          {!loading && items.length === 0 && <div className="c empty"><p className="fw-700">No patrols assigned yet.</p></div>}
          {items.map((p, i) => (
            <div className="c" key={p.id}>
              <div className="fw-700">Patrol #{items.length - i}: {p.area}</div>
              <div className="meta">Assigned by {p.assigned_by} · {new Date(p.created_at).toLocaleString()}</div>
            </div>
          ))}
        </>
      )}
    </AppShell>
  );
}

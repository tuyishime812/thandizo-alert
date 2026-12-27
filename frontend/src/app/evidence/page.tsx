"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import { useStore } from "@/lib/store";
import { get, post } from "@/lib/api";
import type { Evidence } from "@/lib/types";

export default function EvidencePage() {
  const { user, say } = useStore();
  const [items, setItems] = useState<Evidence[]>([]);
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allowed = user?.role === "official" && (user.department === "Police" || user.department === "Administrator");

  const load = async () => {
    if (!allowed) { setLoading(false); return; }
    try { setItems(await get<Evidence[]>("/evidence")); }
    catch (err: any) { setError(err?.message || "Failed to load evidence."); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!description.trim()) { setError("Enter a case reference and description."); return; }
    setBusy(true);
    try {
      await post("/evidence", { description: description.trim(), filename: "" });
      setDescription("");
      say("Evidence record added.");
      await load();
    } catch (err: any) { setError(err?.message || "Could not add evidence."); }
    finally { setBusy(false); }
  };

  return (
    <AppShell title="Evidence log" subtitle="Record evidence items for cases (authorized personnel only).">
      <BackButton fallback="/dashboard" label="Back" />
      {!allowed ? (
        <div className="c"><p className="error-text">Access restricted.</p></div>
      ) : (
        <>
          <form className="c" onSubmit={submit}>
            <h2 className="mt-0">Add evidence</h2>
            <label htmlFor="desc">Case reference and description</label>
            <textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. CR-2026-00123 — Phone recovered from scene" maxLength={2000} />
            <label htmlFor="file">File (demo)</label>
            <input id="file" type="file" />
            <p className="field-hint">File upload is not connected in this demo. Production will use secure, access-controlled storage.</p>
            {error && <p className="error-text" role="alert">{error}</p>}
            <button type="submit" className="p mt-16" disabled={busy}>{busy ? "Saving..." : "Add evidence"}</button>
          </form>

          <h2>Recorded evidence</h2>
          {loading && <div className="loading">Loading...</div>}
          {!loading && items.length === 0 && <div className="c empty"><p className="fw-700">No evidence recorded yet.</p></div>}
          {items.map((ev) => (
            <div className="c" key={ev.id}>
              <p style={{ marginBottom: 6 }}>{ev.description}</p>
              <div className="meta">Added by {ev.added_by} · {new Date(ev.created_at).toLocaleString()}</div>
            </div>
          ))}
        </>
      )}
    </AppShell>
  );
}

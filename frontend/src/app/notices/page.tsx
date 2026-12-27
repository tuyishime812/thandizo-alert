"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import { useStore } from "@/lib/store";
import { get, post } from "@/lib/api";
import type { Notice } from "@/lib/types";

function fmt(iso: string) {
  try { return new Date(iso).toLocaleString(); } catch { return iso; }
}

export default function NoticesPage() {
  const { user, say } = useStore();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canPost = user?.role === "official" && (user.department === "Police" || user.department === "Administrator");

  const load = async () => {
    try {
      setNotices(await get<Notice[]>("/notices"));
    } catch (err: any) {
      setError(err?.message || "Failed to load notices.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!message.trim()) { setError("Enter a notice message."); return; }
    setBusy(true);
    try {
      await post("/notices", { message: message.trim() });
      setMessage("");
      say("Notice posted.");
      await load();
    } catch (err: any) {
      setError(err?.message || "Could not post notice.");
    } finally {
      setBusy(false);
    }
  };

  const back = user?.role === "official" ? "/dashboard" : "/home";

  return (
    <AppShell title="Community notices" subtitle="Official updates and safety information for the community.">
      <BackButton fallback={back} label="Back" />

      {canPost && (
        <form className="c" onSubmit={submit}>
          <h2 className="mt-0">Post a notice</h2>
          <label htmlFor="notice">Message to the community</label>
          <textarea id="notice" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write a clear, factual notice..." maxLength={2000} />
          {error && <p className="error-text" role="alert">{error}</p>}
          <button type="submit" className="p mt-16" disabled={busy}>{busy ? "Posting..." : "Post notice"}</button>
        </form>
      )}

      {!canPost && error && <p className="error-text" role="alert">{error}</p>}

      <h2>Recent notices</h2>
      {loading && <div className="loading">Loading notices...</div>}
      {!loading && notices.length === 0 && (
        <div className="c empty">
          <p className="fw-700">No notices yet.</p>
          <p className="m small mb-0">Official community notices will appear here.</p>
        </div>
      )}
      {notices.map((n) => (
        <div className="c" key={n.id}>
          <p style={{ marginBottom: 8 }}>{n.message}</p>
          <div className="meta">Posted by {n.author || "Official"} · {fmt(n.created_at)}</div>
        </div>
      ))}
    </AppShell>
  );
}

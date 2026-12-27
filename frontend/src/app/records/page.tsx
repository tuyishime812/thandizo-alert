"use client";

import { useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import { useStore } from "@/lib/store";
import { get } from "@/lib/api";
import type { RecordItem } from "@/lib/types";

export default function RecordsPage() {
  const { user, say } = useStore();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<RecordItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allowed = user?.role === "official" && (user.department === "Police" || user.department === "Administrator");

  const search = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!q.trim()) { setError("Enter a name or case number to search."); return; }
    setError(null);
    setLoading(true);
    try {
      const data = await get<RecordItem[]>(`/records?q=${encodeURIComponent(q.trim())}`);
      setResults(data);
      setSearched(true);
    } catch (err: any) {
      setError(err?.message || "Search failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell title="Records" subtitle="Search and manage case records (authorized personnel only).">
      <BackButton fallback="/dashboard" label="Back" />

      {!allowed ? (
        <div className="c">
          <p className="error-text">Access restricted. Only authorized police personnel can view records.</p>
        </div>
      ) : (
        <>
          <form className="c" onSubmit={search}>
            <h2 className="mt-0">Search records</h2>
            <label htmlFor="q">Name or case number</label>
            <input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. Jane Doe or TA-0001" maxLength={120} />
            {error && <p className="error-text" role="alert">{error}</p>}
            <button type="submit" className="p mt-16" disabled={loading}>{loading ? "Searching..." : "Search"}</button>

            <label htmlFor="photo" style={{ marginTop: 14 }}>Search by photo (demo)</label>
            <input id="photo" type="file" accept="image/*" onChange={() => say("Demo: face matching is not connected. Use name or case number search.")} />
            <p className="field-hint">Photo search is not connected in this demo.</p>
          </form>

          {searched && (
            <div className="c">
              <h2 className="mt-0">Results</h2>
              {results.length === 0 ? (
                <p className="m">No record found.</p>
              ) : (
                results.map((r) => (
                  <div key={r.id} className="list-item">
                    <div className="fw-700">{r.full_name}</div>
                    <div className="meta">{r.case_number} · {r.status}</div>
                    <p className="small" style={{ marginTop: 6, marginBottom: 0 }}>{r.offence || "No offence specified"}</p>
                    <p className="field-hint mb-0">This is a record entry. Not a conviction. Family details are restricted.</p>
                  </div>
                ))
              )}
            </div>
          )}

          <Link href="/register" className="p" style={{ display: "block", textAlign: "center", textDecoration: "none", padding: 13, borderRadius: 14, marginTop: 8 }}>
            Register new record
          </Link>

          <div className="c mt-16">
            <h2 className="mt-0">Case history (sample)</h2>
            <p className="m small">Example case: TA-0001 (fictional)</p>
            <ol className="small" style={{ margin: "8px 0 0", paddingLeft: 18, color: "var(--ink)" }}>
              <li>Complaint received</li>
              <li>Statement taken</li>
              <li>Under investigation</li>
              <li>Awaiting court</li>
            </ol>
          </div>
        </>
      )}
    </AppShell>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import { useStore } from "@/lib/store";
import { post } from "@/lib/api";

const AREAS = ["Area 23", "Area 25", "Kawale", "City Centre", "Old Town"];
const KINDS = ["Theft", "Break-in", "Assault", "Suspicious activity", "Missing person", "Flood or weather", "Other"];

type Triage = {
  suggested_kind: string;
  urgency: string;
  urgency_score: number;
  recommended_department: string;
  confidence: number;
  tags: string[];
  rationale: string;
  recommended_action: string;
  disclaimer: string;
};

export default function ReportPage() {
  const { say } = useStore();
  const router = useRouter();
  const [kind, setKind] = useState(KINDS[0]);
  const [area, setArea] = useState(AREAS[0]);
  const [description, setDescription] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [ai, setAi] = useState<Triage | null>(null);
  const [dupBusy, setDupBusy] = useState(false);
  const [dups, setDups] = useState<{ id: number | null; kind: string | null; area: string | null; similarity: number }[] | null>(null);

  const analyze = async () => {
    if (!description.trim()) {
      say("Add a description first so AI can analyze the report.");
      return;
    }
    setAiBusy(true);
    try {
      const res = await post<Triage>("/ai/triage", { text: description.trim(), kind, area });
      setAi(res);
    } catch (err: any) {
      say(err?.message || "AI analysis failed.");
    } finally {
      setAiBusy(false);
    }
  };

  const checkDuplicates = async () => {
    if (!description.trim()) { say("Add a description first to check for similar reports."); return; }
    setDupBusy(true);
    try {
      const res = await post<{ matches: { id: number | null; kind: string | null; area: string | null; similarity: number }[] }>("/ai/duplicate-check", { text: description.trim(), area });
      setDups(res.matches || []);
    } catch (err: any) {
      say(err?.message || "Duplicate check failed.");
    } finally {
      setDupBusy(false);
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!description.trim()) {
      setError("Please describe what happened.");
      return;
    }
    setBusy(true);
    try {
      await post("/reports", { kind, area, description: description.trim(), anonymous });
      say("Report submitted. Thank you for helping keep your community safe.");
      router.push("/home");
    } catch (err: any) {
      setError(err?.message || "Could not submit report.");
    } finally {
      setBusy(false);
    }
  };

  const urgencyColor = (u: string) => {
    if (u === "Critical") return "#b91c1c";
    if (u === "High") return "#d97706";
    if (u === "Medium") return "#2563eb";
    return "#059669";
  };

  return (
    <AppShell title="Report an incident" subtitle="Share information to help authorities respond and identify patterns.">
      <BackButton fallback="/home" label="Back" />

      <form className="c" onSubmit={onSubmit}>
        <label htmlFor="kind">Incident type</label>
        <select id="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
          {KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
        </select>

        <label htmlFor="area">Area</label>
        <select id="area" value={area} onChange={(e) => setArea(e.target.value)}>
          {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>

        <label htmlFor="description">What happened?</label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe the incident, time, and any relevant details."
          maxLength={2000}
          required
        />

        <div className="row mt-8">
          <button type="button" className="btn-secondary" onClick={analyze} disabled={aiBusy}>
            {aiBusy ? "Analyzing..." : "Analyze with AI"}
          </button>
          <button type="button" className="btn-secondary" onClick={checkDuplicates} disabled={dupBusy}>
            {dupBusy ? "Checking..." : "Check duplicates"}
          </button>
        </div>

        {dups !== null && (
          <div className="notice-box" style={{ marginTop: 12 }}>
            <strong>Possible similar reports</strong>
            {dups.length === 0 ? (
              <p className="small m mb-0" style={{ marginTop: 6 }}>No similar recent reports found in this area.</p>
            ) : (
              <div style={{ marginTop: 8 }}>
                {dups.map((d, i) => (
                  <div key={`${d.id}-${i}`} className="list-item" style={{ padding: "8px 0" }}>
                    <div className="small"><strong>#{d.id}</strong> · {d.kind} · {d.area}</div>
                    <div className="meta">Similarity: {Math.round(d.similarity * 100)}%</div>
                  </div>
                ))}
              </div>
            )}
            <p className="field-hint mb-0">Similarity is text-based; verify before treating as duplicate.</p>
          </div>
        )}

        {ai && (
          <div className="notice-box" style={{ marginTop: 12 }}>
            <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
              <strong>AI triage suggestion</strong>
              <span className="chip" style={{ borderColor: urgencyColor(ai.urgency), color: urgencyColor(ai.urgency) }}>
                {ai.urgency} urgency
              </span>
            </div>
            <p className="small" style={{ marginTop: 8, marginBottom: 4 }}>
              <strong>Suggested type:</strong> {ai.suggested_kind} · <strong>Recommended dept:</strong> {ai.recommended_department}
            </p>
            <p className="small" style={{ marginTop: 0, marginBottom: 4 }}>
              <strong>Confidence:</strong> {Math.round(ai.confidence * 100)}% · <strong>Urgency score:</strong> {ai.urgency_score}/100
            </p>
            <p className="small" style={{ marginTop: 0, marginBottom: 4 }}>{ai.rationale}</p>
            <p className="small" style={{ marginTop: 0, marginBottom: 4 }}><strong>Recommended action:</strong> {ai.recommended_action}</p>
            {ai.tags.length > 0 && (
              <div className="chip-row" style={{ marginTop: 6 }}>
                {ai.tags.map((t) => <span key={t} className="chip">{t}</span>)}
              </div>
            )}
            <p className="field-hint mb-0" style={{ marginTop: 8 }}>{ai.disclaimer}</p>
            {ai.suggested_kind !== kind && ai.suggested_kind && (
              <button type="button" className="btn-secondary mt-8" onClick={() => setKind(
                // map canonical back to closest UI option
                ({"Theft / robbery":"Theft","Break-in":"Break-in","Assault":"Assault","Suspicious activity":"Suspicious activity","Missing person":"Missing person","Flood / weather":"Flood or weather"} as Record<string,string>)[ai.suggested_kind] || "Other"
              )}>
                Use suggested type ({ai.suggested_kind})
              </button>
            )}
          </div>
        )}

        <label htmlFor="photo">Photo evidence (optional, demo)</label>
        <input id="photo" type="file" accept="image/*" />
        <p className="field-hint">Photo upload is not connected in this demo. In production, images will be securely uploaded and stored.</p>

        <label style={{ display: "flex", gap: 10, alignItems: "flex-start", marginTop: 14 }}>
          <input
            type="checkbox"
            checked={anonymous}
            onChange={(e) => setAnonymous(e.target.checked)}
            style={{ width: "auto", marginTop: 3 }}
          />
          <span>Submit anonymously (your name will not be attached to this report)</span>
        </label>

        {error && <p className="error-text" role="alert">{error}</p>}

        <button type="submit" className="p mt-16" disabled={busy}>
          {busy ? "Submitting..." : "Submit report"}
        </button>
        <button type="button" className="btn-secondary" onClick={() => router.back()}>
          Cancel
        </button>
      </form>
    </AppShell>
  );
}

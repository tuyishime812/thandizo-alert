"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import { useStore } from "@/lib/store";
import { post } from "@/lib/api";

const AREAS = ["Area 23", "Area 25", "Kawale", "City Centre", "Old Town"];
const KINDS = ["Theft", "Break-in", "Assault", "Suspicious activity", "Missing person", "Flood or weather", "Other"];

export default function ReportPage() {
  const { say } = useStore();
  const router = useRouter();
  const [kind, setKind] = useState(KINDS[0]);
  const [area, setArea] = useState(AREAS[0]);
  const [description, setDescription] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

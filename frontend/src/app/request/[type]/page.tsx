"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import { useStore } from "@/lib/store";
import { post } from "@/lib/api";
import type { Alert } from "@/lib/types";

const AREAS = ["Area 23", "Area 25", "Kawale", "City Centre", "Old Town"];

const PROVIDERS: Record<string, string[]> = {
  Ambulance: ["Nearest hospital", "Central Hospital (sample)", "Area 25 Clinic (sample)"],
  Taxi: ["Nearest driver", "City Cabs (sample)", "Minibus taxi (sample)"],
  Breakdown: ["Nearest mechanic", "Roadside Assist (sample)", "Tow truck (sample)"],
};

const VALID = new Set(["Police", "Security", "Ambulance", "Taxi", "Breakdown", "Fire"]);

export default function RequestPage() {
  const params = useParams<{ type: string }>();
  const rawType = decodeURIComponent(params.type || "");
  const type = VALID.has(rawType) ? rawType : "";
  const router = useRouter();
  const { say, user } = useStore();

  const [location, setLocation] = useState(AREAS[0]);
  const [gps, setGps] = useState("");
  const [note, setNote] = useState("");
  const [category, setCategory] = useState("Threat or attack");
  const [landmark, setLandmark] = useState("");
  const [destination, setDestination] = useState("");
  const [problem, setProblem] = useState("Flat tyre");
  const [provider, setProvider] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiResult, setAiResult] = useState<{ urgency: string; urgency_score: number; recommended_action: string; rationale: string; disclaimer: string } | null>(null);

  const onGps = () => {
    if (!navigator.geolocation) {
      setGps("GPS is not available on this device. Please select your area manually.");
      return;
    }
    setGps("Getting your location...");
    navigator.geolocation.getCurrentPosition(
      (p) => setGps(`GPS coordinates: ${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)}`),
      () => setGps("Could not get GPS location. Please select your area manually."),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const assessUrgency = async () => {
    const text = [note, type === "Police" ? category : "", type === "Breakdown" ? problem : "", landmark, destination].filter(Boolean).join(". ");
    if (!text.trim()) { say("Add some details first so AI can assess urgency."); return; }
    setAiBusy(true);
    try {
      const res = await post<{ urgency: string; urgency_score: number; recommended_action: string; rationale: string; disclaimer: string }>("/ai/triage", {
        text,
        kind: type,
        area: location,
      });
      setAiResult(res);
    } catch (err: any) {
      say(err?.message || "AI assessment failed.");
    } finally {
      setAiBusy(false);
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!type) return;
    setError(null);
    setBusy(true);
    try {
      const parts: string[] = [];
      if (type === "Police") {
        if (category) parts.push(`Category: ${category}`);
        if (landmark.trim()) parts.push(`Landmark: ${landmark.trim()}`);
      }
      if (type === "Taxi") {
        if (destination.trim()) parts.push(`Destination: ${destination.trim()}`);
        if (provider) parts.push(`Provider: ${provider}`);
      }
      if (type === "Breakdown") {
        parts.push(`Problem: ${problem}`);
        if (provider) parts.push(`Provider: ${provider}`);
      }
      if (type === "Ambulance" && provider) {
        parts.push(`Provider: ${provider}`);
      }
      if (note.trim()) parts.push(`Details: ${note.trim()}`);
      if (gps.startsWith("GPS coordinates:")) parts.push(gps);

      const payload = {
        type,
        location,
        note: parts.join(" | "),
      };
      const alert = await post<Alert>("/alerts", payload);
      say(`Request ${alert.ref} submitted. Status: ${alert.status}.`);
      router.push("/alerts");
    } catch (err: any) {
      setError(err?.message || "Could not submit request. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (!type) {
    return (
      <AppShell title="Request" subtitle="Invalid request type">
        <BackButton fallback="/home" />
        <div className="c">
          <p className="m">This request type is not recognized.</p>
          <button className="p" onClick={() => router.push("/home")}>Go to Home</button>
        </div>
      </AppShell>
    );
  }

  const providerList = PROVIDERS[type];

  return (
    <AppShell title={`${type} request`} subtitle="Provide your location and details so responders can assist.">
      <BackButton fallback={user?.role === "official" ? "/dashboard" : "/home"} label="Back" />

      <div className="c">
        <p className="page-sub mb-0">
          {type === "Police" && "Use this for threats, robbery, break-ins, accidents, or other security emergencies."}
          {type === "Ambulance" && "Request medical assistance. For life-threatening emergencies, also call 998."}
          {type === "Fire" && "Report a fire or rescue emergency. For immediate danger, also call 999."}
          {type === "Taxi" && "Request a taxi. A provider can be selected below (sample providers)."}
          {type === "Breakdown" && "Request roadside assistance for a vehicle problem."}
          {type === "Security" && "Request private/community security assistance for your area."}
        </p>
      </div>

      <form className="c" onSubmit={onSubmit}>
        <h2 className="mt-0">Location</h2>

        <label htmlFor="location">Your area</label>
        <select id="location" value={location} onChange={(e) => setLocation(e.target.value)}>
          {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>

        <button type="button" className="btn-secondary" onClick={onGps}>Use my GPS location</button>
        {gps && <p className="field-hint" aria-live="polite">{gps}</p>}

        {type === "Police" && (
          <>
            <label htmlFor="category">Incident category</label>
            <select id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
              {["Threat or attack", "Robbery", "Break-in", "Accident", "Other"].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>

            <label htmlFor="landmark">Nearest landmark (optional)</label>
            <input id="landmark" value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="e.g. near the main market" maxLength={120} />
          </>
        )}

        {type === "Taxi" && (
          <>
            <label htmlFor="destination">Destination (optional)</label>
            <input id="destination" value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Where are you going?" maxLength={120} />
            <div className="notice-box">
              <strong>Estimated fare (sample):</strong> MK 5,000 – MK 7,000
              <div className="field-hint">Actual fare depends on distance and provider.</div>
            </div>
          </>
        )}

        {type === "Breakdown" && (
          <>
            <label htmlFor="problem">Vehicle problem</label>
            <select id="problem" value={problem} onChange={(e) => setProblem(e.target.value)}>
              {["Flat tyre", "Battery", "Engine", "Fuel", "Towing", "Other"].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </>
        )}

        {providerList && (
          <>
            <label htmlFor="provider">Preferred provider (optional)</label>
            <select id="provider" value={provider} onChange={(e) => setProvider(e.target.value)}>
              <option value="">Select a provider</option>
              {providerList.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </>
        )}

        <label htmlFor="note">Extra details (optional)</label>
        <textarea
          id="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Describe what is happening, number of people involved, or any useful details."
          maxLength={1000}
        />

        <button type="button" className="btn-secondary mt-8" onClick={assessUrgency} disabled={aiBusy}>
          {aiBusy ? "Assessing..." : "Assess urgency with AI"}
        </button>

        {aiResult && (
          <div className="notice-box" style={{ marginTop: 12 }}>
            <strong>AI urgency assessment: {aiResult.urgency}</strong> <span className="small m">({aiResult.urgency_score}/100)</span>
            <p className="small" style={{ marginTop: 6, marginBottom: 4 }}>{aiResult.rationale}</p>
            <p className="small" style={{ marginTop: 0, marginBottom: 4 }}><strong>Recommended action:</strong> {aiResult.recommended_action}</p>
            <p className="field-hint mb-0">{aiResult.disclaimer}</p>
          </div>
        )}

        {error && <p className="error-text" role="alert">{error}</p>}

        <button type="submit" className="p mt-16" disabled={busy}>
          {busy ? "Submitting..." : "Submit request"}
        </button>
        <button type="button" className="btn-secondary" onClick={() => router.back()}>
          Cancel
        </button>
      </form>
    </AppShell>
  );
}

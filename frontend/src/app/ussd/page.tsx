"use client";

import { useState } from "react";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import { useStore } from "@/lib/store";
import { post } from "@/lib/api";
import type { Alert } from "@/lib/types";

const AREAS = ["Area 23", "Area 25", "Kawale", "City Centre", "Old Town"];
const MENU = [
  "Emergency SOS",
  "Report a crime",
  "Ambulance",
  "Find police station",
  "Hire a taxi",
  "Roadside help",
  "Check area safety",
  "Emergency contacts",
];

const TYPE_MAP: Record<string, string> = {
  "Emergency SOS": "Police",
  "Ambulance": "Ambulance",
  "Hire a taxi": "Taxi",
  "Roadside help": "Breakdown",
};

export default function UssdPage() {
  const { say } = useStore();
  const [step, setStep] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [screen, setScreen] = useState(
    "THANDIZO ALERT\n" + MENU.map((m, i) => `${i + 1}. ${m}`).join("\n")
  );
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setStep(null);
    setInput("");
    setScreen("THANDIZO ALERT\n" + MENU.map((m, i) => `${i + 1}. ${m}`).join("\n"));
  };

  const onSend = async () => {
    const k = Number(input.trim());
    setInput("");
    if (!step) {
      if (!Number.isInteger(k) || k < 1 || k > MENU.length) {
        setScreen("Invalid selection.\n\n" + "THANDIZO ALERT\n" + MENU.map((m, i) => `${i + 1}. ${m}`).join("\n"));
        return;
      }
      const choice = MENU[k - 1];
      if (choice === "Emergency contacts") {
        setScreen("Emergency contacts:\nPolice: 997\nAmbulance: 998\nFire: 999\n\n0. Back to menu");
        setStep("info");
        return;
      }
      if (choice === "Find police station") {
        setScreen("Police stations (sample):\n1. Lilongwe Police Station - City Centre\n2. Kawale Police Post - Kawale\n\n0. Back to menu");
        setStep("info");
        return;
      }
      if (choice === "Check area safety") {
        setScreen("Select area:\n" + AREAS.map((a, i) => `${i + 1}. ${a}`).join("\n") + "\n\n0. Back to menu");
        setStep("safety");
        return;
      }
      if (choice === "Report a crime") {
        setScreen("To report a crime, please use the Report Incident form in the app for full details.\n\n0. Back to menu");
        setStep("info");
        return;
      }
      // options that create a request
      setStep(choice);
      setScreen(`${choice}\nSelect your area:\n` + AREAS.map((a, i) => `${i + 1}. ${a}`).join("\n") + "\n\n0. Back to menu");
      return;
    }

    if (k === 0) {
      reset();
      return;
    }

    if (step === "info") {
      reset();
      return;
    }

    if (step === "safety") {
      if (!Number.isInteger(k) || k < 1 || k > AREAS.length) {
        setScreen(screen + "\n\nInvalid area. Enter a number from the list, or 0 to go back.");
        return;
      }
      const area = AREAS[k - 1];
      const info: Record<string, string> = {
        "Area 23": "Area 23: HIGH risk (sample). 18 reports. Theft common 18:00–22:00.",
        "Kawale": "Kawale: MEDIUM risk (sample). 11 reports. Night break-ins reported.",
        "City Centre": "City Centre: MEDIUM risk (sample). 6 reports. Phone snatching reported.",
        "Area 25": "Area 25: LOW risk (sample). 2 reports this period.",
        "Old Town": "Old Town: No sample data available.",
      };
      setScreen((info[area] || `${area}: No data.`) + "\n\n0. Back to menu");
      setStep("info");
      return;
    }

    // request flow
    if (!Number.isInteger(k) || k < 1 || k > AREAS.length) {
      setScreen(screen + "\n\nInvalid area. Enter a number from the list, or 0 to go back.");
      return;
    }
    const area = AREAS[k - 1];
    const type = TYPE_MAP[step];
    if (!type) {
      setScreen("Service not available.\n\n0. Back to menu");
      setStep("info");
      return;
    }
    setBusy(true);
    try {
      const alert = await post<Alert>("/alerts", { type, location: area, note: "Submitted via USSD simulation." });
      setScreen(`${type} request recorded.\nReference: ${alert.ref}\nArea: ${area}\nStatus: ${alert.status}\n\n0. Back to menu`);
      say(`USSD request ${alert.ref} recorded.`);
      setStep("info");
    } catch (err: any) {
      setScreen(`Could not submit request: ${err?.message || "error"}\n\n0. Back to menu`);
      setStep("info");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell title="USSD menu" subtitle="Simulation of the Thandizo Alert USSD service for feature phones.">
      <BackButton fallback="/home" label="Back" />

      <div className="c">
        <p className="field-hint mb-0">
          This is a demo simulation of how the service works on basic phones via USSD. In production, this would be accessible by dialling a short code (e.g. *123#).
        </p>
      </div>

      <div className="c">
        <pre id="scr" style={{ minHeight: 180, padding: 12, background: "var(--bg)", borderRadius: 12, border: "1px solid var(--line)" }}>
          {screen}
        </pre>

        <label htmlFor="key">Enter your reply</label>
        <input
          id="key"
          inputMode="numeric"
          pattern="[0-9]*"
          aria-label="USSD reply"
          placeholder="e.g. 1"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onSend(); } }}
        />
        <div className="row">
          <button type="button" className="p" onClick={onSend} disabled={busy}>
            {busy ? "Sending..." : "Send"}
          </button>
          <button type="button" className="btn-secondary" onClick={reset}>
            Restart
          </button>
        </div>
      </div>
    </AppShell>
  );
}

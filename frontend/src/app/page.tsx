"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import { useStore } from "@/lib/store";

const DEPARTMENTS = [
  "Police",
  "Security",
  "Hospital",
  "Fire and rescue",
  "Taxi driver",
  "Mechanic",
  "District admin",
  "Administrator",
] as const;

export default function LoginPage() {
  const { login, say } = useStore();
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [mode, setMode] = useState<"citizen" | "official">("citizen");
  const [department, setDepartment] = useState<string>("Police");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanName = name.trim();
    if (!cleanName) {
      setError("Please enter your full name.");
      return;
    }
    if (mode === "official" && !department) {
      setError("Please select your department or role.");
      return;
    }
    setBusy(true);
    try {
      const user = await login({
        name: cleanName,
        phone: phone.trim(),
        role: mode,
        department: mode === "official" ? department : "",
      });
      say(`Welcome, ${user.name}.`);
      if (user.role === "official") {
        router.push("/dashboard");
      } else {
        router.push("/home");
      }
    } catch (err: any) {
      setError(err?.message || "Sign-in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell title="Thandizo Alert" subtitle="Community safety & emergency response platform" showNav={false}>
      <div className="c">
        <p className="brand-kicker" style={{ color: "var(--blue)", marginBottom: 4 }}>Secure access</p>
        <h2 className="page-title">Sign in</h2>
        <p className="page-sub">
          Sign in to report incidents, request emergency assistance, and receive community safety updates.
        </p>

        <form onSubmit={onSubmit} noValidate>
          <label htmlFor="name">Full name</label>
          <input
            id="name"
            name="name"
            autoComplete="name"
            placeholder="e.g. Grace Phiri"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
            required
          />

          <label htmlFor="phone">Phone number (recommended)</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="e.g. +265 88 000 0000"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={40}
          />

          <div className="divider" />

          <p className="fw-700" style={{ marginBottom: 8 }}>Sign in as</p>
          <div className="row">
            <button
              type="button"
              className={mode === "citizen" ? "p" : "btn-secondary"}
              onClick={() => setMode("citizen")}
              aria-pressed={mode === "citizen"}
            >
              Citizen
            </button>
            <button
              type="button"
              className={mode === "official" ? "p" : "btn-secondary"}
              onClick={() => setMode("official")}
              aria-pressed={mode === "official"}
            >
              Official / Department
            </button>
          </div>

          {mode === "official" && (
            <>
              <label htmlFor="department">Department / role</label>
              <select id="department" value={department} onChange={(e) => setDepartment(e.target.value)}>
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <p className="field-hint">
                Official access is for authorized personnel. Actions are recorded for accountability.
              </p>
            </>
          )}

          {error && <p className="error-text" role="alert">{error}</p>}

          <button type="submit" className="p mt-16" disabled={busy}>
            {busy ? "Signing in..." : mode === "citizen" ? "Continue as Citizen" : "Continue to Dashboard"}
          </button>
        </form>

        <p className="field-hint" style={{ marginTop: 14 }}>
          <strong>Demo notice:</strong> This submission uses simplified sign-in for evaluation. In production, access will be secured with verified phone numbers and one-time passwords (OTP) or approved credentials.
        </p>
      </div>

      <div className="c">
        <h3>Emergency numbers (Malawi)</h3>
        <p className="m small mb-0">
          For real emergencies, contact local emergency services directly. This demo does not dispatch real responders.
        </p>
        <div className="chip-row">
          <span className="chip">Police: 997</span>
          <span className="chip">Ambulance: 998</span>
          <span className="chip">Fire: 999</span>
        </div>
      </div>
    </AppShell>
  );
}

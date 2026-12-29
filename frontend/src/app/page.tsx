"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useStore } from "@/lib/store";

export default function LoginPage() {
  const { login, say } = useStore();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const continueAsCitizen = async () => {
    setError(null);
    setBusy(true);
    try {
      let user;
      try {
        user = await login({
          name: "",
          phone: "",
          role: "citizen",
          department: "",
        });
      } catch (err: any) {
        // Compatibility: older running backend may reject empty name. Retry with a default name.
        if (err?.status === 422) {
          user = await login({
            name: "Citizen",
            phone: "",
            role: "citizen",
            department: "",
          });
        } else {
          throw err;
        }
      }
      say(`Welcome${user.name ? `, ${user.name}` : ""}.`);
      router.push("/home");
    } catch (err: any) {
      setError(err?.message || "Unable to continue. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div id="app" className="no-nav">
      <header style={{ padding: "28px 24px 24px", borderRadius: "0 0 28px 28px" }}>
        <div className="header-row">
          <div>
            <p className="brand-kicker" style={{ opacity: 0.85, letterSpacing: "0.12em" }}>
              REPUBLIC OF MALAWI
            </p>
            <h1 style={{ fontSize: 28, marginTop: 4, letterSpacing: "-0.02em" }}>Thandizo Alert</h1>
            <small style={{ fontSize: 13, marginTop: 8, opacity: 0.9 }}>
              Community safety &amp; emergency response platform
            </small>
          </div>
        </div>
      </header>

      <main style={{ padding: "20px 16px 28px" }}>
        <div
          className="c"
          style={{
            padding: "24px 20px",
            borderRadius: 22,
            boxShadow: "0 8px 28px rgba(11,31,58,0.08)",
            marginBottom: 14,
          }}
        >
          <p
            className="brand-kicker"
            style={{ color: "var(--blue)", marginBottom: 8, fontSize: 11 }}
          >
            Citizen access
          </p>
          <h2 className="page-title" style={{ fontSize: 24, marginBottom: 8, letterSpacing: "-0.01em" }}>
            Get help when it matters
          </h2>
          <p className="page-sub" style={{ fontSize: 14, lineHeight: 1.7, marginBottom: 18, color: "var(--mute)" }}>
            Report incidents, request emergency assistance, and stay informed. No registration needed.
          </p>

          {error && <p className="error-text" role="alert" style={{ marginBottom: 10 }}>{error}</p>}

          <button
            type="button"
            className="p"
            onClick={continueAsCitizen}
            disabled={busy}
            style={{
              marginTop: 0,
              padding: "15px 18px",
              fontSize: 16,
              borderRadius: 14,
              boxShadow: "0 8px 20px rgba(18,89,195,0.28)",
            }}
          >
            {busy ? "Please wait..." : "Continue as Citizen"}
          </button>

          <p className="field-hint" style={{ marginTop: 14, textAlign: "center" }}>
            One tap to continue. No account or phone number required.
          </p>
        </div>

        <div className="c" style={{ padding: "18px 18px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, textAlign: "center" }}>
            <div style={{ padding: "12px 6px" }}>
              <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, borderRadius: 12, background: "color-mix(in srgb, var(--blue) 10%, transparent)", color: "var(--blue)", marginBottom: 8 }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3l7 3v5c0 5-3 7.5-7 9-4-1.5-7-4-7-9V6l7-3z" />
                  <path d="M9 12l2 2 4-5" />
                </svg>
              </div>
              <div className="small fw-700" style={{ color: "var(--ink)" }}>Report</div>
              <div className="small m">Incidents safely</div>
            </div>
            <div style={{ padding: "12px 6px" }}>
              <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, borderRadius: 12, background: "color-mix(in srgb, var(--red) 10%, transparent)", color: "var(--red)", marginBottom: 8 }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.6-7 10-7 10z" />
                  <path d="M12 8v4M10 10h4" />
                </svg>
              </div>
              <div className="small fw-700" style={{ color: "var(--ink)" }}>Request</div>
              <div className="small m">Emergency help</div>
            </div>
            <div style={{ padding: "12px 6px" }}>
              <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, borderRadius: 12, background: "color-mix(in srgb, var(--green) 10%, transparent)", color: "var(--green)", marginBottom: 8 }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 22s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11z" />
                  <circle cx="12" cy="11" r="2.5" />
                </svg>
              </div>
              <div className="small fw-700" style={{ color: "var(--ink)" }}>Stay</div>
              <div className="small m">Informed &amp; safe</div>
            </div>
          </div>
        </div>

        <div className="c" style={{ padding: "18px 18px" }}>
          <h3 style={{ marginTop: 0, marginBottom: 6 }}>Emergency numbers (Malawi)</h3>
          <p className="m small" style={{ marginBottom: 10 }}>
            For real emergencies, contact local services directly.
          </p>
          <div style={{ display: "grid", gap: 8 }}>
            {[
              { label: "Police", num: "997" },
              { label: "Ambulance", num: "998" },
              { label: "Fire", num: "999" },
            ].map((x) => (
              <div
                key={x.num}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px 12px",
                  borderRadius: 12,
                  background: "color-mix(in srgb, var(--blue) 6%, transparent)",
                  border: "1px solid var(--line)",
                }}
              >
                <span className="fw-700" style={{ fontSize: 13 }}>{x.label}</span>
                <span style={{ fontWeight: 800, color: "var(--blue)", fontSize: 15, letterSpacing: "0.02em" }}>{x.num}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="small m" style={{ textAlign: "center", marginTop: 18, marginBottom: 0 }}>
          <Link href="/staff" style={{ color: "var(--mute)", textDecoration: "underline" }}>
            Staff sign-in
          </Link>
        </p>
      </main>
    </div>
  );
}

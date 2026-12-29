"use client";

import Link from "next/link";
import AppShell from "@/components/AppShell";
import { STAFF_PORTALS } from "@/lib/staff";

export default function StaffPortalsPage() {
  return (
    <AppShell title="Staff portals" subtitle="Sign in to your department portal" showNav={false}>
      <div className="c">
        <p className="brand-kicker" style={{ color: "var(--blue)", marginBottom: 4 }}>Official access</p>
        <h2 className="page-title">Choose your portal</h2>
        <p className="page-sub">
          Each department has its own login. Accounts are created and managed by the Administrator.
        </p>

        <div style={{ display: "grid", gap: 10 }}>
          {STAFF_PORTALS.map((p) => (
            <Link
              key={p.slug}
              href={`/staff/${p.slug}`}
              className="btn-secondary"
              style={{ display: "block", padding: 14, borderRadius: 14, textDecoration: "none", marginTop: 0 }}
            >
              <span className="fw-700" style={{ display: "block", color: "var(--ink)" }}>{p.title}</span>
              <span className="small m" style={{ display: "block", marginTop: 2 }}>{p.description}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="c">
        <p className="m small mb-0">
          <Link href="/" style={{ color: "var(--blue)", fontWeight: 700 }}>← Citizen sign-in</Link>
        </p>
      </div>
    </AppShell>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { useStore } from "@/lib/store";

export default function StaffLogin({
  department,
  title,
  subtitle,
}: {
  department: string;
  title: string;
  subtitle?: string;
}) {
  const { login, say } = useStore();
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanName = name.trim();
    if (!cleanName) {
      setError("Please enter your name.");
      return;
    }
    if (!password || password.length < 8) {
      setError("Enter your password (minimum 8 characters).");
      return;
    }
    setBusy(true);
    try {
      const user = await login({
        name: cleanName,
        phone: phone.trim(),
        role: "official",
        department,
        password,
      });
      say(`Welcome, ${user.name}.`);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err?.message || "Sign-in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell title={title} subtitle={subtitle || `${department} staff access`} showNav={false}>
      <div className="c">
        <p className="brand-kicker" style={{ color: "var(--blue)", marginBottom: 4 }}>Staff access</p>
        <h2 className="page-title">{department} login</h2>
        <p className="page-sub">
          Sign in with the account details provided by the Administrator.
        </p>

        <form onSubmit={onSubmit} noValidate>
          <label htmlFor="name">Full name</label>
          <input
            id="name"
            name="name"
            autoComplete="username"
            placeholder="Your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
            required
          />

          <label htmlFor="phone">Phone number (if used on your account)</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="Optional"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={40}
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            maxLength={128}
            required
          />

          {error && <p className="error-text" role="alert">{error}</p>}

          <button type="submit" className="p mt-16" disabled={busy}>
            {busy ? "Signing in..." : `Sign in as ${department}`}
          </button>
        </form>

        <p className="field-hint" style={{ marginTop: 14 }}>
          No account? Ask the Administrator to create your staff account.
        </p>
      </div>

      <div className="c">
        <p className="m small mb-0">
          <Link href="/staff" style={{ color: "var(--blue)", fontWeight: 700 }}>← All staff portals</Link>
          {" · "}
          <Link href="/" style={{ color: "var(--blue)", fontWeight: 700 }}>Citizen sign-in</Link>
        </p>
      </div>
    </AppShell>
  );
}

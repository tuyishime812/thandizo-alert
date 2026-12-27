"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import { Icon } from "@/components/icons";
import { useStore } from "@/lib/store";

const DEPTS: { name: string; icon: string; desc: string }[] = [
  { name: "Police", icon: "shield", desc: "Crime response and records" },
  { name: "Security", icon: "shield", desc: "Community security response" },
  { name: "Hospital", icon: "plus", desc: "Ambulance and medical response" },
  { name: "Fire and rescue", icon: "bell", desc: "Fire and rescue response" },
  { name: "Taxi driver", icon: "car", desc: "Transport requests" },
  { name: "Mechanic", icon: "tool", desc: "Roadside assistance" },
  { name: "District admin", icon: "map", desc: "Area oversight and statistics" },
  { name: "Administrator", icon: "user", desc: "System users and settings" },
];

export default function DepartmentPage() {
  const { user, login, say } = useStore();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pick = async (dep: string) => {
    if (!user) { router.push("/"); return; }
    setError(null);
    setBusy(dep);
    try {
      await login({ name: user.name, phone: user.phone, role: "official", department: dep });
      say(`Signed in as ${dep}.`);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err?.message || "Could not switch department.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <AppShell title="Select department" subtitle="Choose your department to access the appropriate dashboard." showNav={!!user?.department}>
      {user?.department ? <BackButton fallback="/dashboard" label="Back" /> : null}

      <div className="c">
        <p className="m small mb-0">
          Signed in as <strong>{user?.name || "—"}</strong>. Select the department you are operating under.
        </p>
      </div>

      {error && <p className="error-text" role="alert">{error}</p>}

      <div className="g">
        {DEPTS.map((d) => (
          <button key={d.name} onClick={() => pick(d.name)} disabled={busy !== null} aria-label={`Select ${d.name}`}>
            <Icon name={d.icon} />
            <span>{d.name}</span>
            <span className="m small" style={{ fontWeight: 500 }}>{d.desc}</span>
          </button>
        ))}
      </div>
    </AppShell>
  );
}

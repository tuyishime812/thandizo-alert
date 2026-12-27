"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import { useStore } from "@/lib/store";
import { post } from "@/lib/api";
import type { RecordItem } from "@/lib/types";

const STATUSES = ["Suspect", "Person of interest", "Arrested", "Convicted", "Acquitted"];

const FIELDS: { key: keyof FormData; label: string; placeholder?: string }[] = [
  { key: "full_name", label: "Full name *", placeholder: "As on official documents" },
  { key: "case_number", label: "Case reference number *", placeholder: "e.g. CR-2026-00123" },
  { key: "offence", label: "Reported offence", placeholder: "e.g. Theft (alleged)" },
  { key: "other_names", label: "Other names / aliases" },
  { key: "gender", label: "Gender" },
  { key: "date_of_birth", label: "Date of birth", placeholder: "YYYY-MM-DD" },
  { key: "place_of_birth", label: "Place of birth" },
  { key: "national_id", label: "National ID (if lawful to collect)" },
  { key: "village", label: "Village" },
  { key: "traditional_authority", label: "Traditional authority" },
  { key: "district", label: "District" },
  { key: "current_residence", label: "Current residence" },
  { key: "father_name", label: "Father's name" },
  { key: "father_phone", label: "Father's phone" },
  { key: "mother_name", label: "Mother's name" },
  { key: "mother_phone", label: "Mother's phone" },
  { key: "relatives", label: "Relative names and phones" },
  { key: "next_of_kin", label: "Next of kin" },
  { key: "relationship", label: "Relationship to next of kin" },
  { key: "incident_date", label: "Date of incident" },
  { key: "incident_location", label: "Incident location" },
  { key: "investigating_officer", label: "Investigating officer" },
  { key: "court_outcome", label: "Court outcome (if any)" },
];

type FormData = {
  case_number: string;
  full_name: string;
  status: string;
  offence: string;
  other_names: string;
  gender: string;
  date_of_birth: string;
  place_of_birth: string;
  national_id: string;
  village: string;
  traditional_authority: string;
  district: string;
  current_residence: string;
  father_name: string;
  father_phone: string;
  mother_name: string;
  mother_phone: string;
  relatives: string;
  next_of_kin: string;
  relationship: string;
  incident_date: string;
  incident_location: string;
  investigating_officer: string;
  court_outcome: string;
};

const initial: FormData = {
  case_number: "", full_name: "", status: "Suspect", offence: "", other_names: "", gender: "",
  date_of_birth: "", place_of_birth: "", national_id: "", village: "", traditional_authority: "",
  district: "", current_residence: "", father_name: "", father_phone: "", mother_name: "",
  mother_phone: "", relatives: "", next_of_kin: "", relationship: "", incident_date: "",
  incident_location: "", investigating_officer: "", court_outcome: "",
};

export default function RegisterPage() {
  const { user, say } = useStore();
  const router = useRouter();
  const [form, setForm] = useState<FormData>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allowed = user?.role === "official" && (user.department === "Police" || user.department === "Administrator");

  const set = (key: keyof FormData, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.full_name.trim() || !form.case_number.trim()) {
      setError("Full name and case reference number are required.");
      return;
    }
    setBusy(true);
    try {
      await post<RecordItem>("/records", form);
      say("Record saved. Pending supervisor review.");
      router.push("/records");
    } catch (err: any) {
      setError(err?.message || "Could not save record.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell title="Register record" subtitle="Create a new case record. Authorized personnel only.">
      <BackButton fallback="/records" label="Back" />

      {!allowed ? (
        <div className="c"><p className="error-text">Access restricted.</p></div>
      ) : (
        <form className="c" onSubmit={onSubmit}>
          <div className="notice-box" style={{ marginBottom: 12 }}>
            <strong>Confidentiality notice:</strong> Family and personal details are confidential and must be handled in accordance with law and policy. Relatives are not suspects.
          </div>

          <label htmlFor="status">Legal status</label>
          <select id="status" value={form.status} onChange={(e) => set("status", e.target.value)}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>

          {FIELDS.map((f) => (
            <div key={f.key}>
              <label htmlFor={f.key}>{f.label}</label>
              <input
                id={f.key}
                value={form[f.key]}
                onChange={(e) => set(f.key, e.target.value)}
                placeholder={f.placeholder || ""}
                maxLength={f.key === "relatives" ? 1000 : 200}
              />
            </div>
          ))}

          <label htmlFor="photo">Station photograph (demo)</label>
          <input id="photo" type="file" accept="image/*" />
          <p className="field-hint">Photo upload is not connected in this demo. Production will use secure storage with access controls.</p>

          {error && <p className="error-text" role="alert">{error}</p>}

          <button type="submit" className="p mt-16" disabled={busy}>{busy ? "Saving..." : "Save record"}</button>
          <button type="button" className="btn-secondary" onClick={() => router.back()}>Cancel / Go back</button>
        </form>
      )}
    </AppShell>
  );
}

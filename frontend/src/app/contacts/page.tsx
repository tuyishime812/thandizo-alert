"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import { useStore } from "@/lib/store";
import { get, post, del } from "@/lib/api";
import type { Contact } from "@/lib/types";

export default function ContactsPage() {
  const { say } = useStore();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setContacts(await get<Contact[]>("/contacts"));
    } catch (err: any) {
      setError(err?.message || "Failed to load contacts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !phone.trim()) {
      setError("Enter a contact name and phone number.");
      return;
    }
    setBusy(true);
    try {
      await post("/contacts", { name: name.trim(), phone: phone.trim() });
      setName("");
      setPhone("");
      say("Trusted contact added.");
      await load();
    } catch (err: any) {
      setError(err?.message || "Could not add contact.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    if (!confirm("Remove this trusted contact?")) return;
    try {
      await del(`/contacts/${id}`);
      say("Contact removed.");
      await load();
    } catch (err: any) {
      say(err?.message || "Could not remove contact.");
    }
  };

  const shareTrip = () => {
    if (contacts.length === 0) {
      say("Add a trusted contact first, then you can share your trip.");
      return;
    }
    say(`Demo: trip status shared with ${contacts.length} trusted contact(s). No real message was sent.`);
  };

  return (
    <AppShell title="Trusted contacts" subtitle="People who can be notified when you need help.">
      <BackButton fallback="/home" label="Back" />

      <form className="c" onSubmit={add}>
        <h2 className="mt-0">Add a trusted contact</h2>
        <label htmlFor="cname">Contact name</label>
        <input id="cname" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mary Banda" maxLength={120} />
        <label htmlFor="cphone">Phone number</label>
        <input id="cphone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. +265 99 000 0000" maxLength={40} />
        {error && <p className="error-text" role="alert">{error}</p>}
        <button type="submit" className="p mt-16" disabled={busy}>{busy ? "Adding..." : "Add trusted contact"}</button>
      </form>

      <div className="c">
        <h2 className="mt-0">Trip sharing</h2>
        <p className="m small">Share your trip status with your trusted contacts (demo).</p>
        <button className="btn-secondary" onClick={shareTrip}>Share my trip status</button>
      </div>

      <h2>Saved contacts</h2>
      {loading && <div className="loading">Loading contacts...</div>}
      {!loading && contacts.length === 0 && (
        <div className="c empty">
          <p className="fw-700">No trusted contacts yet.</p>
          <p className="m small mb-0">Add a family member or friend you trust.</p>
        </div>
      )}
      {contacts.map((c) => (
        <div className="c" key={c.id}>
          <div className="status-line">
            <div>
              <div className="fw-700">{c.name}</div>
              <div className="meta">{c.phone}</div>
            </div>
            <button className="btn-danger auto" style={{ width: "auto", marginTop: 0, padding: "10px 12px" }} onClick={() => remove(c.id)}>
              Remove
            </button>
          </div>
        </div>
      ))}
    </AppShell>
  );
}

"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { Icon } from "@/components/icons";
import { useStore } from "@/lib/store";
import { get, post, put } from "@/lib/api";
import type { Alert, Stats, AdminUser, SettingItem, AuditEntry } from "@/lib/types";

const DEPT_TYPES: Record<string, string[]> = {
  Police: ["Police", "Security"],
  Security: ["Security"],
  Hospital: ["Ambulance"],
  "Fire and rescue": ["Fire"],
  "Taxi driver": ["Taxi"],
  Mechanic: ["Breakdown"],
  Administrator: ["Police", "Security", "Ambulance", "Fire", "Taxi", "Breakdown"],
  "District admin": ["Police", "Security", "Ambulance", "Fire", "Taxi", "Breakdown"],
};

function fmt(iso: string) {
  try { return new Date(iso).toLocaleString(); } catch { return iso; }
}

export default function DashboardPage() {
  const { user, say } = useStore();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  // admin
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [settings, setSettings] = useState<SettingItem[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [newUserName, setNewUserName] = useState("");
  const [newUserDept, setNewUserDept] = useState("Police");
  const [newUserPhone, setNewUserPhone] = useState("");
  const [adminBusy, setAdminBusy] = useState(false);

  const isAdmin = user?.department === "Administrator";
  const isPolice = user?.department === "Police";
  const isDistrict = user?.department === "District admin";
  const isTaxi = user?.department === "Taxi driver";

  const load = useCallback(async () => {
    if (!user || user.role !== "official") return;
    setLoading(true);
    try {
      const [a, s] = await Promise.all([get<Alert[]>("/alerts"), get<Stats>("/stats")]);
      setAlerts(a);
      setStats(s);
      if (user.department === "Administrator") {
        const [u, set, au] = await Promise.all([
          get<AdminUser[]>("/admin/users"),
          get<SettingItem[]>("/admin/settings"),
          get<AuditEntry[]>("/admin/audit"),
        ]);
        setUsers(u); setSettings(set); setAudit(au);
      }
    } catch (err: any) {
      say(err?.message || "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, [user, say]);

  useEffect(() => { load(); }, [load]);

  const act = async (id: number, action: "dispatch" | "resolve") => {
    setBusyId(id);
    try {
      await post(`/alerts/${id}/status`, { status: action === "dispatch" ? "Dispatched" : "Resolved" });
      say(action === "dispatch" ? "Team dispatched." : "Alert resolved.");
      await load();
    } catch (err: any) {
      say(err?.message || "Action failed.");
    } finally {
      setBusyId(null);
    }
  };

  const addUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim()) { say("Enter a staff name."); return; }
    setAdminBusy(true);
    try {
      await post("/admin/users", { name: newUserName.trim(), department: newUserDept, phone: newUserPhone.trim() });
      setNewUserName(""); setNewUserPhone("");
      say("User added.");
      await load();
    } catch (err: any) { say(err?.message || "Could not add user."); }
    finally { setAdminBusy(false); }
  };

  const toggleUser = async (id: number) => {
    setAdminBusy(true);
    try { await post(`/admin/users/${id}/toggle`); await load(); }
    catch (err: any) { say(err?.message || "Could not update user."); }
    finally { setAdminBusy(false); }
  };

  const toggleSetting = async (key: string, current: string) => {
    setAdminBusy(true);
    try {
      await put(`/admin/settings/${encodeURIComponent(key)}`, { value: current === "1" ? "0" : "1" });
      await load();
    } catch (err: any) { say(err?.message || "Could not update setting."); }
    finally { setAdminBusy(false); }
  };

  if (!user || user.role !== "official") {
    return (
      <AppShell title="Dashboard" subtitle="Official access only.">
        <div className="c"><p className="m">Please sign in as an official to access the dashboard.</p></div>
      </AppShell>
    );
  }

  const mine = alerts; // API already filters for department
  const newCount = stats?.new_alerts ?? mine.filter(a => a.status === "New").length;
  const dispCount = stats?.dispatched_alerts ?? mine.filter(a => a.status === "Dispatched").length;
  const resCount = stats?.resolved_alerts ?? mine.filter(a => a.status === "Resolved").length;
  const total = stats?.total_alerts ?? mine.length;
  const avg = stats?.avg_dispatch_seconds;

  return (
    <AppShell title="Dashboard" subtitle={`${user.department} operations overview`}>
      <div className="c hero">
        <span className="live" aria-hidden="true"></span><span className="small">Live operations view</span>
        <h2>{user.department} control room</h2>
        <p className="small" style={{ opacity: 0.9, marginTop: 6, marginBottom: 0 }}>
          Monitoring {DEPT_TYPES[user.department]?.join(", ") || "assigned"} requests.
        </p>
      </div>

      {loading ? <div className="loading">Loading dashboard...</div> : (
        <>
          <div className="kpi-grid">
            <div className="c stat">New<b>{newCount}</b></div>
            <div className="c stat">Dispatched<b>{dispCount}</b></div>
            <div className="c stat">Resolved<b>{resCount}</b></div>
            <div className="c stat">Total<b>{total}</b></div>
          </div>

          <div className="c">
            <h2 className="mt-0">Response progress</h2>
            {[
              { label: "New", v: newCount },
              { label: "Dispatched", v: dispCount },
              { label: "Resolved", v: resCount },
            ].map((r) => (
              <div key={r.label} style={{ marginTop: 10 }}>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <span className="small">{r.label}</span>
                  <span className="small m">{r.v}</span>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${total ? (r.v / total) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="c">
            <h2 className="mt-0">Average dispatch time</h2>
            <p className="fw-700" style={{ fontSize: 22, marginBottom: 0 }}>
              {avg == null ? "No data yet" : `${Math.round(avg)} seconds`}
            </p>
            <p className="field-hint mb-0">Time from request creation to dispatch (for dispatched/resolved requests).</p>
          </div>

          <h2>Quick actions</h2>
          <div className="g">
            <Link href="/alerts" className="tile-link"><Icon name="bell" /><span>View alerts</span></Link>
            <Link href="/notices" className="tile-link"><Icon name="bell" /><span>Notices</span></Link>
            {(isPolice || isAdmin) && <Link href="/records" className="tile-link"><Icon name="file" /><span>Records</span></Link>}
            {(isPolice || isAdmin) && <Link href="/statistics" className="tile-link"><Icon name="file" /><span>Statistics</span></Link>}
            {isPolice && <Link href="/evidence" className="tile-link"><Icon name="file" /><span>Evidence</span></Link>}
            {isPolice && <Link href="/patrols" className="tile-link"><Icon name="car" /><span>Patrols</span></Link>}
            {isDistrict && <Link href="/statistics" className="tile-link"><Icon name="file" /><span>Statistics</span></Link>}
            <Link href="/department" className="tile-link"><Icon name="shield" /><span>Switch department</span></Link>
          </div>

          <h2>Incoming requests</h2>
          {mine.length === 0 && <div className="c empty"><p className="fw-700">No requests for your department.</p></div>}
          {mine.slice(0, 10).map((a) => (
            <div className="c" key={a.id}>
              <div className="status-line">
                <div>
                  <span className={`tag ${a.status.toLowerCase()}`}>{a.status}</span>
                  <div className="fw-700">{a.type}</div>
                  <div className="meta">{a.ref} · {a.location} · {fmt(a.created_at)}</div>
                </div>
              </div>
              {a.note && <p className="small" style={{ marginTop: 8, marginBottom: 0 }}>{a.note}</p>}
              {a.status === "New" && (
                <button className="p mt-8" disabled={busyId === a.id} onClick={() => act(a.id, "dispatch")}>
                  {busyId === a.id ? "Updating..." : "Dispatch team"}
                </button>
              )}
              {a.status === "Dispatched" && (
                <button className="p mt-8" disabled={busyId === a.id} onClick={() => act(a.id, "resolve")}>
                  {busyId === a.id ? "Updating..." : "Mark as resolved"}
                </button>
              )}
            </div>
          ))}
          {mine.length > 10 && <Link href="/alerts" className="btn-secondary" style={{ display: "block", textAlign: "center", padding: 13, borderRadius: 14, textDecoration: "none", marginTop: 8 }}>View all requests</Link>}

          {isTaxi && (
            <div className="c">
              <h2 className="mt-0">Driver summary (sample)</h2>
              <p className="m small">Earnings and ratings will be calculated from completed trips in production.</p>
              <div className="kpi-grid">
                <div className="stat">Earnings (sample)<b>MK 24,000</b></div>
                <div className="stat">Rating<b>4.8</b></div>
              </div>
            </div>
          )}

          {isAdmin && (
            <>
              <h2>User management</h2>
              {users.map((u) => (
                <div className="c" key={u.id}>
                  <div className="status-line">
                    <div>
                      <div className="fw-700">{u.name}</div>
                      <div className="meta">{u.department} · {u.phone || "No phone"} · {u.active ? "Active" : "Suspended"}</div>
                    </div>
                    <button className="btn-secondary auto" style={{ width: "auto", marginTop: 0 }} disabled={adminBusy || u.id === user.id} onClick={() => toggleUser(u.id)}>
                      {u.active ? "Suspend" : "Restore"}
                    </button>
                  </div>
                </div>
              ))}

              <form className="c" onSubmit={addUser}>
                <h3 className="mt-0">Add official user</h3>
                <label htmlFor="un">Staff name</label>
                <input id="un" value={newUserName} onChange={(e) => setNewUserName(e.target.value)} placeholder="Full name" />
                <label htmlFor="up">Phone (optional)</label>
                <input id="up" value={newUserPhone} onChange={(e) => setNewUserPhone(e.target.value)} placeholder="Phone number" />
                <label htmlFor="ud">Department</label>
                <select id="ud" value={newUserDept} onChange={(e) => setNewUserDept(e.target.value)}>
                  {["Police","Security","Hospital","Fire and rescue","Taxi driver","Mechanic","District admin","Administrator"].map(d => <option key={d} value={d}>{d}</option>)}
                </select>
                <button type="submit" className="p mt-16" disabled={adminBusy}>{adminBusy ? "Saving..." : "Add user"}</button>
              </form>

              <h2>System settings</h2>
              <div className="c">
                {settings.map((s) => (
                  <div key={s.key} className="list-item" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                    <div>
                      <div className="fw-700">{s.key}</div>
                      <div className="meta">{s.value === "1" ? "Enabled" : "Disabled"}</div>
                    </div>
                    <button className="btn-secondary auto" style={{ width: "auto", marginTop: 0 }} disabled={adminBusy} onClick={() => toggleSetting(s.key, s.value)}>
                      {s.value === "1" ? "Turn off" : "Turn on"}
                    </button>
                  </div>
                ))}
                {settings.length === 0 && <p className="m small mb-0">No settings found.</p>}
              </div>

              <h2>Audit log</h2>
              <div className="c">
                {audit.length === 0 && <p className="m small mb-0">No audit entries yet.</p>}
                {audit.slice(0, 20).map((a) => (
                  <div key={a.id} className="list-item">
                    <div className="small">{a.action}</div>
                    <div className="meta">{a.actor} ({a.department}) · {fmt(a.created_at)}</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </AppShell>
  );
}

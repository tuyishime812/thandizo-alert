"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import { useStore } from "@/lib/store";
import { post } from "@/lib/api";

export default function ProfilePage() {
  const { user, logout, say } = useStore();
  const [theme, setTheme] = useState<string>("system");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("ta_theme");
    if (saved === "dark" || saved === "light") {
      setTheme(saved);
      document.documentElement.dataset.theme = saved;
    } else {
      setTheme("system");
      delete document.documentElement.dataset.theme;
    }
  }, []);

  const toggleTheme = () => {
    const root = document.documentElement;
    const isDark = root.dataset.theme
      ? root.dataset.theme === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    const next = isDark ? "light" : "dark";
    root.dataset.theme = next;
    localStorage.setItem("ta_theme", next);
    setTheme(next);
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    if (newPassword.length < 8) { setPwError("New password must be at least 8 characters."); return; }
    if (newPassword !== confirmPassword) { setPwError("Passwords do not match."); return; }
    setPwBusy(true);
    try {
      await post("/auth/change-password", { current_password: currentPassword, new_password: newPassword });
      say("Password changed. Please sign in again.");
      await logout();
    } catch (err: any) {
      setPwError(err?.message || "Could not change password.");
    } finally {
      setPwBusy(false);
    }
  };

  const back = user?.role === "official" ? "/dashboard" : "/home";

  return (
    <AppShell title="Profile" subtitle="Manage your account and preferences.">
      <BackButton fallback={back} label="Back" />

      <div className="c">
        <h2 className="mt-0">Account</h2>
        <div className="list-item">
          <div className="m small">Name</div>
          <div className="fw-700">{user?.name || "—"}</div>
        </div>
        <div className="list-item">
          <div className="m small">Phone</div>
          <div className="fw-700">{user?.phone || "Not provided"}</div>
        </div>
        <div className="list-item">
          <div className="m small">Role</div>
          <div className="fw-700">{user?.role === "official" ? "Official" : "Citizen"}</div>
        </div>
        {user?.role === "official" && (
          <div className="list-item">
            <div className="m small">Department</div>
            <div className="fw-700">{user.department || "—"}</div>
          </div>
        )}
      </div>

      {user?.role === "official" && (
        <form className="c" onSubmit={changePassword}>
          <h2 className="mt-0">Change password</h2>
          <p className="m small">For security, you will be signed out after changing your password.</p>
          <label htmlFor="cpw">Current password</label>
          <input id="cpw" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" />
          <label htmlFor="npw">New password</label>
          <input id="npw" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" placeholder="At least 8 characters" />
          <label htmlFor="npw2">Confirm new password</label>
          <input id="npw2" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" />
          {pwError && <p className="error-text" role="alert">{pwError}</p>}
          <button type="submit" className="p mt-16" disabled={pwBusy}>{pwBusy ? "Updating..." : "Update password"}</button>
        </form>
      )}

      <div className="c">
        <h2 className="mt-0">Appearance</h2>
        <p className="m small">Choose a theme for comfortable viewing.</p>
        <button className="btn-secondary" onClick={toggleTheme}>
          Switch to {theme === "dark" ? "light" : "dark"} mode
        </button>
        <p className="field-hint mb-0">Current: {theme === "system" ? "System default" : theme}.</p>
      </div>

      <div className="c">
        <h2 className="mt-0">Session</h2>
        <p className="m small">Sign out when you are finished, especially on shared devices.</p>
        <button className="btn-danger" onClick={logout}>Sign out</button>
      </div>

      <div className="c">
        <h2 className="mt-0">About</h2>
        <p className="m small mb-0">
          <strong>Thandizo Alert</strong> — Community Safety &amp; Emergency Response Platform.
          <br />Version 1.1.0 (Demo submission)
          <br />Built for evaluation by relevant authorities.
        </p>
      </div>
    </AppShell>
  );
}

"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";
import { useStore } from "@/lib/store";

export default function ProfilePage() {
  const { user, logout } = useStore();
  const [theme, setTheme] = useState<string>("system");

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
          <br />Version 1.0.0 (Demo submission)
          <br />Built for evaluation by relevant authorities.
        </p>
      </div>
    </AppShell>
  );
}

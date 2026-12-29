"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { Icon } from "./icons";

interface NavItem {
  href: string;
  label: string;
  icon: string;
}

function getNav(user: { role: string; department: string } | null): NavItem[] {
  if (!user) return [];
  if (user.role === "citizen") {
    return [
      { href: "/home", label: "Home", icon: "home" },
      { href: "/safety", label: "Safety", icon: "map" },
      { href: "/alerts", label: "Alerts", icon: "bell" },
      { href: "/profile", label: "Profile", icon: "user" },
    ];
  }
  // official
  const dep = user.department;
  if (dep === "Police") {
    return [
      { href: "/dashboard", label: "Dashboard", icon: "home" },
      { href: "/records", label: "Records", icon: "file" },
      { href: "/profile", label: "Profile", icon: "user" },
    ];
  }
  if (dep === "District admin") {
    return [
      { href: "/dashboard", label: "Dashboard", icon: "home" },
      { href: "/statistics", label: "Statistics", icon: "file" },
      { href: "/profile", label: "Profile", icon: "user" },
    ];
  }
  // Hospital, Fire and rescue, Security, Taxi driver, Mechanic, Administrator
  return [
    { href: "/dashboard", label: "Dashboard", icon: "home" },
    { href: "/notices", label: "Notices", icon: "bell" },
    { href: "/profile", label: "Profile", icon: "user" },
  ];
}

export default function AppShell({
  title,
  subtitle = "Official prototype — demo data — not for real emergencies",
  children,
  showNav = true,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  showNav?: boolean;
}) {
  const { user, message, messageTone } = useStore();
  const pathname = usePathname();
  const nav = showNav ? getNav(user) : [];

  return (
    <div id="app" className={nav.length === 0 ? "no-nav" : ""}>
      <header>
        <div className="header-row">
          <div>
            <p className="brand-kicker">Republic of Malawi — Community Safety Platform</p>
            <h1 id="t">{title}</h1>
            <small id="s">{subtitle}</small>
          </div>
        </div>
      </header>

      {message && (
        <div id="msg" className={`c msg-banner ${messageTone === "error" ? "msg-error" : messageTone === "info" ? "msg-info" : "msg-success"}`} role="status" aria-live="polite">
          {message}
        </div>
      )}

      <main id="v">{children}</main>

      {nav.length > 0 && (
        <nav id="n" aria-label="Main navigation">
          {nav.map((item) => {
            const active = pathname === item.href || (item.href !== "/home" && pathname.startsWith(item.href));
            return (
              <Link key={item.href} href={item.href} className={`nav-link ${active ? "on" : ""}`}>
                <Icon name={item.icon} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}

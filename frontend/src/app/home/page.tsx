"use client";

import Link from "next/link";
import AppShell from "@/components/AppShell";
import { Icon } from "@/components/icons";
import { useStore } from "@/lib/store";

function Tile({ href, icon, label }: { href: string; icon: string; label: string }) {
  return (
    <Link href={href} className="tile-link">
      <Icon name={icon} />
      <span>{label}</span>
    </Link>
  );
}

export default function HomePage() {
  const { user } = useStore();
  const name = user?.name?.split(" ")[0] || "there";

  return (
    <AppShell title={`Hello, ${name}`} subtitle="How can we help you today?">
      <Link href="/request/Police" className="sos" aria-label="SOS - request police and security help">
        SOS
        <small>Tap to request police or security assistance</small>
      </Link>

      <div className="c" style={{ marginBottom: 14 }}>
        <p className="m small mb-0">
          <strong>Important:</strong> For life-threatening emergencies, call <strong>997</strong> (Police), <strong>998</strong> (Ambulance), or <strong>999</strong> (Fire) immediately.
        </p>
      </div>

      <h2>Emergency & services</h2>
      <div className="g">
        <Tile href="/request/Ambulance" icon="plus" label="Ambulance" />
        <Tile href="/request/Security" icon="shield" label="Security" />
        <Tile href="/request/Taxi" icon="car" label="Book a taxi" />
        <Tile href="/request/Breakdown" icon="tool" label="Car breakdown" />
        <Tile href="/safety" icon="map" label="Safe places" />
        <Tile href="/ussd" icon="phone" label="USSD menu" />
      </div>

      <h2>More</h2>
      <div className="g">
        <Tile href="/request/Fire" icon="plus" label="Fire & rescue" />
        <Tile href="/report" icon="file" label="Report incident" />
        <Tile href="/contacts" icon="user" label="Trusted contacts" />
        <Tile href="/notices" icon="bell" label="Notices" />
        <Tile href="/missing" icon="user" label="Missing persons" />
        <Tile href="/alerts" icon="bell" label="My requests" />
      </div>
    </AppShell>
  );
}

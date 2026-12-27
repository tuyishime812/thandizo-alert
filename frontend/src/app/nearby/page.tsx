"use client";

import AppShell from "@/components/AppShell";
import BackButton from "@/components/BackButton";

const PLACES = [
  { name: "Lilongwe Police Station", area: "Area 3 / City Centre", type: "Police" },
  { name: "Kawale Police Post", area: "Kawale", type: "Police" },
  { name: "Kamuzu Central Hospital", area: "City Centre", type: "Hospital" },
  { name: "Area 25 Health Centre", area: "Area 25", type: "Clinic" },
];

export default function NearbyPage() {
  return (
    <AppShell title="Police & hospitals" subtitle="Nearby emergency services (sample directory).">
      <BackButton fallback="/safety" label="Back" />

      {PLACES.map((p) => (
        <div className="c" key={p.name}>
          <div className="fw-700">{p.name}</div>
          <div className="meta">{p.type} · {p.area}</div>
          <p className="field-hint mb-0">Contact details will be available in the production version.</p>
        </div>
      ))}

      <div className="c">
        <p className="field-hint mb-0">
          <strong>Note:</strong> This is a sample directory. Production deployment should integrate verified facility data from relevant authorities.
        </p>
      </div>
    </AppShell>
  );
}

export type StaffPortal = {
  slug: string;
  department: string; // must match backend ALLOWED_DEPARTMENTS
  title: string;
  description: string;
};

export const STAFF_PORTALS: StaffPortal[] = [
  { slug: "admin", department: "Administrator", title: "Admin", description: "Manage users, settings, and system oversight." },
  { slug: "police", department: "Police", title: "Police", description: "Respond to incidents and manage records." },
  { slug: "hospital", department: "Hospital", title: "Hospital", description: "Handle ambulance and medical emergency requests." },
  { slug: "security", department: "Security", title: "Security", description: "Respond to security alerts and patrols." },
  { slug: "fire-rescue", department: "Fire and rescue", title: "Fire & Rescue", description: "Respond to fire and rescue emergencies." },
  { slug: "taxi", department: "Taxi driver", title: "Taxi Driver", description: "View and respond to taxi requests." },
  { slug: "mechanic", department: "Mechanic", title: "Mechanic", description: "View and respond to breakdown requests." },
  { slug: "district-admin", department: "District admin", title: "District Admin", description: "View reports and district statistics." },
];

export function getPortalBySlug(slug: string): StaffPortal | undefined {
  return STAFF_PORTALS.find((p) => p.slug === slug);
}

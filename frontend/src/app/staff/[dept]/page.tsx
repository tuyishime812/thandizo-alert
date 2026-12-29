"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import StaffLogin from "@/components/StaffLogin";
import { getPortalBySlug } from "@/lib/staff";

export default function StaffDeptLoginPage() {
  const params = useParams<{ dept: string }>();
  const slug = typeof params?.dept === "string" ? params.dept : "";
  const portal = getPortalBySlug(slug);

  if (!portal) {
    return (
      <AppShell title="Staff portal" subtitle="Portal not found" showNav={false}>
        <div className="c">
          <h2 className="page-title">Portal not found</h2>
          <p className="m">This staff portal does not exist.</p>
          <Link href="/staff" className="btn-secondary" style={{ display: "block", textAlign: "center", padding: 13, borderRadius: 14, textDecoration: "none", marginTop: 8 }}>
            View staff portals
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <StaffLogin
      department={portal.department}
      title={`${portal.title} portal`}
      subtitle={portal.description}
    />
  );
}

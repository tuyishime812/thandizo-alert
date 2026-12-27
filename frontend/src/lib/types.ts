export type Role = "citizen" | "official";

export type Department =
  | "Police"
  | "Security"
  | "Hospital"
  | "Fire and rescue"
  | "Taxi driver"
  | "Mechanic"
  | "District admin"
  | "Administrator"
  | "";

export interface User {
  id: number;
  name: string;
  phone: string;
  role: Role;
  department: Department;
  active: boolean;
}

export type AlertStatus = "New" | "Dispatched" | "Resolved" | "Cancelled";

export interface Alert {
  id: number;
  ref: string;
  type: string;
  location: string;
  status: AlertStatus;
  note: string;
  reporter_name: string;
  reporter_phone: string;
  user_id: number | null;
  created_at: string;
  dispatched_at: string | null;
  resolved_at: string | null;
  wait_seconds: number | null;
}

export interface Report {
  id: number;
  kind: string;
  area: string;
  description: string;
  anonymous: boolean;
  verified: boolean;
  reporter_name: string;
  created_at: string;
}

export interface RecordItem {
  id: number;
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
  created_at: string;
}

export interface Notice {
  id: number;
  message: string;
  author: string;
  created_at: string;
}

export interface MissingPerson {
  id: number;
  name: string;
  last_seen: string;
  status: string;
  reporter_name: string;
  created_at: string;
}

export interface Contact {
  id: number;
  name: string;
  phone: string;
}

export interface Evidence {
  id: number;
  description: string;
  filename: string;
  added_by: string;
  created_at: string;
}

export interface Patrol {
  id: number;
  area: string;
  assigned_by: string;
  created_at: string;
}

export interface AdminUser extends User {}

export interface SettingItem {
  key: string;
  value: string;
}

export interface AuditEntry {
  id: number;
  actor: string;
  department: string;
  action: string;
  created_at: string;
}

export interface Stats {
  total_alerts: number;
  new_alerts: number;
  dispatched_alerts: number;
  resolved_alerts: number;
  cancelled_alerts: number;
  reports_total: number;
  reports_by_kind: { kind: string; count: number }[];
  reports_by_area: { area: string; count: number }[];
  avg_dispatch_seconds: number | null;
  monthly_trend: { label: string; count: number }[];
}

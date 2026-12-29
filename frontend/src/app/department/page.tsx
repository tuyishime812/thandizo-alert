import { redirect } from "next/navigation";

export default function DepartmentPage() {
  // Department selection removed: each department has its own portal (/staff/<dept>).
  redirect("/staff");
}

// src/app/admin/page.jsx
// /admin → dashboard
import { redirect } from "next/navigation";

export default function AdminHome() {
  redirect("/admin/dashboard");
}

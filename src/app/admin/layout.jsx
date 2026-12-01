// src/app/admin/layout.jsx
// Admin panel frame (old components/admin/app.blade.php). Every admin page still calls requireUser() itself,
// because Next.js doesn't re-run a layout when moving between pages inside it.
import "@/styles/admin.css";
import "@/styles/admin-ui.css";
import AdminShell from "@/components/admin/admin-shell";
import { requireUser } from "@/lib/auth/session";

export const metadata = {
  title: { default: "Dashboard", template: "Kieler Brown | %s" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }) {
  const user = await requireUser();
  return (
    <AdminShell user={user}>
      {children}
    </AdminShell>
  );
}

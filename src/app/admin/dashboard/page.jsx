// src/app/admin/dashboard/page.jsx
// Dashboard — same as the old admin/dashboard.blade.php (four cards), with the real numbers.
import { requireUser } from "@/lib/auth/session";
import { getDashboard } from "@/lib/queries/admin-dashboard";
import { Notice } from "@/components/admin/ui";

export const metadata = { title: "Dashboard" };

export default async function Dashboard({ searchParams }) {
  await requireUser();
  const { denied } = await searchParams;
  const d = await getDashboard();
  return (
    <>
      {denied ? <Notice code="denied" /> : null}
      <h1 className="page-title">Dashboard</h1>
      <div className="stats-container">
        <div className="stat-card gold">
          <div className="stat-label">Total Properties</div>
          <p className="stat-value">{d.total}</p>
        </div>
        <div className="stat-card orange">
          <div className="stat-label">For Sale</div>
          <p className="stat-value">{d.sale}</p>
        </div>
        <div className="stat-card blue">
          <div className="stat-label">For Rent</div>
          <p className="stat-value">{d.rent}</p>
        </div>
        <div className="stat-card gold">
          <div className="stat-label">Inquiries</div>
          <p className="stat-value">{d.inquiries}</p>
        </div>
      </div>
    </>
  );
}

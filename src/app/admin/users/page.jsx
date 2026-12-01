// src/app/admin/users/page.jsx
// Admin Users list (Super Admin only) — laid out like the old list pages (admin/category/index.blade.php).
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireUser } from "@/lib/auth/session";
import { ROLE_LABEL } from "@/lib/auth/roles";
import { AddButton, AdminPage, Card, EditLink, Notice, StatusBadge } from "@/components/admin/ui";
import DeleteButton from "@/components/admin/delete-button";
import { deleteUser } from "@/lib/actions/admin/users";

export const metadata = { title: "Admin Users" };

export default async function UsersPage({ searchParams }) {
  const me = await requireUser("super_admin");
  const { ok } = await searchParams;
  const rows = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, isActive: users.isActive })
    .from(users)
    .orderBy(asc(users.id));
  return (
    <AdminPage title="Admin Users" action={<AddButton href="/admin/users/new">Add User</AddButton>}>
      <Notice code={ok} />
      <Card title="All Admin Users">
        <div className="table-responsive">
          <table className="table table-bordered mb-0">
            <thead className="table-light">
              <tr>
                <th className="fw-bold text-dark" style={{ width: 60 }}>
                  SL No.
                </th>
                <th className="fw-bold text-dark">Name</th>
                <th className="fw-bold text-dark">Email</th>
                <th className="fw-bold text-dark" style={{ width: 130 }}>
                  Role
                </th>
                <th className="fw-bold text-dark" style={{ width: 90 }}>
                  Status
                </th>
                <th className="fw-bold text-dark" style={{ width: 100 }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.length ? (
                rows.map((u, i) => (
                  <tr key={u.id}>
                    <td className="align-middle">{i + 1}</td>
                    <td className="align-middle">
                      <span className="text-truncate d-block">
                        {u.name}
                        {u.id === me.id ? " (you)" : ""}
                      </span>
                    </td>
                    <td className="align-middle">{u.email}</td>
                    <td className="align-middle">{ROLE_LABEL[u.role]}</td>
                    <td className="align-middle">
                      <StatusBadge active={u.isActive} />
                    </td>
                    <td className="align-middle">
                      <div className="d-flex gap-2">
                        <EditLink href={`/admin/users/${u.id}`} label={`Edit ${u.name}`} />
                        {u.id === me.id ? null : <DeleteButton action={deleteUser} id={u.id} label={`Delete ${u.name}`} />}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-4">
                    No users found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </AdminPage>
  );
}

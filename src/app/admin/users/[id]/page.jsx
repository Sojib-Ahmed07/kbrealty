// src/app/admin/users/[id]/page.jsx
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireUser } from "@/lib/auth/session";
import { PASSWORD_MIN } from "@/lib/auth/password";
import { AdminPage } from "@/components/admin/ui";
import UserForm from "@/components/admin/user-form";
import { updateUser } from "@/lib/actions/admin/users";

export const metadata = { title: "Edit Admin User" };

export default async function EditUserPage({ params }) {
  await requireUser("super_admin");
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [user] = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, isActive: users.isActive })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  if (!user) notFound();
  return (
    <AdminPage title="Edit User">
      <UserForm action={updateUser.bind(null, user.id)} user={user} minPassword={PASSWORD_MIN} />
    </AdminPage>
  );
}

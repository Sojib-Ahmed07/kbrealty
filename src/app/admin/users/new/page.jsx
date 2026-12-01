// src/app/admin/users/new/page.jsx
import { requireUser } from "@/lib/auth/session";
import { PASSWORD_MIN } from "@/lib/auth/password";
import { AdminPage } from "@/components/admin/ui";
import UserForm from "@/components/admin/user-form";
import { createUser } from "@/lib/actions/admin/users";

export const metadata = { title: "Add Admin User" };

export default async function NewUserPage() {
  await requireUser("super_admin");
  return (
    <AdminPage title="Add New User">
      <UserForm action={createUser} minPassword={PASSWORD_MIN} />
    </AdminPage>
  );
}

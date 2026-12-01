// src/app/admin/account/page.jsx
// My Profile + Change Password (the old profile menu had these links, but they went nowhere).
import { requireUser } from "@/lib/auth/session";
import { PASSWORD_MIN } from "@/lib/auth/password";
import { AdminPage } from "@/components/admin/ui";
import { AccountForms } from "@/components/admin/account-forms";

export const metadata = { title: "My Profile" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <AdminPage title="My Profile">
      <AccountForms user={{ name: user.name, email: user.email }} minPassword={PASSWORD_MIN} />
    </AdminPage>
  );
}

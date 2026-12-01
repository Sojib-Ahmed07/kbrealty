// src/components/admin/user-form.jsx
"use client";
// Add / edit admin user form (old create / edit page layout).
import { AdminForm, Field, Row } from "@/components/admin/form";
import { ROLES, ROLE_LABEL } from "@/lib/auth/roles";

export default function UserForm({ action, user, minPassword }) {
  const creating = !user;
  return (
    <AdminForm action={action} submitText={creating ? "Save User" : "Update User"} cancelHref="/admin/users">
      <Field name="name" label="Name" required defaultValue={user?.name} placeholder="Enter name" autoComplete="off" />
      <Field name="email" label="Email" type="email" required defaultValue={user?.email} placeholder="Enter email" autoComplete="off" />
      <Row>
        <Field
          name="role"
          label="Role"
          type="select"
          required
          col
          defaultValue={user?.role ?? "admin"}
          options={ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }))}
          help="Viewer: can only look. Admin: can change the website. Super Admin: also manages users."
        />
        <Field name="is_active" label="Status" type="switch" col defaultValue={user ? user.isActive : true} />
      </Row>
      <Row>
        <Field
          name="password"
          label={creating ? "Password" : "New Password"}
          type="password"
          required={creating}
          col
          autoComplete="new-password"
          placeholder="Enter password"
          help={creating ? `At least ${minPassword} characters` : `Leave empty to keep the current password`}
        />
        <Field
          name="password_confirmation"
          label="Confirm Password"
          type="password"
          required={creating}
          col
          autoComplete="new-password"
          placeholder="Confirm password"
        />
      </Row>
    </AdminForm>
  );
}

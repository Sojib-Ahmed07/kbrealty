// src/components/admin/account-forms.jsx
"use client";
import { AdminForm, Field } from "@/components/admin/form";
import { changePassword, updateProfile } from "@/lib/actions/admin/account";

export function AccountForms({ user, minPassword }) {
  return (
    <>
      <AdminForm action={updateProfile} title="Profile" submitText="Update Profile">
        <Field name="name" label="Name" required defaultValue={user.name} autoComplete="name" />
        <Field name="email" label="Email" type="email" required defaultValue={user.email} autoComplete="email" />
      </AdminForm>
      <div className="mt-4" id="password">
        <AdminForm action={changePassword} title="Change Password" submitText="Change Password">
          <Field name="current_password" label="Current Password" type="password" required autoComplete="current-password" />
          <Field name="password" label="New Password" type="password" required autoComplete="new-password" help={`At least ${minPassword} characters`} />
          <Field name="password_confirmation" label="Confirm New Password" type="password" required autoComplete="new-password" />
        </AdminForm>
      </div>
    </>
  );
}

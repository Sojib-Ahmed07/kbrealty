// src/lib/auth/roles.js
// The three admin roles (same names as the old site) and what each may do.
//   viewer       → can open every admin page, but can't change anything
//   admin        → can add / edit / delete website content, properties and requests
//   super_admin  → everything, plus managing admin users
// (The old site's "viewer" could only open the dashboard; read-only access everywhere is more useful.)
export const ROLES = ["viewer", "admin", "super_admin"];
export const ROLE_LABEL = { viewer: "Viewer", admin: "Admin", super_admin: "Super Admin" };
const RANK = { viewer: 1, admin: 2, super_admin: 3 };

/** true when `role` is at least `min` */
export const hasRole = (role, min = "viewer") => (RANK[role] ?? 0) >= (RANK[min] ?? 99);
export const canEdit = (user) => hasRole(user?.role, "admin");

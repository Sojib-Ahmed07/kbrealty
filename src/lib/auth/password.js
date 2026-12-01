// src/lib/auth/password.js
// Password hashing. Old Laravel hashes ($2y$…) are bcrypt too, so existing passwords keep working.
import "server-only";
import bcrypt from "bcryptjs";

const COST = 12;
// Used when the email doesn't exist, so a wrong email takes as long as a wrong password.
const DUMMY = "$2b$12$GpYTfKaWChc4.kB4OFDrUOX0eiBSLSDvJkgKALm3X/ebcG7IQ1gmS";

export const hashPassword = (plain) => bcrypt.hash(plain, COST);

export async function verifyPassword(plain, hash) {
  if (!hash) {
    await bcrypt.compare(plain, DUMMY);
    return false;
  }
  return bcrypt.compare(plain, hash);
}

/** Rules for new passwords (admin users, change password). */
export const PASSWORD_MIN = 8;

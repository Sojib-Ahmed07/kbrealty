// src/app/kb-admin/page.jsx
// Admin login page (old: GET /kb-admin, resources/views/auth/login.blade.php). Already logged in → dashboard.
import { redirect } from "next/navigation";
import Image from "next/image";
import "@/styles/admin.css";
import "@/styles/admin-ui.css";
import { getCurrentUser } from "@/lib/auth/session";
import LoginForm from "@/components/admin/login-form";

export const metadata = { title: "Admin Login", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }) {
  if (await getCurrentUser()) redirect("/admin/dashboard");
  const { next } = await searchParams;
  return (
    <div className="login-page">
      <main className="login-container">
        <div className="login-header">
          <div className="logo">
            <Image src="/website/assets/img/logo/kbicon.png" alt="" width={50} height={50} preload />
          </div>
          <h1 className="login-title">Kieler Brown</h1>
        </div>
        <LoginForm next={typeof next === "string" ? next : ""} />
      </main>
    </div>
  );
}

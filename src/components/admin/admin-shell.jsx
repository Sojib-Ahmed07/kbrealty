// src/components/admin/admin-shell.jsx
"use client";
// The admin frame — same markup and classes as the old x-admin.app: sidebar.blade.php (left menu with
// open / close groups) + topnav.blade.php (title, hamburger, profile picture with dropdown) + content.
// Behaviour copied from the old public/admin/js/script.js: one group open at a time, the mobile sidebar closes
// on outside click or after choosing a page, the profile menu closes on outside click.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  faBars,
  faBuilding,
  faChevronDown,
  faClipboardList,
  faCog,
  faEnvelope,
  faHistory,
  faHome,
  faInbox,
  faInfo,
  faLock,
  faSignOutAlt,
  faTools,
  faUser,
  faUsers,
} from "fa6-solid";
import Icon from "@/components/ui/icon";
import { MENU } from "@/lib/admin/menu";
import { ROLE_LABEL, hasRole } from "@/lib/auth/roles";
import { logout } from "@/lib/actions/auth";

const ICONS = {
  home: faHome,
  building: faBuilding,
  info: faInfo,
  users: faUsers,
  envelope: faEnvelope,
  tools: faTools,
  clipboard: faClipboardList,
  inbox: faInbox,
  history: faHistory,
  cog: faCog,
};

const isActive = (path, href) => path === href || path.startsWith(href + "/");
const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "A";
const groupId = (label) => label.toLowerCase().replace(/\W+/g, "") + "-menu";

export default function AdminShell({ user, children }) {
  const path = usePathname();
  const menu = MENU.map((m) => (m.children ? { ...m, children: m.children.filter((c) => hasRole(user.role, c.min)) } : m)).filter(
    (m) => hasRole(user.role, m.min) && (!m.children || m.children.length),
  );
  const activeGroup = menu.find((m) => m.children?.some((c) => isActive(path, c.href)))?.label ?? null;
  const [openGroup, setOpenGroup] = useState(activeGroup);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const sidebar = useRef(null);
  const toggle = useRef(null);
  const profile = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
    if (activeGroup) setOpenGroup(activeGroup);
  }, [path, activeGroup]);

  useEffect(() => {
    const onClick = (e) => {
      if (mobileOpen && !sidebar.current?.contains(e.target) && !toggle.current?.contains(e.target)) setMobileOpen(false);
      if (profileOpen && !profile.current?.contains(e.target)) setProfileOpen(false);
    };
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setProfileOpen(false);
      setMobileOpen(false);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen, profileOpen]);

  return (
    <div className="wrapper">
      <a href="#content" className="skip-link">
        Skip to content
      </a>
      {/* ============ SIDEBAR ============ */}
      <nav className={`sidebar${mobileOpen ? " show" : ""}`} id="sidebar" ref={sidebar} aria-label="Admin menu">
        <div className="sidebar-header">
          <h2>KB Admin</h2>
        </div>
        <div className="menu-items">
          {menu.map((m) =>
            m.children ? (
              <div key={m.label}>
                <button
                  type="button"
                  className={`menu-item${activeGroup === m.label ? " active" : ""}`}
                  aria-expanded={openGroup === m.label}
                  aria-controls={groupId(m.label)}
                  onClick={() => setOpenGroup((g) => (g === m.label ? null : m.label))}
                >
                  <Icon icon={ICONS[m.icon]} />
                  <span>{m.label}</span>
                  <Icon icon={faChevronDown} className="chevron" />
                </button>
                <div className={`submenu${openGroup === m.label ? " show" : ""}`} id={groupId(m.label)}>
                  {m.children.map((c) => (
                    <Link
                      key={c.href}
                      href={c.href}
                      className={`submenu-item${isActive(path, c.href) ? " active" : ""}`}
                      aria-current={isActive(path, c.href) ? "page" : undefined}
                    >
                      {c.label}
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              <Link
                key={m.href}
                href={m.href}
                className={`menu-item${isActive(path, m.href) ? " active" : ""}`}
                aria-current={isActive(path, m.href) ? "page" : undefined}
              >
                <Icon icon={ICONS[m.icon]} />
                <span>{m.label}</span>
              </Link>
            ),
          )}
        </div>
      </nav>

      {/* ============ MAIN CONTENT ============ */}
      <div className="main-content">
        <div className="topbar">
          <h3>Real Estate Management System</h3>
          <div className="topbar-right">
            <button
              type="button"
              className="mobile-menu-toggle"
              id="mobileMenuToggle"
              ref={toggle}
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Menu"
              aria-controls="sidebar"
              aria-expanded={mobileOpen}
            >
              <Icon icon={faBars} />
            </button>
            <div className="user-profile" ref={profile}>
              <button
                type="button"
                className="user-pic"
                id="userPic"
                onClick={() => setProfileOpen((o) => !o)}
                aria-expanded={profileOpen}
                aria-controls="profileDropdown"
                aria-label={`Account menu for ${user.name}`}
              >
                {initials(user.name)}
              </button>
              <div className={`profile-dropdown${profileOpen ? " show" : ""}`} id="profileDropdown">
                <div className="profile-header">
                  <span className="profile-avatar" aria-hidden="true">
                    {initials(user.name)}
                  </span>
                  <h5>{user.name}</h5>
                  <p>{ROLE_LABEL[user.role]}</p>
                </div>
                <div className="profile-menu">
                  <Link href="/admin/account">
                    <Icon icon={faUser} /> My Profile
                  </Link>
                  <Link href="/admin/account#password">
                    <Icon icon={faLock} /> Change Password
                  </Link>
                  <div className="profile-divider" />
                  <Link href="/admin/company">
                    <Icon icon={faCog} /> Settings
                  </Link>
                  <div className="profile-divider" />
                  <form action={logout}>
                    <button type="submit" style={{ color: "#ff6b6b" }}>
                      <Icon icon={faSignOutAlt} /> Logout
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* CONTENT AREA */}
        <div className="content" id="content" tabIndex={-1}>
          {children}
        </div>
      </div>
    </div>
  );
}

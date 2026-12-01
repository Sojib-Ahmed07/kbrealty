// src/components/admin/alerts.jsx
"use client";
// Bootstrap alerts with the × button, like the old success / error messages (alert-dismissible fade show).
import { useState } from "react";
import { faCheckCircle, faExclamationCircle } from "fa6-solid";
import Icon from "@/components/ui/icon";

export function DismissibleAlert({ type = "success", className = "", icon = true, children }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div className={`alert alert-${type} alert-dismissible fade show ${className}`.trim()} role={type === "danger" ? "alert" : "status"}>
      {icon ? <Icon icon={type === "success" ? faCheckCircle : faExclamationCircle} /> : null} {children}
      <button type="button" className="btn-close" aria-label="Close" onClick={() => setOpen(false)} />
    </div>
  );
}

/** the blue "Tips" box of the old forms (HTML parsed from the Blade view), with its × button */
export function DismissibleHtml({ className, html }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div className={className} role="alert">
      <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: html }} />
      <button type="button" className="btn-close btn-close-dark" aria-label="Close" onClick={() => setOpen(false)} />
    </div>
  );
}

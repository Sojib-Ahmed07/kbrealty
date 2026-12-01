// src/components/admin/cancel-link.jsx
"use client";
// x-admin.ui.secondary-button ("× Cancel") for use inside client forms.
import Link from "next/link";
import { faXmark } from "fa6-solid";
import Icon from "@/components/ui/icon";

export function CancelLinkClient({ href, children = "Cancel" }) {
  return (
    <Link href={href} className="btn btn-secondary">
      <Icon icon={faXmark} /> {children}
    </Link>
  );
}

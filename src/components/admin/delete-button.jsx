// src/components/admin/delete-button.jsx
"use client";
// The red trash button in table rows (old: <form method=DELETE onsubmit="return confirm('Are you sure?')">).
import { useTransition } from "react";
import { faTrash } from "fa6-solid";
import Icon from "@/components/ui/icon";

export default function DeleteButton({ action, id, label = "Delete" }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="btn btn-sm btn-link"
      title="Delete"
      aria-label={label}
      disabled={pending}
      onClick={() => {
        if (!window.confirm("Are you sure?")) return;
        start(async () => {
          const res = await action(id);
          if (res && !res.ok) window.alert(res.message ?? "Couldn't delete.");
        });
      }}
    >
      <Icon icon={faTrash} className="text-danger" />
    </button>
  );
}

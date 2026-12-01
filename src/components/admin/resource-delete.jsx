// src/components/admin/resource-delete.jsx
"use client";
// Red trash button in list rows (old: DELETE form with onsubmit="return confirm('Are you sure?')").
import { useTransition } from "react";
import { faTrash } from "fa6-solid";
import Icon from "@/components/ui/icon";
import { deleteResource } from "@/lib/actions/admin/resource";

export default function ResourceDelete({ resKey, id }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="btn btn-sm btn-link"
      title="Delete"
      aria-label="Delete"
      disabled={pending}
      onClick={() => {
        if (!window.confirm("Are you sure?")) return;
        start(async () => {
          const r = await deleteResource(resKey, id);
          if (r && !r.ok) window.alert(r.message);
        });
      }}
    >
      <Icon icon={faTrash} className="text-danger" />
    </button>
  );
}

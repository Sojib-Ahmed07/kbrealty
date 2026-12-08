// src/components/admin/property-tabs.jsx
"use client";
// The tab bar of the old property page (nav nav-tabs nav-fill, Bootstrap tab panes). Opens the tab the last save
// came from, like the old session('active_tab'). "3D Tour" is new (no old version).
import { useState } from "react";
import { faCube, faImages, faInfoCircle, faStar, faTrash, faUsers, faVideo } from "fa6-solid";
import Icon from "@/components/ui/icon";

const TABS = [
  ["details", "Details", faInfoCircle],
  ["employees", "Employees", faUsers],
  ["amenities", "Amenities", faStar],
  ["images", "Images", faImages],
  ["video", "Video", faVideo],
  ["models", "3D Tour", faCube], // new: 3D models (Supabase Storage)
  ["delete", "Delete", faTrash],
];

export default function PropertyTabs({ initial = "details", panes, errorBox }) {
  const [tab, setTab] = useState(initial);
  return (
    <>
      {errorBox}
      <div className="card-header bg-white border-bottom border-warning border-3">
        <ul className="nav nav-tabs nav-fill gap-2" id="propertyTabs" role="tablist">
          {TABS.map(([key, label, icon]) => (
            <li key={key} className={`nav-item${key === "delete" ? " ms-auto" : ""}`} role="presentation">
              <button
                className={`nav-link${key === "delete" ? " text-danger" : ""}${tab === key ? " active" : ""} fw-500`}
                id={`${key}-tab`}
                type="button"
                role="tab"
                aria-selected={tab === key}
                aria-controls={`${key}-content`}
                onClick={() => setTab(key)}
              >
                <Icon icon={icon} className="me-2" /> {label}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="tab-content card-body p-4" id="propertyTabContent">
        {TABS.map(([key]) => (
          <div
            key={key}
            className={`tab-pane fade${tab === key ? " show active" : ""}`}
            id={`${key}-content`}
            role="tabpanel"
            aria-labelledby={`${key}-tab`}
          >
            {panes[key]}
          </div>
        ))}
      </div>
    </>
  );
}
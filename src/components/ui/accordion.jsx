// src/components/ui/accordion.jsx
"use client";
// Bootstrap accordion markup (.accordion > .accordion-item > .accordion-header > .accordion-button + .accordion-collapse),
// one item open at a time, like data-bs-parent. Used on About Us and the Contact Us FAQ.
import { useId, useState } from "react";

/** @param {{ items: { title: string, body: React.ReactNode }[], firstOpen?: boolean, level?: 2|3|4, id?: string }} props */
export default function Accordion({ items, firstOpen = true, level = 3, id }) {
  const [open, setOpen] = useState(firstOpen ? 0 : -1);
  const uid = useId();
  const H = `h${level}`;
  return (
    <div className="accordion" id={id}>
      {items.map((it, k) => {
        const isOpen = open === k;
        const cid = `${uid}-c${k}`;
        return (
          <div className="accordion-item" key={k}>
            <H className="accordion-header">
              <button
                className={`accordion-button${isOpen ? "" : " collapsed"}`}
                type="button"
                aria-expanded={isOpen}
                aria-controls={cid}
                onClick={() => setOpen(isOpen ? -1 : k)}
              >
                {it.title}
              </button>
            </H>
            <div id={cid} className={`accordion-collapse collapse${isOpen ? " show" : ""}`}>
              <div className="accordion-body">{it.body}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

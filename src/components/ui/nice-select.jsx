// src/components/ui/nice-select.jsx
"use client";
// Same markup and look as the jQuery nice-select plugin (div.nice-select > span.current + ul.list > li.option),
// made accessible with the WAI-ARIA "select-only combobox" pattern: Tab to it, arrows / Home / End / Enter / Esc,
// type a letter to jump. A hidden input submits the value with the form.
import { useEffect, useId, useRef, useState } from "react";

/** @param {{ name: string, options: { value: string, label: string }[], defaultValue?: string, labelId?: string }} props */
export default function NiceSelect({ name, options, defaultValue = "", labelId }) {
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const ref = useRef(null);
  const id = useId();
  const selectedIdx = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );

  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const choose = (k) => {
    setValue(options[k].value);
    setOpen(false);
  };

  const onKeyDown = (e) => {
    const last = options.length - 1;
    const move = (k) => {
      e.preventDefault();
      setActive(Math.min(last, Math.max(0, k)));
      if (!open) setOpen(true);
    };
    switch (e.key) {
      case "ArrowDown":
        return move(open ? active + 1 : selectedIdx);
      case "ArrowUp":
        return move(open ? active - 1 : selectedIdx);
      case "Home":
        return move(0);
      case "End":
        return move(last);
      case "Enter":
      case " ":
        e.preventDefault();
        if (open) choose(active);
        else {
          setActive(selectedIdx);
          setOpen(true);
        }
        return;
      case "Escape":
        if (open) {
          e.preventDefault();
          setOpen(false);
        }
        return;
      case "Tab":
        if (open) choose(active);
        return;
      default:
        if (e.key.length === 1) {
          const k = options.findIndex((o) => o.label.toLowerCase().startsWith(e.key.toLowerCase()));
          if (k >= 0) {
            setActive(k);
            if (!open) setValue(options[k].value);
          }
        }
    }
  };

  return (
    <div
      ref={ref}
      className={`nice-select${open ? " open" : ""}`}
      role="combobox"
      tabIndex={0}
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-controls={`${id}-list`}
      aria-labelledby={labelId ? `${labelId} ${id}-cur` : `${id}-cur`}
      aria-activedescendant={open ? `${id}-${active}` : undefined}
      onClick={(e) => {
        if (e.target.closest("li")) return;
        setActive(selectedIdx);
        setOpen((v) => !v);
      }}
      onKeyDown={onKeyDown}
      onBlur={(e) => !ref.current?.contains(e.relatedTarget) && setOpen(false)}
    >
      <input type="hidden" name={name} value={value} />
      <span className="current" id={`${id}-cur`}>
        {options[selectedIdx]?.label}
      </span>
      <ul className="list" role="listbox" id={`${id}-list`} aria-labelledby={labelId} tabIndex={-1}>
        {options.map((o, k) => (
          <li
            key={o.value}
            id={`${id}-${k}`}
            role="option"
            aria-selected={k === selectedIdx}
            data-value={o.value}
            className={`option${k === selectedIdx ? " selected" : ""}${open && k === active ? " focus" : ""}`}
            onMouseEnter={() => setActive(k)}
            onClick={() => choose(k)}
          >
            {o.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

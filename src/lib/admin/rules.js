// src/lib/admin/rules.js
// Checks form input with the same rule strings and English messages as the old Laravel controllers,
// e.g. "required|string|max:255", "nullable|url|max:255", "nullable|integer|min:0", "nullable|image|mimes:jpg,png".
// Returns { data, errors } — data holds cleaned values (numbers as numbers, checkboxes as true/false, "" → null).
import "server-only";
import { checkImage, hasFile } from "@/lib/storage";

const label = (name) => name.replace(/_/g, " ");

function isUrl(v) {
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * @param {Record<string,string>} rules  field → "required|string|max:255"
 * @param {FormData} formData
 */
export async function checkRules(rules, formData) {
  const data = {};
  const errors = {};
  for (const [name, ruleStr] of Object.entries(rules)) {
    const rs = ruleStr.split("|");
    const has = (r) => rs.includes(r);
    const arg = (r) => rs.find((x) => x.startsWith(r + ":"))?.slice(r.length + 1);
    const a = label(name);

    if (has("boolean")) {
      const v = formData.get(name);
      data[name] = v === "1" || v === "on" || v === "true";
      continue;
    }

    if (has("image") || has("file")) {
      const file = formData.get(name);
      if (!hasFile(file)) {
        if (has("required")) errors[name] = `The ${a} field is required.`;
        continue;
      }
      const mimes = arg("mimes");
      const ext = (file.name.split(".").pop() || "").toLowerCase();
      if (mimes && !mimes.split(",").includes(ext === "jpeg" && mimes.includes("jpg") ? "jpg" : ext)) {
        errors[name] = `The ${a} field must be a file of type: ${mimes.split(",").join(", ")}.`;
        continue;
      }
      const bad = await checkImage(file);
      if (bad) errors[name] = bad === "The file is not an image." ? `The ${a} field must be an image.` : bad;
      else data[name] = file;
      continue;
    }

    let v = formData.get(name);
    v = typeof v === "string" ? v.trim() : "";
    if (v === "") {
      if (has("required")) errors[name] = `The ${a} field is required.`;
      data[name] = null;
      continue;
    }
    const inList = arg("in");
    if (inList && !inList.split(",").includes(v)) {
      errors[name] = `The selected ${a} is invalid.`;
      continue;
    }
    if (has("date")) {
      // <input type="datetime-local"> → "YYYY-MM-DD HH:MM:00" (Melbourne wall-clock, like the old site)
      const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(:\d{2})?$/.exec(v) || /^(\d{4}-\d{2}-\d{2})()$/.exec(v);
      if (!m) {
        errors[name] = `The ${a} field must be a valid date.`;
        continue;
      }
      const val = `${m[1]} ${m[2] || "00:00"}:00`;
      const after = arg("after_or_equal");
      if (after && data[after] && val < data[after]) {
        errors[name] = `The ${a} field must be a date after or equal to ${label(after)}.`;
        continue;
      }
      data[name] = val;
      continue;
    }
    if (has("integer")) {
      if (!/^-?\d+$/.test(v)) {
        errors[name] = `The ${a} field must be an integer.`;
        continue;
      }
      const n = Number(v);
      const min = arg("min");
      const max = arg("max");
      if (min !== undefined && n < Number(min)) errors[name] = `The ${a} field must be at least ${min}.`;
      else if (max !== undefined && max !== "" && n > Number(max)) errors[name] = `The ${a} field must not be greater than ${max}.`;
      else data[name] = n;
      continue;
    }
    if (has("numeric")) {
      if (!/^-?\d+(\.\d+)?$/.test(v)) {
        errors[name] = `The ${a} field must be a number.`;
        continue;
      }
      const nmin = arg("min");
      if (nmin !== undefined && Number(v) < Number(nmin)) {
        errors[name] = `The ${a} field must be at least ${nmin}.`;
        continue;
      }
      const between = arg("between");
      if (between) {
        const [lo, hi] = between.split(",").map(Number);
        if (Number(v) < lo || Number(v) > hi) {
          errors[name] = `The ${a} field must be between ${lo} and ${hi}.`;
          continue;
        }
      }
      data[name] = v;
      continue;
    }
    const max = arg("max");
    if (max && v.length > Number(max)) {
      errors[name] = `The ${a} field must not be greater than ${max} characters.`;
      continue;
    }
    if (has("email") && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) {
      errors[name] = `The ${a} field must be a valid email address.`;
      continue;
    }
    if (has("url") && !isUrl(v)) {
      errors[name] = `The ${a} field must be a valid URL.`;
      continue;
    }
    data[name] = v;
  }
  return { data, errors };
}

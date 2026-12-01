// scripts/lib/mysql-dump.mjs
// Reads a MySQL dump (mysqldump or phpMyAdmin / cPanel "Export → SQL") without needing MySQL.
// parseDump(text) → Map<table, object[]> (one object per row, keyed by column name).
// A table whose rows can't be read gets an Error instead of an array (the importer reports it).
// Values come back as JS: null, string, or number (numbers stay strings when they don't fit exactly).

/** Split the dump into statements, respecting quotes and comments. */
function* statements(text) {
  let i = 0;
  let start = 0;
  const n = text.length;
  while (i < n) {
    const c = text[i];
    if (c === "'" || c === '"' || c === "`") {
      const q = c;
      i++;
      while (i < n) {
        const d = text[i];
        if (d === "\\" && q !== "`") {
          i += 2;
          continue;
        }
        if (d === q) {
          if (text[i + 1] === q) {
            i += 2;
            continue;
          }
          break;
        }
        i++;
      }
      i++;
      continue;
    }
    if (c === "-" && text[i + 1] === "-" && (text[i + 2] === " " || text[i + 2] === "\t" || text[i + 2] === "\n" || text[i + 2] === "\r")) {
      const e = text.indexOf("\n", i);
      i = e === -1 ? n : e + 1;
      continue;
    }
    if (c === "#") {
      const e = text.indexOf("\n", i);
      i = e === -1 ? n : e + 1;
      continue;
    }
    if (c === "/" && text[i + 1] === "*") {
      const e = text.indexOf("*/", i + 2);
      i = e === -1 ? n : e + 2;
      continue;
    }
    if (c === ";") {
      yield text.slice(start, i);
      start = i + 1;
    }
    i++;
  }
  const rest = text.slice(start);
  if (rest.trim()) yield rest;
}

/** Remove leading comments/whitespace so a statement can be recognised. */
function stripLead(s) {
  let t = s;
  for (;;) {
    const before = t;
    t = t.replace(/^\s+/, "");
    if (t.startsWith("--")) t = t.replace(/^--[^\n]*\n?/, "");
    else if (t.startsWith("#")) t = t.replace(/^#[^\n]*\n?/, "");
    else if (t.startsWith("/*")) {
      const e = t.indexOf("*/");
      t = e === -1 ? "" : t.slice(e + 2);
    }
    if (t === before) return t;
  }
}

const unq = (name) => name.replace(/^[`"]|[`"]$/g, "");

function parseCreate(stmt) {
  const m = stmt.match(/^CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([`"]?[\w$]+[`"]?(?:\.[`"]?[\w$]+[`"]?)?)\s*\(/i);
  if (!m) return null;
  const table = unq(m[1].split(".").pop());
  const body = stmt.slice(m[0].length);
  const cols = [];
  for (const line of body.split(/\n/)) {
    const l = line.trim();
    const cm = l.match(/^[`"]([^`"]+)[`"]\s+\w/);
    if (cm) cols.push(cm[1]);
  }
  return { table, columns: cols };
}

const ESC = { 0: "\0", n: "\n", r: "\r", t: "\t", b: "\b", Z: "\x1a", "\\": "\\", "'": "'", '"': '"', "%": "\\%", _: "\\_" };

/** Parse the VALUES (...),(...) part. */
function parseValues(s, pos) {
  const rows = [];
  const n = s.length;
  let i = pos;
  const ws = () => {
    while (i < n && /\s/.test(s[i])) i++;
  };
  for (;;) {
    ws();
    if (s[i] !== "(") break;
    i++;
    const row = [];
    for (;;) {
      ws();
      const c = s[i];
      if (c === "'" || c === '"') {
        const q = c;
        i++;
        let out = "";
        while (i < n) {
          const d = s[i];
          if (d === "\\") {
            const e = s[i + 1];
            out += ESC[e] !== undefined ? ESC[e] : e;
            i += 2;
            continue;
          }
          if (d === q) {
            if (s[i + 1] === q) {
              out += q;
              i += 2;
              continue;
            }
            i++;
            break;
          }
          out += d;
          i++;
        }
        row.push(out);
      } else {
        let j = i;
        while (j < n && s[j] !== "," && s[j] !== ")") j++;
        const raw = s.slice(i, j).trim();
        i = j;
        if (/^NULL$/i.test(raw)) row.push(null);
        else if (/^_binary\s*'/i.test(raw)) row.push(raw.replace(/^_binary\s*'|'$/gi, ""));
        else if (/^0x[0-9a-f]+$/i.test(raw)) row.push(Buffer.from(raw.slice(2), "hex").toString("utf8"));
        else if (/^b'[01]+'$/i.test(raw)) row.push(String(parseInt(raw.slice(2, -1), 2)));
        else if (/^TRUE$/i.test(raw)) row.push("1");
        else if (/^FALSE$/i.test(raw)) row.push("0");
        else row.push(raw);
      }
      ws();
      if (s[i] === ",") {
        i++;
        continue;
      }
      if (s[i] === ")") {
        i++;
        break;
      }
      throw new Error(`Unexpected character "${s[i]}" near: ${s.slice(Math.max(0, i - 40), i + 40)}`);
    }
    rows.push(row);
    ws();
    if (s[i] === ",") {
      i++;
      continue;
    }
    break;
  }
  return rows;
}

function parseInsert(stmt) {
  const m = stmt.match(
    /^(?:INSERT|REPLACE)\s+(?:LOW_PRIORITY\s+|DELAYED\s+|HIGH_PRIORITY\s+)?(?:IGNORE\s+)?INTO\s+([`"]?[\w$]+[`"]?(?:\.[`"]?[\w$]+[`"]?)?)\s*(\(([^)]*)\))?\s*VALUES\s*/i,
  );
  if (!m) return null;
  const table = unq(m[1].split(".").pop());
  const columns = m[3] ? m[3].split(",").map((c) => unq(c.trim())) : null;
  const rows = parseValues(stmt, m[0].length);
  return { table, columns, rows };
}

export function parseDump(text) {
  const tables = new Map();
  const get = (t) => {
    if (!tables.has(t)) tables.set(t, { createColumns: null, chunks: [] });
    return tables.get(t);
  };
  for (const raw of statements(text)) {
    const st = stripLead(raw);
    if (/^CREATE\s+TABLE/i.test(st)) {
      const c = parseCreate(st);
      if (c) get(c.table).createColumns = c.columns;
    } else if (/^(INSERT|REPLACE)\s/i.test(st)) {
      const ins = parseInsert(st);
      if (ins) get(ins.table).chunks.push(ins);
    }
  }
  const out = new Map();
  for (const [table, t] of tables) {
    try {
      const rowsAsObjects = [];
      for (const ch of t.chunks) {
        const cols = ch.columns || t.createColumns;
        if (!cols) throw new Error(`INSERT without a column list and no CREATE TABLE for ${table} in the dump`);
        for (const r of ch.rows) {
          if (r.length !== cols.length) throw new Error(`a row of ${table} has ${r.length} values but ${cols.length} columns`);
          const o = {};
          cols.forEach((c, k) => (o[c] = r[k]));
          rowsAsObjects.push(o);
        }
      }
      out.set(table, rowsAsObjects);
    } catch (err) {
      out.set(table, err);
    }
  }
  return out;
}

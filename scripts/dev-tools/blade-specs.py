# scripts/dev-tools/blade-specs.py
# One-off tool (run by the developer, not by npm): reads the old admin Blade forms and writes
# src/lib/admin/specs.json — titles, tips boxes, and every field's label / placeholder / layout / button text —
# so the admin forms are drawn with exactly the old markup. Usage: python3 blade-specs.py <views/admin dir> <out.json>
import json, re, sys, os
from bs4 import BeautifulSoup, NavigableString, Tag

SRC, OUT = sys.argv[1], sys.argv[2]

def clean(s):
    s = re.sub(r"\{\{--.*?--\}\}", "", s, flags=re.S)
    s = re.sub(r"<!--.*?-->", "", s, flags=re.S)
    s = re.sub(r"@error\([^)]*\).*?@enderror", "", s, flags=re.S)
    s = re.sub(r"@(csrf|method\('\w+'\))", "", s)
    return s

def txt(el):
    return re.sub(r"\s+", " ", el.get_text(" ", strip=True)).strip()

def icon_html(html):
    # <i class="fas fa-lightbulb"></i> → [[fa:lightbulb]] (drawn as SVG by the renderer)
    return re.sub(r'<i class="fas? fa-([a-z0-9-]+)[^"]*"[^>]*>\s*</i>', r"[[fa:\1]]", html)

def field_from(block):
    """block = <div class="mb-3"> (or similar) holding one field"""
    f = {"t": "field"}
    lab = block.find("label", class_=lambda c: c and "form-label" in c)
    ctrl = block.find(["input", "textarea", "select"], attrs={"name": True})
    if not ctrl:
        return None
    name = ctrl["name"]
    f["name"] = name
    if lab:
        f["label"] = re.sub(r"\s*\*$", "", txt(lab)).strip()
        f["req"] = bool(lab.find("span", class_="text-danger"))
    if ctrl.name == "textarea":
        f["type"] = "richtext" if "tinymce" in str(block) or (ctrl.get("id") or "").lower().endswith("contentid") else "textarea"
        if ctrl.get("rows"): f["rows"] = int(ctrl["rows"])
    elif ctrl.name == "select":
        f["type"] = "select"
        opts = [(o.get("value", ""), txt(o)) for o in ctrl.find_all("option") if "{{" not in o.get("value", "")]
        f["placeholderOption"] = next((t for v, t in opts if v == ""), None)
        static = [(v, t) for v, t in opts if v and "$" not in t]
        if static: f["options"] = [{"value": v, "label": t} for v, t in static]
    else:
        typ = ctrl.get("type", "text")
        if typ == "checkbox" and "form-switch" in str(block):
            f["type"] = "switch"
            sl = block.find("label", class_="form-check-label")
            f["switchLabel"] = txt(sl) if sl else "Active"
            f["defaultOn"] = ctrl.has_attr("checked") or "checked" in str(ctrl) or bool(re.search(r"old\('\w+',\s*(1|true)\)", str(ctrl)))
            if not lab: f["bare"] = True
        elif typ == "file":
            f["type"] = "image"
            f["accept"] = ctrl.get("accept", "image/*")
            f["variant"] = "create" if block.find("div", class_="mt-3") and "d-none" in str(block.find(id=re.compile("Preview|preview"))) else "edit"
            f["current"] = "Current" in str(block)
            dz = block.find(class_="image-drop-zone")
            f["dropText"] = txt(dz.find("p")) if dz and dz.find("p") else "Drag and drop your image here or click to browse"
        else:
            f["type"] = typ
        for a in ("min", "max", "step"):
            if ctrl.get(a) and "{{" not in ctrl.get(a): f[a] = ctrl[a]
    cls = " ".join(c for c in (ctrl.get("class") or []) if c not in ("is-invalid",))
    if cls and f.get("type") not in ("image", "switch"): f["cls"] = cls
    if ctrl.get("id") and ctrl.get("id") != name: f["id"] = ctrl["id"]
    if ctrl.get("placeholder"): f["ph"] = ctrl["placeholder"]
    if ctrl.get("autocomplete"): f["ac"] = ctrl["autocomplete"]
    ig = block.find(class_="input-group")
    if ig and f.get("type") not in ("image",):
        g = {}
        pre = ig.find("span", class_="input-group-text")
        if pre and ig.contents.index(pre) < ig.contents.index(ig.find(["input", "select", "textarea"])): g["prefix"] = txt(pre)
        sel = [x for x in ig.find_all("select") if x.get("name") != name]
        if sel:
            g["unit"] = {"name": sel[0]["name"], "style": sel[0].get("style"), "options": [{"value": o.get("value", ""), "label": txt(o)} for o in sel[0].find_all("option")]}
        f["group"] = g
    small = block.find("small")
    if small and f.get("type") != "switch": f["help"] = txt(small)
    return f

def walk(node):
    """turns the inside of the form into a list of layout items"""
    items = []
    for ch in node.children:
        if isinstance(ch, NavigableString):
            continue
        if not isinstance(ch, Tag):
            continue
        cls = ch.get("class") or []
        if ch.name == "hr":
            items.append({"t": "hr", "cls": " ".join(cls)})
        elif ch.name == "div" and "row" in cls:
            cols = []
            for c in ch.find_all("div", recursive=False):
                direct = [x for x in c.children if isinstance(x, Tag) and x.name in ("input", "textarea", "select") and x.get("name")]
                if direct:  # label + input straight inside the column
                    f = field_from(c)
                    f["wrap"] = ""
                    cols.append({"cls": " ".join(c.get("class") or []), "items": [f]})
                else:
                    cols.append({"cls": " ".join(c.get("class") or []), "items": walk(c)})
            items.append({"t": "row", "cls": " ".join(cls), "cols": cols})
        elif ch.name == "div" and ("d-flex" in cls) and (ch.find("button") or ch.find("x-admin.ui.primary-button")):
            btn = ch.find("button") or ch.find("x-admin.ui.primary-button")
            cancel = ch.find("a") or ch.find("x-admin.ui.secondary-button")
            items.append({"t": "buttons", "cls": " ".join(cls), "submit": txt(btn), "cancel": txt(cancel) if cancel else None,
                          "submitStyle": btn.get("style")})
        elif ch.name in ("button", "x-admin.ui.primary-button"):
            items.append({"t": "buttons", "cls": None, "submit": txt(ch), "cancel": None, "submitStyle": ch.get("style")})
        elif ch.name in ("h5", "h6", "h4", "p") and not ch.find(["input", "textarea", "select"]):
            items.append({"t": "html", "tag": ch.name, "cls": " ".join(cls), "html": icon_html(ch.decode_contents()).strip()})
        elif ch.find(id="map"):
            items.append({"t": "map", "wrap": " ".join(cls)})
        elif ch.find(["input", "textarea", "select"], attrs={"name": True}):
            ctrls = ch.find_all(["input", "textarea", "select"], attrs={"name": True})
            if len({c["name"] for c in ctrls}) == 1 or ("mb-3" in cls and not ch.find("div", class_="row")):
                f = field_from(ch)
                if f:
                    f["wrap"] = " ".join(cls)
                    items.append(f)
            else:
                items.append({"t": "box", "tag": ch.name, "cls": " ".join(cls), "items": walk(ch)})
        else:
            if txt(ch):
                items.append({"t": "html", "tag": ch.name, "cls": " ".join(cls), "html": icon_html(ch.decode_contents()).strip()})
    return items

specs = {}
for root, _, files in os.walk(SRC):
    for fn in sorted(files):
        if not fn.endswith(".blade.php"): continue
        rel = os.path.relpath(os.path.join(root, fn), SRC).replace(".blade.php", "")
        raw = open(os.path.join(root, fn)).read()
        s = clean(raw)
        m = re.search(r'<x-admin\.app title="([^"]+)"', s)
        soup = BeautifulSoup(s, "html.parser")
        h1 = soup.find("h1")
        spec = {"pageTitle": m.group(1) if m else "", "h1": txt(h1) if h1 else ""}
        if h1 is not None and h1.parent.name == "div" and "d-flex" in (h1.parent.get("class") or []):
            a = h1.parent.find("a", class_="btn-secondary")
            spec["head"] = {"cls": " ".join(h1.parent.get("class")), "h1cls": " ".join(h1.get("class") or []), "back": txt(a) if a else None}
        tips = soup.find("div", class_=lambda c: c and "alert-info" in c)
        if tips:
            btn = tips.find("button")
            if btn: btn.decompose()
            spec["tips"] = icon_html(tips.decode_contents()).strip()
            spec["tipsCls"] = " ".join(tips.get("class"))
        form = soup.find("form", attrs={"enctype": True}) or soup.find("form", method=re.compile("post", re.I))
        if form and not form.find("input", attrs={"name": "q"}):
            spec["formAttrs"] = {k: v for k, v in form.attrs.items() if k in ("autocomplete",)}
            spec["layout"] = walk(form)
        specs[rel] = spec
json.dump(specs, open(OUT, "w"), indent=1, ensure_ascii=False)
print(len(specs), "views →", OUT)

# ---- list pages: title row, add button, card title, <th>s, empty text ----
for rel, spec in specs.items():
    raw = clean(open(os.path.join(SRC, rel + ".blade.php")).read())
    soup = BeautifulSoup(raw, "html.parser")
    table = soup.find("table")
    if not table: continue
    lst = {}
    head = table.find_previous("div", class_="card-header")
    if head and head.find("h5"): lst["cardTitle"] = txt(head.find("h5"))
    add = soup.find("a", class_="btn-primary")
    if add: lst["addText"] = txt(add)
    lst["ths"] = [{"html": th.decode_contents().strip(), "cls": " ".join(th.get("class") or []), "style": th.get("style")} for th in table.find("thead").find_all("th")]
    tbl = table
    lst["tableCls"] = " ".join(tbl.get("class") or [])
    thead = table.find("thead"); lst["theadCls"] = " ".join(thead.get("class") or [])
    m = re.search(r"@empty\s*<tr>\s*<td([^>]*)>(.*?)</td>", raw, re.S)
    if m:
        lst["emptyAttrs"] = m.group(1).strip(); lst["empty"] = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", m.group(2))).strip()
    lst["footer"] = "links()" in raw
    spec["list"] = lst
json.dump(specs, open(OUT, "w"), indent=1, ensure_ascii=False)

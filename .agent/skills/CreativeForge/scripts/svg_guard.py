"""Conservative static SVG preflight, not a renderer sandbox."""
from pathlib import Path
import re
import xml.etree.ElementTree as ET

SVG = "http://www.w3.org/2000/svg"
XML = "http://www.w3.org/XML/1998/namespace"
XLINK = "http://www.w3.org/1999/xlink"
EDITOR_NAMESPACES = {
    "http://www.inkscape.org/namespaces/inkscape",
    "http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd",
}
CSS_COMMENT = re.compile(r"/\*.*?\*/", re.S)
LOCAL_URL = re.compile(r"""url\(\s*(['"]?)#[a-zA-Z0-9_.:-]+\1\s*\)""", re.I)
FRAGMENT = re.compile(r"#[a-zA-Z0-9_.:-]+\Z")


def name(key):
    return tuple(key[1:].split("}", 1)) if key.startswith("{") else ("", key)


def css(value, location, *, allow_comments=False):
    if allow_comments:
        value = CSS_COMMENT.sub("", value)
    if "\\" in value or "/*" in value or "@" in value:
        raise ValueError(f"{location}: unsupported CSS escape, comment or at-rule")
    if re.search(r"\burl\s*\(", LOCAL_URL.sub("", value), re.I):
        raise ValueError(f"{location}: external or unsupported CSS URL")
    if re.search(r"(?:https?|file|data|ftp|javascript):", value, re.I):
        raise ValueError(f"{location}: external resource URI")
    return value


def validate(path):
    path = Path(path)
    if not path.is_file():
        raise ValueError("input must be a regular file")
    with path.open("rb") as f:
        data = f.read(2_000_001)
    if len(data) > 2_000_000:
        raise ValueError("SVG exceeds 2 MB")
    text = data.decode("utf-8-sig")
    text = re.sub(r"^\s*<\?xml\s+[^?]*\?>", "", text, count=1, flags=re.I)
    if re.search(r"<!\s*(?:DOCTYPE|ENTITY)|<\?", text, re.I):
        raise ValueError("DTD, entities and processing instructions are forbidden")
    root = ET.fromstring(text)
    if name(root.tag) not in ((SVG, "svg"), ("", "svg")):
        raise ValueError("expected SVG root")
    stack = [(root, 1, False)]
    count = labels = uses = 0
    blocked = {"script","foreignobject","animate","animatetransform","animatemotion","set","discard","handler","listener","animation","audio","video"}
    while stack:
        el, depth, discarded = stack.pop()
        count += 1
        if count > 5000 or depth > 64:
            raise ValueError("SVG complexity exceeds limits")
        if discarded:
            stack.extend((child, depth + 1, True) for child in el)
            continue
        ns, tag = name(el.tag)
        if ns not in ("", SVG) or tag.lower() in blocked:
            raise ValueError(f"<{tag}>: unsupported or active element")
        labels += tag == "text"
        uses += tag == "use"
        if labels > 120 or uses > 100:
            raise ValueError("SVG complexity exceeds limits")
        for key, value in list(el.attrib.items()):
            ans, attr = name(key)
            lower = attr.lower()
            if ans in EDITOR_NAMESPACES:
                del el.attrib[key]
                continue
            location = f"<{tag}> {attr}"
            if lower.startswith("on") or ans not in ("", XML, XLINK) or (ans == XML and lower not in ("space","lang")):
                raise ValueError(f"{location}: unsupported or active attribute")
            if lower in ("href","src"):
                if not FRAGMENT.fullmatch(value):
                    raise ValueError(f"{location}: only local fragment references are supported")
            elif lower != "id" and not (ans == "" and lower.startswith("aria-")):
                el.attrib[key] = css(value, location, allow_comments=ans == "" and lower == "style")
        previous = None
        for child in list(el):
            drop = name(child.tag) in ((SVG, "metadata"), ("", "metadata"))
            if drop:
                if child.tail:
                    if previous is None:
                        el.text = (el.text or "") + child.tail
                    else:
                        previous.tail = (previous.tail or "") + child.tail
                el.remove(child)
            else:
                previous = child
            stack.append((child, depth + 1, drop))
        if tag == "style":
            if len(el):
                raise ValueError("<style>: expected CSS text")
            el.text = css(el.text or "", "<style>", allow_comments=True)
    return ET.ElementTree(root)


def stage(source, target):
    tree = validate(source)
    ET.register_namespace("", SVG)
    ET.register_namespace("xlink", XLINK)
    tree.write(target, encoding="utf-8")

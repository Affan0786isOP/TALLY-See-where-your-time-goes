"""Conservative static SVG preflight, not a renderer sandbox."""
from pathlib import Path
import re
import xml.etree.ElementTree as ET

SVG = "http://www.w3.org/2000/svg"
XML = "http://www.w3.org/XML/1998/namespace"
XLINK = "http://www.w3.org/1999/xlink"
LOCAL_URL = re.compile(r"""url\(\s*(['"]?)#[a-zA-Z0-9_.:-]+\1\s*\)""", re.I)
FRAGMENT = re.compile(r"#[a-zA-Z0-9_.:-]+\Z")


def name(key):
    return tuple(key[1:].split("}", 1)) if key.startswith("{") else ("", key)


def css(value):
    if "\\" in value or "/*" in value or "@" in value:
        raise ValueError("unsupported CSS escape, comment or at-rule")
    if re.search(r"\burl\s*\(", LOCAL_URL.sub("", value), re.I):
        raise ValueError("external or unsupported CSS URL")
    if re.search(r"(?:https?|file|data|ftp|javascript):", value, re.I):
        raise ValueError("external resource URI")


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
    stack = [(root, 1)]
    count = labels = uses = 0
    blocked = {"script","foreignobject","animate","animatetransform","animatemotion","set","discard","handler","listener","animation","audio","video"}
    while stack:
        el, depth = stack.pop()
        count += 1
        ns, tag = name(el.tag)
        if ns not in ("", SVG) or tag.lower() in blocked:
            raise ValueError("unsupported or active element")
        labels += tag == "text"
        uses += tag == "use"
        if count > 5000 or depth > 64 or labels > 120 or uses > 100:
            raise ValueError("SVG complexity exceeds limits")
        for key, value in el.attrib.items():
            ans, attr = name(key)
            lower = attr.lower()
            if lower.startswith("on") or ans not in ("", XML, XLINK) or (ans == XML and lower not in ("space","lang")):
                raise ValueError("unsupported or active attribute")
            if lower in ("href","src"):
                if not FRAGMENT.fullmatch(value):
                    raise ValueError("only local fragment references are supported")
            elif lower != "id":
                css(value)
        if tag == "style":
            css(el.text or "")
        stack.extend((child, depth+1) for child in el)
    return ET.ElementTree(root)


def stage(source, target):
    tree = validate(source)
    ET.register_namespace("", SVG)
    ET.register_namespace("xlink", XLINK)
    tree.write(target, encoding="utf-8")

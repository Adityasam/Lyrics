"""Font discovery: maps display names ('Arial Bold') to font files on this machine.
The browser loads the files through /fontfile/<index> and renders with them."""
import os
import threading

from PIL import ImageFont

BASE = os.path.dirname(os.path.abspath(__file__))
USER_FONT_DIR = os.path.join(BASE, "fonts")

_fonts = None
_lock = threading.Lock()


def _font_dirs():
    dirs = [USER_FONT_DIR, os.path.join(os.environ.get("WINDIR", r"C:\Windows"), "Fonts")]
    if os.environ.get("LOCALAPPDATA"):
        dirs.append(os.path.join(os.environ["LOCALAPPDATA"], "Microsoft", "Windows", "Fonts"))
    home = os.path.expanduser("~")
    dirs += ["/usr/share/fonts", "/usr/local/share/fonts", os.path.join(home, ".fonts"),
             os.path.join(home, ".local/share/fonts"), "/Library/Fonts", "/System/Library/Fonts",
             os.path.join(home, "Library/Fonts")]
    return dirs


def scan_fonts(force=False):
    """Return [(display name, path)] sorted by name. Uploaded fonts win on name clashes."""
    global _fonts
    with _lock:
        if _fonts is not None and not force:
            return _fonts
        found = {}
        for d in _font_dirs():
            if not os.path.isdir(d):
                continue
            for root, _, files in os.walk(d):
                for f in sorted(files):
                    if not f.lower().endswith((".ttf", ".otf", ".ttc")):
                        continue
                    p = os.path.join(root, f)
                    try:
                        fam, sty = ImageFont.truetype(p, 12).getname()
                    except Exception:
                        continue
                    name = fam if sty in (None, "", "Regular", "Normal", "Book", "Roman") else f"{fam} {sty}"
                    found.setdefault(name, p)
        _fonts = sorted(found.items(), key=lambda kv: kv[0].lower())
        return _fonts

"""Motif server. Rendering and MP4 export happen in the browser; the server only
stores uploads, lists fonts and serves font files."""
import os
import threading
import uuid

from flask import Flask, abort, jsonify, render_template, request, send_file, send_from_directory

import fonts

UPLOAD_DIR = os.path.join(fonts.BASE, "uploads")
for d in (UPLOAD_DIR, fonts.USER_FONT_DIR):
    os.makedirs(d, exist_ok=True)

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 1024 * 1024 * 1024
app.config["TEMPLATES_AUTO_RELOAD"] = True

EXT = {
    "audio": {".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac", ".opus"},
    "image": {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".gif", ".avif"},
    "font": {".ttf", ".otf", ".ttc"},
}
FONT_MIME = {".ttf": "font/ttf", ".otf": "font/otf", ".ttc": "font/collection"}


@app.template_global()
def asset(filename):
    """Static URL with mtime query so the browser never serves a stale file."""
    v = int(os.path.getmtime(os.path.join(app.static_folder, filename)))
    return f"/static/{filename}?v={v}"


@app.get("/")
def index():
    return render_template("index.html")


@app.get("/api/fonts")
def font_list():
    return jsonify([{"name": n, "url": f"/fontfile/{i}"} for i, (n, _) in enumerate(fonts.scan_fonts())])


@app.get("/fontfile/<int:idx>")
def font_file(idx):
    lst = fonts.scan_fonts()
    if not 0 <= idx < len(lst):
        abort(404)
    path = lst[idx][1]
    resp = send_file(path, mimetype=FONT_MIME.get(os.path.splitext(path)[1].lower(), "application/octet-stream"))
    resp.headers["Cache-Control"] = "public, max-age=86400"
    return resp


@app.post("/api/upload")
def upload():
    kind = request.form.get("kind", "")
    files = request.files.getlist("file")
    if kind not in EXT or not files:
        abort(400, "bad upload")
    out = []
    for f in files:
        ext = os.path.splitext(f.filename or "")[1].lower()
        if ext not in EXT[kind]:
            abort(400, f"unsupported {kind} type: {ext}")
        if kind == "font":
            f.save(os.path.join(fonts.USER_FONT_DIR, os.path.basename(f.filename).replace(" ", "_")))
            out.append({"name": f.filename})
            continue
        fid = uuid.uuid4().hex[:12] + ext
        f.save(os.path.join(UPLOAD_DIR, fid))
        out.append({"id": fid, "name": f.filename})
    if kind == "font":
        fonts.scan_fonts(force=True)
    return jsonify({"files": out})


@app.get("/media/<path:name>")
def media(name):
    return send_from_directory(UPLOAD_DIR, os.path.basename(name))


if __name__ == "__main__":
    threading.Thread(target=fonts.scan_fonts, daemon=True).start()
    # use_reloader: restart automatically when .py files change
    app.run(debug=False, threaded=True, port=5000, use_reloader=True)

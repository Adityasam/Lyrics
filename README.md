# Motif

Lyric video maker. Upload a song and background images, sync the lyrics, style everything, export MP4.

## Requirements

- Python 3.10+ (small local server: uploads + fonts)
- A recent **Chrome or Edge**. Preview and MP4 export run in the browser (Canvas + WebCodecs), so no FFmpeg is needed.

## Run

```
pip install -r requirements.txt
python app.py
```

Open http://localhost:5000. The server reloads itself when the code changes.

## Workflow

1. **Media**: upload audio, background image(s) (several = slideshow), optional custom fonts (.ttf/.otf).
2. **Lyrics**: paste text, click *Apply text*, or *Import LRC*.
3. **Sync**: *Tap sync* — press `Space` at the start of each line, `E` to end a line early, `Z` to undo, `Esc` to stop.
   Or use the ⇤ / ⇥ buttons on each row to stamp start / end at the current playback time (right-click clears).
4. **Style**: everything in the left panel. Double-click any slider to reset it.
5. **Export**: set resolution / FPS / quality / encoder, click *Export MP4*, then *Download MP4*. Encoding uses the GPU when available and is usually several times faster than real time.

## Inline styling

Inside a lyric line:

```
Normal words <font=Impact;size=1.5;color=#ff3366>styled words</> normal again
First row<br>second row
```

`size` ≤ 8 is a multiplier, larger values are pixels.

## Files

| Path | Purpose |
|---|---|
| `app.py` | Flask server: uploads, media, font list / font files |
| `fonts.py` | Finds installed + uploaded fonts |
| `static/renderer.js` | Canvas frame renderer (live preview and export) |
| `static/exporter.js` | In-browser MP4 export (WebCodecs H.264 + AAC) |
| `static/vendor/mp4-muxer.js` | MP4 container writer ([mp4-muxer](https://github.com/Vanilagy/mp4-muxer), MIT) |
| `static/app.js`, `templates/` | UI |
| `uploads/` | Uploaded audio and images |
| `fonts/` | Uploaded fonts |

Projects can be saved and loaded as JSON (top-right buttons). Saved projects refer to files in `uploads/`, so keep that folder.

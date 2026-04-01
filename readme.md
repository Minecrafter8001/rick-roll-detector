# Rick Roll Detector

A serverless web application that determines whether an uploaded or linked video
is Rick Astley's *"Never Gonna Give You Up"* — runs entirely as a static site on
**GitHub Pages** with no backend required.

---

## How It Works

### Detection signals

| Signal | Description |
|--------|-------------|
| **URL signature** | Instantly identifies known Rick Roll URLs (e.g. YouTube video ID `dQw4w9WgXcQ`, `rickroll`, `rick-astley`, etc.) |
| **Visual frame hashing** | Samples the video at 2-second intervals, computes a dHash (difference hash) per frame in-browser, and compares each hash against a reference dataset using Hamming distance |

### Processing pipeline

All processing happens client-side — no server, no uploads to a third party:

1. **Frontend** loads the video into a hidden `<video>` element (local file or URL)
2. An off-screen `<canvas>` (64 × 64 px) captures frames at every 2 seconds (up to 40)
3. Each frame is hashed with the dHash algorithm — 64-bit binary string
4. Hashes are compared in-browser against the `REFERENCE_HASHES` array
5. A confidence score is computed and the result is displayed

### dHash algorithm

1. Resize frame to **9 × 8** greyscale pixels
2. For each row, compare each pixel with its right neighbour: `1` if left > right, else `0`
3. Concatenate all 64 bits — hash string

Two hashes are considered a **match** if their Hamming distance ≤ 12 (out of 64).

---

## Project Structure

```
rick-roll-detector/
├── index.html               # Self-contained single-page app (all logic inline)
├── .nojekyll                # Prevents GitHub Pages from running Jekyll
├── scripts/
│   └── generate-hashes.js  # Node.js helper: compute dHash values from video frames
├── package.json
└── readme.md
```

---

## Deployment (GitHub Pages)

1. Push this repository to GitHub
2. Go to **Settings → Pages**
3. Set **Source** to `Deploy from a branch`, choose your branch and `/ (root)`
4. Click **Save** — your app will be live at `https://<user>.github.io/<repo>/`

No build step is required. `index.html` is served directly as a static file.

---

## Generating a Real Reference Dataset

The `REFERENCE_HASHES` array in `index.html` contains **placeholder values**
that demonstrate the correct format. For production accuracy, replace them with
hashes computed from the actual video:

```bash
# 1. Download the video (requires yt-dlp)
yt-dlp "https://www.youtube.com/watch?v=dQw4w9WgXcQ" -o rickroll.mp4

# 2. Extract one frame every 2 seconds
ffmpeg -i rickroll.mp4 -vf fps=0.5 frames/frame_%04d.png

# 3. Run the bundled hash-generation script (requires: npm install jimp)
npm install jimp
node scripts/generate-hashes.js frames/
```

The script prints a ready-to-paste `REFERENCE_HASHES` array. Copy it into the
`REFERENCE_HASHES` constant at the top of the `<script>` block in `index.html`.

---

## Error Handling

| Scenario | Behaviour |
|----------|-----------|
| No file selected / empty URL | Validated before analysis starts — friendly inline error |
| Non-http(s) URL | Rejected before assignment to `video.src` |
| Invalid / inaccessible URL | Browser `MediaError` translated to a readable message |
| Unsupported video format | `MEDIA_ERR_DECODE` or `MEDIA_ERR_SRC_NOT_SUPPORTED` surfaced clearly |
| CORS-blocked URL | Browser error caught and displayed; URL signature check still runs |
| Video with no duration | Detected after metadata loads — shown as unsupported format |
| Per-frame seek timeout | 6-second limit per seek; error bubbled to result display |

---

## Limitations (POC scope)

- **YouTube URLs** are detected via URL signature only (the YouTube video ID `dQw4w9WgXcQ`); direct streaming is not possible from the browser without a proxy.
- **CORS-restricted URLs** cannot be loaded for frame extraction; only URL signature matching is available for them.
- Frame-based detection accuracy depends on the `REFERENCE_HASHES` being populated with real hashes (see section above).

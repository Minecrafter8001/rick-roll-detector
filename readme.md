# 🎵 Rick Roll Detector

A serverless web application that determines whether an uploaded or linked video
is Rick Astley's *"Never Gonna Give You Up"*.

---

## How It Works

### Detection signals

| Signal | Description |
|--------|-------------|
| **URL signature** | Instantly identifies known Rick Roll URLs (e.g. YouTube video ID `dQw4w9WgXcQ`, `rickroll`, `rick-astley`, etc.) |
| **Visual frame hashing** | Samples the video at 2-second intervals, computes a [dHash](https://www.hackerfactor.com/blog/index.php?/archives/529-Kind-of-Like-That.html) (difference hash) per frame, and compares each hash against a reference dataset using Hamming distance |

### Processing pipeline

1. **Frontend** loads the video in a hidden `<video>` element (file or URL)
2. An off-screen `<canvas>` (64 × 64 px) captures frames at every 2 seconds (up to 40 frames)
3. Each frame is hashed with the dHash algorithm → 64-bit binary string
4. The array of hashes is `POST`ed to `/api/analyze`
5. The serverless function compares hashes against the reference dataset and returns a classification

### dHash algorithm

1. Resize frame to **9 × 8** greyscale pixels
2. For each row, compare each pixel with its right neighbour → `1` if left > right, else `0`
3. Concatenate all 64 bits → hash string

Two hashes are considered a **match** if their Hamming distance ≤ 12 (out of 64).

---

## Project Structure

```
rick-roll-detector/
├── index.html               # Single-page frontend
├── api/
│   ├── analyze.js           # POST /api/analyze  — hash comparison & scoring
│   ├── fetch-video.js       # GET  /api/fetch-video — URL validation proxy
│   └── reference-hashes.js # Reference dataset + URL signatures
├── package.json
├── vercel.json
└── readme.md
```

---

## API Reference

### `POST /api/analyze`

Compares frame hashes against the reference dataset.

**Request body**

```json
{
  "hashes":    ["0110...", "1010..."],
  "urlSource": "https://...",
  "metadata":  { "duration": 213, "frameCount": 30, "sampleInterval": 2 }
}
```

**Response**

```json
{
  "isRickRoll":     true,
  "confidence":     0.97,
  "explanation":    "The video URL contains a known Rick Roll signature…",
  "framesAnalyzed": 30,
  "matchRatio":     0.73,
  "urlMatch":       true
}
```

### `GET /api/fetch-video?url=<encoded>`

Validates a remote video URL (HEAD request) and checks for Rick Roll signatures.

**Response**

```json
{
  "ok":           true,
  "contentType":  "video/mp4",
  "contentLength": 52428800,
  "urlMatch":     false
}
```

---

## Deployment (Vercel)

```bash
npm i -g vercel
vercel login
vercel --prod
```

The `vercel.json` file configures serverless functions in `api/` with a 30-second
execution limit. No build step is required — `index.html` is served as a static file.

---

## Generating a Real Reference Dataset

The hashes in `api/reference-hashes.js` are **placeholders** that demonstrate the
correct format and wire up the full detection pipeline. For production accuracy, replace
them with hashes computed from the actual video:

```bash
# 1. Download the video (requires yt-dlp)
yt-dlp "https://www.youtube.com/watch?v=dQw4w9WgXcQ" -o rickroll.mp4

# 2. Extract one frame every 2 seconds
ffmpeg -i rickroll.mp4 -vf fps=0.5 frames/frame_%04d.png

# 3. Run the bundled hash-generation script
node scripts/generate-hashes.js frames/
```

The script outputs a ready-to-paste `REFERENCE_HASHES` array. Copy it into
`api/reference-hashes.js` and redeploy.

---

## Error Handling

| Scenario | Behaviour |
|----------|-----------|
| Invalid / inaccessible URL | `fetch-video` API returns `ok: false` with a human-readable `error` message |
| Unsupported video format | `loadedmetadata` fails; browser error code is translated to a friendly message |
| CORS-blocked URL | Caught and surfaced as an error; URL signature check still runs |
| Processing timeout | 30-second API limit; frame extraction has per-seek 6-second timeout |
| Empty frame list | API returns HTTP 400 with `"No frames were extracted from the video"` |
| No video selected | Frontend validates before making any request |

---

## Limitations (POC scope)

- YouTube / streaming URLs require a direct video file URL; the app does **not** invoke yt-dlp at runtime. YouTube Rick Rolls are detected via URL signature only.
- Frame-based detection accuracy depends on the reference dataset being populated with real hashes (see section above).
- Files larger than the browser's memory budget may fail to load.

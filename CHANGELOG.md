# Changelog

All notable changes to this project are documented here. Format based on
[Keep a Changelog](https://keepachangelog.com/); this project uses date-based
releases while pre-1.0.

## [0.4.0] — 2026-06-26 — Phase 4 (more tools, gallery home, themes, docs)

### Changed
- **Home: favorites, recents & keyboard.** Star any tool to pin it to a
  Favorites row (saved in localStorage); a Recently used row surfaces the last
  tools you opened (tracked in the shared tool layout, deduped against
  favorites). Press `/` anywhere to focus search (hint shown in the box).
- **Redesigned home (gallery style).** Each tool is now a card with a
  category-coloured gradient preview tile + glyph, a category badge, and hover
  lift. Added a sticky search + category filter bar with per-category counts
  (All / PDF / Image / Audio·Video / Data), a live result count, and an empty
  state. Browsing everything stays grouped by category; filtering or searching
  switches to a flat grid.

### Added
- **Barcode Generator** — 1D barcodes (CODE128/CODE39/EAN13/UPC/ITF14),
  download PNG or SVG (`jsbarcode`).
- **Favicon Generator** — one image → PNG sizes 16–512, a multi-size
  `favicon.ico`, and an HTML snippet, all zipped.
- **Audio Waveform** — decode audio (Web Audio) and render its waveform as a
  downloadable PNG, with colour choice.
- **Spreadsheet Viewer** — open `.xlsx/.xls/.csv/.ods`, browse sheets in a
  table, export any sheet to CSV or JSON (`xlsx`/SheetJS).
- **HTML → Markdown** — convert HTML into clean Markdown (`turndown`).
- **Image → ASCII Art** — render an image as text-character art, adjustable
  width + invert, copy/download `.txt`.
- **PDF → Word** — extract a text PDF's content and rebuild it as an editable
  `.docx` (text reflow; layouts/images not preserved; scanned PDFs need OCR).
- **PDF → Text** — pull selectable text out of a PDF to `.txt`, with copy.
- **Word Viewer** — open a `.docx`, read it (preview) or export it as HTML
  (`mammoth`).
- Shared `lib/pdfText.ts` — pdf.js text extraction grouped into pages/lines.
- **WiFi QR Code** — generate a QR that joins a WiFi network when scanned
  (WPA/WEP/open, hidden networks), with spec-correct escaping.
- **Color Palette** — extract the dominant colors from an image (RGB bucketing),
  click a swatch to copy its hex.
- **Batch Convert Images** — convert many images at once to one format;
  multiple files download as a ZIP.
- **Compress PDF** (the last roadmap placeholder is now live) — re-renders each
  page as a JPEG at a chosen quality/scale and rebuilds the PDF; best for
  scanned/image-heavy files. Shows the before→after size and % saved.
- **QR Code Reader** — decode a QR from any image, fully offline (`jsqr`).
- **Markdown → HTML** — live preview + HTML view, copy and download `.html`
  (`marked`).
- **15 more tools (4 packs).**
  - PDF: Watermark PDF (diagonal text), Add Page Numbers, Organize PDF
    (delete/reorder pages via thumbnail grid).
  - Image: Crop (drag-to-select box), Watermark Image (center/tile/corner),
    EXIF Viewer & Cleaner (pure-JS EXIF parser incl. GPS, strip metadata by
    re-encode).
  - Audio/Video: Convert Audio (mp3/wav/m4a/ogg/flac), Trim Audio, Compress
    Video (H.264 + scale), Extract Frames (PNGs → ZIP).
  - Data: JWT Decoder, Regex Tester (live highlight), URL & HTML Encode,
    Number Base Converter, Lorem Ipsum Generator.
  - Worker additions: image `crop`/`watermark`, pdf `watermark`/
    `addPageNumbers`/`reorderPages`; the trim timeline now also handles audio.
- **8 new tools.** PDF: Rotate PDF (90/180/270°, all pages). Image: Rotate /
  Flip Image (90° steps + mirror, live preview, transparency-preserving). Data:
  Password Generator (crypto RNG, bias-free), CSV ↔ JSON (quoted-field aware,
  both directions), Text Diff (line-based LCS), Color Converter (HEX/RGB/HSL +
  picker), Word & Character Counter (live, with reading time), Timestamp
  Converter (Unix epoch ↔ human dates).
- **File previews** before processing: every tool now shows what it's about to
  work on. Images render inline with pixel dimensions, video/audio get a player
  with duration, PDFs show a rendered first-page thumbnail with page count
  (`FilePreview`, wired into the shared `DropZone`).
- **Visual trim** for Trim Video: a dual-handle timeline over the video with a
  live clip-length readout and "Start/End at playhead" buttons, so you see
  exactly how much will be cut (`VideoTrimmer`).
- **Visual page picker** for Split PDF: a thumbnail grid where you click pages
  to select them; the range box stays in sync (`PdfPageGrid`).
- Hero banner (`assets/hero.png`) built from real screenshots of the app UI,
  embedded at the top of the README.

## [0.3.0] — 2026-06-26 — Phase 3 (advanced + offline ML)

### Added
- **Data/utility tools** (pure-JS, zero network): Hash & Verify (Web Crypto
  SHA-1/256/384/512 for text or file, with expected-hash integrity check),
  Base64 encode/decode (unicode-safe), JSON formatter/validator/minifier,
  text case converter, UUID v4 generator.
- **OCR** — Image to Text via `tesseract.js` (English), engine + language model
  self-hosted under `/tesseract`, fully offline.
- **Remove Background** — `@imgly/background-removal` (ISNet quint8, ONNX),
  model self-hosted under `/imgly`, no CDN at runtime.
- **Enlarge Image** — stepwise high-quality canvas resampling (no model).
- `npm run fetch-models` script + git-ignored model assets.

### Changed
- Service worker now precaches only the ~3 MB app shell; large engine/model
  assets are runtime-cached (CacheFirst) on first use to keep installs small.

## [0.2.0] — 2026-06-26 — Phase 2 (wasm engines)

### Added
- **Audio/Video** via `ffmpeg.wasm` (single-thread, core bundled locally):
  Extract Audio (mp3/wav/m4a/ogg), Convert Video (mp4/webm), Trim (lossless
  stream copy), Video → GIF.
- **PDF ↔ Image**: PDF → Images (PNG, ZIP for multipage) via `pdf.js`;
  Images → PDF via `pdf-lib` worker.

### Fixed
- `pdf.js` pinned to v4 with `?worker` import + `workerPort` (v6 render hung;
  dev `?url` worker was served as `text/html`).

## [0.1.0] — 2026-06-26 — Phase 1 (scaffold + first tools)

### Added
- Vite + React + TypeScript + Tailwind PWA scaffold; offline service worker
  (`vite-plugin-pwa`); Web Worker + Comlink infrastructure.
- Tools: Merge PDF, Split/Extract PDF, Convert Image, Resize/Compress Image,
  QR Code Generator.
- Home tool grid with category sections, search, and coming-soon cards.

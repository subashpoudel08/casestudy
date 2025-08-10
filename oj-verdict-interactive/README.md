OJ Verdict Interactive
======================

A small, no-build web project to explore the documentary data for "The O.J. Verdict: Shock Of The Century" via:
- Timeline: searchable, filterable, linkable anchors
- Themes: auto-grouped by simple keyword analysis
- Key Figures: extracted mentions with quick jumps into the timeline

Run
---
- Open `index.html` directly in your browser. No server or build step is required.
- Tailwind CSS is loaded via CDN.

Structure
---------
- `index.html` — landing and quick stats
- `timeline.html` — full searchable timeline
- `themes.html` — themes & analysis
- `figures.html` — key people involved
- `assets/video_data.js` — your provided data as a JS object
- `assets/app.js` — client-side rendering for all pages

Notes
-----
- Anchors in the timeline follow the format `#t-mm-ss-topic-slug`. Use the "Copy link" button on any entry.
- All content is static and privacy-friendly; nothing is sent to any server.



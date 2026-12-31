# Parallax — cumulative handoff

Spec: PX-SRS-001 rev 1.0 · App 0.1.1 (technical preview, tag v0.1.1 pushed; downloads live) · Engine/content 1.0.0 · Schema 1
Status: **Internal RC / technical preview candidate.** B09 (educator validation, owner naming/licence sign-off, real classroom pilot) **NOT RUN** — not simulated. Do not claim v1.0.

## What actually works (verified in preview browser)
- Home, teacher setup (presets incl. First look/Compare fairly/Time and trends/Mixed evidence lab + custom families/level/count/seed), Generate → preview with family distribution, answer-key toggle, board mode.
- Student practice: paired SVG charts + data table + text alternative, 3 checks/case (numeric exact/rounded, choice, repair), invalid-input-not-wrong, hints/worked explanations counted as assistance, skip/back/next, summary by family (independent / resolved-after-help / unresolved / revealed / unattempted).
- Recipe export/import with SHA-256 digest verification and regeneration check (tamper → rejected, snapshot preserved).
- Print worksheet (no answers) and separate key via browser print.
- Standalone student HTML export builds a single self-contained file embedding the same engine + pack (CSP meta, no external requests by design). **Limitation honestly recorded:** the in-browser assembly path should be re-verified with a downloaded file opened via `file://` in a second browser before public release (see below).

## Tests actually run
- `node tests/core.test.mjs` — deterministic generation for all levels, xorshift/FNV/SHA-256/rational/rounding/parser/canonical golden vectors, independent oracle assertions per family. (Run locally in CI.)
- Browser preview smoke: home → teacher generate (BZ/LZ) → preview → student BZ case with paired charts. No console errors on final preview check.

## Not yet verified (do not overclaim)
- `file://` standalone download opened offline in a fresh browser/profile; Safari/WebKit; NVDA/VoiceOver walkthrough; printed PDF page inspection at A4/Letter; Electron installer builds (CI-only, configuration committed); educator pilot and teacher prep-time measurement (§1.4/A34).

## Decisions logged
D-ext1: GitHub Pages served from `public/` (relative paths) — works under `/Parallax/`.
D-ext2: Electron wrapper (contextIsolation+sandbox, no Node in renderer) reusing the same static app; electron-builder config in `package.json`; installers unsigned.
D-ext3: PC rendered as one chart + claim-card checks (per spec §7.7), not a fake second chart.

## Artifacts
Source in repo root. `public/` = web app. `.github/workflows/{ci,pages,release}.yml`. `electron/main.cjs`. Version consistent: package.json 0.1.1 ↔ release tag check in workflow. README badges and in-app home download links point at the live `releases/latest/download/` assets.

## Resume
Read spec + this file, run `npm test`, then continue first open gate: verify standalone file:// download, then B09 human review.

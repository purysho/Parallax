# Parallax

**Same data. Different view. Better questions.**

![Parallax hero](marketing/social-preview.svg)

Parallax is a free, offline-capable data-literacy investigation laboratory. Students compare representations of the *same fictional data*, test claims, repair representations when appropriate, and learn to distinguish what a chart shows from what it actually supports.

- A labelled nonzero **line** axis can be legitimate for inspecting change — Parallax teaches that, not “all graphs without zero lie”.
- A cropped **bar** axis distorts size comparisons — repair it to zero.
- Nothing here accuses a chart of deception. A suspicious chart is not proof of false data or motive.

## Try it

- **Live web app:** https://purysho.github.io/Parallax/ *(deploy via Actions → Deploy GitHub Pages → Run workflow; see `GITHUB_SETUP.md` given)*.
- No account, no internet needed after you have the files. Teachers can also download a standalone student HTML activity from the teacher generator.

## Download (desktop, pending first release)

Installers are produced by the **Build Desktop App** workflow and attached to GitHub Releases. Until the first release is published these links intentionally do not resolve — use the web app or clone the source.

[![Windows](https://img.shields.io/badge/Download_for_Windows-Pending-lightgrey?style=for-the-badge&logo=windows)](https://github.com/purysho/Parallax/releases/latest/download/Parallax-Windows-Setup.exe)
[![macOS](https://img.shields.io/badge/Download_for_macOS-Pending-lightgrey?style=for-the-badge&logo=apple)](https://github.com/purysho/Parallax/releases/latest/download/Parallax-macOS.dmg)
[![Linux](https://img.shields.io/badge/Download_for_Linux-Pending-lightgrey?style=for-the-badge&logo=linux)](https://github.com/purysho/Parallax/releases/latest/download/Parallax-Linux.AppImage)

> Installers are **unsigned** (no paid code-signing/notarisation in this free project). Your OS may warn on first open; verify downloads with the `SHA256SUMS.txt` attached to the release. Do not disable OS security protections globally.

## What it does

Six investigation families, three levels (Explore / Apply / Investigate), 5/10/15 cases per set, three checks per case:

| Family | Question it teaches |
|---|---|
| Bar baseline (BZ) | Why bars must start at zero for size comparison |
| Line zoom (LZ) | When a labelled zoom is legitimate, and when steepness comparison needs a shared scale |
| Time interval (TI) | Elapsed-time spacing and average change per year |
| Time window (TW) | Short window vs full-period claims — supported / contradicted / not determined |
| Counts vs rates (DR) | Denominators: counts for total demand, per-100 rates for proportions |
| Percent vs percentage points (PC) | `+10 pp` is not `+10%` |

Teacher flow: preset or custom mix → seed (reproducible) → Generate → preview (optional answer key) → **Download student HTML**, **Print worksheet**, **Print answer key**, **Save/open recipe**, or **Board mode**. Student flow needs no install: open the HTML file, inspect charts and the data table, answer, get evidence-based feedback, hints/worked explanations, and a summary by family.

Deterministic engine: exact rational arithmetic (BigInt), seeded xorshift/FNV substreams, canonical JSON + SHA-256 pack digests. Same config + seed = identical pack. No AI marking, no tracking, no pupil accounts or names.

## Run / build

```bash
npm ci            # or: npm install (installs Electron dev deps for desktop builds)
npm test          # unit + property-style oracle tests (golden fixtures G01–G12…)
npm run start     # serve public/ locally (development only; production is static files)
```

Static deployment (GitHub Pages): the `public/` folder is the site. No server routes; all asset paths are relative so it works under `/Parallax/`.

Desktop (Electron, produced in CI): `npx electron-builder` with the config in `package.json` → Windows NSIS `Parallax-Windows-Setup.exe`, macOS `Parallax-macOS.dmg` (universal where feasible), Linux `Parallax-Linux.AppImage`. Renderer has context isolation, sandboxing, disabled Node integration, and restricted navigation.

## Privacy & offline

All practice/bundle use happens in the browser locally. The hosted app makes no API calls and has no analytics. Optional local progress is stored only under `purysho.parallax.v1.*` in your own browser and can be cleared by restarting/resetting; school policies still apply on managed devices. This is practice software, not a secure assessment — answers are intentionally derivable from the file.

Accessibility: keyboard-operable controls, data tables and text alternatives for every chart, focus-visible outlines, AA-target contrast tokens. Print: separate worksheet (no answers in the student view) and key, via your browser's Print → Save as PDF (A4/Letter).

## Status

**v0.1.0 technical preview.** Educator validation (B09) is an external gate and has **not** been claimed or performed. Known limits: six families only (no CSV import, dual-axis editor, or real datasets in P0); installers unsigned; cross-browser testing is CI-assisted, not a certification.

## Licence & attribution

MIT (see `LICENSE`). By Oliver Mclennan / Purysho. Original fictional content; no third-party datasets or media examples.

See `HANDOFF.md` for the cumulative build record and `GITHUB_SETUP.md` for the one-time GitHub settings.

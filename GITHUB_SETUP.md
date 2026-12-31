# Parallax — GitHub setup (one-time)

After pushing this repository to `purysho/Parallax`:

1. **Pages:** Settings → Pages → Build and deployment → Source: **GitHub Actions**.
2. **Web demo:** Actions → **Deploy GitHub Pages** → Run workflow. When it finishes, the site is at https://purysho.github.io/Parallax/ (check the workflow's `github-pages` environment URL).
3. **Desktop installers (artifacts only, no release):** Actions → **Build Desktop App** → Run workflow, leave *Publish GitHub Release* unchecked. Download the three artifacts from the run page.
4. **Desktop release:** either push a tag matching `package.json` version (`git tag v0.1.1 && git push origin v0.1.1` — done; downloads are live), or run **Build Desktop App** with *Publish GitHub Release* checked and `release_tag` set (e.g. `v0.1.1`). The workflow verifies the tag against `package.json`, builds all three platforms, generates `SHA256SUMS.txt`, and attaches `Parallax-Windows-Setup.exe`, `Parallax-macOS.dmg`, and `Parallax-Linux.AppImage` to the release — the README badges and in-app download links point at `releases/latest/download/` so they always fetch the newest release.
5. **CI:** push/PR runs **Continuous Integration** automatically.

No secrets are required. Installers are unsigned; see README.

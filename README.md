# Mental Math (GitHub Pages)

## Quickstart
```bash
npm install
npm run dev
```

## Deploy to GitHub Pages
1. Commit & push to `main`.
2. Ensure `vite.config.js` has `base: '/<repo-name>/'` (here `/mental-math/`).
3. In GitHub → Settings → Pages → set **Build & deployment** to **GitHub Actions**.
4. Push; the provided workflow builds & publishes to Pages.

URL: `https://<your-username>.github.io/mental-math/`

## Notes
- Web Speech API works best over HTTPS (Pages is HTTPS-by-default).
- On iOS, press the 🔊 button once to allow audio before auto-speak kicks in.

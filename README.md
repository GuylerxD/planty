# Planty 🪴

A personal, Hebrew, mobile-first PWA for looking after my houseplants: watering, placement, diagnosis and pest treatment.
Everything is stored in the browser on the device. There is no server.

## Run locally

```
npm install
npm run dev
```

Open http://localhost:5173. The service worker only runs in a production build: `npm run build`, then `npm run preview`.

`npm test` runs the logic tests.

## Deploy to GitHub Pages

1. Create an empty repository on GitHub (any name).
2. In the repository: Settings → Pages → Source: **GitHub Actions**.
3. Push:
   ```
   git remote add origin https://github.com/<user>/<repo>.git
   git push -u origin main
   ```

`.github/workflows/deploy.yml` tests, builds and publishes every push to `main`, at `https://<user>.github.io/<repo>/`.
On a free GitHub plan the repository has to be public. Only the code and the starting plant list are in it, never your watering data.

## Install on a phone

- **iPhone:** open the site in Safari → Share → Add to Home Screen.
- **Android:** open it in Chrome → menu → Install app.

On iPhone, the installed app and the Safari tab keep separate data, so install first and then start using it.

## Backup

Settings (gear) → Export saves a JSON file. Import replaces everything after a confirmation, and can be undone.
Clearing the browser's site data deletes the app's data, so export from time to time.

## Structure

- `src/logic`: pure rules (dates, watering, vacation, placement, diagnosis, treatment, state)
- `src/data`: starting plants, plant catalog, labels
- `src/store.jsx`: localStorage, multi-tab sync, export and import
- `src/views`, `src/components`: the UI
- `notes/design.md`: rules and decisions

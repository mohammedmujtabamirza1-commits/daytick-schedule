# DayTick — Daily & Weekly Schedule Tracker (Offline PWA)

A clean, mobile-first Daily & Weekly Schedule Tracker built with **React, Vite, and Tailwind CSS**. Runs 100% locally in your browser using `localStorage` and a Service Worker — no backend, no database, no login, and no Google Play Store required.

> **IMPORTANT — Do NOT log real schedules on a temporary cloud preview URL!**
> Browser `localStorage` is strictly tied to the exact website URL (origin). If you enter your real routines on a temporary workspace preview link, that data will not carry over once the preview expires or changes URL. Deploy to your own permanent HTTPS URL first (below), and use **Settings → Export JSON** anytime for backups.

---

## Features

- **Today View**: Today's weekday & date, progress bar (`3 / 5 done`), compact 7-day weekly strip, thumb-friendly 44px+ tick buttons, multi-time/day counter pills (`1/3`) with undo minus control, automatic **Day Complete** badge & banner, Rest / Free Day mode, and quick **+ Add for Today Only** tasks.
- **Schedule Builder**: Add/edit repeating tasks with quick chips (`Every day`, `Mon–Fri`, `1x/week`, `2x/week`, `3x/week`), individual `Mon–Sun` toggles, times-per-day (`1x`, `2x`, `3x`, or custom), and a **Weekly Overview** to inspect, reorder, edit, toggle days, or delete tasks.
- **Calendar & Immutable History**: Monthly grid showing completed days (green tick), partial days (amber shading), rest days (neutral dot), and missed days (blank). Tap any past date to inspect its locked daily snapshot — editing your weekly schedule later never overwrites past history.
- **Automatic Daily Rollover, Theme & Backup**: Automatically rolls over at device local midnight (and handles reopening after skipping days), supports Light / Dark mode, and exports/imports full JSON backups.

---

## 1. Deploy Free to a Permanent HTTPS URL

This project uses relative-safe asset paths (`base: './'` in `vite.config.ts`, relative `manifest.json`, local icons, and scope-relative `sw.js`), so the same build deploys cleanly on both root domains and repository subpaths.

### Push to GitHub

1. Create a new repository on GitHub (e.g., `daytick-schedule`).
2. Push this project folder to your GitHub repository's `main` branch.

### Option A: Deploy Free on Vercel (Root Domain — Fastest)

1. Go to [vercel.com](https://vercel.com), sign in with GitHub, and tap **Add New → Project**.
2. Import your GitHub repository.
3. Keep the defaults:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Tap **Deploy**. Within ~30 seconds you'll get a permanent HTTPS URL like `https://daytick-schedule.vercel.app`.

### Option B: Deploy Free on GitHub Pages (Repository Subpath)

1. In your GitHub repository, open **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Create `.github/workflows/deploy.yml` with the standard Vite static build (`npm ci && npm run build` and upload `./dist` via `actions/upload-pages-artifact` + `actions/deploy-pages`).
4. Push to `main`. Your permanent HTTPS URL will be `https://<your-username>.github.io/<repo-name>/`.

---

## 2. Install Directly on Your Android Phone (No Play Store)

1. Open your **permanent HTTPS URL** (Vercel or GitHub Pages) in **Android Chrome**.
2. Tap the Chrome menu (**⋮**) in the top-right corner.
3. Tap **Install app** (or **Add to Home screen → Install**).
4. DayTick installs onto your home screen with its icon, opens fullscreen without browser bars, and works offline after the first load.

---

## 3. Optional: Package as a Standalone Android `.apk` Later

If you ever want a standalone `.apk` file without using the Play Store:

- **Via PWABuilder (easiest, no Android Studio needed)**: Paste your permanent HTTPS URL into [pwabuilder.com](https://www.pwabuilder.com/) and download a signed Android package (Trusted Web Activity).
- **Via Capacitor (fully bundled offline APK)**: Wrap the built `dist/` folder with `@capacitor/core` + `@capacitor/android` and build the APK in Android Studio or via a GitHub Actions workflow (`./gradlew assembleRelease`).

---

## Local Development

```bash
npm install
npm run dev      # Local dev server
npm run build    # Type-check and build production bundle to dist/
npm run preview  # Preview the production PWA build locally
```

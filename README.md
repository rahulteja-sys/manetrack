# ManeTrack

**Every week matters.** ManeTrack is an independent product concept designed around the Man Matters customer journey for a Mosaic Wellness product innovation assignment.

Hair-treatment customers may spend months following a routine while trying to remember how symptoms changed and decide when to contact their clinician. ManeTrack gives them a weekly record of their own observations and a summary they can bring to a review.

## What it does

- Start a personal journey with your routine start date and an optional clinician-provided review date, or explore the app instantly with fictional demo data.
- Log hair shedding, scalp discomfort, perceived changes, days followed, and concerns in a three-step check-in.
- Explore weekly charts for shedding, scalp discomfort, and routine consistency. The charts use the latest check-in from each treatment week. History retains every entry and lists the most recent first.
- See a recommendation to contact a qualified healthcare professional if you report worsening symptoms, new concerns, or a request for support.
- Copy or download a text summary with your treatment duration, check-ins, concerns, and questions for your clinician.
- Delete all ManeTrack data from Settings.

The charts describe self-reported observations. Routine consistency records days followed. ManeTrack does not diagnose, prescribe, recommend dosage changes, or make appointments. The support link opens the official Man Matters website.

## Privacy

Personal and demo entries are stored separately in this browser’s localStorage. The app has no server, login, analytics, or external API calls. Leave names, contact information, and other identifying details out of optional notes. Someone with access to the same browser profile can read saved entries. Clearing site data removes browser records. Copies and downloads are managed separately by the device.

## Develop locally

Use Node.js 22.13 or later.

```sh
npm ci
npm run dev
```

## Check and build

```sh
npm run typecheck
npm run lint
npm run build
```

To run the browser tests against the production build, install Chromium once and run the suite.

```sh
npx playwright install chromium
npm run test:e2e
```

Set `MANETRACK_CHROMIUM` to an installed Chromium executable if using a system browser.

## Deploy on Vercel

Import this repository into Vercel and use the Vite framework preset. The checked-in configuration runs `npm run build` and publishes `dist`. No environment variables are required. ManeTrack uses hash-based routes so direct opens and refreshes work on static hosting. To deploy elsewhere, serve the contents of `dist` from the root of a static site over HTTPS.

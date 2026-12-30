# Luhambo

Luhambo (“The Journey”) is an offline-first, Eswatini-first health-support app prototype for adults managing long-term treatment. It supports the person, not just the treatment schedule.

## Run locally

Open `index.html` in a browser, or serve this directory over HTTP to enable install and offline caching:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`. No package installation or build step is required.

## What works in this prototype

- Home overview with today’s medication schedule and optional wellness check-in.
- Add medicines and record dose actions; medication changes are appended to a treatment history.
- Private-by-default mood reflections and journal entries.
- Symptom logging and a simple, user-recorded health summary.
- Wellness reading cards and an Eswatini-first emergency page.
- Data is saved in this browser on this device. The app does not send health entries to a server.
- Installable shell and service-worker caching when served over HTTP(S).

## Important limitations

This is a web prototype, not a clinical product or a native Android application. Browser local storage is **not encrypted** and is not protected by an app PIN. Do not enter real or highly sensitive health information on a shared device. No account, encrypted backup, verified medicine database, reminder notification engine, community forum, PDF export, or clinical review is included.

Emergency numbers displayed in the prototype are supplied for review and must be independently verified before production use. They open the device dialler; the app does not place calls. Health summaries are user-recorded and are not diagnoses or clinician-verified records. Seek qualified care for medical advice and urgent local help if someone is in immediate danger.

The interface is currently English-only. siSwati content should be added only after professional translation and review.

# Disaster Mesh Communications

Offline-first community coordination PWA for outages, disasters, and local emergencies.

The MVP is designed for small groups that currently coordinate with paper, chat apps, and spreadsheets. It runs locally in the browser, stores data in IndexedDB, and supports JSON export/import plus a print handoff view.

## MVP Features

- Incident dashboard with local status, operating period, and safety notes.
- People and household registry with privacy-minded fields.
- Supply requests/offers with urgency and status.
- Task board with owners, priorities, and stale-data indicators.
- Radio/channel plan for local communications.
- Map notes for routes, hazards, water points, shelters, and supply points.
- JSON export/import for device handoff.
- Print mode for paper handoff.
- Service worker for offline use.

## Safety Boundaries

- This tool does not contact emergency services.
- It does not guarantee rescue, delivery, medical care, or data accuracy.
- Sensitive household details should be kept minimal.
- Stale information is marked so coordinators can re-check it.

## Run Locally

```bash
cd /home/starking/disaster-mesh-communications
npm run start
```

Then open:

```text
http://127.0.0.1:4174
```

## Validate

```bash
npm run check
```

## Data Model

The app stores one local incident workspace with these collections:

- `people`
- `supplies`
- `tasks`
- `radio`
- `notes`

Exports are plain JSON so they can be saved, copied to USB, shared by local network, or imported on another device.


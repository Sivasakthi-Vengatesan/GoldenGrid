# GoldenGrid — Intelligent Golden Hour Coordination Platform

**Every Second Matters.**  
*The shortest route is not always the fastest route to survival.*

GoldenGrid is a light-themed, offline-resilient Golden Hour coordination prototype connecting crash detection, verification, first responders, ambulances, trauma-ready hospitals, and traffic coordination through one shared real-time incident timeline.

> **Safety Boundary:** GoldenGrid supports authorised emergency responders. It does not replace 112, dispatchers, clinicians, or existing emergency response services. All sensor waveforms, GPS feeds, hospital readiness statuses, and patient episode records in this prototype are **synthetic**.

---

## Architecture & Routes

- **Public Editorial Landing Page:** `/`
  - Asymmetrical split-screen hero with animated route preview
  - Mission & Fragmented vs. Coordinated comparison
  - Interactive 8-stage Golden Hour timeline (`Detect` -> `Learn`)
  - Interactive demonstrations of all **10 Core Capabilities**:
    1. **CrashSense** (multi-signal simulated impact vs. pothole false-alert waveform)
    2. **Silent Triage** (one-action-per-screen no-login reporting)
    3. **Right Hospital Engine** (live deterministic ranking via `/api/hospitals/simulate-rank`)
    4. **Golden Hour Digital Twin** (7-stakeholder interactive network)
    5. **Rural Rescue Mesh** (Online / Weak 2G / Offline store-and-forward SMS-style packets)
    6. **Hospital Readiness Heartbeat** (TTL countdown + `UNKNOWN` state on expiry)
    7. **Moving Green Corridor** (ahead-only 5-junction priority simulation)
    8. **Incident Merge** (source-preserving multi-report clustering)
    9. **Emergency Medical Passport** (role-scoped, consent-expiring, audited access)
    10. **Digital Trauma Handover** (pre-arrival checklist & ED acknowledgement)
  - Stakeholder Ecosystem, 7-Layer System Architecture tracer, Impact & Feasibility funnel, Safety & Governance.

- **Operational Platform (WebSocket Real-Time State):**
  - `/platform`, `/simulation`, `/command-centre` — 3-panel dispatcher console + simulation triggers + human override with mandatory reason
  - `/responder` — First responder field view
  - `/ambulance` — Driver-safe ambulance status & digital trauma handover builder
  - `/hospital` — ED incoming case, prep checklist, readiness heartbeat expiry/confirmation & audited medical passport
  - `/traffic-control` — Scoped 5-junction moving green corridor controls

---

## Setup & Running Locally

### Prerequisites
- Python 3.10+ (`fastapi`, `uvicorn`, `websockets`, `pydantic`, `pytest`, `httpx`)
- Node.js 20+ (only needed if rebuilding frontend assets)

### 1. Rebuild Frontend (optional — pre-built in `frontend/dist/`)
```bash
cd frontend
npm install
npm run build
```

### 2. Run Backend + Serve Full App
```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000
```
Open `http://127.0.0.1:8000` for the public landing page, or `http://127.0.0.1:8000/platform` for the operational console.

### 3. Run with Docker (Recommended for Live Deployments)
```bash
docker compose up --build
```
Or build and run directly:
```bash
docker build -t goldengrid .
docker run -p 8000:8000 -e PORT=8000 goldengrid
```

### 4. Run Automated Tests
```bash
python3 -m pytest -v
```

---

## Asset Attribution & Known Limitations
- **Imagery:** All 6 documentary-style emergency photographs in `static/images/*.webp` were generated locally for the GoldenGrid prototype (`hero-ambulance`, `mission-paramedics`, `rural-highway`, `hospital-trauma-bay`, `handover-team`, `dispatch-centre`).
- **Fonts:** Self-hosted WOFF2 via `@fontsource/manrope`, `@fontsource/inter`, and `@fontsource/ibm-plex-mono`.
- **Simulated Scope:** SMS fallback packets (`GG1|...`), AIS-140 vehicle feeds, traffic junction signals, and hospital readiness feeds are deterministic simulations; no live 112, clinical EHR, or municipal traffic hardware integrations are connected.

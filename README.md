# Navi360 — VIIT Floor-4 Offline-Ready 3D Twin & 360° Smart Navigator

**AGENTIX 2K26 · 1st Place Pilot** · Vignan's Institute of Information Technology (Autonomous), Duvvada

Navi360 is a zero-CDN, **offline-first**, phone-ready indoor campus navigation platform combining a **Three.js 3D Digital Twin**, **Pannellum 360° Street View walkthroughs**, **interactive 2D routing**, **printable QR check-ins**, **live corridor closure rerouting**, **safety/evacuation exits**, and **strict public-API redaction** — all in a **`9.85 MB`** single-floor runtime.

---

## Key Metrics (Verified Pilot Build)

| Metric | Value |
| --- | --- |
| **One-floor live runtime** | **`9.85 MB`** (`6.83 MB` active panoramas + `2.71 MB` app/vendor/JS/CSS + `0.31 MB` textures) |
| **Scaling per additional floor** | **~`7.0 MB`** (core engine shared once across campus; ~`31 MB` for a full 4-floor block) |
| **Mapped Floor-4 graph** | **`74` nodes · `74` undirected edges** (`148` directed) |
| **Active 360° viewpoints** | **`36` scenes** (all `2048×1024` baseline `RGB` `4:2:0` sRGB JPEG, zero EXIF/GPS/XMP) |
| **External CDN dependencies** | **`0`** (100% local Three.js, Pannellum, QR PNG generation, and Service Worker cache) |
| **Automated smoke gate** | **`42/42` passing** (`python -B scripts/smoke_check.py`) |
| **Security controls** | Header-only token auth, `429` brute-force lockout, CSP, `DENY` framing, XSS-safe DOM, `256 KB` body cap |

---

## Architecture

```mermaid
flowchart LR
  subgraph Client["Browser / Installable PWA (Zero CDNs)"]
    UI3D["/ · 3D Digital Twin + 360° Split<br/>(Three.js + Pannellum)"]
    UIMap["/map · 2D Floor Map &amp; Routing<br/>(SVG + Dijkstra + Quick Chips)"]
    UITour["/tour · 360° Street View<br/>(Action Hints + Proposal &amp; Safety Modes)"]
    UIQR["/qr · Printable A4 QR Sheet"]
    UIAdm["/admin · Closures &amp; Room CRUD"]
    SW["/sw.js · Service Worker<br/>(viit-4f-nav-v24 + localStorage Fallback)"]
  end

  subgraph Server["Python Flask Backend (app.py)"]
    Sec["Security Layer<br/>(CSP · X-Frame-Options · COOP/CORP<br/>Rate Limit 429 · 256 KB Cap)"]
    API["Public APIs<br/>(/api/floor4 · /api/tour · /api/qr/&lt;id&gt;.png<br/>Auto-Redaction for Restricted Rooms)"]
    AdmAPI["Admin APIs (X-Admin-Token)<br/>(/api/admin/* · /api/align)<br/>Atomic JSON Write + fsync"]
  end

  subgraph Data["Local Data &amp; Assets"]
    Graph["data/floor4_graph.json"]
    Tour["data/pannellum_tour.json"]
    State["data/admin_state.json"]
    Panos["static/panoramas/*.jpg<br/>(2048×1024 baseline)"]
  end

  Client --> Sec
  Sec --> API
  Sec --> AdmAPI
  UI3D & UIMap & UITour <--> SW
  API --> Graph & Tour & State & Panos
  AdmAPI --> State & Tour
```

---

## Features Built for Visitors & Campus Leadership

- **Phone-First Concierge UX (`/tour`, `/map`):**
  - Clear **`You are here · Floor 4 · <Room>`** pill, **`Where to?`** search bar, **Voice Search** mic with live status states, and **4 one-tap bottom quick chips** (`Restrooms`, `Stairs / Lift`, `Exit`, `Main Hall`).
  - Plain-language 360° direction arrows (`Ahead to Lift · ~8s`, `Turn right to G-04 · ~10s`, `Closed ahead`).
  - Single **`Share / Scan QR`** bottom sheet on mobile (`44px+` tap targets, zero horizontal overflow).
- **Executive Trust Bar & Proposal Mode:**
  - Shows **`AGENTIX 2K26 · 1st Place Pilot`**, **`Live` / `Works offline`** status dot, and a toggleable **`Proposal Mode`** card (off by default on QR check-ins) surfacing live pilot stats and `$0/mo` no-SaaS-lock-in positioning.
- **Safety & Emergency Exit Overlay (`Safety / Exit`):**
  - Calm high-contrast card routing around closed corridors to the **Nearest Stairwell (Fire Exit)**, **Open-to-Sky Atrium (Fresh Air)**, **Main Hall / First-Aid Point (G-04)**, or **Accessible Lift (Non-Fire Only)**.
- **Installable Progressive Web App (PWA):**
  - Ships `/manifest.webmanifest`, `192×192` / `512×512` maskable icons, Apple touch icon, app shortcuts, and an automatic **`Install App`** prompt when supported.
- **Extreme-Detail 3D Digital Twin (`/`):**
  - Multi-story VIIT atrium colonnade with continuous vertical piers, sky-blue parapet tiers, recessed granite doorway architraves, ornamental courtyard palms, fountain planter, curved perimeter streetlights, rooftop HVAC units, solar arrays, waving tricolour flag, and Day/Night mode.
- **Admin Closures, Redaction & Hardened Security (`/admin`):**
  - Token-gated via `NAV_ADMIN_TOKEN` (header-only `X-Admin-Token` / `Authorization: Bearer`, timing-safe `hmac.compare_digest`).
  - Public `/api/floor4` and `/api/tour` automatically redact `restricted` rooms (`internalNote` removed, `lat`/`lng` nulled, custom coordinates snapped to anchor node).
  - Active `blockedEdges` show calm closure banners with an instant **`Alternate Route`** button.

---

## Quick Start (Windows PowerShell)

```powershell
cd "c:\Users\dimpu\OneDrive\Desktop\360 NAVIGATION SYSTEM"
$env:NAV_ADMIN_TOKEN = "choose-a-strong-random-passphrase"
python -B app.py
```

### Key Routes

| Route | Purpose |
| --- | --- |
| `/` | 3D Digital Twin + 360° side-by-side split view |
| `/tour` | Full-screen 360° Street View walkthrough (portrait-aware mobile FOV) |
| `/map` | Interactive 2D Floor-4 map, weighted Dijkstra routing & filters |
| `/qr` | Printable A4 QR check-in sheet (offline PNG generation) |
| `/loc/<ID>` | QR deep-link (`?view=tour` or `?view=map` supported) |
| `/admin` | Token-gated room CRUD, restrictions & corridor closure toggles |
| `/manifest.webmanifest` | PWA install manifest |
| `/sw.js` | Root-scoped Service Worker (`viit-4f-nav-v24`) |
| `/health` | JSON health check |

---

## Verification & Panorama Pipeline

```powershell
# Run full pre-demo smoke gate (syntax, CDNs, routes, auth, redaction, palette)
python -B scripts/smoke_check.py

# Normalize panoramas to 2048x1024 baseline RGB 4:2:0 JPEG (zero EXIF/ICC, feathered poles, seam blend)
python -B scripts/optimize_panoramas_compat.py
```

> **Calibration tip:** Unlock `/admin` in your browser tab first, then open `/tour?edit=1` to tap and calibrate doorway arrows (`POST /api/align` requires the same admin session token).

---

## Next Roadmap Milestones

1. In-app live camera QR scanner (`BarcodeDetector` + local fallback)
2. Multi-floor graph schema (`G → 4`) with vertical lift/stair transitions
3. Automated face/notice-board privacy blur pass in `prepare_panoramas.py`
4. SQLite (WAL mode) + RBAC roles (`viewer` / `editor` / `admin`) + append-only audit log
5. Bilingual voice guidance (English + Telugu/Hindi)

*Built for **VIIT Duvvada** · Honest scope: Fourth Floor pilot using QR/landmark-anchored positioning (`POS: SIMULATED`, zero BLE/UWB hardware required).*

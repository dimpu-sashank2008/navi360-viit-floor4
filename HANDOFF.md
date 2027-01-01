# AGENTIX 2K26 — VIIT Floor-4 360° Smart Navigator (`HANDOFF.md`)

**Event:** AGENTIX 2K26 (Demo: 30 Dec 2026)  
**Workspace:** `c:\Users\dimpu\OneDrive\Desktop\360 NAVIGATION SYSTEM`  
**Updated:** 2026-12-28 (Overnight Pass Complete — Ready for Morning Review)

---

## 1. Exact Startup Commands (Windows PowerShell)

```powershell
cd "c:\Users\dimpu\OneDrive\Desktop\360 NAVIGATION SYSTEM"
python app.py
```

Flask binds `0.0.0.0:5000` so both the demo laptop **and** phones on the same Wi-Fi/hotspot work:

| Route | Purpose |
| --- | --- |
| `http://127.0.0.1:5000/map` | **Interactive 2D Floor-4 Map & Routing** (search, category filters, distance, turn-by-turn, accessible/step-free toggle, blocked-edge rerouting) |
| `http://127.0.0.1:5000/tour` | **Google Street View-style 360° Tour** (local Pannellum, ground arrows, `Navigate from here`, minimap, `"Go to room"` search) |
| `http://127.0.0.1:5000/qr` | **Printable A4 QR Sheet** for 5 demo spots (`AB-04`, `LIFT`, `COURTYARD`, `BOARD_ROOM`, `C-43`) |
| `http://127.0.0.1:5000/loc/<ID>` | **QR Deep-Link** (redirects to `/tour?start=<ID>&qr=1`, or `/map?from=<ID>&qr=1` with `?view=map`) |
| `http://127.0.0.1:5000/admin` | **Admin Console** (Room CRUD, closures, restricted redaction, corridor block toggles) — default token: `agentix2k26` (override with `NAV_ADMIN_TOKEN` env var) |
| `http://127.0.0.1:5000/` | **3D Digital Twin + 360° Side-by-Side** (preserved untouched, linked to `/map`, `/tour`, and `/qr`) |
| `http://127.0.0.1:5000/tour?edit=1` | Arrow alignment tool (`POST /api/align`, atomic write to `data/pannellum_tour.json`) |
| `http://127.0.0.1:5000/health` | JSON health check |

> **Phone QR Scanning Tip:** At the venue, find your laptop hotspot IP (Flask prints it on startup, e.g., `http://192.168.31.151:5000`), enter it in the `/qr` URL box, click **Update URL**, then **Print Sheet**.

### Protected Paths (Untouched)
As requested, **zero files** were modified or deleted inside:
- `_backup_before_navigator_update/`
- `__pycache__/`
- `static/panoramas/*`
- `static/textures/*`

---

## 2. Audit Summary — What Works vs What Was Fixed vs Remaining

### Working & Verified (Live Smoke Test + Chrome DevTools MCP)
- **Interactive 2D Map & Routing (`/map`):**
  - Renders `static/floor4_plan.jpg` inside an undistorted `4:3` SVG with drag pan & wheel/button zoom (`+`, `−`, `Fit`).
  - **Search & category filters** (`All`, `Lecture`, `Labs`, `Staff`, `Hubs`, `Restroom`).
  - **Weighted Dijkstra routing** across `37` base nodes (`32` rooms/hubs + `5` corridor junctions) & `45` undirected (`90` directed) edges.
  - **Accessible / Step-Free toggle** (plus `Fastest` / `Balanced`), **distance (m)**, **estimated walk time**, and **turn-by-turn steps**.
  - **Blocked-edge awareness & automatic rerouting:** closed corridors render as dashed red (`#ff4d00`) with `×` markers; Dijkstra automatically routes around blocked edges and closed mid-route rooms, showing an honest notice if no open path exists.
  - **`360° Here`** button on both the control panel and room card opens `/tour?start=<id>`.
- **Local-Only Pannellum 360° Tour (`/tour`):**
  - Zero external CDN calls across all HTML/JS (`static/vendor/pannellum.js` & `pannellum.css` only).
  - External `fallbackPanorama` CDN field stripped from public `/api/floor4` responses.
  - Added **`Navigate from here`** button inside the current-room card linking dynamically to `/map?from=<currentScene>`.
  - Respects `?start=<id>&qr=1`, `blockedEdges`, `closed` rooms, and `restricted` redaction.
  - Preserves existing `/tour?edit=1` arrow alignment editor (`POST /api/align` now writes atomically).
- **QR Deep-Links & Printable Cards (`/loc/<id>`, `/qr`, `/api/qr/<id>.png`):**
  - Offline PNG generation via installed Python `qrcode` + `PIL` (zero external QR APIs).
  - 5 flagship cards ready to print (`AB-04`, `LIFT`, `COURTYARD`, `BOARD_ROOM`, `C-43`).
- **Admin CRUD, Closures & Restricted Redaction (`/admin`, `/api/admin/*`):**
  - **Atomic JSON persistence** into `data/admin_state.json` (temp file + `fsync` + `os.replace()` + `threading.Lock`).
  - Token-gated (`X-Admin-Token` / `NAV_ADMIN_TOKEN`, default `agentix2k26`). Returns `401` without token.
  - Edit built-in rooms, reset overrides, create/delete custom event booths/rooms anchored to existing nodes, and toggle any of the `45` corridors open/blocked.
  - **Public API Redaction verified:** When a room has `restricted: true`, both `/api/floor4` and `/api/tour` replace `description`/`publicNote`, set `lat: null, lng: null`, drop `internalNote`, and set `redacted: true`.
- **Offline / Low-Signal Cache (`static/sw.js` + `localStorage`):**
  - Root-scoped Service Worker (`/sw.js`) caches app shell, vendor libraries, floor plan, and API responses (network-first for APIs/pages so closures propagate when online; cache-first for static assets).
  - `localStorage` JSON fallback (`viit4f_graph_cache_v1`, `viit4f_tour_cache_v1`) ensures `/map` and `/tour` degrade gracefully even over plain HTTP LAN IPs where Service Workers may be restricted.
  - Displays a crisp amber **Offline / low-signal mode** banner when offline or reading from cache.
- **Clear Live vs Simulated Badges:**
  - `LIVE` (green) marks real graph Dijkstra routing, local 360° viewer, QR check-in, admin closures, and offline cache.
  - `POS: SIMULATED` / `SIMULATED / MANUAL` (amber) honestly labels indoor positioning (manual/QR check-in fallback rather than hardware beacons).

### Known Remaining Limitations / Bugs to Keep in Mind
1. **Non-`2:1` cylindrical source panoramas:** Original phone sweeps range from `0.75:1` to `5.33:1` (vertically padded to `2048×1024` in `static/panoramas/`). Vertical pitch is clamped (`±21°..±40°`) to avoid blurred poles; `6` room pairs share one wide photo (`31` unique sweeps for `37` spots).
2. **Arrow photo alignment (`northOffset`):** Some scenes' default arrow headings follow the floor-plan bearing rather than the photo's exact doorframe center. Use `/tour?edit=1` before the demo to tap and align key demo rooms (`AB-04`, `C-43`, `LIFT`, `COURTYARD`, `BOARD_ROOM`).
3. **Turn-by-turn word threshold on `Meeting Hall → Board Room`:** In `map.js`, sharp acute corridor angles near `110°–125°` can read `"Turn around"` instead of `"Turn left/right"`; route path & distances are exact.
4. **3D Digital Twin (`/`) does not yet consume `blockedEdges` / custom rooms:** Only `/map` and `/tour` read live `admin_state.json` closures, custom rooms, and restricted redactions.
5. **Service Worker on plain HTTP LAN:** Browsers only enable Service Workers on `https://` or `localhost` (`127.0.0.1`). On phones over a plain HTTP hotspot IP, the `localStorage` cache fallback handles offline/low-signal continuity instead.
6. **Admin auth is a demo shared token:** Suitable for a hackathon demo (`agentix2k26`), not multi-user production auth. Set `NAV_ADMIN_TOKEN` to a custom value before exposing on a public network.
7. **5 legacy 4K unused demo JPEGs** (`ai_block.jpg`, `auditorium.jpg`, `central_library.jpg`, `central_quad.jpg`, `main_gate.jpg`, `1.5–2.2 MB` each) remain untouched in `static/panoramas/` per your rules.

---

## 3. Smoke Test Verification Log

- **Syntax & CDN Audit:** `py_compile app.py` = `0`, `node --check static/sw.js static/map.js static/tour.js` = `0`, **0 external CDN URLs** in templates/JS.
- **HTTP & API Smoke Test:**
  - `GET /`, `/map`, `/tour`, `/qr`, `/admin`, `/sw.js`, `/health`, `/api/floor4`, `/api/tour` → all **`200 OK`**.
  - `GET /api/qr/AB-04.png` → `200 OK`, valid PNG (`1,322` bytes).
  - `GET /loc/C-43` → `302` to `/tour?start=C-43&qr=1`.
  - `GET /loc/C-43?view=map` → `302` to `/map?from=C-43&qr=1`.
  - `GET /api/admin/state` (no token) → `401 Unauthorized`.
  - Admin CRUD (`POST /api/admin/room` `SMOKE_DESK`), restricted redaction (`PUT /api/admin/room/D-41` with `internalNote: "SECRET_EXAM_KEY_999"`), edge block (`C-41|J_NW`): **PASS** — public `/api/floor4` & `/api/tour` hid secret notes & lat/lng; admin view preserved them. Cleaned up afterward so `data/admin_state.json` is back to clean defaults.
- **Browser / Mobile Check (Chrome DevTools MCP):**
  - `/map` desktop (`1440×900`): `32` rooms, `Labs` filter = `3`, `AB-04 → Board Room` (`Step-Free`, `81 m`, `4` turn steps), `extCDNs: []`, **`0` console errors**.
  - `/map` mobile (`390×844`): fixed `#floorSvg { height: auto; }` so plan renders undistorted `4:3`, `Meeting Hall` label unclipped, **`0` console errors**.
  - `/tour?start=C-43&qr=1` mobile (`390×844`): started at `C-43 · Control Systems Lab`, toast `"Checked in via QR: C-43"`, `Navigate from here` linked to `/map?from=C-43`, **`0` console errors**.
  - `/qr` desktop: all `5` QR PNGs loaded (`264×264`), **`0` console errors**.

---

## 4. 3-Minute AGENTIX 2K26 Demo Script

- **0:00 – 0:30 | Hook & Problem:** Open **`/map`** on the laptop. Point out the **`LIVE`** vs **`POS: SIMULATED`** badges: *"Zero hardware beacons, 100% offline-ready indoor navigation built on VIIT's real Fourth Floor plan."*
- **0:30 – 1:05 | Smart Routing & Filters:** Click **`Labs`** filter (`3` labs highlight), switch back to **`All`**, route **`AB-04 → Board Room`**. Toggle **`Accessible / Step-Free`** off (`Fastest` uses courtyard stairs, `48 m`) and back on (`Step-Free`, `81 m` around G-04 with turn-by-turn steps).
- **1:05 – 1:45 | Live Admin Closure & Privacy Redaction:** Open **`/admin`** in a second tab (`agentix2k26`), **block** `G-04 ↔ Meeting Hall` (or `C-41 ↔ NW Corridor`), and flip **`D-41`** to **Restricted** with a secret internal note. Switch back to `/map` and refresh — show the dashed red blocked line, automatic Dijkstra reroute notice, and purple restricted badge with redacted description/coordinates. (Re-open after demo.)
- **1:45 – 2:30 | QR Check-In + 360° Street View Walkthrough:** Hold up a phone or open **`/qr`**, scan/click **`C-43` (`/loc/C-43`)**. Show the QR check-in toast, ground chevron arrows, **`Go to room`** search highlighting **only** the next green **`NEXT`** arrow, minimap cone tracking your look direction, and tap **`Navigate from here`** to jump straight back to `/map`.
- **2:30 – 3:00 | 3D Digital Twin Wow Factor + Offline:** Click **`3D Twin` (`/`)**, switch `3D Walk` → `3D Map` to show the multi-story VIIT Floor-4 twin (and `3D + Real` split view). Mention offline caching (`sw.js` + `localStorage`) so it keeps working even when venue Wi-Fi drops.

---

*Stopped cleanly as requested — waiting for your morning review!*

---

## 5. Default Split-View Check (2026-12-29)

### Issues Found in Previous `/` Implementation
1. **Default layout was 3D-only (`splitMode = false`):** Users had to click `3D + Real` manually.
2. **Hard-coded `50vw` CSS & `innerWidth / 2` JS sizing:** Broke dynamic resizing, pane swapping, expanding, and vertical mobile splits.
3. **3D raycaster offset bug in split mode:** `ptr.x` / `ptr.y` divided by `innerWidth`/`innerHeight` instead of `renderer.domElement.getBoundingClientRect()`, causing mis-targeted room clicks when split/swapped.
4. **No `ResizeObserver`:** Pane width/height changes did not reliably resize Three.js `camera.aspect` + `renderer.setSize` or Pannellum.
5. **No `<img>` fallback:** If a node lacked a 360° panorama or Pannellum errored, the right pane stayed blank.
6. **Selection & route sync gaps:** Changing `From:` in non-walk mode or triggering `routeToPlace()` did not immediately refresh the right-hand panorama or route overlay badge.
7. **`templates/tour.html` & `static/tour.js` audit:** Already clean (local `/static/vendor/pannellum.*`, `min-width: 0`, zero external CDNs, responsive minimap).

### Changes Applied (`?v=split-1`)
- **Flex split workspace** in [templates/index.html](file:///c:/Users/dimpu/OneDrive/Desktop/360%20NAVIGATION%20SYSTEM/templates/index.html), [static/styles.css](file:///c:/Users/dimpu/OneDrive/Desktop/360%20NAVIGATION%20SYSTEM/static/styles.css), and [static/app.js](file:///c:/Users/dimpu/OneDrive/Desktop/360%20NAVIGATION%20SYSTEM/static/app.js):
  - **Default on load:** `50/50` side-by-side (`3D Digital Twin` left, `Real 360°` right).
  - **Controls:** `Split` · `⇄` (Swap left/right or top/bottom) · `3D` (expand) · `360°` (expand), plus a **draggable `#splitDivider`** (`24%`–`76%`, double-click resets `50/50`).
  - **Mobile (`<= 900px`):** Stacked vertical split (top 3D, bottom real 360°, horizontal drag handle, `min-width: 0; min-height: 0`, `overflowX: false`).
  - **`ResizeObserver` + bounding-rect raycaster:** Exact WebGL/Pannellum sizing and accurate 3D room click hit-testing across split, swap, and expand states.
  - **Live selection & route sync + `<img>` fallback:** `#panoRouteBadge` and `#panoPathwayBtn` stay synchronized with Dijkstra routes (`Step-Free`/`Balanced`/`Fastest`) and arrivals; `#panoImgFallback` (`STATIC IMAGE` badge) engages cleanly if a room lacks a panorama or Pannellum reports an error.

### Verification Results
- `node --input-type=module --check` on `static/app.js`: **`APP_EXIT=0`**, **0 external CDN URLs**.
- All routes intact: `/`, `/map`, `/tour`, `/qr`, `/admin`, `/health` all returned **`200 OK`**.
- **Desktop (`1440×900`):** Default `split` (`721px` | `8px` divider | `713px`), synced `Step-Free → C-43 Control Lab (27 m)` badge + glowing pathway, `⇄` swap verified (`leftX: 721, realX: 0`), `3D`/`360°` expand verified (`1442px` each), **`0` console errors**.
- **Mobile (`390×844` / inner viewport `502×732`):** Stacked vertical split (`366px` top 3D / `10px` divider / `356px` bottom real 360°), `overflowX: false`, both panes synced at `Arrived at C-43 Control Lab`, **`0` console errors**.

---

## 6. Route Smoothing & Collinearity Audit (2026-12-29)

### Graph Audit (`data/floor4_graph.json`)
Perpendicular deviations (px on `1024×768`) before snapping:
- **6 straight room rows (`≤ 1.52 px` jitter):** Vayu (`B-44..B-41A`: max `1.23 px`), Prudhvi (`J_NW..C-41..C-42..C-43..J_N`: max `2.32 px`, `C-42` already `0.0 px`), Teja (`D-41..D-44`: max `0.82 px`), Varun (`E-44..E-41A`: max `1.24 px`), Aakash (`A-41..A-44`: max `0.65 px`), Agni (`F-41..F-44`: max `1.52 px`).
- **Hub junction bends (real physical angles, NOT moved off rooms):** `SW` (`AB-04 → J_SW → G-04`: `9.37 px` / `-8.2°` kink), `SE` (`EF-04 → J_SE → BOARD_ROOM`: `12.31 px`), `Vayu → J_NW` (`20.7 px`), `Varun → J_NE` (`20.8 px`).

### Changes Made (Protected Paths Untouched)
- **`data/floor4_graph.json` & `data/pannellum_tour.json`:** Snapped **`15`** interior nodes across the 6 straight hallway rows to exact mathematical collinearity (all moves `≤ 2.0 px`). Zero edges, `dist_m`, stairs, or room labels altered.
- **`templates/map.html` & `static/map.js` (`?v=a26-3`):**
  - Replaced `<polyline id="svgRoute">` with `<path id="svgRoute" fill="none" />`.
  - Added display-only `buildSmoothRoutePath()`: skips redundant near-collinear pass-through hops (`|turn| < 12°`, flattening the `AB-04 → J_SW → G-04` `-8.2°` kink) and gently rounds real corners with quadratic Bézier curves (`r ≤ 20`). Dijkstra, `blockedEdges`, `dist_m`, and turn steps remain exact.
  - Updated `turnWord()` thresholds (`<26°` straight, `<105°` left/right, `<155°` sharp left/right, `>=155°` turn around) so `Meeting Hall → Board Room` (`-121.0°`) now reads **`Sharp left Board Room (6 m)`** instead of `"Turn around"`.

### Verification
- `node --check static/map.js` = `0`; `floor4_graph.json` (`37` nodes) & `pannellum_tour.json` (`37` scenes) valid.
- Blocked-edge toggle regression (`G-04|MEETING_HALL`) passed and restored clean.
- **`AB-04 → Board Room`** tested at **`1440×900`** and **`390×844`**, **`0` console errors**:
  - **Step-Free:** `81 m`, `0` stairs, smoothed single straight run `AB-04 → G-04` + rounded corners into `Meeting Hall` → **`Sharp left Board Room (6 m)`**.
  - **Fastest:** `48 m`, `2` stairs, rounded courtyard curve `AB-04 → Courtyard → Board Room`.

---

## 7. Route-Heading & Panorama Rotation Fix (2026-12-29)

### Root Causes Found
1. **Static `forwardYaw()` ignored `nextNode` & `northOffset`:** `static/tour.js` previously set `targetYaw` to `180°` opposite the incoming reverse arrow (`back.yaw`), regardless of turns along an active route (e.g., walking `AB-04 → COURTYARD → BOARD_ROOM` landed at `86.9°` instead of `135.8°`, and `G-04 → MEETING_HALL → BOARD_ROOM` landed at `66.9°` instead of `305.9°` — off by **`121.0°`**!).
2. **Minimap jumps & route hops did not re-orient toward the next hop:** `jumpToScene()` fell back to raw `target.yaw`, and `scenechange` / `load` never aimed the camera at the route's `nextHopId()`.
3. **Current JSON state:** All `37` scenes currently have `northOffset: 0` (no scenes aligned yet via `/tour?edit=1`; `static/panoramas/*` untouched).

### Fixes Applied (`?v=sv-5`)
- **[static/tour.js](file:///c:/Users/dimpu/OneDrive/Desktop/360%20NAVIGATION%20SYSTEM/static/tour.js):**
  - Added `computeArrivalYaw(raw, fromId, toId, nextId)` (`floorPlanBearingDeg` using `1024×768` aspect scaling minus `toScene.northOffset`; prefers aligned hotspot `yaw` if calibrated in `/tour?edit=1`).
  - Priority: **(1)** face active route `nextId` → **(2)** face incoming travel bearing (`fromId → toId`) → **(3)** calibrated scene default `yaw`.
  - Wired into `buildPannellumConfig()`, `jumpToScene()`, `faceNextArrow()`, and `alignSceneHeadingOnEnter()` on `scenechange`/`load` so the camera, ground arrows, and minimap cone (`viewer.getYaw() + northOffset`) stay locked in sync.
- **[app.py](file:///c:/Users/dimpu/OneDrive/Desktop/360%20NAVIGATION%20SYSTEM/app.py) (`POST /api/align`):**
  - Validates finite `yaw`/`pitch`, normalizes saved `yaw` to `(-180, 180]`, clamps `pitch` to `[-45, 45]`, recomputes `northOffset = mean_angle(bearing - yaw)`, writes atomically via `_atomic_write_json()` (never touches `static/panoramas/*`), and returns saved `northOffset` for toast feedback in `/tour?edit=1`.

### Verification (`AB-04 → C-43 → BOARD_ROOM`)
- `py_compile app.py` = `0`, `node --check static/tour.js` = `0`.
- `POST /api/align` atomic test passed (`northOffset: 20.0` persisted on disk) and restored cleanly to original `data/pannellum_tour.json`.
- **Expected vs Live Heading Math:**
  - `AB-04 → J_NW` (face `C-41`): `50.3°`
  - `J_NW → C-41` (face `C-42`): `50.2°`
  - `C-42 → C-43` (face `COURTYARD`): **`148.8°`** — live jump landed at **`148.8°` (`149° SE`)**, `nextArrows: ["COURTYARD"]`.
  - `C-43 → COURTYARD` (face `BOARD_ROOM`): **`135.8°`** — clicking green arrow landed at **`135.8°` (`136° SE`)**, `nextArrows: ["BOARD_ROOM"]`.
  - `G-04 → MEETING_HALL` (face `BOARD_ROOM`): **`-54.1°` (`305.9° NW`)** — eliminates the `121°` wrong-angle turn.
- **Desktop (`1536×720` window) & Mobile (`390×844` emulated):** Both verified live with **`0` console errors**.
- **Calibration Tip for Venue:** To match any physical photo's doorway center to the floor-plan north bearing, open `http://127.0.0.1:5000/tour?edit=1`, pick an arrow, and tap where that corridor appears in the photo — `northOffset` updates atomically and routes automatically inherit it!
- **Current LAN URL (after restart):** `http://192.168.137.243:5000`

---

## 8. Hardening & Future Migration

### 3D Digital Twin (`/`) Admin Sync & Smoke Gate (`?v=sync-2`)
- **Live sync parity with `/map` and `/tour`:** `/` now consumes `/api/floor4` (sharing the `viit4f_graph_cache_v1` `localStorage` fallback + amber offline banner), renders 3D hazard-stripe closure barricades and dashed red floor traces for `blockedEdges`, excludes blocked edges and intermediate closed rooms from 3D graph-backed Dijkstra paths, renders custom-room 3D booths/pins, wires top-bar live search (`#roomSearchInput` / `#searchResults`, matching custom booths & overridden names without ever indexing `internalNote`), and strictly redacts restricted rooms (shielding panorama, exact coordinates, custom pin placement, and `internalNote`).
- **Timing-safe admin auth:** `app.py` now compares tokens with `hmac.compare_digest` (and rejects empty tokens).
- **Automated pre-demo smoke gate:** Run before every demo or edit (uses temp `.pyc` files and `sys.dont_write_bytecode = True`, leaving `__pycache__/` and protected folders untouched):
  ```powershell
  python -B scripts/smoke_check.py
  ```
  Verifies `py_compile`, Node JS syntax checks (classic, ES module, and inline admin JS), zero external CDN URLs, `401` on unauthenticated `/api/admin/state`, public redaction on `/api/floor4` and `/api/tour`, custom room & blocked-edge sync, and verbatim restoration of `data/admin_state.json`.

### Custom `NAV_ADMIN_TOKEN` Setup
Never use the default `agentix2k26` demo token on shared or public Wi-Fi. Set a custom secret in the PowerShell session before starting Flask:
```powershell
$env:NAV_ADMIN_TOKEN = "choose-a-strong-random-passphrase"
python app.py
```
Sign in at `/admin` using that value (stored in browser `sessionStorage` only). To rotate it, update `$env:NAV_ADMIN_TOKEN` and restart `python app.py`.

### LAN `/qr` IP Updates (Venue Day)
1. Connect the demo laptop and phones to the same Wi-Fi router or Windows Mobile Hotspot.
2. Check the laptop's active IPv4 address:
   ```powershell
   ipconfig
   ```
   (Look for the Wireless LAN adapter / Hotspot adapter `IPv4 Address`, e.g., `192.168.137.243`.)
3. Open `http://127.0.0.1:5000/qr`, enter `http://<LAPTOP_IPV4>:5000` in the URL box, click **Update URL**, and confirm the generated PNG cards encode the LAN IP before clicking **Print Sheet**.
4. **Plain-HTTP note:** Phones accessing a plain `http://192.168.x.x:5000` LAN IP will not register a Service Worker (browser secure-context rule); offline/low-signal continuity automatically falls back to `localStorage` (`viit4f_graph_cache_v1` and `viit4f_tour_cache_v1`).

### Clean `data/admin_state.json` Reset
To clear all test closures, room overrides, restrictions, and custom booths back to clean demo defaults:
```powershell
$default = '{"rooms": {}, "customRooms": {}, "blockedEdges": []}'
$obj = $default | ConvertFrom-Json | ConvertTo-Json -Depth 4
[System.IO.File]::WriteAllText((Resolve-Path "data/admin_state.json"), $obj + "`n", [System.Text.UTF8Encoding]::new($false))
```
Then refresh `/`, `/map`, `/tour`, and `/admin` (or hit `GET /api/floor4` and confirm `"blockedEdges": []`). Never delete or modify `static/panoramas/*`, `static/textures/*`, `_backup_before_navigator_update/`, or `__pycache__/`.

### Honest Floor-4 & Simulated-Positioning Framing
When presenting to judges or campus staff, state clearly what is real vs simulated:
- **LIVE today:** Real VIIT Fourth Floor graph (`37` base nodes, `45` undirected edges) with weighted Dijkstra routing (`Step-Free`, `Balanced`, `Fastest`), local offline Pannellum 360° viewer (zero external CDNs), offline PNG QR deep-links (`/loc/<ID>`), admin closures/custom booths with atomic JSON persistence, restricted-room public API redaction, and Service Worker + `localStorage` fallback.
- **SIMULATED / MANUAL:** Indoor positioning is **not** backed by BLE beacons, UWB, or Wi-Fi RTT hardware. Users anchor their starting room via QR check-in or the manual `From` selector; browser GPS (`Find Me`) is approximate and primarily outdoor-grade, with manual offset locking.
- **Scope limits:** Coverage is **Fourth Floor only** (`static/panoramas/` uses non-`2:1` cylindrical phone sweeps padded to `2048×1024`, with `6` room pairs sharing sweeps across `31` unique captures).

### Future SQLite + RBAC Migration Path
When moving beyond a single-laptop hackathon demo to multi-campus / multi-admin production:
1. **Replace `data/admin_state.json` with SQLite (WAL mode) + migrations:**
   - Core tables: `rooms` (canonical floor/node geometry & metadata), `edges` (distance, corridor type, stairs, crowded flags), `room_overrides` (`closed`, `restricted`, `public_note`, `internal_note`, `updated_by`, `updated_at`), `custom_rooms`, `blocked_edges`, `users`, `sessions`, and `audit_log` (append-only actor, action, before/after JSON, timestamp).
   - Enable `PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;` and use parameterized queries exclusively; keep atomic JSON export for offline client snapshots (`/api/floor4`, `/api/tour`).
2. **Introduce real RBAC authentication (replacing shared `NAV_ADMIN_TOKEN`):**
   - Roles: **`viewer`** (public read-only, redacted views), **`editor`** (room notes, custom event booths, corridor closures), **`admin`** (restriction toggles, user management, viewing `internal_note`, audit log export).
   - Hash passwords with `argon2id` or `bcrypt`, issue short-lived `HttpOnly; SameSite=Lax; Secure` session cookies (or signed JWTs), enforce CSRF tokens on state-changing routes, rate-limit login attempts, and serve behind HTTPS (e.g., Caddy/Nginx reverse proxy) so mobile Service Workers work across the campus domain.
3. **Observability & multi-floor scaling:** Scope routes by `building_id` and `floor_id`, add elevator/stair vertical edges across floors, and plug in an optional indoor positioning adapter (BLE/Wi-Fi RTT/QR) behind the same check-in interface.

---

## 9. 3D Twin Admin Sync (2026-12-29)

- **Live admin state parity on `/`:** Wired [templates/index.html](file:///c:/Users/dimpu/OneDrive/Desktop/360%20NAVIGATION%20SYSTEM/templates/index.html), [static/styles.css](file:///c:/Users/dimpu/OneDrive/Desktop/360%20NAVIGATION%20SYSTEM/static/styles.css), and [static/app.js](file:///c:/Users/dimpu/OneDrive/Desktop/360%20NAVIGATION%20SYSTEM/static/app.js) (`?v=sync-5`) to consume `/api/floor4` (`blockedEdges`, custom/overridden rooms across all `32` base rooms + custom booths, `#roomSearchInput`, and restricted redactions) identically to `/map` and `/tour`.
- **3D closure & redaction visuals:** Renders dashed `#ff4d00` corridor traces, wall-to-wall striped hazard barricades, `× BLOCKED` markers, cyan custom booths, `#radar` closure/custom/restricted overlays, `#panoRedactedPanel`, and suppresses `lat`/`lng`/`stand`/`pinPt` + `internalNote` on restricted rooms while preserving calibrated `basePhotoFile` panoramas.
- **Responsive split & HUD fixes:** Fixed startup WebGL sizing (`renderer.setSize(innerWidth, innerHeight, false)` + `.pane-3d > canvas { width: 100% !important; height: 100% !important; }`), unclipped `1440×900` top HUD, and `390×844` mobile clearance (`11 px` gap above `#roomDetailCard`).

---

## 10. Hardening, Honest Scope & Future SQLite/RBAC Migration (2026-12-29)

### Phase 1 Hardening Applied
- **Strict cache hygiene ([static/sw.js](file:///c:/Users/dimpu/OneDrive/Desktop/360%20NAVIGATION%20SYSTEM/static/sw.js), [static/app.js](file:///c:/Users/dimpu/OneDrive/Desktop/360%20NAVIGATION%20SYSTEM/static/app.js), [static/map.js](file:///c:/Users/dimpu/OneDrive/Desktop/360%20NAVIGATION%20SYSTEM/static/map.js), [static/tour.js](file:///c:/Users/dimpu/OneDrive/Desktop/360%20NAVIGATION%20SYSTEM/static/tour.js)):**
  - Service Worker (`viit-4f-nav-v2`) ignores non-`GET` methods, `/admin`, `/api/admin*`, `/api/align`, and `/loc/*` redirects, and caches only strict `status === 200 && type === "basic" && !redirected` responses (never non-200 responses or admin mutations).
  - Offline/low-signal fallback keeps `localStorage` (`viit4f_graph_cache_v1`, `viit4f_tour_cache_v1`) + amber offline banners intact and checks `res.status !== 200` before updating `localStorage`.
- **Server + client redaction hardening ([app.py](file:///c:/Users/dimpu/OneDrive/Desktop/360%20NAVIGATION%20SYSTEM/app.py)):**
  - Public `/api/floor4` and `/api/tour` strip `internalNote` and `fallbackPanorama`, set `lat: null, lng: null`, and snap any restricted custom room's public `(x, y)` to its anchor node so secret coordinates never leak (without altering arrow alignment or `northOffset` calibration).
- **Automated pre-demo smoke gate ([scripts/smoke_check.py](file:///c:/Users/dimpu/OneDrive/Desktop/360%20NAVIGATION%20SYSTEM/scripts/smoke_check.py)):**
  - Run `python -B scripts/smoke_check.py` (`29/29` passed): verifies `py_compile`, classic/module/inline JS syntax, `0` external CDN URLs, `200` page/API/QR routes, `401` on unauthenticated `/api/admin/*`, cache guards, server/API redaction (`D-41` + restricted custom `SMOKE_VAULT`), and verbatim restoration of `data/admin_state.json`.

### Honest Scope & Limitations
- **Live:** VIIT Fourth Floor graph (`37` base nodes, `45` undirected edges) with weighted Dijkstra (`Step-Free`, `Balanced`, `Fastest`), offline Pannellum 360° + Three.js 3D twin, offline PNG QR deep-links (`/loc/<ID>`), admin closures/custom booths/redactions, and SW + `localStorage` offline fallback.
- **Simulated / Floor-4-only:** Indoor user location (`POS: SIMULATED`) uses QR/manual room check-in and approximate outdoor browser GPS (`Find Me`), not BLE/UWB/Wi-Fi RTT hardware; imagery covers Fourth Floor only (`31` padded cylindrical sweeps across `37` spots).
- **Auth scope:** Shared `NAV_ADMIN_TOKEN` (set via `$env:NAV_ADMIN_TOKEN`) is intended for single-laptop demo administration, not multi-tenant production.

### Future SQLite + RBAC Migration
- **SQLite (WAL mode):** Migrate `data/admin_state.json` to `rooms`, `edges`, `room_overrides`, `custom_rooms`, `blocked_edges`, `users`, `sessions`, and append-only `audit_log` tables with `PRAGMA journal_mode=WAL`, retaining atomic JSON snapshot exports for offline clients.
- **RBAC + HTTPS:** Replace the shared demo token with `viewer` / `editor` / `admin` roles, `argon2id` passwords, `HttpOnly; SameSite=Lax; Secure` sessions, CSRF validation, and HTTPS reverse proxying (enabling Service Workers across campus LANs).
- **Multi-floor scaling:** Scope routes by `building_id` / `floor_id`, add elevator/stair vertical transitions, and swap in hardware indoor-positioning adapters behind the existing check-in API.

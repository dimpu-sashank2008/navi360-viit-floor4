# VIIT Floor-4 360° Smart Navigator — Project Report

**Institution:** Vignan's Institute of Information Technology (Autonomous), Duvvada  
**Scope:** Fourth Floor Plan (Street View-style 360° Walkthrough + Existing 3D Digital Twin)  
**Updated:** 2026-12-28 (includes 4th-floor roof slab & lightwell wall/parapet fixes)

---

## 1. Folder Structure

```text
app.py                                                          3,668 bytes
data/floor4_graph.json                                         51,010 bytes
data/pannellum_tour.json                                       84,917 bytes
README.md                                                       2,109 bytes
static/app.js                                                  67,189 bytes
static/env_polish.js                                           10,555 bytes
static/floor4_plan.jpg                                        165,332 bytes
static/panoramas/a-41.jpg                                     237,662 bytes
static/panoramas/a-42.jpg                                     237,662 bytes
static/panoramas/a-43.jpg                                     267,921 bytes
static/panoramas/a-44.jpg                                     253,464 bytes
static/panoramas/ab-04.jpg                                    212,217 bytes
static/panoramas/ai_block.jpg                               2,295,287 bytes
static/panoramas/auditorium.jpg                             1,704,869 bytes
static/panoramas/b-41a.jpg                                    234,634 bytes
static/panoramas/b-41b.jpg                                    234,634 bytes
static/panoramas/b-42.jpg                                     283,787 bytes
static/panoramas/b-43.jpg                                     235,861 bytes
static/panoramas/b-44.jpg                                     228,485 bytes
static/panoramas/board_room.jpg                               244,007 bytes
static/panoramas/c-41.jpg                                     292,518 bytes
static/panoramas/c-42.jpg                                     257,761 bytes
static/panoramas/c-43.jpg                                     233,524 bytes
static/panoramas/central_library.jpg                        1,622,361 bytes
static/panoramas/central_quad.jpg                           2,241,215 bytes
static/panoramas/courtyard.jpg                                263,404 bytes
static/panoramas/d-41.jpg                                     246,766 bytes
static/panoramas/d-42.jpg                                     236,622 bytes
static/panoramas/d-43.jpg                                     248,871 bytes
static/panoramas/d-44.jpg                                     244,978 bytes
static/panoramas/e-41a.jpg                                    217,946 bytes
static/panoramas/e-41b.jpg                                    212,831 bytes
static/panoramas/e-42.jpg                                     212,831 bytes
static/panoramas/e-43.jpg                                     225,740 bytes
static/panoramas/e-44.jpg                                     249,989 bytes
static/panoramas/ef-04.jpg                                    189,192 bytes
static/panoramas/f-41.jpg                                     174,734 bytes
static/panoramas/f-42.jpg                                     231,569 bytes
static/panoramas/f-43.jpg                                     274,564 bytes
static/panoramas/f-44.jpg                                     287,526 bytes
static/panoramas/g-04.jpg                                     263,404 bytes
static/panoramas/j_n.jpg                                      233,524 bytes
static/panoramas/j_ne.jpg                                     209,936 bytes
static/panoramas/j_nw.jpg                                     223,312 bytes
static/panoramas/j_se.jpg                                     211,580 bytes
static/panoramas/j_sw.jpg                                     232,709 bytes
static/panoramas/lift.jpg                                     223,873 bytes
static/panoramas/main_gate.jpg                              1,615,829 bytes
static/panoramas/meeting_hall.jpg                             244,007 bytes
static/panoramas/README.txt                                       788 bytes
static/styles.css                                              12,919 bytes
static/textures/real/agentix_real.jpg                          24,816 bytes
static/textures/real/civil_banner.jpg                          13,747 bytes
static/textures/real/court_real.jpg                            67,988 bytes
static/textures/real/courtyard_real.jpg                        33,825 bytes
static/textures/real/door_real.jpg                              9,859 bytes
static/textures/real/eee_banner.jpg                            15,807 bytes
static/textures/real/floor_real.jpg                            43,299 bytes
static/textures/real/glass_real.jpg                            27,664 bytes
static/textures/real/kalam_banner.jpg                          13,145 bytes
static/textures/real/lift_real.jpg                             23,350 bytes
static/textures/real/mca_banner.jpg                            19,233 bytes
static/textures/real/wall_real.jpg                             34,960 bytes
static/textures.js                                             12,536 bytes
static/tour.css                                                16,036 bytes
static/tour.js                                                 23,315 bytes
static/vendor/pannellum.css                                     9,677 bytes
static/vendor/pannellum.js                                     56,249 bytes
static/vendor/piexif.js                                        78,998 bytes
static/vendor/three/addons/controls/OrbitControls.js           32,250 bytes
static/vendor/three/three.module.js                         1,284,652 bytes
templates/index.html                                            8,324 bytes
templates/tour.html                                             6,342 bytes
```

> **Note:** All third-party libraries (`pannellum.js`, `pannellum.css`, `piexif.js`, `three.module.js`, `OrbitControls.js`) are served locally from `static/vendor/`. **Zero external CDNs** are loaded by `/tour` or `/`.

---

## 2. How to Run (Windows PowerShell)

```powershell
cd "c:\Users\dimpu\OneDrive\Desktop\360 NAVIGATION SYSTEM"
python app.py
```

- **Street View 360° Walkthrough:** `http://127.0.0.1:5000/tour`
- **Tour JSON API:** `http://127.0.0.1:5000/api/tour`
- **3D Digital Twin + 360° Overlay:** `http://127.0.0.1:5000/`
- **Graph API:** `http://127.0.0.1:5000/api/floor4`
- **Health Check:** `http://127.0.0.1:5000/health`

---

## 3. Panorama Format & Projection Caveat

- **Original uploads are cylindrical sweeps (NOT full 2:1 spherical 360° photos):** All 33 original phone uploads range from **`0.75:1 to 5.33:1`**.
- Every Floor-4 panorama in `static/panoramas/` (`37` files, `31` unique sweeps) is vertically padded to **`2048×1024`** (`170–285 KB` each); `data/pannellum_tour.json` uses `haov: 360, vaov: 180` on the padded canvas plus `minPitch`/`maxPitch` clamped from each scene's real `sourceVaov` (`67.5°–126.0°`).
- **5 unused legacy 4K demo files** (`ai_block.jpg`, `auditorium.jpg`, `central_library.jpg`, `central_quad.jpg`, `main_gate.jpg`, `1.5–2.2 MB` each) remain in `static/panoramas/` and are unused by `/tour`.

---

## 4. Scene Data (37 Scenes, 31 Unique Photos)

**Shared panorama groups:**
- `A-41, A-42`
- `B-41A, B-41B`
- `BOARD_ROOM, MEETING_HALL`
- `C-43, J_N`
- `COURTYARD, G-04`
- `E-41B, E-42`

| Scene ID | Short Name | Block | Room Type | Plan (x, y) | Panorama | Source `vaov` | Pitch Clamp | Shared With | Links |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `B-44` | B-44 | Vayu Block | Lecture Hall | (140, 185) | `B-44.jpg` | 81.7° | -29.4°..29.4° | — | 1 |
| `B-43` | B-43 | Vayu Block | Lecture Hall | (180, 232) | `B-43.jpg` | 75.4° | -27.1°..27.1° | — | 2 |
| `B-42` | B-42 | Vayu Block | Lecture Hall | (225, 282) | `B-42.jpg` | 112.5° | -40.0°..40.0° | — | 2 |
| `B-41B` | B-41(B) | Vayu Block | Ladies Toilets | (260, 322) | `B-41B.jpg` | 84.6° | -30.5°..30.5° | B-41A | 2 |
| `B-41A` | B-41(A) | Vayu Block | Gents Toilets | (278, 345) | `B-41A.jpg` | 84.6° | -30.5°..30.5° | B-41B | 2 |
| `C-41` | C-41 | Prudhvi Block | Electrical Circuits Lab | (368, 368) | `C-41.jpg` | 126.0° | -40.0°..40.0° | — | 3 |
| `C-42` | C-42 | Prudhvi Block | Electrical Measurements Lab | (405, 330) | `C-42.jpg` | 97.6° | -35.1°..35.1° | — | 2 |
| `C-43` | C-43 | Prudhvi Block | Control Systems Lab | (442, 292) | `C-43.jpg` | 87.4° | -31.5°..31.5° | J_N | 3 |
| `D-41` | D-41 | Teja Block | Lecture Hall | (522, 196) | `D-41.jpg` | 87.4° | -31.5°..31.5° | — | 2 |
| `D-42` | D-42 | Teja Block | Lecture Hall | (572, 248) | `D-42.jpg` | 86.8° | -31.2°..31.2° | — | 2 |
| `D-43` | D-43 | Teja Block | Lecture Hall | (622, 298) | `D-43.jpg` | 87.9° | -31.6°..31.6° | — | 2 |
| `D-44` | D-44 | Teja Block | Lecture Hall | (672, 348) | `D-44.jpg` | 88.6° | -31.9°..31.9° | — | 2 |
| `LIFT` | Lift | Teja Block | Elevator (Step-Free) | (682, 412) | `LIFT.jpg` | 87.9° | -31.6°..31.6° | — | 3 |
| `E-44` | E-44 | Varun Block | MCA Staff Room | (916, 194) | `E-44.jpg` | 85.6° | -30.8°..30.8° | — | 1 |
| `E-43` | E-43 | Varun Block | Lecture Hall | (876, 238) | `E-43.jpg` | 81.7° | -29.4°..29.4° | — | 2 |
| `E-42` | E-42 | Varun Block | Lecture Hall | (836, 282) | `E-42.jpg` | 81.2° | -29.2°..29.2° | E-41B | 2 |
| `E-41B` | E-41(B) | Varun Block | Ladies Toilets | (802, 322) | `E-41B.jpg` | 81.2° | -29.2°..29.2° | E-42 | 2 |
| `E-41A` | E-41(A) | Varun Block | Gents Toilet | (782, 342) | `E-41A.jpg` | 84.6° | -30.5°..30.5° | — | 2 |
| `AB-04` | AB-04 | Central Hubs | Computer Programming Hall | (248, 498) | `AB-04.jpg` | 72.6° | -26.1°..26.1° | — | 3 |
| `EF-04` | EF-04 | Central Hubs | Drawing Hall | (806, 496) | `EF-04.jpg` | 75.4° | -27.1°..27.1° | — | 2 |
| `COURTYARD` | Courtyard | Central Hubs | Open to Sky Atrium | (526, 478) | `COURTYARD.jpg` | 84.6° | -30.5°..30.5° | G-04 | 7 |
| `G-04` | G-04 | G-Block | Abdul Kalam Center | (525, 762) | `G-04.jpg` | 84.6° | -30.5°..30.5° | COURTYARD | 2 |
| `BOARD_ROOM` | Board Room | G-Block | Executive Board Room | (650, 648) | `BOARD_ROOM.jpg` | 87.4° | -31.5°..31.5° | MEETING_HALL | 3 |
| `MEETING_HALL` | Meeting Hall | G-Block | Conference Meeting Hall | (678, 675) | `MEETING_HALL.jpg` | 87.4° | -31.5°..31.5° | BOARD_ROOM | 2 |
| `A-41` | A-41 | Aakash Block | IT Staff Room | (268, 648) | `A-41.jpg` | 83.8° | -30.2°..30.2° | A-42 | 2 |
| `A-42` | A-42 | Aakash Block | Lecture Hall | (220, 700) | `A-42.jpg` | 83.8° | -30.2°..30.2° | A-41 | 2 |
| `A-43` | A-43 | Aakash Block | Lecture Hall | (166, 760) | `A-43.jpg` | 86.8° | -31.2°..31.2° | — | 2 |
| `A-44` | A-44 | Aakash Block | Lecture Hall | (108, 825) | `A-44.jpg` | 88.6° | -31.9°..31.9° | — | 1 |
| `F-41` | F-41 | Agni Block | Lecture Hall | (788, 668) | `F-41.jpg` | 67.5° | -24.3°..24.3° | — | 2 |
| `F-42` | F-42 | Agni Block | Lecture Hall | (838, 725) | `F-42.jpg` | 73.8° | -26.6°..26.6° | — | 2 |
| `F-43` | F-43 | Agni Block | Lecture Hall | (890, 782) | `F-43.jpg` | 125.7° | -40.0°..40.0° | — | 2 |
| `F-44` | F-44 | Agni Block | Lecture Hall | (950, 845) | `F-44.jpg` | 123.2° | -40.0°..40.0° | — | 1 |
| `J_NW` | NW Corridor | Corridor | 3.66m Junction | (312, 434) | `J_NW.jpg` | 86.1° | -31.0°..31.0° | — | 5 |
| `J_N` | North Link | Corridor | Open-to-Sky Link | (478, 250) | `J_N.jpg` | 87.4° | -31.5°..31.5° | C-43 | 2 |
| `J_NE` | Lift Lobby | Corridor | 3.66m Lift Junction | (740, 440) | `J_NE.jpg` | 83.8° | -30.2°..30.2° | — | 4 |
| `J_SW` | SW Corridor | Corridor | 3.66m Junction | (312, 574) | `J_SW.jpg` | 83.3° | -30.0°..30.0° | — | 4 |
| `J_SE` | SE Corridor | Corridor | 3.66m Junction | (734, 586) | `J_SE.jpg` | 77.7° | -28.0°..28.0° | — | 5 |

---

## 5. Link Data (45 Undirected / 90 Directed Links)

| # | From | To | Dist (m) | Corridor Type | Stairs | Crowded | Bearing (A→B) | Bearing (B→A) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `B-44` | `B-43` | 10 | `wide_3_66m` | No | No | 131.4° | 311.4° |
| 2 | `B-43` | `B-42` | 10 | `wide_3_66m` | No | No | 129.8° | 309.8° |
| 3 | `B-42` | `B-41B` | 9 | `wide_3_66m` | No | Yes | 130.6° | 310.6° |
| 4 | `B-41B` | `B-41A` | 5 | `cabin_aisle` | No | Yes | 133.8° | 313.8° |
| 5 | `B-41A` | `J_NW` | 12 | `wide_3_66m` | No | No | 153.0° | 333.0° |
| 6 | `C-41` | `J_NW` | 14 | `wide_3_66m` | No | No | 228.5° | 48.5° |
| 7 | `C-41` | `C-42` | 9 | `wide_3_66m` | No | No | 52.4° | 232.4° |
| 8 | `C-41` | `COURTYARD` | 21 | `courtyard` | No | No | 117.6° | 297.6° |
| 9 | `C-42` | `C-43` | 9 | `wide_3_66m` | No | No | 52.4° | 232.4° |
| 10 | `C-43` | `J_N` | 10 | `courtyard` | No | No | 48.8° | 228.8° |
| 11 | `C-43` | `COURTYARD` | 25 | `courtyard` | Yes | Yes | 148.9° | 328.9° |
| 12 | `D-41` | `J_N` | 12 | `wide_3_66m` | No | No | 227.4° | 47.4° |
| 13 | `D-41` | `D-42` | 11 | `wide_3_66m` | No | No | 128.0° | 308.0° |
| 14 | `D-42` | `D-43` | 11 | `wide_3_66m` | No | No | 126.9° | 306.9° |
| 15 | `D-43` | `D-44` | 11 | `wide_3_66m` | No | No | 126.9° | 306.9° |
| 16 | `D-44` | `LIFT` | 10 | `lift` | No | No | 168.2° | 348.2° |
| 17 | `LIFT` | `J_NE` | 10 | `lift` | No | No | 109.9° | 289.9° |
| 18 | `LIFT` | `COURTYARD` | 22 | `courtyard` | Yes | Yes | 252.4° | 72.4° |
| 19 | `E-44` | `E-43` | 10 | `wide_3_66m` | No | No | 230.5° | 50.5° |
| 20 | `E-43` | `E-42` | 10 | `wide_3_66m` | No | No | 230.5° | 50.5° |
| 21 | `E-42` | `E-41B` | 9 | `wide_3_66m` | No | No | 228.6° | 48.6° |
| 22 | `E-41B` | `E-41A` | 5 | `cabin_aisle` | No | Yes | 233.1° | 53.1° |
| 23 | `E-41A` | `J_NE` | 14 | `wide_3_66m` | No | No | 209.7° | 29.7° |
| 24 | `AB-04` | `J_NW` | 12 | `wide_3_66m` | No | No | 53.1° | 233.1° |
| 25 | `AB-04` | `J_SW` | 13 | `wide_3_66m` | No | No | 131.7° | 311.7° |
| 26 | `AB-04` | `COURTYARD` | 24 | `courtyard` | Yes | Yes | 86.9° | 266.9° |
| 27 | `EF-04` | `J_NE` | 13 | `wide_3_66m` | No | No | 302.5° | 122.5° |
| 28 | `EF-04` | `J_SE` | 15 | `wide_3_66m` | No | No | 226.8° | 46.8° |
| 29 | `COURTYARD` | `BOARD_ROOM` | 24 | `courtyard` | Yes | Yes | 135.8° | 315.8° |
| 30 | `COURTYARD` | `J_NW` | 28 | `wide_3_66m` | No | No | 278.8° | 98.8° |
| 31 | `COURTYARD` | `J_SE` | 28 | `wide_3_66m` | No | No | 111.3° | 291.3° |
| 32 | `G-04` | `J_SW` | 36 | `cabin_aisle` | No | No | 303.5° | 123.5° |
| 33 | `G-04` | `MEETING_HALL` | 26 | `cabin_aisle` | No | No | 66.9° | 246.9° |
| 34 | `BOARD_ROOM` | `J_SE` | 14 | `wide_3_66m` | No | No | 61.0° | 241.0° |
| 35 | `BOARD_ROOM` | `MEETING_HALL` | 6 | `cabin_aisle` | No | No | 125.9° | 305.9° |
| 36 | `A-41` | `J_SW` | 12 | `wide_3_66m` | No | No | 38.4° | 218.4° |
| 37 | `A-41` | `A-42` | 11 | `wide_3_66m` | No | No | 230.9° | 50.9° |
| 38 | `A-42` | `A-43` | 11 | `wide_3_66m` | No | No | 230.2° | 50.2° |
| 39 | `A-43` | `A-44` | 11 | `wide_3_66m` | No | No | 230.0° | 50.0° |
| 40 | `F-41` | `J_SE` | 15 | `wide_3_66m` | No | No | 318.7° | 138.7° |
| 41 | `F-41` | `F-42` | 11 | `wide_3_66m` | No | No | 130.5° | 310.5° |
| 42 | `F-42` | `F-43` | 11 | `wide_3_66m` | No | No | 129.4° | 309.4° |
| 43 | `F-43` | `F-44` | 12 | `wide_3_66m` | No | No | 128.2° | 308.2° |
| 44 | `J_NW` | `J_SW` | 22 | `wide_3_66m` | No | No | 180.0° | 0.0° |
| 45 | `J_NE` | `J_SE` | 22 | `wide_3_66m` | No | No | 183.1° | 3.1° |

---

## 6. Features Status & Recent 3D Fixes

### Working (Verified Live via Chrome DevTools MCP)
- **Single-file Pannellum multi-scene tour** (`/tour`, `/api/tour`), ground chevron arrows, fade transitions + heading preservation (`targetYaw`/`northOffset`), interactive Floor-4 minimap, Dijkstra `"Go to room"` search (`Fastest` / `Step-Free`) highlighting only the next arrow, mobile layout (`390×844`), 100% offline.
- **3D Digital Twin (`/`, `?v=cm-3`):**
  - Replaced stretched jet-black lower plinth walls (`fixExtrudeWallUVs` was missing on `plinth`) with a multi-story cream + sky-blue + window **`createLowerFloorsFacadeTexture()`** facade across Floors 1–3.
  - Added seamless SW & SE junction floor aprons closing the foreground V-cracks between `AB-04`/`A-41`/`G-04` and `EF-04`/`F-41`/`G-04`.
  - Added sky-blue concrete parapets, dark granite caps, black iron safety rails with vertical balusters, and white columns framing both `OPEN TO SKY` shafts beside `G-04` (with ground-level green lawns at `y = -12.7`).
  - Upgraded the **4th-floor roof slab** (`walkOnlyGroup`, visible in `3D Walk`, hidden in cutaway `3D Map`/`Plan`) to a thick `0.42 m` concrete slab + bright soffit underside across all corridors AND `0.52 m` roof caps spanning over all 29 rooms.
  - Repositioned `DEPARTMENT OF MASTER IN COMPUTER APP.` banner cleanly onto the `EF-04 → F-41` corridor portal (`1214, 650, -49°`) and grounded **every** arch banner with real white masonry pillars & header beams.
  - Refined `createGlassHallTexture()` on `G-04` to clean cream pilasters + tinted architectural glass panels and solid cream upper bands on `INNER` (`Board Room`, `Meeting Hall`, `Server Room`).

### Known Limitations
- Cylindrical uploads (not full `2:1` spherical 360°), `6` shared panorama pairs, `5` unused legacy 4K demo JPEGs, indoor GPS drift (requires user gesture on `/`).

---

## 7. Errors Encountered & Resolved

1. Dual Flask process collision on port 5000 (resolved).
2. Unprompted geolocation console warning on load (resolved).
3. `ExtrudeGeometry` UV stretching, corridor-wall gaps, `C-43` orientation, `D-41` pillar, Lift staircase placement, `EEE` banner positions (resolved).
4. `/tour`: Pannellum title overlap, minimap `4:3` letterboxing, hidden `.sv-next-tag` selector, mobile toast overlap (all resolved).
5. `/`: Missing walls/parapets + jet-black unmapped plinth voids at SW/SE `G-04` lightwells, floating `MCA` banner, thin/gapped 4th-floor roof slab, vertical curtain-stripe texture on `G-04`/`Board Room` (all resolved in `?v=cm-3`).
6. **Final console verification:** `0` errors and `0` warnings on both `/` and `/tour`.

---

## 8. Full Source Code

### `app.py` (129 lines, 3,668 bytes)

```python
import json
from pathlib import Path
from flask import Flask, jsonify, render_template, send_from_directory

BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "data" / "floor4_graph.json"
TOUR_FILE = BASE_DIR / "data" / "pannellum_tour.json"
PANORAMA_DIR = BASE_DIR / "static" / "panoramas"
STATIC_DIR = BASE_DIR / "static"

BLOCK_ORDER = [
    "Vayu Block",
    "Prudhvi Block",
    "Teja Block",
    "Varun Block",
    "Central Hubs",
    "G-Block",
    "Aakash Block",
    "Agni Block",
    "Corridor",
]

app = Flask(__name__)
app.config["TEMPLATES_AUTO_RELOAD"] = True
app.config["SEND_FILE_MAX_AGE_DEFAULT"] = 0


@app.after_request
def no_cache(response):
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    response.headers["Pragma"] = "no-cache"
    return response


def load_floor4_graph():
    with open(DATA_FILE, "r", encoding="utf-8") as f:
        graph = json.load(f)

    nodes = {}
    checklist = []

    for node_id, node in graph["nodes"].items():
        item = dict(node)
        custom_candidates = [
            f"{node_id}.jpg",
            f"{node_id.lower()}.jpg",
            f"{node_id.replace('-', '_').lower()}.jpg",
        ]
        chosen_panorama = None
        has_custom = False
        expected_file = f"{node_id.lower()}.jpg"

        for fname in custom_candidates:
            candidate = PANORAMA_DIR / fname
            if candidate.exists() and candidate.stat().st_size > 10_000:
                chosen_panorama = f"/static/panoramas/{fname}"
                has_custom = True
                expected_file = fname
                break

        if not chosen_panorama:
            default_local = Path(node["panorama"]).name
            if (PANORAMA_DIR / default_local).exists() and (PANORAMA_DIR / default_local).stat().st_size > 10_000:
                chosen_panorama = node["panorama"]
            else:
                chosen_panorama = node["fallbackPanorama"]

        item["panorama"] = chosen_panorama
        item["hasCustomPanorama"] = has_custom
        item["expectedPanoramaFile"] = expected_file
        nodes[node_id] = item

    for block_name in BLOCK_ORDER:
        block_nodes = [
            n for n in nodes.values()
            if n.get("block") == block_name
        ]
        block_nodes.sort(key=lambda x: x["shortName"])
        for n in block_nodes:
            checklist.append({
                "id": n["id"],
                "name": n["shortName"],
                "block": n["block"],
                "roomType": n["roomType"],
                "isJunction": bool(n.get("isJunction")),
                "file": n["expectedPanoramaFile"],
                "ready": n["hasCustomPanorama"],
            })

    graph["nodes"] = nodes
    graph["photoChecklist"] = checklist
    graph["floorPlanExists"] = (STATIC_DIR / "floor4_plan.jpg").exists()
    return graph


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/tour")
def tour():
    return render_template("tour.html")


@app.route("/api/floor4")
def api_floor4():
    return jsonify(load_floor4_graph())


@app.route("/api/tour")
def api_tour():
    with open(TOUR_FILE, "r", encoding="utf-8") as f:
        return jsonify(json.load(f))


@app.route("/static/panoramas/<path:filename>")
def serve_panorama(filename):
    return send_from_directory(PANORAMA_DIR, filename)


@app.route("/health")
def health():
    return jsonify({"status": "ok", "app": "VIIT 360° Smart Navigator"})


if __name__ == "__main__":
    print("Starting VIIT 360° Smart Navigator on http://127.0.0.1:5000 ...")
    app.run(host="127.0.0.1", port=5000, debug=False)

```

### `templates/tour.html` (122 lines, 6,342 bytes)

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <title>VIIT Floor-4 — Street View 360° Walkthrough</title>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%23050505'/%3E%3Ccircle cx='16' cy='16' r='8' fill='%2300e676'/%3E%3C/svg%3E" />
  <link rel="stylesheet" href="{{ url_for('static', filename='vendor/pannellum.css') }}" />
  <link rel="stylesheet" href="{{ url_for('static', filename='tour.css') }}?v=sv-3" />
</head>
<body>
  <!-- Full-Viewport Pannellum 360° Walkthrough -->
  <div id="tourPano" class="tour-pano" aria-label="VIIT Fourth Floor 360 degree Street View walkthrough"></div>

  <!-- Top HUD: Brand + "Go to room" Search + Mode Switch -->
  <header class="sv-top">
    <div class="sv-brand glass-pill">
      <span class="sv-dot" aria-hidden="true"></span>
      <div class="sv-brand-text">
        <strong>VIIT 4F</strong>
        <span>Street View</span>
      </div>
      <a href="/" class="sv-link-chip" title="Back to 3D Digital Twin view">3D View</a>
    </div>

    <div class="sv-search-wrap">
      <div class="sv-search glass-pill">
        <svg class="sv-search-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7"></circle>
          <line x1="20" y1="20" x2="16.2" y2="16.2"></line>
        </svg>
        <input
          id="roomSearch"
          type="text"
          autocomplete="off"
          placeholder="Go to room (e.g. D-41, Board Room, Lift)..."
          aria-label="Search destination room"
          aria-expanded="false"
          aria-controls="searchResults"
        />
        <button id="clearSearchBtn" class="sv-icon-btn hidden" type="button" title="Clear destination" aria-label="Clear destination">&times;</button>
      </div>
      <ul id="searchResults" class="sv-results glass-card hidden" role="listbox" aria-label="Matching rooms"></ul>
    </div>

    <div class="sv-mode-group glass-pill" role="group" aria-label="Route mode">
      <button id="modeFastest" class="sv-mode-btn active" type="button" data-mode="fastest">Fastest</button>
      <button id="modeStepFree" class="sv-mode-btn" type="button" data-mode="step_free">Step-Free</button>
    </div>
  </header>

  <!-- Active Route Banner (shown when navigating to a destination) -->
  <div id="routeBanner" class="sv-route-banner glass-card hidden" role="status" aria-live="polite">
    <div class="sv-route-main">
      <span id="routeStatusDot" class="sv-route-dot" aria-hidden="true"></span>
      <div>
        <div id="routeTitle" class="sv-route-title">Route to Board Room</div>
        <div id="routeMeta" class="sv-route-meta mono">0 m · ~0 s</div>
      </div>
    </div>
    <div class="sv-route-actions">
      <button id="faceNextBtn" class="sv-action-btn sv-action-green" type="button" title="Turn view toward the next green arrow">Face Next</button>
      <button id="clearRouteBtn" class="sv-action-btn" type="button" title="End navigation">End</button>
    </div>
  </div>

  <!-- Bottom-Left Current Scene Card -->
  <section class="sv-location glass-card" aria-label="Current room details">
    <div class="sv-loc-top">
      <span id="sceneBlock" class="sv-block-tag">Central Hubs</span>
      <span id="sceneHeading" class="sv-heading mono">000° N</span>
    </div>
    <h1 id="sceneTitle" class="sv-loc-title">AB-04</h1>
    <p id="sceneDesc" class="sv-loc-desc">Loading tour data...</p>
    <div id="sceneNote" class="sv-loc-note hidden"></div>
    <div class="sv-loc-controls">
      <button id="zoomInBtn" class="sv-ctrl-btn" type="button" title="Zoom in" aria-label="Zoom in">+</button>
      <button id="zoomOutBtn" class="sv-ctrl-btn" type="button" title="Zoom out" aria-label="Zoom out">&minus;</button>
      <button id="resetViewBtn" class="sv-ctrl-btn" type="button" title="Reset camera pitch & zoom">Center</button>
      <button id="fullscreenBtn" class="sv-ctrl-btn" type="button" title="Toggle fullscreen">Full</button>
    </div>
  </section>

  <!-- Bottom-Right Interactive Floor-Plan Minimap -->
  <aside id="minimapCard" class="sv-minimap glass-card" aria-label="Floor 4 interactive minimap">
    <div class="sv-minimap-head">
      <span>FLOOR-4 MAP</span>
      <div class="sv-minimap-btns">
        <button id="expandMapBtn" class="sv-map-btn" type="button" title="Toggle larger minimap" aria-label="Toggle larger minimap">Expand</button>
        <button id="toggleMapBtn" class="sv-map-btn" type="button" title="Collapse or open minimap" aria-label="Collapse or open minimap">Hide</button>
      </div>
    </div>
    <div id="minimapBody" class="sv-minimap-body">
      <svg id="minimapSvg" viewBox="0 0 1000 1000" preserveAspectRatio="none" role="img" aria-label="Interactive VIIT Fourth Floor plan with clickable room dots">
        <image href="/static/floor4_plan.jpg" x="0" y="0" width="1000" height="1000" preserveAspectRatio="none" />
        <g id="mapEdges"></g>
        <polyline id="mapRouteLine" fill="none" />
        <g id="mapConeGroup"></g>
        <g id="mapNodes"></g>
      </svg>
      <div class="sv-map-hint">Click any dot to jump · Cone = view direction</div>
    </div>
  </aside>

  <!-- Mobile Floating Button to Re-open Collapsed Minimap -->
  <button id="openMapFab" class="sv-map-fab glass-pill hidden" type="button" aria-label="Open floor plan minimap">
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"></polygon>
      <line x1="9" y1="3" x2="9" y2="18"></line>
      <line x1="15" y1="6" x2="15" y2="21"></line>
    </svg>
    <span>Map</span>
  </button>

  <!-- Quick Toast Feedback -->
  <div id="svToast" class="sv-toast glass-pill hidden" role="status" aria-live="polite"></div>

  <!-- Local Offline Pannellum Library (Zero CDNs) -->
  <script src="{{ url_for('static', filename='vendor/pannellum.js') }}"></script>
  <script src="{{ url_for('static', filename='tour.js') }}?v=sv-2"></script>
</body>
</html>

```

### `static/tour.css` (864 lines, 16,036 bytes)

```css
:root {
  --bg: #050505;
  --glass: rgba(12, 14, 18, 0.72);
  --glass-strong: rgba(10, 12, 16, 0.88);
  --border: rgba(255, 255, 255, 0.14);
  --border-bright: rgba(255, 255, 255, 0.24);
  --text: #f4f7fb;
  --muted: rgba(235, 240, 248, 0.68);
  --green: #00e676;
  --green-soft: rgba(0, 230, 118, 0.2);
  --orange: #ff4d00;
  --shadow: 0 14px 40px rgba(0, 0, 0, 0.52);
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--bg);
  color: var(--text);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  touch-action: manipulation;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.hidden {
  display: none !important;
}

.tour-pano {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  background: var(--bg);
  z-index: 1;
}

/* Hide Pannellum's built-in info/controls so our OLED Street View HUD stays spotless */
.pnlm-panorama-info,
.pnlm-title-box,
.pnlm-author-box,
.pnlm-controls-container,
.pnlm-about-msg,
.pnlm-orientation-button {
  display: none !important;
}

.pnlm-compass {
  top: auto !important;
  bottom: 16px !important;
  left: 50% !important;
  right: auto !important;
  transform: translateX(-50%) scale(0.8);
  opacity: 0.72;
  pointer-events: none;
}

.pnlm-load-box {
  background: var(--glass-strong) !important;
  border: 1px solid var(--border) !important;
  border-radius: 14px !important;
  color: var(--text) !important;
  backdrop-filter: blur(18px);
}

.pnlm-lmsg {
  font-size: 13px !important;
}

.glass-pill {
  background: var(--glass);
  border: 1px solid var(--border);
  border-radius: 999px;
  backdrop-filter: blur(20px) saturate(150%);
  -webkit-backdrop-filter: blur(20px) saturate(150%);
  box-shadow: var(--shadow);
}

.glass-card {
  background: var(--glass);
  border: 1px solid var(--border);
  border-radius: 18px;
  backdrop-filter: blur(22px) saturate(150%);
  -webkit-backdrop-filter: blur(22px) saturate(150%);
  box-shadow: var(--shadow);
}

/* Top Navigation Bar */
.sv-top {
  position: fixed;
  top: max(12px, env(safe-area-inset-top));
  left: max(12px, env(safe-area-inset-left));
  right: max(12px, env(safe-area-inset-right));
  z-index: 30;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  pointer-events: none;
}

.sv-top > * {
  pointer-events: auto;
}

.sv-brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 6px 8px 6px 12px;
  flex-shrink: 0;
}

.sv-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--green);
  box-shadow: 0 0 12px var(--green);
  flex-shrink: 0;
}

.sv-brand-text {
  display: flex;
  align-items: baseline;
  gap: 6px;
  font-size: 13px;
  white-space: nowrap;
}

.sv-brand-text strong {
  font-weight: 700;
  letter-spacing: 0.02em;
}

.sv-brand-text span {
  color: var(--muted);
  font-size: 12px;
}

.sv-link-chip {
  text-decoration: none;
  color: var(--text);
  background: rgba(255, 255, 255, 0.09);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 999px;
  padding: 5px 11px;
  font-size: 12px;
  font-weight: 600;
  transition: background 0.16s ease, border-color 0.16s ease;
}

.sv-link-chip:hover {
  background: rgba(255, 255, 255, 0.18);
  border-color: var(--border-bright);
}

/* Search Bar */
.sv-search-wrap {
  position: relative;
  flex: 1 1 360px;
  max-width: 460px;
  min-width: 180px;
}

.sv-search {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px 6px 14px;
  height: 42px;
}

.sv-search-icon {
  color: var(--muted);
  flex-shrink: 0;
}

.sv-search input {
  width: 100%;
  background: transparent;
  border: none;
  outline: none;
  color: var(--text);
  font-size: 14px;
  min-width: 0;
}

.sv-search input::placeholder {
  color: rgba(235, 240, 248, 0.5);
}

.sv-icon-btn {
  border: none;
  background: rgba(255, 255, 255, 0.12);
  color: var(--text);
  width: 26px;
  height: 26px;
  border-radius: 50%;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.sv-results {
  position: absolute;
  top: 48px;
  left: 0;
  right: 0;
  list-style: none;
  margin: 0;
  padding: 6px;
  max-height: 310px;
  overflow-y: auto;
  z-index: 40;
}

.sv-result-item {
  width: 100%;
  border: none;
  background: transparent;
  color: var(--text);
  text-align: left;
  padding: 9px 12px;
  border-radius: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 13px;
}

.sv-result-item:hover,
.sv-result-item:focus-visible {
  background: rgba(0, 230, 118, 0.14);
  outline: none;
}

.sv-result-name {
  font-weight: 600;
}

.sv-result-block {
  font-size: 11px;
  color: var(--muted);
  white-space: nowrap;
}

.sv-result-empty {
  padding: 12px;
  color: var(--muted);
  font-size: 13px;
  text-align: center;
}

/* Mode Toggle */
.sv-mode-group {
  display: inline-flex;
  padding: 4px;
  gap: 4px;
  flex-shrink: 0;
}

.sv-mode-btn {
  border: none;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
  padding: 7px 12px;
  border-radius: 999px;
  cursor: pointer;
  transition: background 0.16s ease, color 0.16s ease;
  white-space: nowrap;
}

.sv-mode-btn.active {
  background: var(--green);
  color: #05110a;
}

/* Route Banner */
.sv-route-banner {
  position: fixed;
  top: 64px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 25;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 9px 12px 9px 14px;
  max-width: min(560px, calc(100vw - 24px));
  width: max-content;
  border-color: rgba(0, 230, 118, 0.42);
}

.sv-route-main {
  display: flex;
  align-items: center;
  gap: 10px;
}

.sv-route-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--green);
  box-shadow: 0 0 12px var(--green);
  flex-shrink: 0;
}

.sv-route-dot.arrived {
  background: var(--green);
  box-shadow: 0 0 16px var(--green);
}

.sv-route-title {
  font-size: 13px;
  font-weight: 700;
}

.sv-route-meta {
  font-size: 11px;
  color: var(--muted);
}

.sv-route-actions {
  display: flex;
  gap: 6px;
}

.sv-action-btn {
  border: 1px solid var(--border);
  background: rgba(255, 255, 255, 0.08);
  color: var(--text);
  font-size: 12px;
  font-weight: 600;
  border-radius: 999px;
  padding: 6px 11px;
  cursor: pointer;
  white-space: nowrap;
}

.sv-action-green {
  background: rgba(0, 230, 118, 0.18);
  border-color: rgba(0, 230, 118, 0.55);
  color: #b7ffda;
}

/* Bottom-Left Current Location Card */
.sv-location {
  position: fixed;
  left: max(12px, env(safe-area-inset-left));
  bottom: max(14px, env(safe-area-inset-bottom));
  z-index: 24;
  width: 280px;
  padding: 12px 14px;
}

.sv-loc-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}

.sv-block-tag {
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  font-weight: 700;
  color: var(--green);
}

.sv-heading {
  font-size: 11px;
  color: var(--muted);
}

.sv-loc-title {
  margin: 0 0 4px;
  font-size: 17px;
  font-weight: 700;
  line-height: 1.2;
}

.sv-loc-desc {
  margin: 0;
  font-size: 12px;
  line-height: 1.38;
  color: var(--muted);
}

.sv-loc-note {
  margin-top: 6px;
  padding: 4px 8px;
  border-radius: 8px;
  background: rgba(255, 77, 0, 0.14);
  border: 1px solid rgba(255, 77, 0, 0.36);
  color: #ffd0b8;
  font-size: 11px;
}

.sv-loc-controls {
  display: flex;
  gap: 6px;
  margin-top: 10px;
}

.sv-ctrl-btn {
  flex: 1;
  border: 1px solid var(--border);
  background: rgba(255, 255, 255, 0.07);
  color: var(--text);
  border-radius: 10px;
  height: 32px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.sv-ctrl-btn:hover {
  background: rgba(255, 255, 255, 0.16);
}

/* Bottom-Right Floor-Plan Minimap */
.sv-minimap {
  position: fixed;
  right: max(12px, env(safe-area-inset-right));
  bottom: max(14px, env(safe-area-inset-bottom));
  z-index: 26;
  width: 312px;
  padding: 10px;
  transition: width 0.2s ease;
}

.sv-minimap.expanded {
  width: min(560px, calc(100vw - 24px));
}

.sv-minimap-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--muted);
}

.sv-minimap-btns {
  display: flex;
  gap: 5px;
}

.sv-map-btn {
  border: 1px solid var(--border);
  background: rgba(255, 255, 255, 0.08);
  color: var(--text);
  border-radius: 999px;
  padding: 3px 9px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.sv-minimap-body {
  width: 100%;
}

#minimapSvg {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: 12px;
  background: #101318;
  border: 1px solid rgba(255, 255, 255, 0.12);
  overflow: hidden;
}

.sv-map-hint {
  margin-top: 6px;
  font-size: 10px;
  color: rgba(235, 240, 248, 0.56);
  text-align: center;
}

.map-edge {
  stroke: rgba(15, 23, 42, 0.42);
  stroke-width: 3.5;
  stroke-linecap: round;
}

.map-edge-stairs {
  stroke: rgba(255, 77, 0, 0.65);
  stroke-dasharray: 7 5;
}

#mapRouteLine {
  stroke: var(--green);
  stroke-width: 9;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 18 10;
  filter: drop-shadow(0 0 6px rgba(0, 230, 118, 0.95));
  animation: routeDash 1.1s linear infinite;
}

@keyframes routeDash {
  from {
    stroke-dashoffset: 56;
  }
  to {
    stroke-dashoffset: 0;
  }
}

.map-node-btn {
  cursor: pointer;
}

.map-node-dot {
  fill: rgba(20, 24, 30, 0.88);
  stroke: #ffffff;
  stroke-width: 3;
  transition: r 0.14s ease, fill 0.14s ease;
}

.map-node-dot.junction {
  fill: rgba(255, 255, 255, 0.7);
  stroke: rgba(20, 24, 30, 0.8);
  stroke-width: 2;
}

.map-node-btn:hover .map-node-dot {
  fill: #38bdf8;
  stroke: #ffffff;
  stroke-width: 4;
}

.map-node-dot.route-hop {
  fill: var(--green);
  stroke: #052e16;
  stroke-width: 3;
}

.map-node-dot.dest {
  fill: var(--orange);
  stroke: #ffffff;
  stroke-width: 4;
}

.map-node-dot.current {
  fill: var(--green);
  stroke: #ffffff;
  stroke-width: 4.5;
}

.map-current-pulse {
  fill: rgba(0, 230, 118, 0.34);
  stroke: rgba(0, 230, 118, 0.9);
  stroke-width: 2.5;
  transform-box: fill-box;
  transform-origin: center;
  animation: mapPulse 1.8s ease-out infinite;
  pointer-events: none;
}

@keyframes mapPulse {
  0% {
    transform: scale(0.75);
    opacity: 0.95;
  }
  100% {
    transform: scale(2.15);
    opacity: 0;
  }
}

.map-fov-cone {
  fill: rgba(0, 230, 118, 0.34);
  stroke: rgba(0, 230, 118, 0.88);
  stroke-width: 2.5;
  pointer-events: none;
}

/* Mobile Floating Map Re-open Button */
.sv-map-fab {
  position: fixed;
  right: max(12px, env(safe-area-inset-right));
  bottom: max(14px, env(safe-area-inset-bottom));
  z-index: 26;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 11px 16px;
  color: var(--text);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}

/* Custom Street View Ground Arrow Hotspots */
.pnlm-hotspot-base.sv-hotspot {
  width: auto !important;
  height: auto !important;
  margin: 0 !important;
  background: none !important;
  border: none !important;
  box-shadow: none !important;
  visibility: visible !important;
  cursor: pointer;
}

/* Hide Pannellum's default direct-child tooltip popup text (keep our own .sv-next-tag span!) */
.pnlm-hotspot-base.sv-hotspot > span {
  display: none !important;
}

.sv-arrow-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  transform: translate(-50%, -50%);
  user-select: none;
  pointer-events: auto;
}

.sv-ground-arrow {
  width: 66px;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: rgba(15, 23, 32, 0.56);
  border: 2px solid rgba(255, 255, 255, 0.82);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45);
  transform: perspective(160px) rotateX(50deg);
  transition: transform 0.16s ease, background 0.16s ease, border-color 0.16s ease;
}

.sv-ground-arrow svg {
  width: 34px;
  height: 34px;
  stroke: #ffffff;
  fill: none;
  stroke-width: 3.2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.sv-arrow-wrap:hover .sv-ground-arrow {
  transform: perspective(160px) rotateX(44deg) scale(1.14);
  background: rgba(0, 230, 118, 0.34);
  border-color: var(--green);
}

.sv-arrow-label {
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(8, 10, 14, 0.82);
  border: 1px solid rgba(255, 255, 255, 0.22);
  color: #f8fafc;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
  letter-spacing: 0.01em;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
}

/* Stair indicator accent when NOT the active route arrow */
.sv-arrow-wrap.is-stairs .sv-ground-arrow {
  border-color: rgba(255, 130, 70, 0.9);
}

.sv-arrow-wrap.is-stairs .sv-arrow-label {
  border-color: rgba(255, 77, 0, 0.55);
  color: #ffd3bd;
}

/* Highlighted NEXT ARROW along Dijkstra shortest path */
.sv-arrow-wrap.is-next .sv-ground-arrow {
  width: 82px;
  height: 64px;
  background: rgba(0, 230, 118, 0.34);
  border: 3px solid var(--green);
  box-shadow:
    0 0 0 6px rgba(0, 230, 118, 0.22),
    0 0 28px rgba(0, 230, 118, 0.85);
  animation: nextArrowPulse 1.25s ease-in-out infinite;
}

.sv-arrow-wrap.is-next .sv-ground-arrow svg {
  width: 42px;
  height: 42px;
  stroke: var(--green);
  filter: drop-shadow(0 0 6px rgba(0, 230, 118, 0.9));
}

.sv-arrow-wrap.is-next .sv-arrow-label {
  background: var(--green);
  border-color: #d8ffeb;
  color: #04150c;
  font-size: 12px;
  font-weight: 800;
  box-shadow: 0 0 18px rgba(0, 230, 118, 0.65);
}

.sv-next-tag {
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.1em;
  color: #04150c;
  background: var(--green);
  padding: 2px 8px;
  border-radius: 999px;
  box-shadow: 0 0 14px rgba(0, 230, 118, 0.75);
}

@keyframes nextArrowPulse {
  0%,
  100% {
    transform: perspective(160px) rotateX(48deg) scale(1);
    box-shadow:
      0 0 0 4px rgba(0, 230, 118, 0.22),
      0 0 24px rgba(0, 230, 118, 0.75);
  }
  50% {
    transform: perspective(160px) rotateX(45deg) scale(1.13);
    box-shadow:
      0 0 0 12px rgba(0, 230, 118, 0.08),
      0 0 38px rgba(0, 230, 118, 0.95);
  }
}

/* Toast Notification */
.sv-toast {
  position: fixed;
  top: 126px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 50;
  padding: 8px 16px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text);
  pointer-events: none;
}

/* Mobile Responsive Layout */
@media (max-width: 768px) {
  .sv-top {
    flex-wrap: wrap;
    gap: 8px;
  }

  .sv-brand {
    padding: 5px 7px 5px 10px;
  }

  .sv-brand-text span {
    display: none;
  }

  .sv-mode-group {
    margin-left: auto;
  }

  .sv-mode-btn {
    padding: 6px 10px;
    font-size: 11px;
  }

  .sv-search-wrap {
    order: 3;
    flex: 1 1 100%;
    max-width: 100%;
  }

  .sv-search {
    height: 44px;
  }

  .sv-route-banner {
    top: 108px;
    width: calc(100vw - 24px);
    padding: 8px 10px;
  }

  .sv-toast {
    top: auto;
    bottom: 192px;
    max-width: calc(100vw - 24px);
    text-align: center;
  }

  .sv-location {
    width: auto;
    right: 88px;
    left: max(10px, env(safe-area-inset-left));
    bottom: max(10px, env(safe-area-inset-bottom));
    padding: 10px 12px;
  }

  .sv-loc-desc {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .sv-ctrl-btn {
    height: 36px;
  }

  .sv-minimap {
    left: 10px;
    right: 10px;
    width: auto;
    bottom: max(10px, env(safe-area-inset-bottom));
  }

  .sv-minimap.expanded {
    width: auto;
  }

  .sv-ground-arrow {
    width: 72px;
    height: 56px;
  }

  .sv-arrow-wrap.is-next .sv-ground-arrow {
    width: 88px;
    height: 68px;
  }

  .pnlm-compass {
    display: none !important;
  }
}

```

### `static/tour.js` (698 lines, 23,315 bytes)

```javascript
/* VIIT Floor-4 — Google Street View-style 360° Walkthrough
 * Uses ONLY local offline assets (/static/vendor/pannellum.js + /api/tour).
 */
(function () {
  "use strict";

  const WALK_SPEED_MPS = 1.3;
  const SVG_NS = "http://www.w3.org/2000/svg";

  let tourData = null;
  let viewer = null;
  let currentSceneId = null;
  let routeMode = "fastest";
  let destinationId = null;
  let activeRoute = null; // { path: string[], dist: number, stairsCount: number }
  let toastTimer = null;
  let coneRaf = null;
  let lastConeKey = "";

  const dom = {
    pano: document.getElementById("tourPano"),
    roomSearch: document.getElementById("roomSearch"),
    clearSearchBtn: document.getElementById("clearSearchBtn"),
    searchResults: document.getElementById("searchResults"),
    modeBtns: Array.from(document.querySelectorAll(".sv-mode-btn")),
    routeBanner: document.getElementById("routeBanner"),
    routeStatusDot: document.getElementById("routeStatusDot"),
    routeTitle: document.getElementById("routeTitle"),
    routeMeta: document.getElementById("routeMeta"),
    faceNextBtn: document.getElementById("faceNextBtn"),
    clearRouteBtn: document.getElementById("clearRouteBtn"),
    sceneBlock: document.getElementById("sceneBlock"),
    sceneHeading: document.getElementById("sceneHeading"),
    sceneTitle: document.getElementById("sceneTitle"),
    sceneDesc: document.getElementById("sceneDesc"),
    sceneNote: document.getElementById("sceneNote"),
    zoomInBtn: document.getElementById("zoomInBtn"),
    zoomOutBtn: document.getElementById("zoomOutBtn"),
    resetViewBtn: document.getElementById("resetViewBtn"),
    fullscreenBtn: document.getElementById("fullscreenBtn"),
    minimapCard: document.getElementById("minimapCard"),
    expandMapBtn: document.getElementById("expandMapBtn"),
    toggleMapBtn: document.getElementById("toggleMapBtn"),
    openMapFab: document.getElementById("openMapFab"),
    mapEdges: document.getElementById("mapEdges"),
    mapRouteLine: document.getElementById("mapRouteLine"),
    mapConeGroup: document.getElementById("mapConeGroup"),
    mapNodes: document.getElementById("mapNodes"),
    toast: document.getElementById("svToast"),
  };

  function el(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        node.setAttribute(k, String(v));
      }
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function showToast(msg, ms = 2400) {
    dom.toast.textContent = msg;
    dom.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => dom.toast.classList.add("hidden"), ms);
  }

  function normalizeDeg(deg) {
    return ((deg % 360) + 360) % 360;
  }

  function compassLabel(deg) {
    const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    return dirs[Math.round(normalizeDeg(deg) / 45) % 8];
  }

  function formatHeading(deg) {
    const d = Math.round(normalizeDeg(deg));
    return `${String(d).padStart(3, "0")}° ${compassLabel(d)}`;
  }

  /* ---------- Dijkstra Shortest Path ---------- */
  function edgeWeight(hs, mode) {
    const base = Number(hs.dist_m) || 8;
    if (mode === "step_free") {
      if (hs.stairs) return Infinity;
      return base + (hs.crowded ? 2.5 : 0);
    }
    // Fastest
    return base + (hs.stairs ? 1.5 : 0);
  }

  function dijkstra(startId, goalId, mode) {
    if (!tourData || !tourData.scenes[startId] || !tourData.scenes[goalId]) {
      return null;
    }
    if (startId === goalId) {
      return { path: [startId], dist: 0, stairsCount: 0 };
    }

    const scenes = tourData.scenes;
    const dist = {};
    const realDist = {};
    const stairsMap = {};
    const prev = {};
    const unvisited = new Set(Object.keys(scenes));

    for (const id of unvisited) {
      dist[id] = Infinity;
      realDist[id] = Infinity;
      stairsMap[id] = 0;
    }
    dist[startId] = 0;
    realDist[startId] = 0;

    while (unvisited.size > 0) {
      let u = null;
      let best = Infinity;
      for (const id of unvisited) {
        if (dist[id] < best) {
          best = dist[id];
          u = id;
        }
      }
      if (u === null || best === Infinity) break;
      if (u === goalId) break;
      unvisited.delete(u);

      const hotspots = scenes[u].hotSpots || [];
      for (const hs of hotspots) {
        const v = hs.sceneId;
        if (!unvisited.has(v)) continue;
        const w = edgeWeight(hs, mode);
        if (!Number.isFinite(w)) continue;
        const alt = dist[u] + w;
        if (alt < dist[v]) {
          dist[v] = alt;
          realDist[v] = realDist[u] + (Number(hs.dist_m) || 8);
          stairsMap[v] = stairsMap[u] + (hs.stairs ? 1 : 0);
          prev[v] = u;
        }
      }
    }

    if (!Number.isFinite(dist[goalId])) {
      return null;
    }
    const path = [];
    let cur = goalId;
    while (cur !== undefined) {
      path.unshift(cur);
      if (cur === startId) break;
      cur = prev[cur];
    }
    return {
      path,
      dist: Math.round(realDist[goalId]),
      stairsCount: stairsMap[goalId],
    };
  }

  function nextHopId() {
    if (!activeRoute || activeRoute.path.length < 2) return null;
    return activeRoute.path[1];
  }

  /* ---------- Custom Ground Arrow Hotspots ---------- */
  function buildHotspotTooltip(hotSpotDiv, args) {
    hotSpotDiv.classList.add("sv-hotspot");
    hotSpotDiv.dataset.target = args.sceneId;

    const wrap = document.createElement("div");
    wrap.className = "sv-arrow-wrap";
    if (args.stairs) wrap.classList.add("is-stairs");
    wrap.dataset.target = args.sceneId;

    const nextTag = document.createElement("span");
    nextTag.className = "sv-next-tag hidden";
    nextTag.textContent = "NEXT";
    wrap.appendChild(nextTag);

    const arrow = document.createElement("div");
    arrow.className = "sv-ground-arrow";
    arrow.innerHTML =
      '<svg viewBox="0 0 40 40" aria-hidden="true">' +
      '<polyline points="8,27 20,13 32,27"></polyline>' +
      '<polyline points="12,35 20,25 28,35" opacity="0.58"></polyline>' +
      "</svg>";
    wrap.appendChild(arrow);

    const label = document.createElement("div");
    label.className = "sv-arrow-label";
    label.textContent = args.stairs
      ? `Stairs → ${args.targetName} (${args.dist_m}m)`
      : `${args.targetName} · ${args.dist_m}m`;
    wrap.appendChild(label);

    hotSpotDiv.appendChild(wrap);
    applyNextArrowHighlight();
  }

  function applyNextArrowHighlight() {
    const hop = nextHopId();
    const wraps = document.querySelectorAll(".sv-arrow-wrap");
    wraps.forEach((w) => {
      const isNext = Boolean(hop && w.dataset.target === hop);
      w.classList.toggle("is-next", isNext);
      const tag = w.querySelector(".sv-next-tag");
      if (tag) tag.classList.toggle("hidden", !isNext);
    });
  }

  /* ---------- Prepare Pannellum Config (Clone + attach tooltip builder) ---------- */
  function buildPannellumConfig(raw) {
    const scenes = {};
    for (const [sid, s] of Object.entries(raw.scenes)) {
      const hotSpots = (s.hotSpots || []).map((hs) => ({
        id: hs.id,
        type: "scene",
        sceneId: hs.sceneId,
        yaw: hs.yaw,
        pitch: hs.pitch,
        targetYaw: hs.targetYaw,
        targetPitch: hs.targetPitch,
        text: hs.text,
        cssClass: "sv-hotspot",
        createTooltipFunc: buildHotspotTooltip,
        createTooltipArgs: {
          sceneId: hs.sceneId,
          targetName: hs.targetName || hs.sceneId,
          dist_m: hs.dist_m || 0,
          stairs: Boolean(hs.stairs),
          corridor_type: hs.corridor_type || "wide_3_66m",
        },
      }));

      scenes[sid] = {
        title: s.title,
        type: s.type || "equirectangular",
        panorama: s.panorama,
        haov: s.haov || 360,
        vaov: s.vaov || 180,
        northOffset: s.northOffset || 0,
        yaw: s.yaw || 0,
        pitch: s.pitch || 0,
        hfov: s.hfov || 88,
        minHfov: s.minHfov || 48,
        maxHfov: s.maxHfov || 108,
        minPitch: s.minPitch ?? -28,
        maxPitch: s.maxPitch ?? 28,
        hotSpots,
      };
    }

    return {
      default: {
        ...raw.default,
        showControls: false,
        sceneFadeDuration: raw.default?.sceneFadeDuration ?? 550,
      },
      scenes,
    };
  }

  /* ---------- Floor-Plan Minimap ---------- */
  function renderMinimapBase() {
    dom.mapEdges.innerHTML = "";
    dom.mapNodes.innerHTML = "";

    const drawn = new Set();
    const scenes = tourData.scenes;

    for (const [id, s] of Object.entries(scenes)) {
      for (const hs of s.hotSpots || []) {
        const key = [id, hs.sceneId].sort().join("|");
        if (drawn.has(key)) continue;
        drawn.add(key);
        const t = scenes[hs.sceneId];
        if (!t) continue;
        el(
          "line",
          {
            x1: s.x,
            y1: s.y,
            x2: t.x,
            y2: t.y,
            class: hs.stairs ? "map-edge map-edge-stairs" : "map-edge",
          },
          dom.mapEdges
        );
      }
    }

    // Draw junctions first so room dots stay on top and easy to tap
    const orderedIds = Object.keys(scenes).sort(
      (a, b) => Number(Boolean(scenes[b].isJunction)) - Number(Boolean(scenes[a].isJunction))
    );

    for (const id of orderedIds) {
      const s = scenes[id];
      const g = el("g", { class: "map-node-btn", "data-id": id, role: "button", tabindex: "0" }, dom.mapNodes);
      const title = el("title", null, g);
      title.textContent = `${s.title} (${s.block})`;

      // Larger invisible hit target for easy touch tapping
      el("circle", { cx: s.x, cy: s.y, r: s.isJunction ? 16 : 22, fill: "transparent" }, g);

      const r = s.isJunction ? 8 : 12;
      const dot = el(
        "ellipse",
        {
          cx: s.x,
          cy: s.y,
          rx: (r * 0.75).toFixed(1),
          ry: r,
          class: s.isJunction ? "map-node-dot junction" : "map-node-dot",
          "data-dot-id": id,
        },
        g
      );
      if (!s.isJunction) {
        dot.setAttribute("aria-label", s.shortName);
      }

      g.addEventListener("click", (ev) => {
        ev.stopPropagation();
        jumpToScene(id);
      });
      g.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          jumpToScene(id);
        }
      });
    }
  }

  function updateMinimapState() {
    const scenes = tourData.scenes;
    const routeSet = new Set(activeRoute ? activeRoute.path : []);

    // Route polyline
    if (activeRoute && activeRoute.path.length >= 2) {
      const pts = activeRoute.path.map((id) => `${scenes[id].x},${scenes[id].y}`).join(" ");
      dom.mapRouteLine.setAttribute("points", pts);
    } else {
      dom.mapRouteLine.setAttribute("points", "");
    }

    // Node dot styles
    dom.mapNodes.querySelectorAll("[data-dot-id]").forEach((dot) => {
      const id = dot.getAttribute("data-dot-id");
      const s = scenes[id];
      const baseR = s.isJunction ? 8 : 12;
      dot.classList.remove("current", "dest", "route-hop");
      dot.setAttribute("rx", (baseR * 0.75).toFixed(1));
      dot.setAttribute("ry", baseR);

      if (id === currentSceneId) {
        dot.classList.add("current");
        dot.setAttribute("rx", (16 * 0.75).toFixed(1));
        dot.setAttribute("ry", 16);
      } else if (id === destinationId) {
        dot.classList.add("dest");
        dot.setAttribute("rx", (16 * 0.75).toFixed(1));
        dot.setAttribute("ry", 16);
      } else if (routeSet.has(id)) {
        dot.classList.add("route-hop");
        const rr = s.isJunction ? 10 : 13;
        dot.setAttribute("rx", (rr * 0.75).toFixed(1));
        dot.setAttribute("ry", rr);
      }
    });

    lastConeKey = "";
  }

  function updateFovCone() {
    if (!viewer || !tourData || !currentSceneId) return;
    const s = tourData.scenes[currentSceneId];
    if (!s) return;

    const north = s.northOffset || 0;
    const yaw = normalizeDeg(viewer.getYaw() + north);
    const hfov = viewer.getHfov() || 88;
    const key = `${currentSceneId}|${yaw.toFixed(1)}|${hfov.toFixed(1)}`;
    if (key === lastConeKey) return;
    lastConeKey = key;

    dom.sceneHeading.textContent = formatHeading(yaw);

    // Build SVG wedge pointing along floor-plan bearing (0° = North/-Y, 90° = East/+X)
    // Scale X by 0.75 so cone stays circular inside 4:3 aspect-matched viewBox="0 0 1000 1000"
    const cx = s.x;
    const cy = s.y;
    const r = 98;
    const half = Math.min(62, Math.max(20, hfov * 0.45));
    const a1 = ((yaw - half) * Math.PI) / 180;
    const a2 = ((yaw + half) * Math.PI) / 180;
    const x1 = cx + Math.sin(a1) * r * 0.75;
    const y1 = cy - Math.cos(a1) * r;
    const x2 = cx + Math.sin(a2) * r * 0.75;
    const y2 = cy - Math.cos(a2) * r;

    dom.mapConeGroup.innerHTML = "";
    el("ellipse", { cx, cy, rx: 16.5, ry: 22, class: "map-current-pulse" }, dom.mapConeGroup);
    el(
      "path",
      {
        d: `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${(r * 0.75).toFixed(1)} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`,
        class: "map-fov-cone",
      },
      dom.mapConeGroup
    );
  }

  function startConeLoop() {
    if (coneRaf) cancelAnimationFrame(coneRaf);
    const tick = () => {
      updateFovCone();
      coneRaf = requestAnimationFrame(tick);
    };
    coneRaf = requestAnimationFrame(tick);
  }

  /* ---------- Scene Info & Navigation ---------- */
  function jumpToScene(targetId) {
    if (!viewer || !tourData.scenes[targetId]) return;
    if (targetId === currentSceneId) {
      showToast(`Already at ${tourData.scenes[targetId].shortName}`);
      return;
    }
    const target = tourData.scenes[targetId];
    viewer.loadScene(targetId, 0, target.yaw ?? 0, target.hfov ?? 88);
  }

  function updateRouteAndUI() {
    if (!tourData || !currentSceneId) return;
    const s = tourData.scenes[currentSceneId];

    dom.sceneBlock.textContent = s.block;
    dom.sceneTitle.textContent = s.title;
    dom.sceneDesc.textContent = s.description || `${s.block} · ${s.roomType}`;

    const notes = [];
    if (s.sharedWith && s.sharedWith.length > 0) {
      notes.push(`Shared wide photo with ${s.sharedWith.join(", ")}`);
    }
    if (s.isCylindrical) {
      notes.push(`Cylindrical sweep (vertical view clamped to ±${Math.abs(s.minPitch)}°)`);
    }
    if (notes.length > 0) {
      dom.sceneNote.textContent = notes.join(" · ");
      dom.sceneNote.classList.remove("hidden");
    } else {
      dom.sceneNote.classList.add("hidden");
    }

    // Recompute shortest path from current spot if a destination is active
    if (destinationId) {
      const destScene = tourData.scenes[destinationId];
      if (currentSceneId === destinationId) {
        activeRoute = { path: [currentSceneId], dist: 0, stairsCount: 0 };
        dom.routeBanner.classList.remove("hidden");
        dom.routeStatusDot.classList.add("arrived");
        dom.routeTitle.textContent = `Arrived at ${destScene.shortName}`;
        dom.routeMeta.textContent = `${destScene.block} · You have reached your destination`;
        dom.faceNextBtn.classList.add("hidden");
      } else {
        activeRoute = dijkstra(currentSceneId, destinationId, routeMode);
        dom.routeBanner.classList.remove("hidden");
        dom.routeStatusDot.classList.remove("arrived");

        if (activeRoute && activeRoute.path.length >= 2) {
          const hop = tourData.scenes[activeRoute.path[1]];
          const secs = Math.max(4, Math.round(activeRoute.dist / WALK_SPEED_MPS));
          const stepsLeft = activeRoute.path.length - 1;
          dom.routeTitle.textContent = `Next: ${hop.shortName} → ${destScene.shortName}`;
          dom.routeMeta.textContent = `${activeRoute.dist} m · ~${secs} s · ${stepsLeft} step${stepsLeft === 1 ? "" : "s"} (${routeMode === "step_free" ? "Step-Free" : "Fastest"})`;
          dom.faceNextBtn.classList.remove("hidden");
        } else {
          dom.routeTitle.textContent = `No ${routeMode === "step_free" ? "step-free " : ""}path to ${destScene.shortName}`;
          dom.routeMeta.textContent = "Try switching to Fastest mode";
          dom.faceNextBtn.classList.add("hidden");
        }
      }
    } else {
      activeRoute = null;
      dom.routeBanner.classList.add("hidden");
    }

    applyNextArrowHighlight();
    updateMinimapState();
    updateFovCone();
  }

  function faceNextArrow() {
    if (!viewer || !currentSceneId) return;
    const hop = nextHopId();
    if (!hop) return;
    const hs = (tourData.scenes[currentSceneId].hotSpots || []).find((h) => h.sceneId === hop);
    if (!hs) return;
    viewer.lookAt(-6, hs.yaw, 86, 480);
  }

  /* ---------- "Go to room" Search Autocomplete ---------- */
  function getSearchMatches(query) {
    const q = query.trim().toLowerCase();
    const list = Object.values(tourData.scenes).filter((s) => !s.isJunction);
    list.sort((a, b) => a.shortName.localeCompare(b.shortName));
    if (!q) return list;
    return list.filter((s) =>
      `${s.nodeId} ${s.shortName} ${s.title} ${s.block} ${s.roomType} ${s.description}`
        .toLowerCase()
        .includes(q)
    );
  }

  function renderSearchResults(query) {
    const matches = getSearchMatches(query);
    dom.searchResults.innerHTML = "";
    if (matches.length === 0) {
      const li = document.createElement("li");
      li.className = "sv-result-empty";
      li.textContent = "No matching room on Floor 4.";
      dom.searchResults.appendChild(li);
    } else {
      matches.slice(0, 14).forEach((s) => {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sv-result-item";
        btn.setAttribute("role", "option");
        btn.innerHTML = `<span class="sv-result-name">${s.title}</span><span class="sv-result-block">${s.block}</span>`;
        btn.addEventListener("click", () => selectDestination(s.nodeId));
        li.appendChild(btn);
        dom.searchResults.appendChild(li);
      });
    }
    dom.searchResults.classList.remove("hidden");
    dom.roomSearch.setAttribute("aria-expanded", "true");
  }

  function closeSearchDropdown() {
    dom.searchResults.classList.add("hidden");
    dom.roomSearch.setAttribute("aria-expanded", "false");
  }

  function selectDestination(nodeId) {
    const dest = tourData.scenes[nodeId];
    if (!dest) return;
    destinationId = nodeId;
    dom.roomSearch.value = dest.shortName;
    dom.clearSearchBtn.classList.remove("hidden");
    closeSearchDropdown();
    updateRouteAndUI();
    if (nodeId !== currentSceneId && nextHopId()) {
      setTimeout(faceNextArrow, 120);
      showToast(`Follow the glowing green arrow to ${dest.shortName}`);
    } else if (nodeId === currentSceneId) {
      showToast(`You are already at ${dest.shortName}`);
    }
  }

  function clearDestination() {
    destinationId = null;
    activeRoute = null;
    dom.roomSearch.value = "";
    dom.clearSearchBtn.classList.add("hidden");
    closeSearchDropdown();
    updateRouteAndUI();
  }

  /* ---------- Event Wiring ---------- */
  function wireControls() {
    dom.roomSearch.addEventListener("focus", () => renderSearchResults(dom.roomSearch.value));
    dom.roomSearch.addEventListener("input", () => {
      const hasVal = dom.roomSearch.value.trim().length > 0;
      dom.clearSearchBtn.classList.toggle("hidden", !hasVal && !destinationId);
      renderSearchResults(dom.roomSearch.value);
    });
    dom.roomSearch.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        const matches = getSearchMatches(dom.roomSearch.value);
        if (matches.length > 0) {
          ev.preventDefault();
          selectDestination(matches[0].nodeId);
        }
      } else if (ev.key === "Escape") {
        closeSearchDropdown();
      }
    });

    document.addEventListener("click", (ev) => {
      if (!ev.target.closest(".sv-search-wrap")) {
        closeSearchDropdown();
      }
    });

    dom.clearSearchBtn.addEventListener("click", clearDestination);
    dom.clearRouteBtn.addEventListener("click", clearDestination);
    dom.faceNextBtn.addEventListener("click", faceNextArrow);

    dom.modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        routeMode = btn.dataset.mode;
        dom.modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
        updateRouteAndUI();
      });
    });

    dom.zoomInBtn.addEventListener("click", () => {
      if (!viewer) return;
      viewer.setHfov(Math.max(48, viewer.getHfov() - 12), 240);
    });
    dom.zoomOutBtn.addEventListener("click", () => {
      if (!viewer) return;
      viewer.setHfov(Math.min(108, viewer.getHfov() + 12), 240);
    });
    dom.resetViewBtn.addEventListener("click", () => {
      if (!viewer || !currentSceneId) return;
      const s = tourData.scenes[currentSceneId];
      viewer.lookAt(0, s.yaw || 0, 88, 420);
    });
    dom.fullscreenBtn.addEventListener("click", () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });

    dom.expandMapBtn.addEventListener("click", () => {
      const expanded = dom.minimapCard.classList.toggle("expanded");
      dom.expandMapBtn.textContent = expanded ? "Shrink" : "Expand";
    });
    dom.toggleMapBtn.addEventListener("click", () => {
      dom.minimapCard.classList.add("hidden");
      dom.openMapFab.classList.remove("hidden");
    });
    dom.openMapFab.addEventListener("click", () => {
      dom.minimapCard.classList.remove("hidden");
      dom.openMapFab.classList.add("hidden");
    });

    // Mobile: start minimap collapsed so panorama breathes nicely
    if (window.matchMedia("(max-width: 768px)").matches) {
      dom.minimapCard.classList.add("hidden");
      dom.openMapFab.classList.remove("hidden");
    }
  }

  /* ---------- Bootstrap ---------- */
  async function init() {
    wireControls();
    try {
      const res = await fetch("/api/tour", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      tourData = await res.json();
    } catch (err) {
      dom.sceneDesc.textContent = `Could not load tour JSON: ${err.message}`;
      return;
    }

    renderMinimapBase();
    const pnlmConfig = buildPannellumConfig(tourData);
    currentSceneId = tourData.default?.firstScene || Object.keys(tourData.scenes)[0];

    viewer = pannellum.viewer("tourPano", pnlmConfig);
    window.__viitTour = {
      getViewer: () => viewer,
      getScene: () => currentSceneId,
      getRoute: () => activeRoute,
      jumpTo: jumpToScene,
      goTo: selectDestination,
    };

    viewer.on("scenechange", (sceneId) => {
      currentSceneId = sceneId;
      updateRouteAndUI();
      // Re-run after Pannellum finishes mounting hotspot DOM nodes
      setTimeout(applyNextArrowHighlight, 60);
    });

    viewer.on("load", () => {
      currentSceneId = viewer.getScene();
      updateRouteAndUI();
      setTimeout(applyNextArrowHighlight, 80);
    });

    updateRouteAndUI();
    startConeLoop();
  }

  init();
})();

```

### `templates/index.html` (162 lines, 8,324 bytes)

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>VIIT Fourth Floor — 3D &amp; 360° Navigator</title>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%23050505'/%3E%3Ccircle cx='16' cy='16' r='8' fill='%2300e676'/%3E%3C/svg%3E" />
  <link rel="stylesheet" href="{{ url_for('static', filename='vendor/pannellum.css') }}" />
  <link rel="stylesheet" href="{{ url_for('static', filename='styles.css') }}?v=cm-1" />
  <script type="importmap">
  {
    "imports": {
      "three": "/static/vendor/three/three.module.js",
      "three/addons/": "/static/vendor/three/addons/"
    }
  }
  </script>
</head>
<body>
  <!-- Full-Screen Offline Three.js 3D World -->
  <div id="threeHost" aria-label="Interactive 3D VIIT Fourth Floor digital twin"></div>

  <!-- Real 360° POV Photo Overlay (synced to exact walking direction!) -->
  <div id="panoOverlay" class="pano-overlay hidden" aria-label="Real VIIT corridor 360 degree POV">
    <div id="panorama"></div>

    <!-- Clean Asphalt-Style Glowing Perspective Chevron Pathway (Zero dots/circles!) -->
    <button id="panoPathwayBtn" class="pano-pathway hidden" type="button" title="Click or press W / ↑ to keep walking forward">
      <div id="panoPathwayInner" class="pano-pathway-inner">
        <svg viewBox="0 0 220 148" width="220" height="148" aria-hidden="true">
          <defs>
            <linearGradient id="pLaneGrad" x1="50%" y1="100%" x2="50%" y2="0%">
              <stop offset="0%" stop-color="#00e676" stop-opacity="0.30"></stop>
              <stop offset="65%" stop-color="#00e676" stop-opacity="0.10"></stop>
              <stop offset="100%" stop-color="#00e676" stop-opacity="0"></stop>
            </linearGradient>
          </defs>
          <polygon points="30,148 190,148 140,8 80,8" fill="url(#pLaneGrad)"></polygon>
          <line x1="30" y1="148" x2="80" y2="8" stroke="rgba(0,230,118,0.44)" stroke-width="2.5"></line>
          <line x1="190" y1="148" x2="140" y2="8" stroke="rgba(0,230,118,0.44)" stroke-width="2.5"></line>
          <path class="chev c1" d="M 54,138 L 110,110 L 166,138"></path>
          <path class="chev c2" d="M 67,106 L 110,82 L 153,106"></path>
          <path class="chev c3" d="M 78,78 L 110,56 L 142,78"></path>
          <path class="chev c4" d="M 88,52 L 110,34 L 132,52"></path>
          <path class="chev c5" d="M 96,28 L 110,14 L 124,28"></path>
        </svg>
        <div id="panoPathwayLabel" class="pathway-label">CONTINUE AHEAD</div>
      </div>
    </button>

    <!-- Top Room Label & POV Angle Calibration Controls -->
    <div class="pano-pov-bar glass-pill">
      <span class="live-dot green-pulse" aria-hidden="true"></span>
      <span class="ref-tag">REAL PHOTO</span>
      <strong id="panoRoomTitle">B-44</strong>
      <span class="sep">·</span>
      <span id="panoPovDir" class="mono pov-dir">POV 0°</span>
      <button id="povLeftBtn" class="tiny-btn" type="button" title="Shift photo POV angle left">⟲ -15°</button>
      <button id="povRightBtn" class="tiny-btn" type="button" title="Shift photo POV angle right">⟳ +15°</button>
      <button id="closePanoBtn" class="close-pill-btn" type="button" title="Close real photo view">Close</button>
    </div>
  </div>

  <!-- Minimal Floating Top HUD -->
  <header class="top-hud">
    <div class="hud-left">
      <div class="glass-pill brand-pill">
        <span class="live-dot green-pulse" aria-hidden="true"></span>
        <span>VIIT <strong>4F</strong> · 3D &amp; 360°</span>
      </div>

      <div class="glass-pill view-toggle" role="group" aria-label="View mode">
        <button id="btnWalk" class="seg-btn active" type="button">3D Walk</button>
        <button id="btnTilt" class="seg-btn" type="button">3D Map</button>
        <button id="btnTop" class="seg-btn" type="button">Plan</button>
      </div>
    </div>

    <!-- Center Destination, Dijkstra Mode & Take Me There -->
    <div class="glass-pill route-pill">
      <select id="destSelect" class="dest-select" aria-label="Choose destination room"></select>
      <select id="modeSelect" class="mode-mini-select" aria-label="Dijkstra routing mode" title="Dijkstra cost profile">
        <option value="step_free">Step-Free</option>
        <option value="balanced">Balanced</option>
        <option value="fastest">Fastest</option>
      </select>
      <button id="goBtn" class="go-btn" type="button">Route</button>
    </div>

    <div class="hud-right">
      <button id="splitBtn" class="glass-pill split-pill" type="button" aria-pressed="false" title="Place 3D Digital Twin and Real VIIT 360° Photo side by side">
        <span>3D + Real</span>
      </button>

      <a href="/tour" class="glass-pill split-pill" style="text-decoration:none;display:inline-flex;align-items:center;" title="Open Google Street View-style 360° walkthrough">
        <span>Street View</span>
      </a>

      <button id="openPanoBtn" class="glass-pill accent-pill" type="button" title="Open full-screen real VIIT 360° photo">
        <span>360° Full</span>
      </button>

      <button id="gpsBtn" class="glass-pill gps-pill" type="button" aria-pressed="false" title="Find your live GPS location and navigate to destination">
        <span id="gpsDot" class="live-dot dot-off" aria-hidden="true"></span>
        <span id="gpsText">Find Me</span>
      </button>
    </div>
  </header>

  <!-- Live Status & Next Turn Pill -->
  <div id="statusHud" class="status-hud glass-pill" role="status">
    <span id="statusArrow" class="status-arrow">↑</span>
    <span id="statusMsg">Drag to look 360° · Hold ▲▼ or WASD · Pick a room to walk!</span>
  </div>

  <!-- Bottom-Left Quick Info, Live Location & Start Room Selector -->
  <div class="bottom-left glass-card">
    <div class="bl-row">
      <span class="bl-label">YOUR LOCATION</span>
      <span id="roomBadge" class="bl-room">Near AB-04</span>
    </div>
    <div class="bl-row bl-from-row">
      <label class="bl-from-lbl" for="fromSelect">From:</label>
      <select id="fromSelect" class="bl-select" aria-label="Starting room (manual or GPS-detected)"></select>
    </div>
    <div class="bl-row bl-sub">
      <span id="gpsCoords" class="mono">Locating…</span>
    </div>
    <div class="bl-row bl-sub">
      <span id="routeInfo" class="mono">Pick destination for Asphalt route</span>
    </div>
    <div class="bl-actions">
      <button id="dayNightBtn" class="mini-chip" type="button" title="Toggle Daylight / OLED Night campus showcase">Day / Night</button>
      <button id="tourBtn" class="mini-chip" type="button" title="Slowly orbit the 3D Fourth Floor showcase">Auto Tour</button>
      <button id="autoPanoToggle" class="mini-chip" type="button" title="Auto-open real 360° photo when arriving">Auto 360°</button>
      <button id="gpsFlipBtn" class="mini-chip" type="button" title="Flip GPS orientation if opposite (0°/90°/180°/270°)">GPS 180°</button>
      <button id="lockGpsBtn" class="mini-chip" type="button" title="Snap GPS to your current room">Lock</button>
    </div>
  </div>

  <!-- Right Touch Walk Pad (for mobile / quick forward demo) -->
  <div id="pad" class="walk-pad" aria-label="Walk forward and backward controls">
    <button data-k="w" type="button" aria-label="Walk forward">▲</button>
    <button data-k="s" type="button" aria-label="Walk backward">▼</button>
  </div>

  <!-- Bottom-Right Live Vector Mini-Map Radar -->
  <div class="radar-shell glass-card" aria-label="Fourth floor live radar mini-map">
    <div class="radar-top">
      <span>FLOOR-4 RADAR</span>
      <span id="headingText" class="mono heading-val">000° N</span>
    </div>
    <canvas id="radar" width="320" height="240"></canvas>
  </div>

  <div id="toast" class="toast hidden" role="status" aria-live="polite"></div>

  <script src="{{ url_for('static', filename='vendor/pannellum.js') }}"></script>
  <div id="splitLabel" class="split-3d-tag glass-pill hidden">3D DIGITAL TWIN (CLEAN CAD COLOURS)</div>
  <script type="module" src="{{ url_for('static', filename='app.js') }}?v=cm-3"></script>
</body>
</html>

```

### `static/styles.css` (545 lines, 12,919 bytes)

```css
:root {
  --bg: #050505;
  --glass: rgba(12, 14, 18, 0.72);
  --border: rgba(255, 255, 255, 0.14);
  --highlight: rgba(255, 255, 255, 0.24);
  --text: #f5f8fc;
  --text-2: rgba(228, 236, 246, 0.74);
  --green: #00e676;
  --green-soft: rgba(0, 230, 118, 0.16);
  --green-border: rgba(0, 230, 118, 0.5);
  --orange: #ff4d00;
  --cyan: #38bdf8;
  --shadow: 0 18px 42px rgba(0, 0, 0, 0.65), 0 1px 0 rgba(255, 255, 255, 0.08) inset;
  --sans: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Inter, Roboto, sans-serif;
  --mono: ui-monospace, "SF Mono", "Cascadia Mono", "Consolas", monospace;
}

*, *::before, *::after { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--bg);
  color: var(--text);
  font-family: var(--sans);
  -webkit-font-smoothing: antialiased;
}

.hidden { display: none !important; }
.mono { font-family: var(--mono); font-variant-numeric: tabular-nums; }

#threeHost {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
}

#threeHost canvas {
  display: block;
  touch-action: none;
}

.glass-pill {
  background: var(--glass);
  backdrop-filter: blur(22px) saturate(165%);
  -webkit-backdrop-filter: blur(22px) saturate(165%);
  border: 1px solid var(--border);
  border-top-color: var(--highlight);
  border-radius: 999px;
  box-shadow: var(--shadow);
  color: var(--text);
}

.glass-card {
  background: var(--glass);
  backdrop-filter: blur(24px) saturate(165%);
  -webkit-backdrop-filter: blur(24px) saturate(165%);
  border: 1px solid var(--border);
  border-top-color: var(--highlight);
  border-radius: 18px;
  box-shadow: var(--shadow);
}

/* Top HUD stays cleanly above split overlay! */
.top-hud {
  position: fixed;
  top: 12px;
  left: 14px;
  right: 14px;
  z-index: 55;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  pointer-events: none;
}

.hud-left, .route-pill, .hud-right { pointer-events: auto; }
.hud-left, .hud-right { display: flex; align-items: center; gap: 8px; }

.brand-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}
.brand-pill strong { color: var(--green); }

.live-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.green-pulse { background: var(--green); animation: gPulse 2s infinite; }
.cyan-pulse { background: var(--cyan); animation: cPulse 1.6s infinite; }
.dot-off { background: rgba(255, 255, 255, 0.35); }
.dot-orange { background: var(--orange); box-shadow: 0 0 8px var(--orange); }

@keyframes gPulse {
  0% { box-shadow: 0 0 0 0 rgba(0, 230, 118, 0.72); }
  70% { box-shadow: 0 0 0 8px rgba(0, 230, 118, 0); }
  100% { box-shadow: 0 0 0 0 rgba(0, 230, 118, 0); }
}
@keyframes cPulse {
  0% { box-shadow: 0 0 0 0 rgba(56, 189, 248, 0.75); }
  70% { box-shadow: 0 0 0 8px rgba(56, 189, 248, 0); }
  100% { box-shadow: 0 0 0 0 rgba(56, 189, 248, 0); }
}

.view-toggle {
  display: inline-flex;
  padding: 3px;
  gap: 2px;
}

.seg-btn {
  border: none;
  background: transparent;
  color: var(--text-2);
  font-family: var(--sans);
  font-size: 11.5px;
  font-weight: 700;
  padding: 6px 11px;
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
}
.seg-btn:hover { color: var(--text); }
.seg-btn.active { background: var(--green); color: #03160b; }

.route-pill {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 4px 5px 4px 12px;
  max-width: 390px;
  flex: 1;
}

.dest-select {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: none;
  color: var(--text);
  font-family: var(--sans);
  font-size: 12.5px;
  font-weight: 700;
  outline: none;
  cursor: pointer;
}
.dest-select option { background: #0e1118; color: var(--text); }

.mode-mini-select {
  background: rgba(0, 230, 118, 0.14);
  border: 1px solid var(--green-border);
  color: var(--green);
  border-radius: 999px;
  padding: 5px 8px;
  font-family: var(--sans);
  font-size: 11px;
  font-weight: 800;
  outline: none;
  cursor: pointer;
}
.mode-mini-select option { background: #0e1118; color: var(--text); }

.split-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 13px;
  font-family: var(--sans);
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
  white-space: nowrap;
  border-color: var(--green-border);
  background: rgba(4, 28, 16, 0.8);
  color: #dfffea;
}
.split-pill:hover, .split-pill.active {
  background: var(--green);
  color: #03160b;
}

.ref-tag {
  font-size: 9px;
  font-weight: 900;
  letter-spacing: 0.06em;
  background: var(--orange);
  color: #fff;
  padding: 2px 6px;
  border-radius: 999px;
}

.split-3d-tag {
  position: fixed;
  left: 16px;
  top: 66px;
  z-index: 26;
  padding: 5px 12px;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: var(--green);
  border-color: var(--green-border);
  pointer-events: none;
}

/* Side-by-Side Split View: Left 50% = Live 3D Twin, Right 50% = Live Real VIIT 360° Photo */
body.split-mode #threeHost {
  width: 50vw !important;
  right: 50vw;
  border-right: 2px solid var(--green);
}
body.split-mode .pano-overlay {
  left: 50vw !important;
  width: 50vw !important;
  border-left: 1px solid rgba(255, 255, 255, 0.14);
}
body.split-mode .pano-pov-bar {
  left: 75vw !important;
  top: 66px !important;
  max-width: 46vw;
  overflow: hidden;
}
body.split-mode .pano-pathway {
  left: 75vw !important;
  bottom: 22px !important;
  transform: translateX(-50%) scale(0.84);
}
body.split-mode .radar-shell {
  right: calc(50vw + 14px) !important;
  width: 160px;
}
body.split-mode .walk-pad {
  right: calc(50vw + 16px) !important;
  bottom: 158px;
}
body.split-mode .status-hud {
  left: 25vw !important;
  top: 100px !important;
  max-width: 46vw;
  overflow: hidden;
  text-overflow: ellipsis;
}

.go-btn {
  border: none;
  background: var(--green);
  color: #03160b;
  border-radius: 999px;
  padding: 7px 14px;
  font-family: var(--sans);
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
  white-space: nowrap;
  box-shadow: 0 4px 16px rgba(0, 230, 118, 0.32);
}
.go-btn:hover { filter: brightness(1.06); }

.accent-pill, .gps-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 13px;
  font-family: var(--sans);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}
.accent-pill {
  border-color: rgba(255, 77, 0, 0.55);
  background: rgba(44, 16, 4, 0.8);
  color: #ffe2d4;
}
.accent-pill:hover { background: var(--orange); color: #fff; }
.gps-pill.active { border-color: rgba(56, 189, 248, 0.65); background: rgba(8, 32, 48, 0.84); }

/* Center Status / Turn Pill */
.status-hud {
  position: fixed;
  top: 66px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 20;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 15px;
  font-size: 12px;
  font-weight: 700;
  pointer-events: none;
  border-color: var(--green-border);
  white-space: nowrap;
}
.status-arrow { color: var(--green); font-size: 14px; font-weight: 900; }

/* Bottom-Left Compact Info Card */
.bottom-left {
  position: fixed;
  left: 14px;
  bottom: 14px;
  z-index: 20;
  padding: 10px 13px;
  min-width: 264px;
}
.bl-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.bl-label { font-size: 9px; font-weight: 800; letter-spacing: 0.08em; color: var(--green); }
.bl-room { font-size: 13px; font-weight: 800; }
.bl-sub { margin-top: 3px; font-size: 11px; color: var(--text-2); }
.bl-from-row { margin-top: 5px; gap: 6px; }
.bl-from-lbl { font-size: 10px; font-weight: 700; color: var(--text-2); }
.bl-select {
  flex: 1;
  min-width: 0;
  background: rgba(6, 8, 12, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: var(--text);
  border-radius: 8px;
  padding: 4px 7px;
  font-size: 11px;
  font-weight: 700;
  font-family: var(--sans);
  outline: none;
  cursor: pointer;
}
.bl-select:focus, .bl-select:hover { border-color: var(--green-border); }
.bl-select option { background: #0d1016; color: var(--text); }
.bl-actions { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }

.mini-chip {
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: var(--text);
  border-radius: 999px;
  padding: 4px 9px;
  font-size: 10px;
  font-weight: 700;
  font-family: var(--sans);
  cursor: pointer;
}
.mini-chip:hover { border-color: var(--green-border); }
.mini-chip.on { background: var(--green-soft); border-color: var(--green-border); color: var(--green); }

/* Touch Walk Pad */
.walk-pad {
  position: fixed;
  right: 16px;
  bottom: 178px;
  z-index: 20;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.walk-pad button {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  border: 1px solid var(--green-border);
  background: rgba(8, 28, 16, 0.78);
  backdrop-filter: blur(18px);
  color: var(--green);
  font-size: 20px;
  cursor: pointer;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  box-shadow: var(--shadow);
}
.walk-pad button:active { background: var(--green); color: #03160b; }

/* Bottom-Right Radar */
.radar-shell {
  position: fixed;
  right: 14px;
  bottom: 14px;
  width: 196px;
  padding: 7px 8px 8px;
  z-index: 20;
}
.radar-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: var(--text-2);
  margin-bottom: 5px;
}
.heading-val { color: var(--green); }
#radar {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 10px;
  background: #0b1018;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

/* Real 360° Photo POV Overlay */
.pano-overlay {
  position: fixed;
  inset: 0;
  z-index: 40;
  background: #050505;
}
#panorama {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.pnlm-controls-container, .pnlm-about-msg, .pnlm-compass, .pnlm-hotspot-base { display: none !important; }

.pano-pov-bar {
  position: fixed;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 45;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px 7px 14px;
  font-size: 12px;
  white-space: nowrap;
}
.sep { color: rgba(255, 255, 255, 0.3); }
.pov-dir { color: var(--green); font-weight: 700; font-size: 11px; }
.tiny-btn {
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.08);
  color: var(--text);
  border-radius: 999px;
  padding: 4px 8px;
  font-size: 10.5px;
  font-weight: 700;
  cursor: pointer;
}
.tiny-btn:hover { border-color: var(--green-border); color: var(--green); }
.close-pill-btn {
  border: none;
  background: var(--green);
  color: #03160b;
  border-radius: 999px;
  padding: 5px 12px;
  font-size: 11.5px;
  font-weight: 800;
  cursor: pointer;
}

/* Asphalt-style Perspective Chevron Pathway in 360° POV */
.pano-pathway {
  position: fixed;
  left: 50%;
  bottom: 24px;
  transform: translateX(-50%);
  z-index: 44;
  border: none;
  background: transparent;
  cursor: pointer;
  perspective: 500px;
}
.pano-pathway-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  transform-origin: bottom center;
  transform: rotateX(48deg);
  transition: transform 0.15s ease-out;
}
.pano-pathway svg { filter: drop-shadow(0 0 14px rgba(0, 230, 118, 0.7)); overflow: visible; }
.chev {
  fill: none;
  stroke: #00e676;
  stroke-width: 7;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0.16;
  animation: asphaltWave 1.2s linear infinite;
}
.chev.c2 { stroke-width: 6; animation-delay: 0.18s; }
.chev.c3 { stroke-width: 5.2; animation-delay: 0.36s; }
.chev.c4 { stroke-width: 4.4; animation-delay: 0.54s; }
.chev.c5 { stroke-width: 3.6; animation-delay: 0.72s; }

@keyframes asphaltWave {
  0% { opacity: 0.14; stroke: #00e676; }
  30% { opacity: 1; stroke: #c4ffe0; }
  65% { opacity: 0.45; stroke: #00e676; }
  100% { opacity: 0.14; stroke: #00e676; }
}

.pathway-label {
  margin-top: -10px;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(4, 24, 13, 0.88);
  border: 1.5px solid var(--green);
  color: #ecfff5;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.05em;
  transform: rotateX(-38deg);
  box-shadow: 0 0 18px rgba(0, 230, 118, 0.36);
  white-space: nowrap;
}

.toast {
  position: fixed;
  top: 108px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 60;
  padding: 7px 15px;
  border-radius: 999px;
  background: rgba(12, 14, 18, 0.92);
  border: 1px solid var(--green-border);
  font-size: 12px;
  font-weight: 700;
  box-shadow: var(--shadow);
  pointer-events: none;
}

@media (max-width: 900px) {
  .top-hud { flex-wrap: wrap; }
  .route-pill { order: 3; max-width: 100%; width: 100%; }
  .status-hud { top: 112px; font-size: 11px; }
  .radar-shell { width: 152px; }
  .walk-pad { bottom: 146px; }
}

```

### `static/textures.js` (339 lines, 12,536 bytes)

```javascript
import * as THREE from "three";

// Clean architectural procedural textures modeled by visual colour & structure reference
// from the real VIIT Duvvada Fourth Floor photos (no raw photo stretching on 3D geometry!).

function mkCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
}

// 1. Crisp VIIT warm sandstone-granite corridor floor with black marble runner & square inlays
export function createGraniteFloorTexture() {
  const [c, g] = mkCanvas(512, 512);
  g.fillStyle = "#c4bdb0";
  g.fillRect(0, 0, 512, 512);

  // Clean tile grout lines
  g.strokeStyle = "rgba(62, 54, 44, 0.24)";
  g.lineWidth = 2.5;
  for (let i = 0; i <= 512; i += 64) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
  }

  // Subtle matte stone speckle
  for (let i = 0; i < 3200; i++) {
    g.fillStyle = Math.random() > 0.5 ? "rgba(55,48,40,0.06)" : "rgba(255,252,244,0.09)";
    g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  // Exact VIIT black marble border bands & center square inlays
  g.fillStyle = "#20242a";
  g.fillRect(0, 18, 512, 16);
  g.fillRect(0, 478, 512, 16);
  for (let x = 40; x < 512; x += 256) {
    g.fillRect(x, 196, 120, 120);
    g.strokeStyle = "rgba(255,255,255,0.07)";
    g.lineWidth = 2;
    g.strokeRect(x + 6, 202, 108, 108);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.14, 0.14);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// 2. Clean two-tone VIIT corridor wall (ivory cream upper + taupe dado + twin white stripes + teak windows)
export function createViitWallTexture(upperTint = "#ebe3d2") {
  const [c, g] = mkCanvas(512, 256);

  // Upper warm ivory-cream plaster
  g.fillStyle = upperTint;
  g.fillRect(0, 0, 512, 142);

  // Very subtle architectural top shading
  const shade = g.createLinearGradient(0, 0, 0, 142);
  shade.addColorStop(0, "rgba(0,0,0,0.06)");
  shade.addColorStop(1, "rgba(255,255,255,0.02)");
  g.fillStyle = shade;
  g.fillRect(0, 0, 512, 142);

  // Lower taupe-brown dado wainscot (exact VIIT colour!)
  g.fillStyle = "#a38771";
  g.fillRect(0, 142, 512, 96);

  // Twin crisp white horizontal pinstripe mouldings
  g.fillStyle = "#f7f4ec";
  g.fillRect(0, 136, 512, 4);
  g.fillRect(0, 145, 512, 4);

  // Deep charcoal granite baseboard plinth
  g.fillStyle = "#1f2329";
  g.fillRect(0, 238, 512, 18);

  // Clean dark teak-framed windows + steel grid
  const drawWin = (x, y, w, h) => {
    g.fillStyle = "#1c2836";
    g.fillRect(x, y, w, h);
    const gl = g.createLinearGradient(x, y, x + w, y + h);
    gl.addColorStop(0, "rgba(180,218,244,0.22)");
    gl.addColorStop(1, "rgba(20,30,42,0.12)");
    g.fillStyle = gl;
    g.fillRect(x, y, w, h);
    g.strokeStyle = "#4d2f1a";
    g.lineWidth = 7;
    g.strokeRect(x, y, w, h);
    g.lineWidth = 3;
    for (let gx = x + w / 3; gx < x + w - 4; gx += w / 3) {
      g.beginPath(); g.moveTo(gx, y); g.lineTo(gx, y + h); g.stroke();
    }
    g.strokeStyle = "rgba(25,20,16,0.45)";
    g.lineWidth = 2;
    for (let gy = y + h / 3; gy < y + h - 4; gy += h / 3) {
      g.beginPath(); g.moveTo(x, gy); g.lineTo(x + w, gy); g.stroke();
    }
  };
  drawWin(58, 66, 98, 90);
  drawWin(356, 66, 98, 90);
  drawWin(196, 16, 120, 30);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(1, 1); // UVs are normalized per-side directly in fixExtrudeWallUVs!
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// 3. Clean red+blue enameled VIIT room plaque above each doorway
export function createRoomPlaqueTexture(roomTitle) {
  const [code, ...rest] = roomTitle.split(" ");
  const sub = rest.join(" ").toUpperCase() || "LECTURE HALL";
  const [c, g] = mkCanvas(512, 112);

  g.fillStyle = "#1d4f9f";
  g.beginPath(); g.roundRect(6, 6, 500, 100, 12); g.fill();
  g.strokeStyle = "#f4f7fb"; g.lineWidth = 4; g.stroke();

  g.fillStyle = "#b92b27";
  g.beginPath(); g.roundRect(14, 14, 134, 84, 8); g.fill();

  g.fillStyle = "#ffffff";
  g.font = "900 42px system-ui, -apple-system, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(code.slice(0, 7), 81, 57);

  g.font = "800 28px system-ui, -apple-system, sans-serif";
  g.fillText(sub.length > 18 ? sub.slice(0, 17) + "…" : sub, 326, 57);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 4. Clean royal-blue vector overhead department arch banner
export function createArchBannerTexture(line1, line2, accent = "#1952a3") {
  const [c, g] = mkCanvas(1024, 224);
  const bg = g.createLinearGradient(0, 0, 0, 224);
  bg.addColorStop(0, accent);
  bg.addColorStop(1, "#0f3772");
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 224);
  g.fillStyle = "rgba(255,255,255,0.22)";
  g.fillRect(0, 8, 1024, 5);
  g.fillRect(0, 211, 1024, 5);
  g.fillStyle = "#f7fbff";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "700 32px system-ui, -apple-system, sans-serif";
  g.fillText(line1, 512, 70);
  g.font = "900 54px system-ui, -apple-system, sans-serif";
  g.fillText(line2, 512, 142);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 5. Clean brushed stainless-steel Lift elevator doors
export function createLiftDoorTexture() {
  const [c, g] = mkCanvas(256, 384);
  const metal = g.createLinearGradient(0, 0, 256, 0);
  metal.addColorStop(0, "#757c86");
  metal.addColorStop(0.25, "#cdd3da");
  metal.addColorStop(0.49, "#8e959d");
  metal.addColorStop(0.5, "#1b1e23");
  metal.addColorStop(0.51, "#8e959d");
  metal.addColorStop(0.75, "#cdd3da");
  metal.addColorStop(1, "#757c86");
  g.fillStyle = metal; g.fillRect(0, 0, 256, 384);
  g.strokeStyle = "#2b3036"; g.lineWidth = 10; g.strokeRect(5, 5, 246, 374);
  g.fillStyle = "#11161d"; g.fillRect(84, 18, 88, 28);
  g.fillStyle = "#00e676"; g.font = "900 18px ui-monospace, monospace"; g.textAlign = "center";
  g.fillText("FL 4 ▲", 128, 38);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 6. Clean teak wooden paneled classroom door
export function createWoodDoorTexture() {
  const [c, g] = mkCanvas(192, 320);
  g.fillStyle = "#5c361e"; g.fillRect(0, 0, 192, 320);
  g.fillStyle = "#c2925e";
  g.fillRect(20, 22, 152, 132);
  g.fillRect(20, 172, 152, 126);
  g.strokeStyle = "#3f2210"; g.lineWidth = 6;
  g.strokeRect(20, 22, 152, 132);
  g.strokeRect(20, 172, 152, 126);
  g.fillStyle = "#cfd6df"; g.fillRect(156, 158, 18, 6); g.fillRect(160, 148, 8, 28);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 7. Clean G-04 Board Room / Meeting Hall architectural glass + cream structural piers
export function createGlassHallTexture() {
  const [c, g] = mkCanvas(512, 256);
  // Warm cream concrete top header & taupe lower spandrel matching VIIT halls
  g.fillStyle = "#eae2d0";
  g.fillRect(0, 0, 512, 34);
  g.fillStyle = "#a38771";
  g.fillRect(0, 198, 512, 42);
  g.fillStyle = "#1f2329";
  g.fillRect(0, 240, 512, 16);
  // Twin white trim lines
  g.fillStyle = "#f7f4ec";
  g.fillRect(0, 194, 512, 4);
  g.fillRect(0, 202, 512, 3);
  // Clean tinted glass bays with soft golden-beige interior glow
  const bayGrad = g.createLinearGradient(0, 34, 0, 194);
  bayGrad.addColorStop(0, "#3b4f66");
  bayGrad.addColorStop(0.45, "#6b7d8e");
  bayGrad.addColorStop(1, "#a89d7c");
  g.fillStyle = bayGrad;
  g.fillRect(0, 34, 512, 160);
  // Crisp structural cream pilasters + slim dark mullions
  for (let x = 0; x <= 512; x += 128) {
    g.fillStyle = "#e6decc";
    g.fillRect(x - 10, 0, 20, 240);
    g.fillStyle = "#242930";
    g.fillRect(x + 54, 34, 6, 160);
  }
  // Horizontal transom bar
  g.fillStyle = "#242930";
  g.fillRect(0, 92, 512, 6);
  g.fillRect(0, 32, 512, 6);
  g.fillRect(0, 190, 512, 6);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// 7b. Multi-story VIIT lower exterior wall (Floors 1–3 cream + cyan-blue floor spandrels + windows)
export function createLowerFloorsFacadeTexture() {
  const [c, g] = mkCanvas(512, 512);
  g.fillStyle = "#dfd7c5";
  g.fillRect(0, 0, 512, 512);
  const bandH = 512 / 3;
  for (let fl = 0; fl < 3; fl++) {
    const y0 = fl * bandH;
    // Soft ceiling overhang shadow
    g.fillStyle = "rgba(30,36,46,0.16)";
    g.fillRect(0, y0, 512, 18);
    // Warm cream lower-floor corridor facade
    g.fillStyle = "#e4dccb";
    g.fillRect(0, y0 + 18, 512, bandH - 64);
    // Subtle dark recessed corridor arches / windows
    for (let x = 24; x < 512; x += 128) {
      g.fillStyle = "#3a4654";
      g.fillRect(x, y0 + 34, 78, bandH - 96);
      g.strokeStyle = "#f2ede2";
      g.lineWidth = 4;
      g.strokeRect(x, y0 + 34, 78, bandH - 96);
    }
    // Iconic VIIT sky-blue parapet floor band
    g.fillStyle = "#2cb5e8";
    g.fillRect(0, y0 + bandH - 46, 512, 34);
    // Thin dark granite cap stripe
    g.fillStyle = "#222933";
    g.fillRect(0, y0 + bandH - 49, 512, 5);
    g.fillRect(0, y0 + bandH - 12, 512, 12);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// 8. Clean campus basketball & clay volleyball court
export function createCampusCourtTexture() {
  const [c, g] = mkCanvas(512, 512);
  g.fillStyle = "#5a7a48"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#2b6cb0"; g.fillRect(70, 90, 220, 140);
  g.fillStyle = "#ed8936"; g.fillRect(92, 110, 176, 100);
  g.strokeStyle = "#ffffff"; g.lineWidth = 4; g.strokeRect(92, 110, 176, 100);
  g.beginPath(); g.moveTo(180, 110); g.lineTo(180, 210); g.stroke();
  g.beginPath(); g.arc(180, 160, 18, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#b7794f"; g.fillRect(70, 270, 260, 130);
  g.strokeStyle = "rgba(255,255,255,0.85)"; g.strokeRect(86, 286, 228, 98);
  g.beginPath(); g.moveTo(200, 286); g.lineTo(200, 384); g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 9. Clean AGENTIX 2K26 event standee texture
export function createAgentixBannerTexture() {
  const [c, g] = mkCanvas(256, 384);
  const bg = g.createLinearGradient(0, 0, 0, 384);
  bg.addColorStop(0, "#122645"); bg.addColorStop(1, "#09101d");
  g.fillStyle = bg; g.fillRect(0, 0, 256, 384);
  g.strokeStyle = "#00e676"; g.lineWidth = 6; g.strokeRect(8, 8, 240, 368);
  g.fillStyle = "#f4f7fb"; g.textAlign = "center";
  g.font = "800 18px system-ui, sans-serif"; g.fillText("VIGNAN'S • VIIT", 128, 52);
  g.fillStyle = "#00e676"; g.font = "900 34px system-ui, sans-serif"; g.fillText("AGENTIX", 128, 128);
  g.fillStyle = "#ff7b3a"; g.font = "900 30px system-ui, sans-serif"; g.fillText("2K26", 128, 168);
  g.fillStyle = "#dbeafe"; g.font = "700 16px system-ui, sans-serif";
  g.fillText("29 & 30 DEC 2026", 128, 224);
  g.fillText("360° NAVIGATOR", 128, 252);
  g.fillStyle = "rgba(0,230,118,0.22)"; g.fillRect(36, 294, 184, 48);
  g.fillStyle = "#00e676"; g.font = "800 17px ui-monospace, monospace"; g.fillText("FLOOR 4 • G-04", 128, 325);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLawnTexture() {
  const [c, g] = mkCanvas(256, 256);
  g.fillStyle = "#3f7d41"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) {
    g.fillStyle = Math.random() > 0.5 ? "rgba(98,168,88,0.22)" : "rgba(32,74,36,0.22)";
    g.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  g.fillStyle = "#cfc9ba"; g.fillRect(114, 0, 28, 256); g.fillRect(0, 114, 256, 28);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkyDomeTexture() {
  const [c, g] = mkCanvas(512, 256);
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, "#3b82d6");
  grad.addColorStop(0.38, "#7ab8f0");
  grad.addColorStop(0.55, "#d6ebff");
  grad.addColorStop(0.65, "#9bb59c");
  grad.addColorStop(1.0, "#24303c");
  g.fillStyle = grad; g.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

```

### `static/env_polish.js` (227 lines, 10,555 bytes)

```javascript
import * as THREE from "three";

// High-craft architectural & surrounding campus props modeled straight from the
// uploaded VIIT Duvvada photos: rooftop solar arrays, waving Indian tricolour flag,
// 3D basketball hoops, lush instanced campus trees, courtyard garden, corridor
// LED lights, study tables outside G-04, and drinking-water cooler by the Lift.

export function buildEnvironmentPolish({ scene, walkOnlyGroup, W, COURTYARD, WALKS, rooms }) {
  const animState = { flagMesh: null, ledMaterials: [], glassMaterials: [], trees: [] };

  // ---------- 1. Lush Instanced Campus Trees (90+ trees at almost zero GPU cost!) ----------
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x543c2a, roughness: 0.92 });
  const leafPalette = [0x2d6a36, 0x3b803f, 0x4e9649, 0x26592e];
  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.5, 4.8, 7);
  const crownGeo = new THREE.DodecahedronGeometry(3.2, 1);

  const treeCoords = [];
  for (let i = 0; i < 96; i++) {
    const ang = (i / 96) * Math.PI * 2 + (i % 3) * 0.14;
    const rad = 74 + (i % 5) * 14 + Math.sin(i * 1.9) * 8;
    const tx = Math.cos(ang) * rad;
    const tz = Math.sin(ang) * rad;
    // Keep basketball court patch clear on the west side
    if (tx < -42 && tx > -96 && tz > -34 && tz < 22) continue;
    treeCoords.push([tx, tz, 0.78 + (i % 4) * 0.19, i % leafPalette.length]);
  }

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const crownsByColor = leafPalette.map((col) => {
    const count = treeCoords.filter((t) => t[3] === leafPalette.indexOf(col)).length;
    return { mesh: new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }), Math.max(1, count)), idx: 0 };
  });

  const dummy = new THREE.Object3D();
  treeCoords.forEach(([tx, tz, sc, ci], i) => {
    dummy.position.set(tx, -13.2 + 2.4 * sc, tz);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    const bucket = crownsByColor[ci];
    dummy.position.set(tx, -13.2 + 5.8 * sc, tz);
    dummy.scale.set(sc * 1.15, sc * 0.92, sc * 1.15);
    dummy.updateMatrix();
    bucket.mesh.setMatrixAt(bucket.idx++, dummy.matrix);
  });
  scene.add(trunks);
  crownsByColor.forEach((b) => scene.add(b.mesh));

  // ---------- 2. Waving Indian Tricolour Flag near Vayu B-44 Ground (from b-44.jpg!) ----------
  const flagX = -56;
  const flagZ = -26;
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.2, 16, 10),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.3 })
  );
  pole.position.set(flagX, -5.2, flagZ);
  scene.add(pole);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.8, roughness: 0.2 }));
  finial.position.set(flagX, 2.9, flagZ);
  scene.add(finial);

  const fc = document.createElement("canvas");
  fc.width = 256; fc.height = 170;
  const fg = fc.getContext("2d");
  fg.fillStyle = "#ff9933"; fg.fillRect(0, 0, 256, 57);
  fg.fillStyle = "#ffffff"; fg.fillRect(0, 57, 256, 56);
  fg.fillStyle = "#138808"; fg.fillRect(0, 113, 256, 57);
  fg.strokeStyle = "#000080"; fg.lineWidth = 3;
  fg.beginPath(); fg.arc(128, 85, 20, 0, Math.PI * 2); fg.stroke();
  for (let s = 0; s < 24; s++) {
    const a = (s / 24) * Math.PI * 2;
    fg.beginPath(); fg.moveTo(128, 85); fg.lineTo(128 + Math.cos(a) * 19, 85 + Math.sin(a) * 19); fg.stroke();
  }
  const flagTex = new THREE.CanvasTexture(fc);
  flagTex.colorSpace = THREE.SRGBColorSpace;
  const flagGeo = new THREE.PlaneGeometry(4.6, 3.0, 16, 4);
  flagGeo.translate(2.3, 0, 0);
  const flagMesh = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.7 }));
  flagMesh.position.set(flagX, 1.35, flagZ);
  scene.add(flagMesh);
  animState.flagMesh = flagMesh;

  // ---------- 3. 3D Basketball Hoops on the Campus Court ----------
  const hoopMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4, roughness: 0.4 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xff4d00, metalness: 0.5, roughness: 0.3 });
  [[-82, -14], [-54, -14]].forEach(([hx, hz], idx) => {
    const dir = idx === 0 ? 1 : -1;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.2, 8), hoopMat);
    post.position.set(hx, -11.0, hz);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.4, 2.2), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }));
    board.position.set(hx + dir * 0.9, -9.2, hz);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 16), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(hx + dir * 1.28, -9.55, hz);
    scene.add(post, board, rim);
  });

  // ---------- 4. Courtyard Ground Garden, Trees & Benches (visible looking over railing!) ----------
  const [gcX, gcZ] = W([838, 562]);
  // Central ornamental palm/fountain planter
  const fountainBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.85, 20), new THREE.MeshStandardMaterial({ color: 0xd6d1c4, roughness: 0.7 }));
  fountainBase.position.set(gcX, -12.35, gcZ);
  const waterDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.16, 20), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.12, metalness: 0.4 }));
  waterDisc.position.set(gcX, -11.9, gcZ);
  scene.add(fountainBase, waterDisc);

  // Neat courtyard ornamental shrubs
  [[-6, -4], [6, -4], [-6, 4], [6, 4]].forEach(([ox, oz]) => {
    const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.82 }));
    shrub.position.set(gcX + ox, -12.0, gcZ + oz);
    shrub.scale.set(1.2, 0.85, 1.2);
    scene.add(shrub);
  });

  // ---------- 5. Rooftop Solar Panel Arrays (seen in real courtyard photos!) ----------
  const solarMat = new THREE.MeshStandardMaterial({ color: 0x162a4a, roughness: 0.18, metalness: 0.72 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.35 });
  const addSolarCluster = (px, py, rotDeg, count = 4) => {
    const [sx, sz] = W([px, py]);
    const grp = new THREE.Group();
    grp.position.set(sx, 3.72, sz);
    grp.rotation.y = (rotDeg * Math.PI) / 180;
    for (let i = 0; i < count; i++) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 1.35), solarMat);
      panel.position.set((i - (count - 1) / 2) * 2.55, 0.32, 0);
      panel.rotation.x = -0.28;
      panel.add(new THREE.LineSegments(new THREE.EdgesGeometry(panel.geometry), new THREE.LineBasicMaterial({ color: 0x94a3b8 })));
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.18), frameMat);
      stand.position.set(panel.position.x, 0.18, 0.15);
      grp.add(panel, stand);
    }
    scene.add(grp);
  };
  // Tuck solar arrays neatly along the BACK outer edges so they never cover room labels!
  addSolarCluster(615, 360, 39, 3);  // Prudhvi back edge
  addSolarCluster(980, 305, -39, 4); // Teja back edge
  addSolarCluster(258, 232, -39, 2); // Vayu back edge
  addSolarCluster(1432, 240, 39, 2); // Varun back edge

  // ---------- 6. Subtle Glowing Corridor LED Tube Lights (visible in 3D Walk & Night Mode!) ----------
  const ledGeo = new THREE.BoxGeometry(2.0, 0.07, 0.18);
  const addLedStrip = (px, py, rotDeg) => {
    const mat = new THREE.MeshBasicMaterial({ color: 0xf6fbff });
    const led = new THREE.Mesh(ledGeo, mat);
    const [lx, lz] = W([px, py]);
    led.position.set(lx, 3.55, lz);
    led.rotation.y = (rotDeg * Math.PI) / 180;
    walkOnlyGroup.add(led);
    animState.ledMaterials.push(mat);
  };
  // Along all 4 wing corridors + courtyard ring
  for (const [px, py, r] of [
    [220, 355, -39], [340, 455, -39], [460, 555, -39], // Vayu
    [220, 770, 39], [350, 665, 39], [440, 595, 39],   // Aakash
    [1380, 350, 39], [1260, 460, 39], [1165, 540, 39], // Varun
    [1250, 675, -39], [1370, 780, -39], [1480, 880, -39], // Agni
    [660, 430, 39], [980, 430, -39], [838, 750, 0], // Prudhvi/Teja/G-04
  ]) {
    addLedStrip(px, py, r);
  }

  // ---------- 7. Study Tables & Chairs outside G-04 Abdul Kalam Center (from real photo!) ----------
  const deskTopMat = new THREE.MeshStandardMaterial({ color: 0x96603b, roughness: 0.65 });
  const deskLegMat = new THREE.MeshStandardMaterial({ color: 0x262a30, metalness: 0.5, roughness: 0.45 });
  const addTable = (px, py, rotDeg) => {
    const [tx, tz] = W([px, py]);
    const g = new THREE.Group();
    g.position.set(tx, 0, tz);
    g.rotation.y = (rotDeg * Math.PI) / 180;
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.72), deskTopMat);
    top.position.y = 0.74;
    top.castShadow = true;
    g.add(top);
    [[-0.65, -0.28], [0.65, -0.28], [-0.65, 0.28], [0.65, 0.28]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.06), deskLegMat);
      leg.position.set(lx, 0.37, lz);
      g.add(leg);
    });
    scene.add(g);
  };
  addTable(718, 760, 38);
  addTable(758, 792, 38);
  addTable(912, 792, -38);
  addTable(952, 760, -38);

  // ---------- 8. Drinking Water Station outside Lift (seen in lift.jpg!) ----------
  const [dwX, dwZ] = W([1032, 540]);
  const cooler = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 1.05, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x9aa4b2, metalness: 0.65, roughness: 0.28 })
  );
  cooler.position.set(dwX, 0.53, dwZ);
  cooler.rotation.y = 0.68;
  const tapTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.14, 0.58),
    new THREE.MeshStandardMaterial({ color: 0x1d4f9f, roughness: 0.4 })
  );
  tapTop.position.set(dwX, 1.08, dwZ);
  tapTop.rotation.y = 0.68;
  scene.add(cooler, tapTop);

  // ---------- 9. Subtle Perimeter Road Ring on Ground Level ----------
  const road = new THREE.Mesh(
    new THREE.RingGeometry(64, 72, 64),
    new THREE.MeshStandardMaterial({ color: 0x262a32, roughness: 0.92 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.y = -13.12;
  scene.add(road);

  // ---------- 10. Real-Time Animation Hook ----------
  function animate(t) {
    if (animState.flagMesh) {
      const pos = animState.flagMesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        pos.setZ(i, Math.sin(x * 1.45 - t * 4.2) * (x / 4.6) * 0.42);
      }
      pos.needsUpdate = true;
      animState.flagMesh.geometry.computeVertexNormals();
    }
  }

  return { animate, animState };
}

```

### `static/app.js` (1589 lines, 67,189 bytes)

```javascript
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  createGraniteFloorTexture,
  createViitWallTexture,
  createRoomPlaqueTexture,
  createArchBannerTexture,
  createLiftDoorTexture,
  createWoodDoorTexture,
  createGlassHallTexture,
  createLowerFloorsFacadeTexture,
  createLawnTexture,
  createCampusCourtTexture,
  createSkyDomeTexture,
  createAgentixBannerTexture,
} from "/static/textures.js?v=cm-2";
import { buildEnvironmentPolish } from "/static/env_polish.js?v=final-1";

// =====================================================================
// EXACT PIXEL-CALIBRATED VIIT FOURTH FLOOR DIGITAL TWIN (1600 x 1200)
// Photorealistic procedural materials modeled from uploaded campus photos!
// =====================================================================
const S = 0.08;
const CX = 820;
const CY = 640;
const W = ([x, y]) => [(x - CX) * S, (y - CY) * S];
const P = (str) => str.split(" ").map((p) => p.split(",").map(Number));

const GEO = { latTop: 17.71195, latBottom: 17.71105, lngLeft: 83.16400, lngRight: 83.16510 };
const PLAN_W = 1600;
const PLAN_H = 1200;

// [name, tintHex, polygon, photoFile, axisLeftDeg, axisRightDeg]
const ROOMS = [
  // Vayu Block
  ["B-44", "#c9d2dd", "144,233 236,160 303,221 212,293", "b-44.jpg", 310, 130],
  ["B-43", "#d5cbd8", "212,293 303,221 377,287 287,357", "b-43.jpg", 310, 130],
  ["B-42", "#e2d9c8", "287,357 377,287 440,340 349,411", "b-42.jpg", 310, 130],
  ["B-41(B) Ladies", "#e6dfd0", "349,411 440,340 461,361 371,431", "b-41b.jpg", 310, 130],
  ["B-41(A) Gents", "#e6dfd0", "371,431 461,361 482,381 393,453", "b-41a.jpg", 310, 130],
  // Prudhvi Labs
  ["C-41 Circuits Lab", "#dfd8ca", "500,440 572,383 657,458 588,515", "c-41.jpg", 50, 230],
  ["C-42 Measurements Lab", "#dfd8ca", "572,383 632,335 718,410 657,458", "c-42.jpg", 50, 230],
  ["C-43 Control Lab", "#dfd8ca", "632,335 690,289 775,362 718,410", "c-43.jpg", 50, 230],
  // Teja Block + Lift
  ["D-41", "#c59eb0", "754,228 842,165 918,229 828,298", "d-41.jpg", 310, 130],
  ["D-42", "#d6beb5", "828,298 918,229 990,290 902,357", "d-42.jpg", 310, 130],
  ["D-43", "#dfc6cf", "902,357 990,290 1072,353 985,424", "d-43.jpg", 310, 130],
  ["D-44", "#e4d5da", "985,424 1072,353 1153,415 1064,490", "d-44.jpg", 310, 130],
  ["Lift", "#e6d85a", "1064,490 1095,478 1115,500 1094,516", "lift.jpg", 310, 130],
  // Varun Block
  ["E-44 MCA Staff", "#8ccde0", "1389,220 1457,163 1551,237 1481,296", "e-44.jpg", 230, 50],
  ["E-43", "#a8d2dc", "1327,275 1389,220 1481,296 1419,350", "e-43.jpg", 230, 50],
  ["E-42", "#c3d8da", "1253,338 1327,275 1419,350 1347,410", "e-42.jpg", 230, 50],
  ["E-41(B) Ladies", "#e6dfd0", "1220,366 1253,338 1347,410 1313,440", "e-41b.jpg", 230, 50],
  ["E-41(A) Gents", "#e6dfd0", "1188,393 1220,366 1313,440 1282,465", "e-41a.jpg", 230, 50],
  // Curved Halls
  ["AB-04 Programming", "#cfa193", "372,492 473,580 473,605 358,700 335,660 322,610 328,555 348,515", "ab-04.jpg", 180, 0],
  ["EF-04 Drawing", "#cfa193", "1320,494 1217,580 1217,612 1332,710 1358,665 1368,605 1360,550 1342,515", "ef-04.jpg", 0, 180],
  // Aakash Block (real door signs read A-43 & A-44!)
  ["A-41 IT Staff", "#e6d6aa", "350,765 424,709 508,787 437,840", "a-41.jpg", 230, 50],
  ["A-42", "#d8da88", "262,842 350,771 437,849 348,920", "a-42.jpg", 230, 50],
  ["A-43 Lecture Hall", "#b2c295", "176,912 262,842 348,920 263,988", "a-43.jpg", 230, 50],
  ["A-44 Lecture Hall", "#90b080", "75,993 176,912 263,988 160,1078", "a-44.jpg", 230, 50],
  // G-Block
  ["G-04 Kalam Center", "#c4b078", "529,828 645,732 795,862 884,862 1035,733 1154,832 841,1111", "g-04.jpg", 270, 90],
  // Agni Block
  ["F-41", "#e6dfd2", "1172,793 1262,715 1350,787 1259,866", "f-41.jpg", 130, 310],
  ["F-42", "#e2d7d2", "1259,866 1350,787 1427,852 1337,934", "f-42.jpg", 130, 310],
  ["F-43", "#ebc0a8", "1340,934 1429,854 1520,932 1430,1010", "f-43.jpg", 130, 310],
  ["F-44", "#efa884", "1430,1010 1520,932 1600,1003 1527,1087", "f-44.jpg", 130, 310],
];

const INNER = [
  ["Board Room", "987,775 1035,733 1087,778 1040,822"],
  ["Meeting Hall", "1040,822 1087,778 1122,808 1076,855"],
  ["Server Room", "1122,808 1154,832 1140,845 1108,820"],
];

const COURTYARD = P("590,572 808,387 880,387 1098,574 907,740 772,740");
const WALKS = [
  // Vayu NW corridor (0 cm flush under B-44..B-41)
  P("104,254 148,228 548,572 496,604"),
  // Aakash SW corridor (0 cm flush under A-41..A-44!)
  P("34,956 490,564 544,612 430,718 356,782 268,856 182,926 78,1004"),
  // Varun NE corridor (0 cm flush under E-44..E-41)
  P("1548,233 1606,274 1218,622 1140,564 1278,458 1418,342 1480,290"),
  // Agni SE corridor (0 cm flush under F-41..F-44)
  P("1138,568 1206,562 1656,954 1600,1018 1514,942 1420,860 1344,796 1254,720 1138,626"),
  // Courtyard Ring (0 cm flush under C-41..C-43, D-42..D-44, and G-04!)
  P("486,586 582,504 714,400 818,312 830,288 994,418 1072,482 1098,512 1196,590 1058,736 1032,740 884,868 795,868 642,736 606,704"),
  // D-41 NW Balcony Wing extending beside D-41 to its open-air ending parapet wall!
  P("690,289 754,228 828,298 768,358"),
  P("638,242 754,228 796,192 710,148"),
  // Seamless SW & SE junction deck aprons sealing the foreground V-cracks between AB-04/A-41/G-04 & EF-04/F-41/G-04!
  P("470,564 560,572 624,672 560,710 476,650"),
  P("1120,568 1220,562 1218,654 1126,712 1068,668"),
];
const OPEN = [[462, 437], [730, 206], [742, 312], [1140, 448], [520, 705], [1137, 714]];
const BLOCKS = [
  ["VAYU", 218, 390], ["PRUDHVI", 722, 485], ["TEJA", 955, 492], ["VARUN", 1482, 385],
  ["AAKASH", 202, 800], ["AGNI", 1470, 795], ["G BLOCK", 840, 715], ["COURTYARD", 833, 583],
];

// =====================================================================
// THREE.JS RENDERER, LIGHTING, & SKY DOME
// =====================================================================
const host = document.getElementById("threeHost");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060911);
scene.fog = new THREE.FogExp2(0x060911, 0.004);

const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 1200);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
host.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;

// Realistic Hemisphere + Warm Sun + Cool Fill
const hemi = new THREE.HemisphereLight(0xdaf0ff, 0x6b5c49, 1.35);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff6e5, 1.55);
sun.position.set(38, 72, 24);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -85;
sun.shadow.camera.right = 85;
sun.shadow.camera.top = 75;
sun.shadow.camera.bottom = -75;
sun.shadow.bias = -0.0005;
scene.add(sun);
const greenRim = new THREE.DirectionalLight(0x00e676, 0.22);
greenRim.position.set(-45, 22, -40);
scene.add(greenRim);

// Sky dome (visible in 3D Walk mode!) + Baked PMREM Environment Reflections
const skyTex = createSkyDomeTexture();
const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(420, 32, 18),
  new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
);
scene.add(skyDome);

try {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 16, 12), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })));
  scene.environment = pmrem.fromScene(envScene).texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();
} catch { /* fallback if WebGL PMREM unsupported */ }

// Crisp architectural procedural textures modeled by colour & structure reference (ZERO photo stretching!)
const floorTex = createGraniteFloorTexture();
const wallBaseTex = createViitWallTexture("#ebe3d2");
const woodDoorTex = createWoodDoorTexture();
const liftDoorTex = createLiftDoorTexture();
const glassHallTex = createGlassHallTexture();
const lowerFacadeTex = createLowerFloorsFacadeTexture();
const lawnTex = createLawnTexture();
const courtTex = createCampusCourtTexture();
const agentixTex = createAgentixBannerTexture();
const wallTexCache = new Map();
const getWallTex = (hex) => {
  if (!wallTexCache.has(hex)) wallTexCache.set(hex, createViitWallTexture(hex || "#ebe3d2"));
  return wallTexCache.get(hex);
};

// Shared architectural materials
const matCol = new THREE.MeshStandardMaterial({ color: 0xf1ece0, roughness: 0.72 });
const matParapetBlue = new THREE.MeshStandardMaterial({ color: 0x2cb5e8, roughness: 0.58 }); // iconic VIIT cyan-blue!
const matGraniteCap = new THREE.MeshStandardMaterial({ color: 0x20252b, roughness: 0.36, metalness: 0.15 });
const matIron = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.45, metalness: 0.55 });
// Roof colour palette matching your real printed VIIT Fourth Floor Plan!
const matRoofByName = (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.65, metalness: 0.08 });
const matCeiling = new THREE.MeshStandardMaterial({ color: 0xf4f0e6, roughness: 0.9, emissive: 0x3a352c, emissiveIntensity: 0.45, side: THREE.DoubleSide });
const matLeaf = new THREE.MeshStandardMaterial({ color: 0x2f8f46, roughness: 0.7 });
const matPot = new THREE.MeshStandardMaterial({ color: 0x9c4c2a, roughness: 0.82 });

// =====================================================================
// GEOMETRY HELPERS & MULTI-STORY CAMPUS ENVIRONMENT
// =====================================================================
function shapeOf(pts, Path = THREE.Shape) {
  const s = new Path();
  pts.map(W).forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  s.closePath();
  return s;
}

const clickableRoomMeshes = [];
const walkOnlyGroup = new THREE.Group(); // Ceiling slabs & overhead lights shown in 3D Walk, hidden in cutaway 3D Map/Plan!
scene.add(walkOnlyGroup);

// Fix ExtrudeGeometry UVs so two-tone VIIT cream/taupe/stripe/window walls map EXACTLY 0..1 vertically
// instead of stretching the bottom dark baseboard over the whole facade!
function fixExtrudeWallUVs(geo, height) {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  if (!pos || !nrm || !uv) return;
  for (let i = 0; i < pos.count; i++) {
    const ny = Math.abs(nrm.getY(i));
    if (ny < 0.5) {
      // Side wall face: map world Y (0..height) -> V (0..1), horizontal tangent -> U (scaled per ~10m)
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const horiz = Math.abs(nrm.getX(i)) > Math.abs(nrm.getZ(i)) ? z : x;
      uv.setXY(i, horiz * 0.11, Math.max(0, Math.min(1, y / height)));
    }
  }
  uv.needsUpdate = true;
}

function solid(shape, mat, y, h, edgeColor = 0x1e293b, receiveShadow = true) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  if (h >= 1.5) fixExtrudeWallUVs(g, h);
  const m = new THREE.Mesh(g, mat);
  m.position.y = y;
  m.receiveShadow = receiveShadow;
  m.castShadow = h > 0.6;
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity: 0.48 })));
  scene.add(m);
  return m;
}

const tags = [];
function label(text, px, py, y, size = 1.5, depthTest = false) {
  const c = document.createElement("canvas");
  const g = c.getContext("2d");
  const font = "700 40px system-ui, -apple-system, sans-serif";
  g.font = font;
  c.width = g.measureText(text).width + 26;
  c.height = 56;
  g.font = font;
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.lineWidth = 8;
  g.strokeStyle = "rgba(5,8,14,0.92)";
  g.strokeText(text, c.width / 2, 28);
  g.fillStyle = "#f4f7fb";
  g.fillText(text, c.width / 2, 28);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest }));
  const [x, z] = W([px, py]);
  sp.position.set(x, y, z);
  sp.scale.set((size * c.width) / c.height, size, 1);
  scene.add(sp);
  if (!depthTest) tags.push(sp);
  return sp;
}

const mid = (pts) => [0, 1].map((k) => pts.reduce((a, p) => a + p[k], 0) / pts.length);

// Distant Visakhapatnam hills & campus ground plane (seen when looking out balconies!)
const campusGround = new THREE.Mesh(
  new THREE.PlaneGeometry(520, 520),
  new THREE.MeshStandardMaterial({ color: 0x3b4f34, roughness: 0.95 })
);
campusGround.rotation.x = -Math.PI / 2;
campusGround.position.y = -13.2;
scene.add(campusGround);

// Iconic basketball & volleyball court patch blended cleanly into the campus ground!
const courtPatch = new THREE.Mesh(new THREE.PlaneGeometry(52, 52), new THREE.MeshStandardMaterial({ map: courtTex, roughness: 0.9 }));
courtPatch.rotation.x = -Math.PI / 2;
courtPatch.position.set(-68, -13.08, -6);
scene.add(courtPatch);
const courtBorder = new THREE.Line(
  new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-94, -13.04, -32),
    new THREE.Vector3(-42, -13.04, -32),
    new THREE.Vector3(-42, -13.04, 20),
    new THREE.Vector3(-94, -13.04, 20),
    new THREE.Vector3(-94, -13.04, -32),
  ]),
  new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.45 })
);
scene.add(courtBorder);

// Rolling hills around campus horizon
const hillMat = new THREE.MeshStandardMaterial({ color: 0x456050, roughness: 1.0 });
[[-150, -140, 95, 36], [130, -165, 110, 42], [180, 95, 90, 32], [-165, 130, 88, 28]].forEach(([hx, hz, rad, hh]) => {
  const hMesh = new THREE.Mesh(new THREE.ConeGeometry(rad, hh, 16), hillMat);
  hMesh.position.set(hx, -13 + hh / 2 - 4, hz);
  scene.add(hMesh);
});

// Multi-story open courtyard atrium BELOW Floor 4 (Floors 3, 2, 1 + green lawn at ground!)
const lawnMesh = new THREE.Mesh(
  new THREE.ShapeGeometry(shapeOf(COURTYARD)),
  new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 0.95 })
);
lawnMesh.rotation.x = -Math.PI / 2;
lawnMesh.position.y = -12.8;
scene.add(lawnMesh);

// Lower floor blue parapet tiers strictly hugging the COURTYARD rim (no stray slabs poking out!)
for (let fl = 1; fl <= 3; fl++) {
  const tierY = -fl * 3.35;
  const pts = [...COURTYARD, COURTYARD[0]];
  for (let i = 0; i < COURTYARD.length; i++) {
    const [ax, az] = W(pts[i]);
    const [bx, bz] = W(pts[i + 1]);
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.8) continue;
    const band = new THREE.Mesh(new THREE.BoxGeometry(len, 0.36, 0.55), matParapetBlue);
    band.position.set((ax + bx) / 2, tierY, (az + bz) / 2);
    band.rotation.y = -Math.atan2(bz - az, bx - ax);
    scene.add(band);
  }
}

// Floor-4 Walkways with REAL VIIT Granite & Black Inlay Texture!
const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.56, metalness: 0.06 });
const matRoofFascia = new THREE.MeshStandardMaterial({ color: 0xf2eee4, roughness: 0.72 });
WALKS.forEach((w, i) => {
  const s = shapeOf(w);
  if (i === 4) s.holes.push(shapeOf(COURTYARD, THREE.Path));
  solid(s, floorMat, -0.3 + i * 0.005, 0.3, 0x3b4d66);

  // Thick concrete 4th-floor roof slab over every corridor (ONLY visible in 3D Walk so 3D Map/Plan stays an open cutaway!)
  const cg = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: false });
  cg.rotateX(-Math.PI / 2);
  const cm = new THREE.Mesh(cg, [matRoofFascia, matRoofFascia]);
  cm.position.y = 3.55 + i * 0.004;
  cm.receiveShadow = true;
  cm.add(new THREE.LineSegments(new THREE.EdgesGeometry(cg), new THREE.LineBasicMaterial({ color: 0xd6cfc0, transparent: true, opacity: 0.35 })));
  walkOnlyGroup.add(cm);

  // Bright plaster soffit underside plate so corridor ceilings read clean cream in 3D Walk
  const soffit = new THREE.Mesh(new THREE.ShapeGeometry(s), matCeiling);
  soffit.rotation.x = -Math.PI / 2;
  soffit.position.y = 3.54 + i * 0.004;
  walkOnlyGroup.add(soffit);
});

// Continuous 4th-floor roof slab cap spanning directly over all 29 rooms (eliminates sky gaps above walls in 3D Walk!)
ROOMS.forEach(([, , str], idx) => {
  const rShape = shapeOf(P(str));
  const capGeo = new THREE.ExtrudeGeometry(rShape, { depth: 0.52, bevelEnabled: false });
  capGeo.rotateX(-Math.PI / 2);
  const capMesh = new THREE.Mesh(capGeo, matRoofFascia);
  capMesh.position.y = 3.45 + (idx % 3) * 0.002;
  capMesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(capGeo), new THREE.LineBasicMaterial({ color: 0xcfc7b8, transparent: true, opacity: 0.25 })));
  walkOnlyGroup.add(capMesh);
});

// Iconic VIIT White Columns, Curved Arches & Sky-Blue Parapet Railings around the Courtyard!
function addParapetAndColonnade(pts, closed = true, withColumns = true) {
  const count = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < count; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const [ax, az] = W(a);
    const [bx, bz] = W(b);
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.8) continue;
    const ang = -Math.atan2(dz, dx);
    const mx = (ax + bx) / 2;
    const mz = (az + bz) / 2;

    // Sky-blue dwarf concrete parapet wall (exact VIIT color!)
    const wall = new THREE.Mesh(new THREE.BoxGeometry(len, 0.92, 0.24), matParapetBlue);
    wall.position.set(mx, 0.46, mz);
    wall.rotation.y = ang;
    wall.castShadow = true;
    wall.receiveShadow = true;
    scene.add(wall);

    // Dark granite coping cap on top of parapet
    const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.08, 0.09, 0.34), matGraniteCap);
    cap.position.set(mx, 0.94, mz);
    cap.rotation.y = ang;
    scene.add(cap);

    // Black iron top safety rail + vertical steel balusters (grounded cleanly on granite cap!)
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), matIron);
    rail.position.set(mx, 1.24, mz);
    rail.rotation.y = ang;
    scene.add(rail);
    const balCount = Math.max(2, Math.round(len / 2.2));
    for (let b = 0; b <= balCount; b++) {
      const bt = b / balCount;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.05), matIron);
      post.position.set(ax + dx * bt, 1.09, az + dz * bt);
      scene.add(post);
    }

    if (withColumns) {
      const steps = Math.max(1, Math.round(len / 5.2));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const cx = ax + dx * t;
        const cz = az + dz * t;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.65, 10), matCol);
        col.position.set(cx, 1.82, cz);
        col.castShadow = true;
        scene.add(col);
        // White column base plinth
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.68), matCol);
        base.position.set(cx, 0.11, cz);
        scene.add(base);
      }
      // Upper arched beam spandrel connecting columns (visible in 3D Walk!)
      const beam = new THREE.Mesh(new THREE.BoxGeometry(len, 0.48, 0.36), matCol);
      beam.position.set(mx, 3.45, mz);
      beam.rotation.y = ang;
      walkOnlyGroup.add(beam);
    }
  }
}
addParapetAndColonnade(COURTYARD, true, true);

// Solid Architectural WING ENDING WALLS (balcony end-caps at B-44, A-44, E-44, F-44!)
// Plus outer wing corridor colonnade parapets so zero corridors float into empty air!
const WING_ENDS = [
  // Vayu NW end (past B-44) — flush!
  [[104, 254], [148, 228]],
  // Aakash SW end (past A-44) — flush!
  [[34, 956], [78, 1004]],
  // Varun NE end (past E-44) — tightly flush!
  [[1548, 233], [1606, 274]],
  // Agni SE end (past F-44) — tightly flush!
  [[1600, 1018], [1656, 954]],
];
const WING_OUTER_BALCONIES = [
  // Vayu outer SW balcony — flush!
  [[104, 254], [402, 502]],
  // Aakash outer NW balcony — flush!
  [[34, 956], [344, 700]],
  // Varun outer SE balcony — flush to corridor edge!
  [[1606, 274], [1345, 506]],
  // Agni outer NE balcony — tightly flush to corridor edge!
  [[1656, 954], [1352, 690]],
  // D-41 left-side open balcony railing overlooking trees (matches uploaded D-41 corner photo!)
  [[638, 242], [710, 148]],
  [[638, 242], [690, 289]],
  // SW Open-to-Sky lightwell railings (seals missing walls between A-41 / AB-04 and G-04!)
  [[476, 650], [430, 718]],
  [[560, 710], [642, 736]],
  [[476, 650], [560, 710]],
  // SE Open-to-Sky lightwell railings (seals missing walls between F-41 / EF-04 and G-04!)
  [[1218, 654], [1254, 720]],
  [[1126, 712], [1058, 736]],
  [[1218, 654], [1126, 712]],
];
// Solid balcony ending parapet wall right past D-41 on the NW wing!
WING_ENDS.push([[710, 148], [796, 192]]);
WING_ENDS.forEach(([a, b]) => {
  addParapetAndColonnade([a, b], false, true);
  // Crisp wing-end masonry return wall pillars
  [a, b].forEach((pt) => {
    const [ex, ez] = W(pt);
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.65, 0.65), matCol);
    p.position.set(ex, 1.82, ez);
    p.castShadow = true;
    scene.add(p);
  });
});
WING_OUTER_BALCONIES.forEach(([a, b]) => addParapetAndColonnade([a, b], false, true));

// Also seal the outer side edges of the curved halls (AB-04 & EF-04) cleanly in taupe/cream masonry!
const solidMasonryMat = new THREE.MeshStandardMaterial({ map: wallBaseTex, roughness: 0.78 });
const lowerFacadeMat = new THREE.MeshStandardMaterial({ map: lowerFacadeTex, roughness: 0.76 });
[[328, 555], [322, 610]].forEach(([px, py]) => {
  const [ex, ez] = W([px, py]);
  const capCol = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 3.45, 10), matCol);
  capCol.position.set(ex, 1.72, ez);
  scene.add(capCol);
});

// Clean Royal-Blue Vector Overhead Department Arch Banners grounded by real white masonry portal pillars!
function addArchBanner(px, py, rotDeg, line1, line2, width = 5.2) {
  const tex = createArchBannerTexture(line1, line2);
  const grp = new THREE.Group();
  const [x, z] = W([px, py]);
  grp.position.set(x, 0, z);
  grp.rotation.y = (rotDeg * Math.PI) / 180;

  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(width, 1.18, 0.16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
  );
  banner.position.set(0, 3.02, 0);
  grp.add(banner);

  // Solid white masonry portal header + left/right support columns (so NO banner ever floats in mid-air!)
  const header = new THREE.Mesh(new THREE.BoxGeometry(width + 0.56, 0.24, 0.32), matCol);
  header.position.set(0, 3.64, 0);
  grp.add(header);
  [-width / 2 - 0.16, width / 2 + 0.16].forEach((ox) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.62, 0.32), matCol);
    pillar.position.set(ox, 1.81, 0);
    pillar.castShadow = true;
    grp.add(pillar);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.42), matGraniteCap);
    base.position.set(ox, 0.1, 0);
    grp.add(base);
  });

  walkOnlyGroup.add(grp);
}
// Placed cleanly PERPENDICULAR across the C-ROOMS corridor opening (start at C-41, end past C-43)!
addArchBanner(594, 524, -49, "DEPARTMENT OF", "ELECTRICAL & ELECTRONICS", 5.2); // Start of C corridor (entering C-41)
addArchBanner(788, 366, -49, "DEPARTMENT OF", "ELECTRICAL & ELECTRONICS", 5.2); // End of C corridor (leaving C-43)
addArchBanner(1176, 488, -50, "DEPARTMENT OF", "CIVIL ENGINEERING", 5.2);
// Repositioned flush across the EF-04 -> F-41 corridor portal (supported on solid floor, NOT over open air!)
addArchBanner(1214, 650, -49, "DEPARTMENT OF", "MASTER IN COMPUTER APP.", 5.2);
addArchBanner(838, 742, 0, "DR. A.P.J. ABDUL KALAM", "CENTRE FOR NATION BUILDING", 6.8);

// Clean horizontal black iron safety bars on the D-41 balcony ending cap (walkway stays 100% open!)
const [balA, balB] = [W([710, 148]), W([796, 192])];
const balMid = [(balA[0] + balB[0]) / 2, (balA[1] + balB[1]) / 2];
const balLen = Math.hypot(balB[0] - balA[0], balB[1] - balA[1]);
const balAng = -Math.atan2(balB[1] - balA[1], balB[0] - balA[0]);
for (let k = -1; k <= 1; k++) {
  const railBar = new THREE.Mesh(new THREE.BoxGeometry(balLen * 0.92, 0.06, 0.06), matIron);
  railBar.position.set(balMid[0], 1.05 + k * 0.14, balMid[1]);
  railBar.rotation.y = balAng;
  scene.add(railBar);
}

// Clean Solid Multi-Story Atrium Walls (Floors 1–3) in true VIIT cream + cyan-blue tiers!
const atriumWallPts = [...COURTYARD, COURTYARD[0]];
for (let i = 0; i < COURTYARD.length; i++) {
  const [ax, az] = W(atriumWallPts[i]);
  const [bx, bz] = W(atriumWallPts[i + 1]);
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 1) continue;
  const ang = -Math.atan2(bz - az, bx - ax);
  const bGeo = new THREE.BoxGeometry(len, 13.0, 0.34);
  const backing = new THREE.Mesh(bGeo, lowerFacadeMat);
  backing.position.set((ax + bx) / 2, -6.5, (az + bz) / 2);
  backing.rotation.y = ang;
  scene.add(backing);
}

// Build Rooms with REAL Two-Tone VIIT Walls + Doors + Enamel Room Plaques + Potted Plants!
function addPottedPlant(wx, wz) {
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.34, 8), matPot);
  pot.position.set(wx, 0.17, wz);
  scene.add(pot);
  const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), matLeaf);
  bush.position.set(wx, 0.56, wz);
  bush.scale.set(1, 1.2, 1);
  scene.add(bush);
}

for (const [name, color, str] of ROOMS) {
  const pts = P(str);
  const g04 = name.startsWith("G-04");
  const isLift = name === "Lift";
  const h = g04 ? 2.6 : isLift ? 3.55 : 3.45;
  const sideMat = isLift
    ? new THREE.MeshStandardMaterial({ color: 0x9aa4b2, roughness: 0.35, metalness: 0.55 })
    : g04
    ? new THREE.MeshStandardMaterial({ map: glassHallTex, roughness: 0.25, metalness: 0.25 })
    : new THREE.MeshStandardMaterial({ map: getWallTex("#ebe3d2"), roughness: 0.78 });

  // Use each room's EXACT VIIT floor-plan pastel colour on the roof + clean cream/taupe on the walls!
  const mesh = solid(shapeOf(pts), [matRoofByName(color), sideMat], 0, h, isLift ? 0x00e676 : 0x2a364a);
  mesh.userData.roomName = name;
  clickableRoomMeshes.push(mesh);

  const [x, y] = g04 ? [834, 925] : mid(pts);
  label(name, x, y, h + 0.85, isLift ? 1.15 : 1.42);
}

// Solid structural multi-story masonry plinth under ALL rooms (cream/cyan lower floors, proper UV mapping!)
for (const [, , str] of ROOMS) {
  const pGeo = new THREE.ExtrudeGeometry(shapeOf(P(str)), { depth: 13.0, bevelEnabled: false }).rotateX(-Math.PI / 2);
  fixExtrudeWallUVs(pGeo, 13.0);
  const plinth = new THREE.Mesh(pGeo, [matRoofFascia, lowerFacadeMat]);
  plinth.position.y = -13.0;
  scene.add(plinth);
}
// Light-filled courtyard-paving floor at ground level inside the two G-04 side OPEN TO SKY shafts (true depth, zero dark lid!)
[
  P("430,718 529,828 645,732 560,710 476,650"),
  P("1035,733 1154,832 1254,720 1218,654 1126,712"),
].forEach((shaftPts) => {
  const sFloor = new THREE.Mesh(
    new THREE.ShapeGeometry(shapeOf(shaftPts)),
    new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 0.92 })
  );
  sFloor.rotation.x = -Math.PI / 2;
  sFloor.position.y = -12.7;
  scene.add(sFloor);
});
// G-04 Inner Board Room, Meeting Hall, Server Room with clean cream header bands (zero UV stripe artifact!)
for (const [name, str] of INNER) {
  const pts = P(str);
  solid(shapeOf(pts), [new THREE.MeshStandardMaterial({ color: 0xc4b078, roughness: 0.7 }), matRoofFascia], 2.6, 0.85, 0x00e676);
  label(name, ...mid(pts), 3.9, 1.05);
}

// AGENTIX 2K26 Standee Banner right outside G-04 Board Room (seen in real photo!)
const [stX, stZ] = W([998, 725]);
const standee = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.05, 0.08), new THREE.MeshBasicMaterial({ map: agentixTex }));
standee.position.set(stX, 1.03, stZ);
standee.rotation.y = 0.72;
scene.add(standee);

// Cabins 1–18 in Abdul Kalam Center
function cabins(from, to, first, count, angle) {
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const x = from[0] + (to[0] - from[0]) * t;
    const y = from[1] + (to[1] - from[1]) * t;
    const m = new THREE.Mesh(new THREE.BoxGeometry(2, 0.55, 1.7), new THREE.MeshStandardMaterial({ color: 0xc9b36a, roughness: 0.7 }));
    const [wx, wz] = W([x, y]);
    m.position.set(wx, 2.88, wz);
    m.rotation.y = angle;
    scene.add(m);
    label(String(first + i), x, y, 3.45, 0.82);
  }
}
cabins([553, 832], [818, 1063], 1, 10, -0.72);
cabins([868, 1058], [1066, 884], 11, 8, 0.72);
OPEN.forEach(([x, y]) => label("Open to sky", x, y, 0.8, 0.95));
BLOCKS.forEach(([t, x, y]) => label(t, x, y, 1.35, 1.95));

// Glowing green architectural courtyard accent rim
const courtRimPts = [...COURTYARD, COURTYARD[0]].map((p) => { const [x, z] = W(p); return new THREE.Vector3(x, 0.06, z); });
scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(courtRimPts), new THREE.LineBasicMaterial({ color: 0x00e676, transparent: true, opacity: 0.55 })));

// Add 3 Real VIIT Granite Staircases (NW near C-41/AB-04, Lift Lobby beside Lift, SE near EF-04/F-41!)
// Matches the exact dark-granite treads, cream parapet walls & steel handrails from your photos!
function addStaircase(px, py, rotDeg, width = 3.0) {
  const [sx, sz] = W([px, py]);
  const grp = new THREE.Group();
  grp.position.set(sx, 0, sz);
  grp.rotation.y = (rotDeg * Math.PI) / 180;

  const treadMat = new THREE.MeshStandardMaterial({ color: 0x2a2e35, roughness: 0.42, metalness: 0.14 });
  const riserMat = new THREE.MeshStandardMaterial({ color: 0xe6ded0, roughness: 0.78 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xc2cbd6, metalness: 0.72, roughness: 0.25 });

  // Upper flight ascending to roof/next floor (10 crisp granite steps)
  const stepCount = 10;
  const stepRise = 0.21;
  const stepRun = 0.34;
  for (let i = 0; i < stepCount; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(width, stepRise, stepRun), [riserMat, riserMat, treadMat, riserMat, riserMat, riserMat]);
    step.position.set(0, stepRise * (i + 0.5), -i * stepRun);
    step.castShadow = true;
    step.receiveShadow = true;
    grp.add(step);
  }
  // Descending flight cutout indicator (6 dark granite steps going down)
  for (let i = 0; i < 6; i++) {
    const downStep = new THREE.Mesh(new THREE.BoxGeometry(width * 0.46, 0.18, stepRun), treadMat);
    downStep.position.set(width * 0.28, -0.18 * (i + 1), 0.7 + i * stepRun);
    grp.add(downStep);
  }

  // Left & right sloped cream stair parapet stringers + brushed steel handrail bars
  const runLen = Math.hypot(stepCount * stepRun, stepCount * stepRise);
  const slope = Math.atan2(stepCount * stepRise, stepCount * stepRun);
  [-width / 2 - 0.1, width / 2 + 0.1].forEach((ox) => {
    const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.85, runLen + 0.3), solidMasonryMat);
    stringer.position.set(ox, stepCount * stepRise * 0.5 + 0.3, -stepCount * stepRun * 0.5);
    stringer.rotation.x = slope;
    grp.add(stringer);

    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, runLen + 0.35, 8), railMat);
    rail.position.set(ox, stepCount * stepRise * 0.5 + 0.86, -stepCount * stepRun * 0.5);
    rail.rotation.x = Math.PI / 2 - slope;
    grp.add(rail);
  });

  // Top landing slab
  const landing = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.22, 1.3), treadMat);
  landing.position.set(0, stepCount * stepRise, -stepCount * stepRun - 0.45);
  grp.add(landing);

  // Subtle floor-plan staircase icon sign
  const [stLabelX, stLabelY] = [px, py];
  label("Stairs", stLabelX, stLabelY, 3.3, 0.9);
  scene.add(grp);
}

// Exact 2 symmetric staircases matching your real j_nw.jpg and lift.jpg photos!
// In lift.jpg: the wide dark-granite staircase sits IMMEDIATELY beside the Lift door, ascending NE!
// In j_se.jpg: the stairs seen from Preamble ARE that Lift staircase (no extra stair block inside F-41/G-04).
addStaircase(454, 434, 41, 2.8);   // NW Main Staircase (beside AB-04 / C-41 floor-plan board)
addStaircase(1124, 464, -49, 2.9); // Lift Lobby Staircase (flush RIGHT beside the Teja Lift!)

// Build full VIIT surrounding campus & interior polish (solar panels, waving flag, hoops, 90+ trees, LEDs, desks, fountain!)
const envPolish = buildEnvironmentPolish({ scene, walkOnlyGroup, W, COURTYARD, WALKS, rooms: ROOMS });
let nightMode = false;

// =====================================================================
// WALKABILITY, DOORS, PLAQUES, & PATHFINDING
// =====================================================================
function inside([x, y], poly) {
  let r = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[j];
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) r = !r;
  }
  return r;
}

const solids = ROOMS.map((r) => P(r[2]));
const free = (p) => WALKS.some((w) => inside(p, w)) && !inside(p, COURTYARD) && !solids.some((q) => inside(p, q));

const places = [];
ROOMS.forEach(([name, , str, photoFile, axisLeft, axisRight], n) => {
  const q = solids[n];
  let edges = q
    .map((a, i) => [a, q[(i + 1) % q.length]])
    .sort((a, b) => Math.hypot(b[1][0] - b[0][0], b[1][1] - b[0][1]) - Math.hypot(a[1][0] - a[0][0], a[1][1] - a[0][1]));

  // Explicit real-world corridor door edge index (eliminates longest-edge doors flipping to back/side walls!)
  const FORCED_DOOR_EDGE = {
    "C-41 Circuits Lab": 2,     // SE edge straight into Prudhvi corridor
    "C-42 Measurements Lab": 2, // SE edge straight into Prudhvi corridor
    "C-43 Control Lab": 2,      // SE edge straight into Prudhvi corridor (linear with C-41 & C-42!)
    "D-41": 3,                  // SW edge facing NW balcony wing
    "D-42": 3,                  // SW edge straight into Teja corridor
    "D-43": 3,                  // SW edge straight into Teja corridor
    "D-44": 3,                  // SW edge straight into Teja corridor
    "B-44": 3, "B-43": 3, "B-42": 3, "B-41(B) Ladies": 3, "B-41(A) Gents": 3,
    "E-44 MCA Staff": 2, "E-43": 2, "E-42": 2, "E-41(B) Ladies": 2, "E-41(A) Gents": 2,
    "A-41 IT Staff": 0, "A-42": 0, "A-43 Lecture Hall": 0, "A-44 Lecture Hall": 0,
    "F-41": 1, "F-42": 1, "F-43": 1, "F-44": 1,
  };
  if (name in FORCED_DOOR_EDGE) {
    const idx = FORCED_DOOR_EDGE[name];
    const forced = [q[idx], q[(idx + 1) % q.length]];
    edges = [forced, ...edges];
  }

  for (const [a, b] of edges) {
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const nx = (b[1] - a[1]) / len;
    const ny = -(b[0] - a[0]) / len;
    const side = [1, -1].find((k) => free([m[0] + nx * 6 * k, m[1] + ny * 6 * k]));
    if (!side) continue;
    const out = (d) => [m[0] + nx * d * side, m[1] + ny * d * side];
    const doorAng = Math.atan2(nx, ny);
    const isLift = name === "Lift";

    // Detailed Door / Stainless Steel Lift Shaft
    const [dx, dz] = W(out(1.2));
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(isLift ? 1.55 : 1.32, 2.28, 0.16),
      new THREE.MeshStandardMaterial({ map: isLift ? liftDoorTex : woodDoorTex, roughness: isLift ? 0.3 : 0.72, metalness: isLift ? 0.65 : 0.05 })
    );
    door.position.set(dx, 1.14, dz);
    door.rotation.y = doorAng;
    scene.add(door);

    // Authentic Red+Blue Enameled VIIT Room Sign Plaque right over every doorway!
    const [px, pz] = W(out(2.2));
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.39, 0.08),
      new THREE.MeshBasicMaterial({ map: createRoomPlaqueTexture(name) })
    );
    plaque.position.set(px, 2.58, pz);
    plaque.rotation.y = doorAng;
    scene.add(plaque);

    // Decorative potted plants outside key halls & labs (matches real photos!)
    if (name.startsWith("D-4") || name.startsWith("C-4") || name.startsWith("AB-04") || name.startsWith("EF-04")) {
      const [plx, plz] = W([m[0] + nx * 4 * side - (b[0] - a[0]) / len * 16, m[1] + ny * 4 * side - (b[1] - a[1]) / len * 16]);
      addPottedPlant(plx, plz);
    }

    const stand = [34, 28, 22, 16, 10].map(out).find(free) || out(22);
    places.push({ name, stand, face: m, center: mid(q), photoFile, axisLeft, axisRight });
    break;
  }
});

// =====================================================================
// ASPHALT / FLIGHT-SIM GLOWING 3D CHEVRON PATHWAY + DESTINATION BEACON
// =====================================================================
const chevronGroup = new THREE.Group();
scene.add(chevronGroup);
const chevronMeshes = [];
let routeRibbonMesh = null;

// Subtle, clean glowing destination floor ring (never blocks the room view!)
const beaconGroup = new THREE.Group();
const beaconRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.72, 0.055, 8, 32),
  new THREE.MeshBasicMaterial({ color: 0x00e676, transparent: true, opacity: 0.78 })
);
beaconRing.rotation.x = Math.PI / 2;
beaconRing.position.y = 0.08;
const beaconBeam = new THREE.Mesh(
  new THREE.CylinderGeometry(0.14, 0.55, 2.2, 16, 1, true),
  new THREE.MeshBasicMaterial({ color: 0x00e676, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false })
);
beaconBeam.position.y = 1.1;
beaconGroup.add(beaconRing, beaconBeam);
beaconGroup.visible = false;
scene.add(beaconGroup);

function makeChevronGeo() {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0.88);
  sh.lineTo(1.1, -0.18);
  sh.lineTo(0.78, -0.5);
  sh.lineTo(0, 0.24);
  sh.lineTo(-0.78, -0.5);
  sh.lineTo(-1.1, -0.18);
  sh.closePath();
  const geo = new THREE.ShapeGeometry(sh);
  geo.rotateX(-Math.PI / 2);
  return geo;
}
const CHEV_GEO = makeChevronGeo();
const laneGlowMat = new THREE.MeshBasicMaterial({ color: 0x00e676, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });

function rebuildAsphaltChevrons(pathPts) {
  while (chevronGroup.children.length) chevronGroup.remove(chevronGroup.children[0]);
  chevronMeshes.length = 0;
  if (routeRibbonMesh) { scene.remove(routeRibbonMesh); routeRibbonMesh.geometry.dispose(); routeRibbonMesh = null; }
  if (!pathPts || pathPts.length < 2) { beaconGroup.visible = false; return; }

  const worldPts = pathPts.map((p) => { const [x, z] = W(p); return new THREE.Vector3(x, 0.09, z); });
  const laneGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(worldPts), Math.max(12, worldPts.length * 3), 0.18, 6, false);
  routeRibbonMesh = new THREE.Mesh(laneGeo, laneGlowMat);
  scene.add(routeRibbonMesh);

  let accum = 0;
  const spacing = 2.35;
  for (let i = 0; i < worldPts.length - 1; i++) {
    const a = worldPts[i];
    const b = worldPts[i + 1];
    const segLen = a.distanceTo(b);
    if (segLen < 0.01) continue;
    const dir = new THREE.Vector3().subVectors(b, a).normalize();
    const angle = Math.atan2(dir.x, dir.z);
    let d = spacing - accum;
    while (d <= segLen) {
      const pos = new THREE.Vector3().lerpVectors(a, b, d / segLen);
      const mesh = new THREE.Mesh(
        CHEV_GEO,
        new THREE.MeshBasicMaterial({ color: 0x00e676, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
      );
      mesh.position.set(pos.x, 0.13, pos.z);
      mesh.rotation.y = angle + Math.PI;
      chevronGroup.add(mesh);
      chevronMeshes.push(mesh);
      d += spacing;
    }
    accum = (accum + segLen) % spacing;
  }

  const end = worldPts[worldPts.length - 1];
  beaconGroup.position.set(end.x, 0, end.z);
  beaconGroup.visible = true;
}

// =====================================================================
// TRUE WEIGHTED DIJKSTRA'S SHORTEST-PATH ALGORITHM (Fastest/Balanced/Step-Free)
// =====================================================================
let routeMode = "step_free";
let lastDijkstraStats = { explored: 0, cost: 0, meters: 0 };

function cellPenalty(px, py) {
  // Prefer wide corridor centerlines in Step-Free/Balanced; penalize wall-hugging & crowded corners
  const nearWall =
    !free([px + 10, py]) || !free([px - 10, py]) || !free([px, py + 10]) || !free([px, py - 10]);
  // High-traffic junctions (near AB-04, courtyard corners, G-04 entrance)
  const crowded =
    Math.hypot(px - 505, py - 582) < 60 ||
    Math.hypot(px - 1140, py - 595) < 60 ||
    Math.hypot(px - 835, py - 745) < 65;

  if (routeMode === "fastest") return 1.0;
  if (routeMode === "balanced") {
    return 1.0 + (nearWall ? 0.35 : 0) + (crowded ? 0.45 : 0);
  }
  // step_free: strong priority on open 3.66m centerline & Lift approach
  const nearLift = Math.hypot(px - 1090, py - 498) < 85;
  return (nearLift ? 0.78 : 1.0) + (nearWall ? 0.95 : 0) + (crowded ? 0.25 : 0);
}

function routePath(from, to) {
  const C = 7;
  const key = (x, y) => `${x},${y}`;
  const start = from.map((v) => Math.round(v / C));
  const end = to.map((v) => Math.round(v / C));
  const startK = key(...start);

  const distCost = new Map([[startK, 0]]);
  const prev = new Map([[startK, null]]);
  const visited = new Set();
  // Lightweight min-priority array (fast on ~2500 walkable cells)
  const pq = [{ x: start[0], y: start[1], k: startK, g: 0 }];
  let explored = 0;

  const dirs = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
  ];

  while (pq.length) {
    // Pop lowest Dijkstra cost node
    let minIdx = 0;
    for (let i = 1; i < pq.length; i++) if (pq[i].g < pq[minIdx].g) minIdx = i;
    const cur = pq.splice(minIdx, 1)[0];
    if (visited.has(cur.k)) continue;
    visited.add(cur.k);
    explored += 1;

    if (Math.abs(cur.x - end[0]) < 2 && Math.abs(cur.y - end[1]) < 2) {
      const out = [to];
      let trace = [cur.x, cur.y];
      while (trace) {
        out.unshift([trace[0] * C, trace[1] * C]);
        trace = prev.get(key(...trace));
      }
      const meters = Math.round(out.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) * S : 0), 0));
      lastDijkstraStats = { explored, cost: Math.round(cur.g), meters };
      return out;
    }

    for (const [dx, dy, stepLen] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const nk = key(nx, ny);
      if (visited.has(nk)) continue;
      const px = nx * C;
      const py = ny * C;
      if (!free([px, py])) continue;
      const ng = cur.g + stepLen * C * S * cellPenalty(px, py);
      if (ng < (distCost.get(nk) ?? Infinity)) {
        distCost.set(nk, ng);
        prev.set(nk, [cur.x, cur.y]);
        pq.push({ x: nx, y: ny, k: nk, g: ng });
      }
    }
  }

  lastDijkstraStats = { explored, cost: 0, meters: 0 };
  return [];
}

// =====================================================================
// STATE, GPS, 360° POV ALIGNMENT, & AUTO TOUR
// =====================================================================
const me = { p: [505, 582], yaw: -Math.PI / 2, pitch: 0 };
const yawTo = (a, b) => Math.atan2(a[0] - b[0], a[1] - b[1]);
const norm360 = (d) => ((d % 360) + 360) % 360;
const signedDelta = (a, b) => ((b - a + 540) % 360) - 180;
const radToDeg = (r) => (r * 180) / Math.PI;
const CARDINALS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

let mode = "walk";
let path = [];
let goal = null;
let autoPanoOnArrive = false;
let autoTour = false;
let gpsWatchId = null;
let gpsActive = false;
let gpsFix = null;
let gpsRotDeg = 180;
let gpsOffset = { dLat: 0, dLng: 0 };
let customPovOffsets = {};
let panoViewer = null;
let panoOpen = false;
let splitMode = false;
let activePanoPlace = null;

try {
  const saved = JSON.parse(localStorage.getItem("viit_twin_cal") || "null");
  if (saved) {
    if (typeof saved.rotDeg === "number") gpsRotDeg = saved.rotDeg;
    if (saved.offset) gpsOffset = saved.offset;
    if (saved.povOffsets) customPovOffsets = saved.povOffsets;
  }
} catch { /* ignore */ }

const saveCal = () => {
  try { localStorage.setItem("viit_twin_cal", JSON.stringify({ rotDeg: gpsRotDeg, offset: gpsOffset, povOffsets: customPovOffsets })); } catch { /* ignore */ }
};

const $ = (id) => document.getElementById(id);
const toast = (msg) => {
  const t = $("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(toast._id);
  toast._id = setTimeout(() => t.classList.add("hidden"), 2300);
};

// 3D Live User GPS Marker (cyan beacon + pulsing accuracy ring on the real floor!)
const gpsPinGroup = new THREE.Group();
const gpsAccRing = new THREE.Mesh(
  new THREE.TorusGeometry(1.4, 0.09, 10, 32),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 })
);
gpsAccRing.rotation.x = Math.PI / 2;
gpsAccRing.position.y = 0.28;
const gpsOrb = new THREE.Mesh(
  new THREE.SphereGeometry(0.42, 16, 12),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
);
gpsOrb.position.y = 0.9;
const gpsStem = new THREE.Mesh(
  new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7 })
);
gpsStem.position.y = 0.45;
gpsPinGroup.add(gpsAccRing, gpsOrb, gpsStem);
gpsPinGroup.visible = false;
scene.add(gpsPinGroup);

function haversineM(lat1, lng1, lat2, lng2) {
  const r = Math.PI / 180;
  const dLat = (lat2 - lat1) * r;
  const dLng = (lng2 - lng1) * r;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function compassBearing(lat1, lng1, lat2, lng2) {
  const r = Math.PI / 180;
  const y = Math.sin((lng2 - lng1) * r) * Math.cos(lat2 * r);
  const x = Math.cos(lat1 * r) * Math.sin(lat2 * r) - Math.sin(lat1 * r) * Math.cos(lat2 * r) * Math.cos((lng2 - lng1) * r);
  return (radToDeg(Math.atan2(y, x)) + 360) % 360;
}

const fromSel = $("fromSelect");
const destSel = $("destSelect");
places.forEach((p, i) => {
  fromSel.add(new Option(p.name, i));
  destSel.add(new Option(p.name, i));
});
fromSel.value = String(Math.max(0, places.findIndex((p) => p.name.startsWith("AB-04"))));
destSel.value = String(Math.max(0, places.findIndex((p) => p.name.startsWith("C-43"))));
fromSel.onchange = () => {
  const pl = places[Number(fromSel.value)];
  if (!pl) return;
  me.p = [...pl.stand];
  $("roomBadge").textContent = `At ${pl.name}`;
  if (goal) routeToPlace(goal);
  else toast(`Starting from ${pl.name}`);
};

const nearestPlaceTo = (p) => places.reduce((best, pl) => (Math.hypot(pl.stand[0] - p[0], pl.stand[1] - p[1]) < Math.hypot(best.stand[0] - p[0], best.stand[1] - p[1]) ? pl : best), places[0]);
const compassDegFromWalkDir = (dx, dy) => norm360(radToDeg(Math.atan2(dx, -dy)));

function computePovYawForPlace(place, walkCompassDeg) {
  const dLeft = Math.abs(signedDelta(walkCompassDeg, place.axisLeft));
  const dRight = Math.abs(signedDelta(walkCompassDeg, place.axisRight));
  const baseYaw = dLeft <= dRight ? -82 : 82;
  return signedDelta(0, baseYaw + (customPovOffsets[place.name] || 0));
}

function getCurrentWalkHeadingDeg() {
  if (path.length >= 2) {
    const next = path[Math.min(2, path.length - 1)];
    return compassDegFromWalkDir(next[0] - me.p[0], next[1] - me.p[1]);
  }
  if (goal) return compassDegFromWalkDir(goal.face[0] - me.p[0], goal.face[1] - me.p[1]);
  return norm360(-radToDeg(me.yaw));
}

function resizeRendererForLayout() {
  const w = splitMode ? Math.floor(innerWidth / 2) : innerWidth;
  camera.aspect = w / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(w, innerHeight);
  if (panoViewer) {
    try { panoViewer.resize(); } catch { /* ignore */ }
  }
}

function setSplitMode(enabled) {
  splitMode = enabled;
  document.body.classList.toggle("split-mode", splitMode);
  $("splitBtn").classList.toggle("active", splitMode);
  $("splitBtn").setAttribute("aria-pressed", String(splitMode));
  $("splitLabel").classList.toggle("hidden", !splitMode);
  if (splitMode) {
    openRealPanoFor(nearestPlaceTo(me.p), true);
    toast("Side-by-Side: 3D Twin (Left) + Real 360° (Right)");
  } else {
    closeRealPano();
  }
  resizeRendererForLayout();
}

function closeRealPano() {
  panoOpen = false;
  splitMode = false;
  document.body.classList.remove("split-mode");
  $("splitBtn").classList.remove("active");
  $("splitBtn").setAttribute("aria-pressed", "false");
  $("splitLabel").classList.add("hidden");
  $("panoOverlay").classList.add("hidden");
  if (panoViewer) { try { panoViewer.destroy(); } catch { /* ignore */ } panoViewer = null; }
  resizeRendererForLayout();
}

function openRealPanoFor(place, keepSplit = false) {
  if (!keepSplit && splitMode) {
    // Stay in side-by-side mode when auto-switching rooms while walking!
  }
  activePanoPlace = place;
  panoOpen = true;
  const povYaw = computePovYawForPlace(place, getCurrentWalkHeadingDeg());
  $("panoOverlay").classList.remove("hidden");
  $("panoRoomTitle").textContent = place.name;
  $("panoPovDir").textContent = `POV ${Math.round(norm360(povYaw))}°`;

  if (path.length > 0 && goal) {
    $("panoPathwayBtn").classList.remove("hidden");
    $("panoPathwayLabel").textContent = `TO ${goal.name.toUpperCase()} · WALK →`;
  } else {
    $("panoPathwayBtn").classList.add("hidden");
  }

  if (panoViewer) { try { panoViewer.destroy(); } catch { /* ignore */ } panoViewer = null; }
  panoViewer = pannellum.viewer("panorama", {
    type: "equirectangular",
    panorama: `/static/panoramas/${place.photoFile}`,
    autoLoad: true,
    showControls: false,
    yaw: povYaw,
    pitch: 0,
    hfov: 88,
    minHfov: 48,
    maxHfov: 108,
    minPitch: -26,
    maxPitch: 26,
    friction: 0.16,
  });
}

$("splitBtn").onclick = () => setSplitMode(!splitMode);
$("openPanoBtn").onclick = () => {
  splitMode = false;
  document.body.classList.remove("split-mode");
  $("splitBtn").classList.remove("active");
  $("splitLabel").classList.add("hidden");
  resizeRendererForLayout();
  openRealPanoFor(nearestPlaceTo(me.p), false);
};
$("closePanoBtn").onclick = closeRealPano;
$("modeSelect").onchange = (e) => {
  routeMode = e.target.value;
  if (goal) routeToPlace(goal);
  else toast(`Dijkstra mode: ${e.target.selectedOptions[0].text}`);
};
$("povLeftBtn").onclick = () => {
  if (!activePanoPlace || !panoViewer) return;
  customPovOffsets[activePanoPlace.name] = (customPovOffsets[activePanoPlace.name] || 0) - 15;
  saveCal();
  const y = panoViewer.getYaw() - 15;
  panoViewer.setYaw(y);
  $("panoPovDir").textContent = `POV ${Math.round(norm360(y))}°`;
  toast(`Saved POV angle for ${activePanoPlace.name}`);
};
$("povRightBtn").onclick = () => {
  if (!activePanoPlace || !panoViewer) return;
  customPovOffsets[activePanoPlace.name] = (customPovOffsets[activePanoPlace.name] || 0) + 15;
  saveCal();
  const y = panoViewer.getYaw() + 15;
  panoViewer.setYaw(y);
  $("panoPovDir").textContent = `POV ${Math.round(norm360(y))}°`;
  toast(`Saved POV angle for ${activePanoPlace.name}`);
};
$("panoPathwayBtn").onclick = () => {
  if (path.length >= 2 && goal) {
    me.p = [...path[Math.min(4, path.length - 1)]];
    path = routePath(me.p, goal.stand);
    rebuildAsphaltChevrons(path);
    openRealPanoFor(nearestPlaceTo(me.p));
    if (Math.hypot(me.p[0] - goal.stand[0], me.p[1] - goal.stand[1]) < 26) {
      toast(`Arrived at ${goal.name}!`);
      path = [];
    }
  } else closeRealPano();
};

// GPS <-> Plan Projection (180° default fix)
function latLngToPlan(lat, lng) {
  const aLat = lat - (gpsOffset.dLat || 0);
  const aLng = lng - (gpsOffset.dLng || 0);
  const x0 = ((aLng - GEO.lngLeft) / (GEO.lngRight - GEO.lngLeft)) * PLAN_W;
  const y0 = ((GEO.latTop - aLat) / (GEO.latTop - GEO.latBottom)) * PLAN_H;
  const rot = ((gpsRotDeg % 360) + 360) % 360;
  if (rot === 90) return [y0 * (PLAN_W / PLAN_H), (PLAN_W - x0) * (PLAN_H / PLAN_W)];
  if (rot === 180) return [PLAN_W - x0, PLAN_H - y0];
  if (rot === 270) return [(PLAN_H - y0) * (PLAN_W / PLAN_H), x0 * (PLAN_H / PLAN_W)];
  return [x0, y0];
}
function planToLatLngNoOffset(x, y) {
  const rot = ((gpsRotDeg % 360) + 360) % 360;
  let rx = x;
  let ry = y;
  if (rot === 90) { rx = (PLAN_H - y) * (PLAN_W / PLAN_H); ry = x * (PLAN_H / PLAN_W); }
  else if (rot === 180) { rx = PLAN_W - x; ry = PLAN_H - y; }
  else if (rot === 270) { rx = y * (PLAN_W / PLAN_H); ry = (PLAN_W - x) * (PLAN_H / PLAN_W); }
  return { lat: GEO.latTop - (ry / PLAN_H) * (GEO.latTop - GEO.latBottom), lng: GEO.lngLeft + (rx / PLAN_W) * (GEO.lngRight - GEO.lngLeft) };
}

function handleGpsSuccess(pos, navigateAfter = false) {
  gpsFix = { lat: pos.coords.latitude, lng: pos.coords.longitude, acc: pos.coords.accuracy || 5 };
  const pt = latLngToPlan(gpsFix.lat, gpsFix.lng);
  const clamped = [Math.max(40, Math.min(PLAN_W - 40, pt[0])), Math.max(40, Math.min(PLAN_H - 40, pt[1]))];
  const [gx, gz] = W(clamped);
  gpsPinGroup.position.set(gx, 0, gz);
  gpsPinGroup.visible = true;

  const nearest = nearestPlaceTo(pt);
  const dCampus = Math.hypot(pt[0] - nearest.stand[0], pt[1] - nearest.stand[1]) * S;
  const activeDest = places[Number(destSel.value)] || goal;
  const destGeo = activeDest ? planToLatLngNoOffset(activeDest.stand[0], activeDest.stand[1]) : null;
  const brg = destGeo ? compassBearing(gpsFix.lat, gpsFix.lng, destGeo.lat + (gpsOffset.dLat || 0), destGeo.lng + (gpsOffset.dLng || 0)) : 0;
  const distM = destGeo ? haversineM(gpsFix.lat, gpsFix.lng, destGeo.lat + (gpsOffset.dLat || 0), destGeo.lng + (gpsOffset.dLng || 0)) : 0;

  $("gpsText").textContent = `GPS ±${Math.round(gpsFix.acc)}m`;
  $("gpsCoords").textContent = `${gpsFix.lat.toFixed(5)}, ${gpsFix.lng.toFixed(5)} · ${Math.round(distM)}m ${CARDINALS[Math.round(brg / 45) % 8]}`;

  if (dCampus < 150) {
    me.p = [...nearest.stand];
    fromSel.value = String(places.indexOf(nearest));
    $("roomBadge").textContent = `GPS: ${nearest.name}`;
    if (navigateAfter && activeDest) {
      routeToPlace(activeDest);
      toast(`Located at ${nearest.name} → Routing to ${activeDest.name}`);
    }
  } else {
    $("roomBadge").textContent = `Off-site (${Math.round(dCampus)}m)`;
    if (navigateAfter) {
      $("statusMsg").textContent = `GPS off-site (${Math.round(dCampus)}m) · pick "From" or tap Lock in your room`;
      toast(`GPS ${Math.round(dCampus)}m from Floor-4 — pick From room or tap Lock`);
    }
  }
}

function startLiveGps(navigateAfter = false, silent = false) {
  if (!("geolocation" in navigator)) {
    $("gpsCoords").textContent = "GPS unavailable — use From dropdown";
    if (!silent) toast("GPS unavailable on this device");
    return;
  }
  if (gpsWatchId !== null && navigator.geolocation) {
    navigator.geolocation.clearWatch(gpsWatchId);
    gpsWatchId = null;
  }
  gpsActive = true;
  $("gpsBtn").classList.add("active");
  $("gpsDot").className = "live-dot cyan-pulse";
  $("gpsText").textContent = "Locating…";
  $("gpsCoords").textContent = "Requesting live location…";

  navigator.geolocation.getCurrentPosition(
    (pos) => handleGpsSuccess(pos, navigateAfter),
    () => {
      if (!silent) {
        $("gpsBtn").classList.remove("active");
        $("gpsDot").className = "live-dot dot-orange";
        $("gpsText").textContent = "Find Me";
        $("gpsCoords").textContent = "Allow location or select From room";
        toast("Location blocked/timed out — select From room below");
      } else {
        $("gpsBtn").classList.remove("active");
        $("gpsDot").className = "live-dot dot-off";
        $("gpsText").textContent = "Find Me";
        $("gpsCoords").textContent = "Tap Find Me to enable GPS, or choose From";
      }
      gpsActive = false;
    },
    { enableHighAccuracy: true, timeout: 9000, maximumAge: 5000 }
  );

  gpsWatchId = navigator.geolocation.watchPosition(
    (pos) => handleGpsSuccess(pos, false),
    () => {},
    { enableHighAccuracy: true, maximumAge: 4000, timeout: 12000 }
  );
}

function toggleGps() {
  if (gpsActive) {
    if (gpsWatchId !== null && navigator.geolocation) navigator.geolocation.clearWatch(gpsWatchId);
    gpsWatchId = null;
    gpsActive = false;
    gpsFix = null;
    gpsPinGroup.visible = false;
    $("gpsBtn").classList.remove("active");
    $("gpsDot").className = "live-dot dot-off";
    $("gpsText").textContent = "Find Me";
    $("gpsCoords").textContent = "GPS off — tap Find Me or choose From";
    toast("Live GPS stopped");
    return;
  }
  startLiveGps(true, false);
}

$("gpsBtn").onclick = toggleGps;
$("gpsFlipBtn").textContent = `GPS ${gpsRotDeg}°`;
$("gpsFlipBtn").onclick = () => {
  gpsRotDeg = (gpsRotDeg + 90) % 360;
  $("gpsFlipBtn").textContent = `GPS ${gpsRotDeg}°`;
  saveCal();
  toast(`GPS aligned to ${gpsRotDeg}°`);
};
$("lockGpsBtn").onclick = () => {
  if (!gpsFix) { toast("Start Live GPS first, then tap Lock"); return; }
  const cur = nearestPlaceTo(me.p);
  const raw = planToLatLngNoOffset(cur.stand[0], cur.stand[1]);
  gpsOffset = { dLat: gpsFix.lat - raw.lat, dLng: gpsFix.lng - raw.lng };
  saveCal();
  toast(`GPS locked to ${cur.name}!`);
};
$("autoPanoToggle").onclick = () => {
  autoPanoOnArrive = !autoPanoOnArrive;
  $("autoPanoToggle").textContent = `Auto 360°${autoPanoOnArrive ? " ✓" : ""}`;
  $("autoPanoToggle").classList.toggle("on", autoPanoOnArrive);
};
$("tourBtn").onclick = () => {
  autoTour = !autoTour;
  $("tourBtn").classList.toggle("on", autoTour);
  if (autoTour) setView("tilt");
  controls.autoRotate = autoTour;
  controls.autoRotateSpeed = 1.1;
  toast(autoTour ? "3D Auto Tour enabled" : "Auto Tour paused");
};
$("dayNightBtn").onclick = () => {
  nightMode = !nightMode;
  $("dayNightBtn").classList.toggle("on", nightMode);
  $("dayNightBtn").textContent = nightMode ? "Night ✓" : "Day / Night";
  hemi.intensity = nightMode ? 0.34 : 1.35;
  sun.intensity = nightMode ? 0.22 : 1.55;
  greenRim.intensity = nightMode ? 0.95 : 0.22;
  renderer.toneMappingExposure = nightMode ? 0.92 : 1.08;
  envPolish.animState.ledMaterials.forEach((m) => m.color.setHex(nightMode ? 0xffeec9 : 0xf6fbff));
  if (mode === "walk") {
    scene.background.set(nightMode ? 0x070b16 : 0x6ca8e6);
    scene.fog.color.set(nightMode ? 0x070b16 : 0xc2def7);
    skyDome.visible = !nightMode;
  }
  toast(nightMode ? "OLED Night Campus Showcase" : "Daylight Visakhapatnam View");
};

// =====================================================================
// RADAR MINI-MAP
// =====================================================================
const r = $("radar").getContext("2d");
r.scale(0.2, 0.2);
function drawPoly(pts, color) {
  r.beginPath();
  pts.forEach(([x, y], i) => (i ? r.lineTo(x, y) : r.moveTo(x, y)));
  r.closePath(); r.fillStyle = color; r.fill();
}
function minimap() {
  r.fillStyle = "#0b1018";
  r.fillRect(0, 0, 1600, 1200);
  WALKS.forEach((w) => drawPoly(w, "#2c3a4f"));
  drawPoly(COURTYARD, "#0b1018");
  ROOMS.forEach(([, color, str]) => drawPoly(P(str), color));
  if (path.length > 1) {
    r.beginPath();
    path.forEach(([x, y], i) => (i ? r.lineTo(x, y) : r.moveTo(x, y)));
    r.strokeStyle = "#00e676";
    r.lineWidth = 22;
    r.lineCap = "round";
    r.lineJoin = "round";
    r.stroke();
  }
  const [x, y] = me.p;
  const a = me.yaw;
  const pt = (t, d) => [x - Math.sin(a + t) * d, y - Math.cos(a + t) * d];
  if (gpsFix) {
    const gp = latLngToPlan(gpsFix.lat, gpsFix.lng);
    const gx = Math.max(40, Math.min(1560, gp[0]));
    const gy = Math.max(40, Math.min(1160, gp[1]));
    r.beginPath();
    r.arc(gx, gy, 34, 0, Math.PI * 2);
    r.fillStyle = "rgba(56,189,248,0.85)";
    r.fill();
  }
  drawPoly([[x, y], pt(0.42, 130), pt(-0.42, 130)], "rgba(0,230,118,0.28)");
  drawPoly([pt(0, 62), pt(2.45, 38), pt(-2.45, 38)], "#00e676");
}

// =====================================================================
// VIEW MODES + CLICK-ANY-3D-ROOM TO ROUTE!
// =====================================================================
function routeToPlace(place) {
  goal = place;
  const idx = places.indexOf(place);
  if (idx >= 0) destSel.value = String(idx);
  autoTour = false;
  controls.autoRotate = false;
  $("tourBtn").classList.remove("on");
  setView("walk");
  path = routePath(me.p, goal.stand);
  rebuildAsphaltChevrons(path);
  if (path.length) {
    const meters = lastDijkstraStats.meters;
    const modeLabel = routeMode === "step_free" ? "Step-Free" : routeMode === "balanced" ? "Balanced" : "Fastest";
    $("routeInfo").textContent = `Dijkstra ${modeLabel} · ${meters} m · ~${Math.max(10, Math.round(meters / 1.32))} s (${lastDijkstraStats.explored} nodes)`;
    $("statusMsg").textContent = `Dijkstra [${modeLabel}] → ${goal.name} (${meters} m)`;
    $("statusArrow").textContent = "↑";
    if (path.length >= 2) me.yaw = yawTo(me.p, path[1]);
  } else {
    $("statusMsg").textContent = "No corridor route found";
  }
}

function setView(next) {
  mode = next;
  const walking = mode === "walk";
  tags.forEach((t) => (t.visible = !walking));
  walkOnlyGroup.visible = walking; // Real ceilings & blue arch banners in Walk; crisp cutaway in 3D Map & Plan!
  skyDome.visible = walking;
  $("pad").style.display = walking ? "flex" : "none";
  controls.enabled = !walking;
  camera.fov = walking ? 66 : 48;
  camera.updateProjectionMatrix();
  scene.background.set(walking ? 0x6ca8e6 : 0x060911);
  scene.fog.color.set(walking ? 0xc2def7 : 0x060911);
  scene.fog.density = walking ? 0.0042 : 0.002;

  $("btnWalk").classList.toggle("active", next === "walk");
  $("btnTilt").classList.toggle("active", next === "tilt");
  $("btnTop").classList.toggle("active", next === "top");
  if (walking) { autoTour = false; controls.autoRotate = false; $("tourBtn").classList.remove("on"); return; }

  const tilt = mode === "top" ? 0 : 0.72;
  const t = Math.tan(THREE.MathUtils.degToRad(24));
  const d = Math.max(46 / t, 68 / (t * camera.aspect));
  camera.position.set(0, d * Math.cos(tilt), d * Math.sin(tilt) + 0.01);
  controls.target.set(0, 0, 0);
  controls.update();
}

$("btnWalk").onclick = () => setView("walk");
$("btnTilt").onclick = () => setView("tilt");
$("btnTop").onclick = () => setView("top");
$("goBtn").onclick = () => routeToPlace(places[Number(destSel.value)]);

// Raycaster: click any 3D room block in 3D Map or Plan view to route right there!
const raycaster = new THREE.Raycaster();
const ptr = new THREE.Vector2();
let downPos = null;
renderer.domElement.addEventListener("pointerdown", (e) => { downPos = [e.clientX, e.clientY]; drag = [e.clientX, e.clientY, e.pointerId]; });
renderer.domElement.addEventListener("pointerup", (e) => {
  if (mode !== "walk" && downPos && Math.hypot(e.clientX - downPos[0], e.clientY - downPos[1]) < 6) {
    ptr.x = (e.clientX / innerWidth) * 2 - 1;
    ptr.y = -(e.clientY / innerHeight) * 2 + 1;
    raycaster.setFromCamera(ptr, camera);
    const hits = raycaster.intersectObjects(clickableRoomMeshes, false);
    if (hits.length) {
      const targetName = hits[0].object.userData.roomName;
      const pl = places.find((p) => p.name === targetName);
      if (pl) { toast(`Routing to ${pl.name}`); routeToPlace(pl); }
    }
  }
  downPos = null;
});

// Controls
const keys = {};
const stopPath = () => { if (path.length) { path = []; $("statusMsg").textContent = "Free walk · Pick a room to route again"; } };
addEventListener("keydown", (e) => { if (!e.target.matches("select,input")) keys[e.key.toLowerCase()] = true; });
addEventListener("keyup", (e) => (keys[e.key.toLowerCase()] = false));

document.querySelectorAll("#pad button").forEach((b) => {
  b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); keys[b.dataset.k] = true; };
  b.onpointerup = b.onpointercancel = () => (keys[b.dataset.k] = false);
  b.oncontextmenu = (e) => e.preventDefault();
});

let drag = null;
addEventListener("pointerup", () => (drag = null));
addEventListener("pointercancel", () => (drag = null));
addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag[2] || mode !== "walk" || (panoOpen && !splitMode)) return;
  me.yaw += (e.clientX - drag[0]) * 0.005;
  me.pitch = Math.max(-1.0, Math.min(1.0, me.pitch + (e.clientY - drag[1]) * 0.005));
  drag = [e.clientX, e.clientY, e.pointerId];
});

let walkBobPhase = 0;
function step(dt) {
  const f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0);
  const turn = (keys.a || keys.arrowleft ? 1 : 0) - (keys.d || keys.arrowright ? 1 : 0);
  if ((f || turn) && path.length) stopPath();
  me.yaw += turn * 1.9 * dt;

  let moving = false;
  if (path.length) {
    moving = true;
    const t = path[0];
    const dx = t[0] - me.p[0];
    const dy = t[1] - me.p[1];
    const d = Math.hypot(dx, dy);
    const mv = (5.4 / S) * dt;
    if (d <= mv) {
      me.p = [...t];
      path.shift();
      if (!path.length && goal) {
        me.yaw = yawTo(me.p, goal.face);
        beaconGroup.visible = false;
        $("statusMsg").textContent = `Arrived at ${goal.name}`;
        $("statusArrow").textContent = "✓";
        toast(`Arrived at ${goal.name}!`);
        if (autoPanoOnArrive) openRealPanoFor(goal);
      }
    } else {
      me.p = [me.p[0] + (dx / d) * mv, me.p[1] + (dy / d) * mv];
      const lookTarget = path[Math.min(2, path.length - 1)];
      const diff = yawTo(me.p, lookTarget) - me.yaw;
      if (!drag) me.yaw += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, 5.2 * dt);
    }
  } else if (f) {
    moving = true;
    const vx = -Math.sin(me.yaw) * f * (4.2 / S) * dt;
    const vy = -Math.cos(me.yaw) * f * (4.2 / S) * dt;
    for (const n of [[me.p[0] + vx, me.p[1] + vy], [me.p[0] + vx, me.p[1]], [me.p[0], me.p[1] + vy]]) {
      if (free(n)) { me.p = n; break; }
    }
  }

  // Natural subtle eye-bob while walking!
  walkBobPhase = moving ? walkBobPhase + dt * 9.5 : 0;
  const bob = moving ? Math.sin(walkBobPhase) * 0.04 : 0;
  const [wx, wz] = W(me.p);
  camera.position.set(wx, 1.65 + bob, wz);
  camera.rotation.set(me.pitch, me.yaw, 0, "YXZ");

  const nearest = nearestPlaceTo(me.p);
  if (!gpsActive) $("roomBadge").textContent = `Near ${nearest.name}`;
  const headingDeg = norm360(-radToDeg(me.yaw));
  $("headingText").textContent = `${String(Math.round(headingDeg) % 360).padStart(3, "0")}° ${CARDINALS[Math.round(headingDeg / 45) % 8]}`;

  // Side-by-Side live sync: switch the right real VIIT photo automatically as you walk!
  if (splitMode && panoViewer && activePanoPlace !== nearest) {
    openRealPanoFor(nearest, true);
  }
}

setView("walk");
// Zero unprompted geolocation console warnings — user triggers GPS cleanly via "Find Me"!
addEventListener("resize", resizeRendererForLayout);

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  // In Side-by-Side mode, BOTH 3D Walk AND Real 360° stay alive simultaneously!
  if (mode === "walk" && (!panoOpen || splitMode)) step(dt);
  else controls.update();

  for (let i = 0; i < chevronMeshes.length; i++) {
    const wave = (Math.sin(t * 6.0 - i * 0.72) + 1) * 0.5;
    chevronMeshes[i].material.opacity = 0.45 + wave * 0.55;
    const sc = 0.94 + wave * 0.16;
    chevronMeshes[i].scale.set(sc, 1, sc);
  }
  if (beaconGroup.visible) {
    beaconRing.scale.setScalar(1 + Math.sin(t * 3.8) * 0.14);
    beaconRing.material.opacity = 0.65 + Math.sin(t * 3.8) * 0.3;
  }
  if (gpsPinGroup.visible) {
    gpsAccRing.scale.setScalar(1 + Math.sin(t * 4.2) * 0.18);
    gpsAccRing.material.opacity = 0.45 + Math.sin(t * 4.2) * 0.35;
  }
  envPolish.animate(t);

  minimap();
  renderer.render(scene, camera);
});

```

### `data/pannellum_tour.json` (2906 lines, 84,917 bytes)

```json
{
  "meta": {
    "title": "VIIT Floor-4 360\u00b0 Street View Tour",
    "institution": "Vignan's Institute of Information Technology (Autonomous), Duvvada",
    "floor": "Fourth Floor Plan",
    "floorPlanImage": "/static/floor4_plan.jpg",
    "imageSize": {
      "width": 1024,
      "height": 768
    },
    "scale": {
      "width": 1000,
      "height": 1000
    },
    "totalScenes": 37,
    "totalDirectedLinks": 90,
    "totalUndirectedLinks": 45,
    "uniquePanoramas": 31,
    "sharedPhotoGroups": [
      [
        "A-41",
        "A-42"
      ],
      [
        "B-41A",
        "B-41B"
      ],
      [
        "BOARD_ROOM",
        "MEETING_HALL"
      ],
      [
        "C-43",
        "J_N"
      ],
      [
        "COURTYARD",
        "G-04"
      ],
      [
        "E-41B",
        "E-42"
      ]
    ],
    "originalUploadsRatioRange": "0.75:1 to 5.33:1",
    "projectionNote": "Original phone uploads are cylindrical sweeps (not full 2:1 spherical 360\u00b0 photos). Each panorama in static/panoramas/ is vertically padded onto a 2048x1024 canvas with blurred ambient poles so haov=360/vaov=180 preserves real proportions without stretching, and minPitch/maxPitch clamp viewing to the real photo band (derived from sourceVaov).",
    "unpaddedNote": "To use unpadded cylindrical panoramas directly in Pannellum, set vaov to sourceVaov (e.g., 67.5-126.0) and haov=360 (or lower if sweep < 360 deg)."
  },
  "default": {
    "firstScene": "AB-04",
    "sceneFadeDuration": 550,
    "autoLoad": true,
    "showControls": false,
    "compass": true,
    "friction": 0.16,
    "hfov": 88,
    "minHfov": 48,
    "maxHfov": 108
  },
  "scenes": {
    "B-44": {
      "title": "B-44 \u00b7 Lecture Hall",
      "type": "equirectangular",
      "panorama": "/static/panoramas/b-44.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 131.4,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -29.4,
      "maxPitch": 29.4,
      "hotSpots": [
        {
          "id": "B-44_to_B-43",
          "type": "scene",
          "sceneId": "B-43",
          "yaw": 131.4,
          "pitch": -13,
          "targetYaw": 131.4,
          "targetPitch": 0,
          "text": "B-43 \u00b7 10 m",
          "cssClass": "sv-hotspot",
          "dist_m": 10,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Vayu 3.66m wide corridor",
          "targetName": "B-43",
          "targetBlock": "Vayu Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "B-44",
      "shortName": "B-44",
      "block": "Vayu Block",
      "roomType": "Lecture Hall",
      "x": 140,
      "y": 185,
      "lat": 17.711216,
      "lng": 83.164946,
      "isJunction": false,
      "description": "Vayu Block B-44 Lecture Hall at the NW end of the 3.66m corridor.",
      "sourceVaov": 81.7,
      "isCylindrical": true,
      "sharedWith": []
    },
    "B-43": {
      "title": "B-43 \u00b7 Lecture Hall",
      "type": "equirectangular",
      "panorama": "/static/panoramas/b-43.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 311.4,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -27.1,
      "maxPitch": 27.1,
      "hotSpots": [
        {
          "id": "B-43_to_B-44",
          "type": "scene",
          "sceneId": "B-44",
          "yaw": 311.4,
          "pitch": -13,
          "targetYaw": 311.4,
          "targetPitch": 0,
          "text": "B-44 \u00b7 10 m",
          "cssClass": "sv-hotspot",
          "dist_m": 10,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Vayu 3.66m wide corridor",
          "targetName": "B-44",
          "targetBlock": "Vayu Block",
          "targetIsJunction": false
        },
        {
          "id": "B-43_to_B-42",
          "type": "scene",
          "sceneId": "B-42",
          "yaw": 129.8,
          "pitch": -13,
          "targetYaw": 129.8,
          "targetPitch": 0,
          "text": "B-42 \u00b7 10 m",
          "cssClass": "sv-hotspot",
          "dist_m": 10,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Vayu 3.66m wide corridor",
          "targetName": "B-42",
          "targetBlock": "Vayu Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "B-43",
      "shortName": "B-43",
      "block": "Vayu Block",
      "roomType": "Lecture Hall",
      "x": 180,
      "y": 232,
      "lat": 17.711259,
      "lng": 83.164902,
      "isJunction": false,
      "description": "Vayu Block B-43 Lecture Hall along the 3.66m wide corridor.",
      "sourceVaov": 75.4,
      "isCylindrical": true,
      "sharedWith": []
    },
    "B-42": {
      "title": "B-42 \u00b7 Lecture Hall",
      "type": "equirectangular",
      "panorama": "/static/panoramas/b-42.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 309.8,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -40.0,
      "maxPitch": 40.0,
      "hotSpots": [
        {
          "id": "B-42_to_B-43",
          "type": "scene",
          "sceneId": "B-43",
          "yaw": 309.8,
          "pitch": -13,
          "targetYaw": 309.8,
          "targetPitch": 0,
          "text": "B-43 \u00b7 10 m",
          "cssClass": "sv-hotspot",
          "dist_m": 10,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Vayu 3.66m wide corridor",
          "targetName": "B-43",
          "targetBlock": "Vayu Block",
          "targetIsJunction": false
        },
        {
          "id": "B-42_to_B-41B",
          "type": "scene",
          "sceneId": "B-41B",
          "yaw": 130.6,
          "pitch": -13,
          "targetYaw": 130.6,
          "targetPitch": 0,
          "text": "B-41(B) \u00b7 9 m",
          "cssClass": "sv-hotspot",
          "dist_m": 9,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": true,
          "note": "Vayu corridor past Ladies Toilets",
          "targetName": "B-41(B)",
          "targetBlock": "Vayu Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "B-42",
      "shortName": "B-42",
      "block": "Vayu Block",
      "roomType": "Lecture Hall",
      "x": 225,
      "y": 282,
      "lat": 17.711304,
      "lng": 83.164852,
      "isJunction": false,
      "description": "Vayu Block B-42 Lecture Hall near the washroom wing.",
      "sourceVaov": 112.5,
      "isCylindrical": true,
      "sharedWith": []
    },
    "B-41B": {
      "title": "B-41(B) \u00b7 Ladies Toilets",
      "type": "equirectangular",
      "panorama": "/static/panoramas/b-41b.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 310.6,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -30.5,
      "maxPitch": 30.5,
      "hotSpots": [
        {
          "id": "B-41B_to_B-42",
          "type": "scene",
          "sceneId": "B-42",
          "yaw": 310.6,
          "pitch": -13,
          "targetYaw": 310.6,
          "targetPitch": 0,
          "text": "B-42 \u00b7 9 m",
          "cssClass": "sv-hotspot",
          "dist_m": 9,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": true,
          "note": "Vayu corridor past Ladies Toilets",
          "targetName": "B-42",
          "targetBlock": "Vayu Block",
          "targetIsJunction": false
        },
        {
          "id": "B-41B_to_B-41A",
          "type": "scene",
          "sceneId": "B-41A",
          "yaw": 133.8,
          "pitch": -13,
          "targetYaw": 133.8,
          "targetPitch": 0,
          "text": "B-41(A) \u00b7 5 m",
          "cssClass": "sv-hotspot",
          "dist_m": 5,
          "corridor_type": "cabin_aisle",
          "stairs": false,
          "crowded": true,
          "note": "Washroom alcove",
          "targetName": "B-41(A)",
          "targetBlock": "Vayu Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "B-41B",
      "shortName": "B-41(B)",
      "block": "Vayu Block",
      "roomType": "Ladies Toilets",
      "x": 260,
      "y": 322,
      "lat": 17.71134,
      "lng": 83.164814,
      "isJunction": false,
      "description": "Vayu Block B-41(B) Ladies Toilets along the Vayu wing.",
      "sourceVaov": 84.6,
      "isCylindrical": true,
      "sharedWith": [
        "B-41A"
      ]
    },
    "B-41A": {
      "title": "B-41(A) \u00b7 Gents Toilets",
      "type": "equirectangular",
      "panorama": "/static/panoramas/b-41a.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 313.8,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -30.5,
      "maxPitch": 30.5,
      "hotSpots": [
        {
          "id": "B-41A_to_B-41B",
          "type": "scene",
          "sceneId": "B-41B",
          "yaw": 313.8,
          "pitch": -13,
          "targetYaw": 313.8,
          "targetPitch": 0,
          "text": "B-41(B) \u00b7 5 m",
          "cssClass": "sv-hotspot",
          "dist_m": 5,
          "corridor_type": "cabin_aisle",
          "stairs": false,
          "crowded": true,
          "note": "Washroom alcove",
          "targetName": "B-41(B)",
          "targetBlock": "Vayu Block",
          "targetIsJunction": false
        },
        {
          "id": "B-41A_to_J_NW",
          "type": "scene",
          "sceneId": "J_NW",
          "yaw": 153.0,
          "pitch": -13,
          "targetYaw": 153.0,
          "targetPitch": 0,
          "text": "NW Corridor \u00b7 12 m",
          "cssClass": "sv-hotspot",
          "dist_m": 12,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Vayu corridor to NW junction",
          "targetName": "NW Corridor",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        }
      ],
      "nodeId": "B-41A",
      "shortName": "B-41(A)",
      "block": "Vayu Block",
      "roomType": "Gents Toilets",
      "x": 278,
      "y": 345,
      "lat": 17.711361,
      "lng": 83.164794,
      "isJunction": false,
      "description": "Vayu Block B-41(A) Gents Toilets near the Open-to-Sky overlook.",
      "sourceVaov": 84.6,
      "isCylindrical": true,
      "sharedWith": [
        "B-41B"
      ]
    },
    "C-41": {
      "title": "C-41 \u00b7 Electrical Circuits Lab",
      "type": "equirectangular",
      "panorama": "/static/panoramas/c-41.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 228.5,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -40.0,
      "maxPitch": 40.0,
      "hotSpots": [
        {
          "id": "C-41_to_J_NW",
          "type": "scene",
          "sceneId": "J_NW",
          "yaw": 228.5,
          "pitch": -13,
          "targetYaw": 228.5,
          "targetPitch": 0,
          "text": "NW Corridor \u00b7 14 m",
          "cssClass": "sv-hotspot",
          "dist_m": 14,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Prudhvi labs entrance",
          "targetName": "NW Corridor",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        },
        {
          "id": "C-41_to_C-42",
          "type": "scene",
          "sceneId": "C-42",
          "yaw": 52.4,
          "pitch": -13,
          "targetYaw": 52.4,
          "targetPitch": 0,
          "text": "C-42 \u00b7 9 m",
          "cssClass": "sv-hotspot",
          "dist_m": 9,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Prudhvi lab corridor",
          "targetName": "C-42",
          "targetBlock": "Prudhvi Block",
          "targetIsJunction": false
        },
        {
          "id": "C-41_to_COURTYARD",
          "type": "scene",
          "sceneId": "COURTYARD",
          "yaw": 117.6,
          "pitch": -13,
          "targetYaw": 117.6,
          "targetPitch": 0,
          "text": "Courtyard \u00b7 21 m",
          "cssClass": "sv-hotspot",
          "dist_m": 21,
          "corridor_type": "courtyard",
          "stairs": false,
          "crowded": false,
          "note": "West courtyard entry from Prudhvi",
          "targetName": "Courtyard",
          "targetBlock": "Central Hubs",
          "targetIsJunction": false
        }
      ],
      "nodeId": "C-41",
      "shortName": "C-41",
      "block": "Prudhvi Block",
      "roomType": "Electrical Circuits Lab",
      "x": 368,
      "y": 368,
      "lat": 17.711381,
      "lng": 83.164695,
      "isJunction": false,
      "description": "Prudhvi Block C-41 Electrical Circuits Lab facing the courtyard corridor.",
      "sourceVaov": 126.0,
      "isCylindrical": true,
      "sharedWith": []
    },
    "C-42": {
      "title": "C-42 \u00b7 Electrical Measurements Lab",
      "type": "equirectangular",
      "panorama": "/static/panoramas/c-42.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 232.4,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -35.1,
      "maxPitch": 35.1,
      "hotSpots": [
        {
          "id": "C-42_to_C-41",
          "type": "scene",
          "sceneId": "C-41",
          "yaw": 232.4,
          "pitch": -13,
          "targetYaw": 232.4,
          "targetPitch": 0,
          "text": "C-41 \u00b7 9 m",
          "cssClass": "sv-hotspot",
          "dist_m": 9,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Prudhvi lab corridor",
          "targetName": "C-41",
          "targetBlock": "Prudhvi Block",
          "targetIsJunction": false
        },
        {
          "id": "C-42_to_C-43",
          "type": "scene",
          "sceneId": "C-43",
          "yaw": 52.4,
          "pitch": -13,
          "targetYaw": 52.4,
          "targetPitch": 0,
          "text": "C-43 \u00b7 9 m",
          "cssClass": "sv-hotspot",
          "dist_m": 9,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Prudhvi lab corridor",
          "targetName": "C-43",
          "targetBlock": "Prudhvi Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "C-42",
      "shortName": "C-42",
      "block": "Prudhvi Block",
      "roomType": "Electrical Measurements Lab",
      "x": 405,
      "y": 330,
      "lat": 17.711347,
      "lng": 83.164654,
      "isJunction": false,
      "description": "Prudhvi Block C-42 Electrical Measurements Lab.",
      "sourceVaov": 97.6,
      "isCylindrical": true,
      "sharedWith": []
    },
    "C-43": {
      "title": "C-43 \u00b7 Control Systems Lab",
      "type": "equirectangular",
      "panorama": "/static/panoramas/c-43.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 232.4,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -31.5,
      "maxPitch": 31.5,
      "hotSpots": [
        {
          "id": "C-43_to_C-42",
          "type": "scene",
          "sceneId": "C-42",
          "yaw": 232.4,
          "pitch": -13,
          "targetYaw": 232.4,
          "targetPitch": 0,
          "text": "C-42 \u00b7 9 m",
          "cssClass": "sv-hotspot",
          "dist_m": 9,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Prudhvi lab corridor",
          "targetName": "C-42",
          "targetBlock": "Prudhvi Block",
          "targetIsJunction": false
        },
        {
          "id": "C-43_to_J_N",
          "type": "scene",
          "sceneId": "J_N",
          "yaw": 48.8,
          "pitch": -13,
          "targetYaw": 48.8,
          "targetPitch": 0,
          "text": "North Link \u00b7 10 m",
          "cssClass": "sv-hotspot",
          "dist_m": 10,
          "corridor_type": "courtyard",
          "stairs": false,
          "crowded": false,
          "note": "Open-to-sky link to Teja",
          "targetName": "North Link",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        },
        {
          "id": "C-43_to_COURTYARD",
          "type": "scene",
          "sceneId": "COURTYARD",
          "yaw": 148.9,
          "pitch": -13,
          "targetYaw": 148.9,
          "targetPitch": 0,
          "text": "Courtyard \u00b7 25 m (Stairs)",
          "cssClass": "sv-hotspot",
          "dist_m": 25,
          "corridor_type": "courtyard",
          "stairs": true,
          "crowded": true,
          "note": "North courtyard steps toward C-43 Lab",
          "targetName": "Courtyard",
          "targetBlock": "Central Hubs",
          "targetIsJunction": false
        }
      ],
      "nodeId": "C-43",
      "shortName": "C-43",
      "block": "Prudhvi Block",
      "roomType": "Control Systems Lab",
      "x": 442,
      "y": 292,
      "lat": 17.711313,
      "lng": 83.164614,
      "isJunction": false,
      "description": "Prudhvi Block C-43 Control Systems Lab near the north Open-to-Sky link.",
      "sourceVaov": 87.4,
      "isCylindrical": true,
      "sharedWith": [
        "J_N"
      ]
    },
    "D-41": {
      "title": "D-41 \u00b7 Lecture Hall",
      "type": "equirectangular",
      "panorama": "/static/panoramas/d-41.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 227.4,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -31.5,
      "maxPitch": 31.5,
      "hotSpots": [
        {
          "id": "D-41_to_J_N",
          "type": "scene",
          "sceneId": "J_N",
          "yaw": 227.4,
          "pitch": -13,
          "targetYaw": 227.4,
          "targetPitch": 0,
          "text": "North Link \u00b7 12 m",
          "cssClass": "sv-hotspot",
          "dist_m": 12,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "North apex to Teja D-41",
          "targetName": "North Link",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        },
        {
          "id": "D-41_to_D-42",
          "type": "scene",
          "sceneId": "D-42",
          "yaw": 128.0,
          "pitch": -13,
          "targetYaw": 128.0,
          "targetPitch": 0,
          "text": "D-42 \u00b7 11 m",
          "cssClass": "sv-hotspot",
          "dist_m": 11,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Teja 3.66m corridor",
          "targetName": "D-42",
          "targetBlock": "Teja Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "D-41",
      "shortName": "D-41",
      "block": "Teja Block",
      "roomType": "Lecture Hall",
      "x": 522,
      "y": 196,
      "lat": 17.711226,
      "lng": 83.164526,
      "isJunction": false,
      "description": "Teja Block D-41 Lecture Hall at the north apex.",
      "sourceVaov": 87.4,
      "isCylindrical": true,
      "sharedWith": []
    },
    "D-42": {
      "title": "D-42 \u00b7 Lecture Hall",
      "type": "equirectangular",
      "panorama": "/static/panoramas/d-42.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 308.0,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -31.2,
      "maxPitch": 31.2,
      "hotSpots": [
        {
          "id": "D-42_to_D-41",
          "type": "scene",
          "sceneId": "D-41",
          "yaw": 308.0,
          "pitch": -13,
          "targetYaw": 308.0,
          "targetPitch": 0,
          "text": "D-41 \u00b7 11 m",
          "cssClass": "sv-hotspot",
          "dist_m": 11,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Teja 3.66m corridor",
          "targetName": "D-41",
          "targetBlock": "Teja Block",
          "targetIsJunction": false
        },
        {
          "id": "D-42_to_D-43",
          "type": "scene",
          "sceneId": "D-43",
          "yaw": 126.9,
          "pitch": -13,
          "targetYaw": 126.9,
          "targetPitch": 0,
          "text": "D-43 \u00b7 11 m",
          "cssClass": "sv-hotspot",
          "dist_m": 11,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Teja 3.66m corridor",
          "targetName": "D-43",
          "targetBlock": "Teja Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "D-42",
      "shortName": "D-42",
      "block": "Teja Block",
      "roomType": "Lecture Hall",
      "x": 572,
      "y": 248,
      "lat": 17.711273,
      "lng": 83.164471,
      "isJunction": false,
      "description": "Teja Block D-42 Lecture Hall overlooking the central courtyard.",
      "sourceVaov": 86.8,
      "isCylindrical": true,
      "sharedWith": []
    },
    "D-43": {
      "title": "D-43 \u00b7 Lecture Hall",
      "type": "equirectangular",
      "panorama": "/static/panoramas/d-43.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 306.9,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -31.6,
      "maxPitch": 31.6,
      "hotSpots": [
        {
          "id": "D-43_to_D-42",
          "type": "scene",
          "sceneId": "D-42",
          "yaw": 306.9,
          "pitch": -13,
          "targetYaw": 306.9,
          "targetPitch": 0,
          "text": "D-42 \u00b7 11 m",
          "cssClass": "sv-hotspot",
          "dist_m": 11,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Teja 3.66m corridor",
          "targetName": "D-42",
          "targetBlock": "Teja Block",
          "targetIsJunction": false
        },
        {
          "id": "D-43_to_D-44",
          "type": "scene",
          "sceneId": "D-44",
          "yaw": 126.9,
          "pitch": -13,
          "targetYaw": 126.9,
          "targetPitch": 0,
          "text": "D-44 \u00b7 11 m",
          "cssClass": "sv-hotspot",
          "dist_m": 11,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Teja 3.66m corridor",
          "targetName": "D-44",
          "targetBlock": "Teja Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "D-43",
      "shortName": "D-43",
      "block": "Teja Block",
      "roomType": "Lecture Hall",
      "x": 622,
      "y": 298,
      "lat": 17.711318,
      "lng": 83.164416,
      "isJunction": false,
      "description": "Teja Block D-43 Lecture Hall along the Teja corridor.",
      "sourceVaov": 87.9,
      "isCylindrical": true,
      "sharedWith": []
    },
    "D-44": {
      "title": "D-44 \u00b7 Lecture Hall",
      "type": "equirectangular",
      "panorama": "/static/panoramas/d-44.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 306.9,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -31.9,
      "maxPitch": 31.9,
      "hotSpots": [
        {
          "id": "D-44_to_D-43",
          "type": "scene",
          "sceneId": "D-43",
          "yaw": 306.9,
          "pitch": -13,
          "targetYaw": 306.9,
          "targetPitch": 0,
          "text": "D-43 \u00b7 11 m",
          "cssClass": "sv-hotspot",
          "dist_m": 11,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Teja 3.66m corridor",
          "targetName": "D-43",
          "targetBlock": "Teja Block",
          "targetIsJunction": false
        },
        {
          "id": "D-44_to_LIFT",
          "type": "scene",
          "sceneId": "LIFT",
          "yaw": 168.2,
          "pitch": -13,
          "targetYaw": 168.2,
          "targetPitch": 0,
          "text": "Lift \u00b7 10 m",
          "cssClass": "sv-hotspot",
          "dist_m": 10,
          "corridor_type": "lift",
          "stairs": false,
          "crowded": false,
          "note": "Teja D-44 to Lift",
          "targetName": "Lift",
          "targetBlock": "Teja Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "D-44",
      "shortName": "D-44",
      "block": "Teja Block",
      "roomType": "Lecture Hall",
      "x": 672,
      "y": 348,
      "lat": 17.711363,
      "lng": 83.164361,
      "isJunction": false,
      "description": "Teja Block D-44 Lecture Hall adjacent to the Teja Lift.",
      "sourceVaov": 88.6,
      "isCylindrical": true,
      "sharedWith": []
    },
    "LIFT": {
      "title": "Lift \u00b7 Elevator (Step-Free)",
      "type": "equirectangular",
      "panorama": "/static/panoramas/lift.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 348.2,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -31.6,
      "maxPitch": 31.6,
      "hotSpots": [
        {
          "id": "LIFT_to_D-44",
          "type": "scene",
          "sceneId": "D-44",
          "yaw": 348.2,
          "pitch": -13,
          "targetYaw": 348.2,
          "targetPitch": 0,
          "text": "D-44 \u00b7 10 m",
          "cssClass": "sv-hotspot",
          "dist_m": 10,
          "corridor_type": "lift",
          "stairs": false,
          "crowded": false,
          "note": "Teja D-44 to Lift",
          "targetName": "D-44",
          "targetBlock": "Teja Block",
          "targetIsJunction": false
        },
        {
          "id": "LIFT_to_J_NE",
          "type": "scene",
          "sceneId": "J_NE",
          "yaw": 109.9,
          "pitch": -13,
          "targetYaw": 109.9,
          "targetPitch": 0,
          "text": "Lift Lobby \u00b7 10 m",
          "cssClass": "sv-hotspot",
          "dist_m": 10,
          "corridor_type": "lift",
          "stairs": false,
          "crowded": false,
          "note": "Lift lobby step-free entrance",
          "targetName": "Lift Lobby",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        },
        {
          "id": "LIFT_to_COURTYARD",
          "type": "scene",
          "sceneId": "COURTYARD",
          "yaw": 252.4,
          "pitch": -10,
          "targetYaw": 252.4,
          "targetPitch": 0,
          "text": "Courtyard \u00b7 22 m (Stairs)",
          "cssClass": "sv-hotspot",
          "dist_m": 22,
          "corridor_type": "courtyard",
          "stairs": true,
          "crowded": true,
          "note": "East courtyard diagonal steps",
          "targetName": "Courtyard",
          "targetBlock": "Central Hubs",
          "targetIsJunction": false
        }
      ],
      "nodeId": "LIFT",
      "shortName": "Lift",
      "block": "Teja Block",
      "roomType": "Elevator (Step-Free)",
      "x": 682,
      "y": 412,
      "lat": 17.711421,
      "lng": 83.16435,
      "isJunction": false,
      "description": "Teja Block Lift \u2014 primary step-free vertical access to Floor 4.",
      "sourceVaov": 87.9,
      "isCylindrical": true,
      "sharedWith": []
    },
    "E-44": {
      "title": "E-44 \u00b7 MCA Staff Room",
      "type": "equirectangular",
      "panorama": "/static/panoramas/e-44.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 230.5,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -30.8,
      "maxPitch": 30.8,
      "hotSpots": [
        {
          "id": "E-44_to_E-43",
          "type": "scene",
          "sceneId": "E-43",
          "yaw": 230.5,
          "pitch": -13,
          "targetYaw": 230.5,
          "targetPitch": 0,
          "text": "E-43 \u00b7 10 m",
          "cssClass": "sv-hotspot",
          "dist_m": 10,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Varun corridor to Civil Staff Room-2",
          "targetName": "E-43",
          "targetBlock": "Varun Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "E-44",
      "shortName": "E-44",
      "block": "Varun Block",
      "roomType": "MCA Staff Room",
      "x": 916,
      "y": 194,
      "lat": 17.711225,
      "lng": 83.164092,
      "isJunction": false,
      "description": "Varun Block E-44 MCA Staff Room (Dr. CH. Dinesh, HoD - MCA).",
      "sourceVaov": 85.6,
      "isCylindrical": true,
      "sharedWith": []
    },
    "E-43": {
      "title": "E-43 \u00b7 Lecture Hall",
      "type": "equirectangular",
      "panorama": "/static/panoramas/e-43.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 230.5,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -29.4,
      "maxPitch": 29.4,
      "hotSpots": [
        {
          "id": "E-43_to_E-42",
          "type": "scene",
          "sceneId": "E-42",
          "yaw": 230.5,
          "pitch": -13,
          "targetYaw": 230.5,
          "targetPitch": 0,
          "text": "E-42 \u00b7 10 m",
          "cssClass": "sv-hotspot",
          "dist_m": 10,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Varun 3.66m wide corridor",
          "targetName": "E-42",
          "targetBlock": "Varun Block",
          "targetIsJunction": false
        },
        {
          "id": "E-43_to_E-44",
          "type": "scene",
          "sceneId": "E-44",
          "yaw": 50.5,
          "pitch": -13,
          "targetYaw": 50.5,
          "targetPitch": 0,
          "text": "E-44 \u00b7 10 m",
          "cssClass": "sv-hotspot",
          "dist_m": 10,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Varun corridor to Civil Staff Room-2",
          "targetName": "E-44",
          "targetBlock": "Varun Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "E-43",
      "shortName": "E-43",
      "block": "Varun Block",
      "roomType": "Lecture Hall",
      "x": 876,
      "y": 238,
      "lat": 17.711264,
      "lng": 83.164136,
      "isJunction": false,
      "description": "Varun Block E-43 Lecture Hall along the Varun 3.66m wide corridor.",
      "sourceVaov": 81.7,
      "isCylindrical": true,
      "sharedWith": []
    },
    "E-42": {
      "title": "E-42 \u00b7 Lecture Hall",
      "type": "equirectangular",
      "panorama": "/static/panoramas/e-42.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 228.6,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -29.2,
      "maxPitch": 29.2,
      "hotSpots": [
        {
          "id": "E-42_to_E-41B",
          "type": "scene",
          "sceneId": "E-41B",
          "yaw": 228.6,
          "pitch": -13,
          "targetYaw": 228.6,
          "targetPitch": 0,
          "text": "E-41(B) \u00b7 9 m",
          "cssClass": "sv-hotspot",
          "dist_m": 9,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Varun 3.66m wide corridor",
          "targetName": "E-41(B)",
          "targetBlock": "Varun Block",
          "targetIsJunction": false
        },
        {
          "id": "E-42_to_E-43",
          "type": "scene",
          "sceneId": "E-43",
          "yaw": 50.5,
          "pitch": -13,
          "targetYaw": 50.5,
          "targetPitch": 0,
          "text": "E-43 \u00b7 10 m",
          "cssClass": "sv-hotspot",
          "dist_m": 10,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Varun 3.66m wide corridor",
          "targetName": "E-43",
          "targetBlock": "Varun Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "E-42",
      "shortName": "E-42",
      "block": "Varun Block",
      "roomType": "Lecture Hall",
      "x": 836,
      "y": 282,
      "lat": 17.711304,
      "lng": 83.16418,
      "isJunction": false,
      "description": "Varun Block E-42 Lecture Hall.",
      "sourceVaov": 81.2,
      "isCylindrical": true,
      "sharedWith": [
        "E-41B"
      ]
    },
    "E-41B": {
      "title": "E-41(B) \u00b7 Ladies Toilets",
      "type": "equirectangular",
      "panorama": "/static/panoramas/e-41b.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 233.1,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -29.2,
      "maxPitch": 29.2,
      "hotSpots": [
        {
          "id": "E-41B_to_E-41A",
          "type": "scene",
          "sceneId": "E-41A",
          "yaw": 233.1,
          "pitch": -13,
          "targetYaw": 233.1,
          "targetPitch": 0,
          "text": "E-41(A) \u00b7 5 m",
          "cssClass": "sv-hotspot",
          "dist_m": 5,
          "corridor_type": "cabin_aisle",
          "stairs": false,
          "crowded": true,
          "note": "Washroom alcove",
          "targetName": "E-41(A)",
          "targetBlock": "Varun Block",
          "targetIsJunction": false
        },
        {
          "id": "E-41B_to_E-42",
          "type": "scene",
          "sceneId": "E-42",
          "yaw": 48.6,
          "pitch": -13,
          "targetYaw": 48.6,
          "targetPitch": 0,
          "text": "E-42 \u00b7 9 m",
          "cssClass": "sv-hotspot",
          "dist_m": 9,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Varun 3.66m wide corridor",
          "targetName": "E-42",
          "targetBlock": "Varun Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "E-41B",
      "shortName": "E-41(B)",
      "block": "Varun Block",
      "roomType": "Ladies Toilets",
      "x": 802,
      "y": 322,
      "lat": 17.71134,
      "lng": 83.164218,
      "isJunction": false,
      "description": "Varun Block E-41(B) Ladies Toilets.",
      "sourceVaov": 81.2,
      "isCylindrical": true,
      "sharedWith": [
        "E-42"
      ]
    },
    "E-41A": {
      "title": "E-41(A) \u00b7 Gents Toilet",
      "type": "equirectangular",
      "panorama": "/static/panoramas/e-41a.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 209.7,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -30.5,
      "maxPitch": 30.5,
      "hotSpots": [
        {
          "id": "E-41A_to_J_NE",
          "type": "scene",
          "sceneId": "J_NE",
          "yaw": 209.7,
          "pitch": -13,
          "targetYaw": 209.7,
          "targetPitch": 0,
          "text": "Lift Lobby \u00b7 14 m",
          "cssClass": "sv-hotspot",
          "dist_m": 14,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Varun corridor past Gents Toilet",
          "targetName": "Lift Lobby",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        },
        {
          "id": "E-41A_to_E-41B",
          "type": "scene",
          "sceneId": "E-41B",
          "yaw": 53.1,
          "pitch": -13,
          "targetYaw": 53.1,
          "targetPitch": 0,
          "text": "E-41(B) \u00b7 5 m",
          "cssClass": "sv-hotspot",
          "dist_m": 5,
          "corridor_type": "cabin_aisle",
          "stairs": false,
          "crowded": true,
          "note": "Washroom alcove",
          "targetName": "E-41(B)",
          "targetBlock": "Varun Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "E-41A",
      "shortName": "E-41(A)",
      "block": "Varun Block",
      "roomType": "Gents Toilet",
      "x": 782,
      "y": 342,
      "lat": 17.711358,
      "lng": 83.16424,
      "isJunction": false,
      "description": "Varun Block E-41(A) Gents Toilet near Open-to-Sky corridor.",
      "sourceVaov": 84.6,
      "isCylindrical": true,
      "sharedWith": []
    },
    "AB-04": {
      "title": "AB-04 \u00b7 Computer Programming Hall",
      "type": "equirectangular",
      "panorama": "/static/panoramas/ab-04.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 53.1,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -26.1,
      "maxPitch": 26.1,
      "hotSpots": [
        {
          "id": "AB-04_to_J_NW",
          "type": "scene",
          "sceneId": "J_NW",
          "yaw": 53.1,
          "pitch": -13,
          "targetYaw": 53.1,
          "targetPitch": 0,
          "text": "NW Corridor \u00b7 12 m",
          "cssClass": "sv-hotspot",
          "dist_m": 12,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "AB-04 north 3.66m wide entry",
          "targetName": "NW Corridor",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        },
        {
          "id": "AB-04_to_J_SW",
          "type": "scene",
          "sceneId": "J_SW",
          "yaw": 131.7,
          "pitch": -13,
          "targetYaw": 131.7,
          "targetPitch": 0,
          "text": "SW Corridor \u00b7 13 m",
          "cssClass": "sv-hotspot",
          "dist_m": 13,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "AB-04 south 3.66m wide entry",
          "targetName": "SW Corridor",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        },
        {
          "id": "AB-04_to_COURTYARD",
          "type": "scene",
          "sceneId": "COURTYARD",
          "yaw": 86.9,
          "pitch": -10,
          "targetYaw": 86.9,
          "targetPitch": 0,
          "text": "Courtyard \u00b7 24 m (Stairs)",
          "cssClass": "sv-hotspot",
          "dist_m": 24,
          "corridor_type": "courtyard",
          "stairs": true,
          "crowded": true,
          "note": "West courtyard shortcut steps (busy)",
          "targetName": "Courtyard",
          "targetBlock": "Central Hubs",
          "targetIsJunction": false
        }
      ],
      "nodeId": "AB-04",
      "shortName": "AB-04",
      "block": "Central Hubs",
      "roomType": "Computer Programming Hall",
      "x": 248,
      "y": 498,
      "lat": 17.711498,
      "lng": 83.164827,
      "isJunction": false,
      "description": "AB-04 Computer Programming Hall linking Vayu (B) and Aakash (A) Blocks.",
      "sourceVaov": 72.6,
      "isCylindrical": true,
      "sharedWith": []
    },
    "EF-04": {
      "title": "EF-04 \u00b7 Drawing Hall",
      "type": "equirectangular",
      "panorama": "/static/panoramas/ef-04.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 302.5,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -27.1,
      "maxPitch": 27.1,
      "hotSpots": [
        {
          "id": "EF-04_to_J_NE",
          "type": "scene",
          "sceneId": "J_NE",
          "yaw": 302.5,
          "pitch": -13,
          "targetYaw": 302.5,
          "targetPitch": 0,
          "text": "Lift Lobby \u00b7 13 m",
          "cssClass": "sv-hotspot",
          "dist_m": 13,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "EF-04 north 3.66m entry",
          "targetName": "Lift Lobby",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        },
        {
          "id": "EF-04_to_J_SE",
          "type": "scene",
          "sceneId": "J_SE",
          "yaw": 226.8,
          "pitch": -13,
          "targetYaw": 226.8,
          "targetPitch": 0,
          "text": "SE Corridor \u00b7 15 m",
          "cssClass": "sv-hotspot",
          "dist_m": 15,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "EF-04 south 3.66m entry",
          "targetName": "SE Corridor",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        }
      ],
      "nodeId": "EF-04",
      "shortName": "EF-04",
      "block": "Central Hubs",
      "roomType": "Drawing Hall",
      "x": 806,
      "y": 496,
      "lat": 17.711496,
      "lng": 83.164213,
      "isJunction": false,
      "description": "EF-04 Drawing Hall linking Varun (E) and Agni (F) Blocks.",
      "sourceVaov": 75.4,
      "isCylindrical": true,
      "sharedWith": []
    },
    "COURTYARD": {
      "title": "Courtyard \u00b7 Open to Sky Atrium",
      "type": "equirectangular",
      "panorama": "/static/panoramas/courtyard.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 266.9,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -30.5,
      "maxPitch": 30.5,
      "hotSpots": [
        {
          "id": "COURTYARD_to_AB-04",
          "type": "scene",
          "sceneId": "AB-04",
          "yaw": 266.9,
          "pitch": -13,
          "targetYaw": 266.9,
          "targetPitch": 0,
          "text": "AB-04 \u00b7 24 m (Stairs)",
          "cssClass": "sv-hotspot",
          "dist_m": 24,
          "corridor_type": "courtyard",
          "stairs": true,
          "crowded": true,
          "note": "West courtyard shortcut steps (busy)",
          "targetName": "AB-04",
          "targetBlock": "Central Hubs",
          "targetIsJunction": false
        },
        {
          "id": "COURTYARD_to_LIFT",
          "type": "scene",
          "sceneId": "LIFT",
          "yaw": 72.4,
          "pitch": -13,
          "targetYaw": 72.4,
          "targetPitch": 0,
          "text": "Lift \u00b7 22 m (Stairs)",
          "cssClass": "sv-hotspot",
          "dist_m": 22,
          "corridor_type": "courtyard",
          "stairs": true,
          "crowded": true,
          "note": "East courtyard diagonal steps",
          "targetName": "Lift",
          "targetBlock": "Teja Block",
          "targetIsJunction": false
        },
        {
          "id": "COURTYARD_to_C-43",
          "type": "scene",
          "sceneId": "C-43",
          "yaw": 328.9,
          "pitch": -10,
          "targetYaw": 328.9,
          "targetPitch": 0,
          "text": "C-43 \u00b7 25 m (Stairs)",
          "cssClass": "sv-hotspot",
          "dist_m": 25,
          "corridor_type": "courtyard",
          "stairs": true,
          "crowded": true,
          "note": "North courtyard steps toward C-43 Lab",
          "targetName": "C-43",
          "targetBlock": "Prudhvi Block",
          "targetIsJunction": false
        },
        {
          "id": "COURTYARD_to_C-41",
          "type": "scene",
          "sceneId": "C-41",
          "yaw": 297.6,
          "pitch": -13,
          "targetYaw": 297.6,
          "targetPitch": 0,
          "text": "C-41 \u00b7 21 m",
          "cssClass": "sv-hotspot",
          "dist_m": 21,
          "corridor_type": "courtyard",
          "stairs": false,
          "crowded": false,
          "note": "West courtyard entry from Prudhvi",
          "targetName": "C-41",
          "targetBlock": "Prudhvi Block",
          "targetIsJunction": false
        },
        {
          "id": "COURTYARD_to_BOARD_ROOM",
          "type": "scene",
          "sceneId": "BOARD_ROOM",
          "yaw": 135.8,
          "pitch": -10,
          "targetYaw": 135.8,
          "targetPitch": 0,
          "text": "Board Room \u00b7 24 m (Stairs)",
          "cssClass": "sv-hotspot",
          "dist_m": 24,
          "corridor_type": "courtyard",
          "stairs": true,
          "crowded": true,
          "note": "South-east courtyard steps to Board Room",
          "targetName": "Board Room",
          "targetBlock": "G-Block",
          "targetIsJunction": false
        },
        {
          "id": "COURTYARD_to_J_NW",
          "type": "scene",
          "sceneId": "J_NW",
          "yaw": 278.8,
          "pitch": -13,
          "targetYaw": 278.8,
          "targetPitch": 0,
          "text": "NW Corridor \u00b7 28 m",
          "cssClass": "sv-hotspot",
          "dist_m": 28,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Step-free ramp NW corner to Courtyard",
          "targetName": "NW Corridor",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        },
        {
          "id": "COURTYARD_to_J_SE",
          "type": "scene",
          "sceneId": "J_SE",
          "yaw": 111.3,
          "pitch": -13,
          "targetYaw": 111.3,
          "targetPitch": 0,
          "text": "SE Corridor \u00b7 28 m",
          "cssClass": "sv-hotspot",
          "dist_m": 28,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Step-free ramp SE corner to Courtyard",
          "targetName": "SE Corridor",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        }
      ],
      "nodeId": "COURTYARD",
      "shortName": "Courtyard",
      "block": "Central Hubs",
      "roomType": "Open to Sky Atrium",
      "x": 526,
      "y": 478,
      "lat": 17.71148,
      "lng": 83.164521,
      "isJunction": false,
      "description": "Central Court Yard Open to Sky surrounded by Prudhvi, Teja, and G Block.",
      "sourceVaov": 84.6,
      "isCylindrical": true,
      "sharedWith": [
        "G-04"
      ]
    },
    "G-04": {
      "title": "G-04 \u00b7 Abdul Kalam Center",
      "type": "equirectangular",
      "panorama": "/static/panoramas/g-04.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 303.5,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -30.5,
      "maxPitch": 30.5,
      "hotSpots": [
        {
          "id": "G-04_to_J_SW",
          "type": "scene",
          "sceneId": "J_SW",
          "yaw": 303.5,
          "pitch": -13,
          "targetYaw": 303.5,
          "targetPitch": 0,
          "text": "SW Corridor \u00b7 36 m",
          "cssClass": "sv-hotspot",
          "dist_m": 36,
          "corridor_type": "cabin_aisle",
          "stairs": false,
          "crowded": false,
          "note": "West cabin aisle inside G-04 Abdul Kalam Center",
          "targetName": "SW Corridor",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        },
        {
          "id": "G-04_to_MEETING_HALL",
          "type": "scene",
          "sceneId": "MEETING_HALL",
          "yaw": 66.9,
          "pitch": -13,
          "targetYaw": 66.9,
          "targetPitch": 0,
          "text": "Meeting Hall \u00b7 26 m",
          "cssClass": "sv-hotspot",
          "dist_m": 26,
          "corridor_type": "cabin_aisle",
          "stairs": false,
          "crowded": false,
          "note": "G-04 east cabin aisle",
          "targetName": "Meeting Hall",
          "targetBlock": "G-Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "G-04",
      "shortName": "G-04",
      "block": "G-Block",
      "roomType": "Abdul Kalam Center",
      "x": 525,
      "y": 762,
      "lat": 17.711736,
      "lng": 83.164523,
      "isJunction": false,
      "description": "G-04 Abdul Kalam Center for National Building with cabins 1\u201318.",
      "sourceVaov": 84.6,
      "isCylindrical": true,
      "sharedWith": [
        "COURTYARD"
      ]
    },
    "BOARD_ROOM": {
      "title": "Board Room \u00b7 Executive Board Room",
      "type": "equirectangular",
      "panorama": "/static/panoramas/board_room.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 315.8,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -31.5,
      "maxPitch": 31.5,
      "hotSpots": [
        {
          "id": "BOARD_ROOM_to_COURTYARD",
          "type": "scene",
          "sceneId": "COURTYARD",
          "yaw": 315.8,
          "pitch": -13,
          "targetYaw": 315.8,
          "targetPitch": 0,
          "text": "Courtyard \u00b7 24 m (Stairs)",
          "cssClass": "sv-hotspot",
          "dist_m": 24,
          "corridor_type": "courtyard",
          "stairs": true,
          "crowded": true,
          "note": "South-east courtyard steps to Board Room",
          "targetName": "Courtyard",
          "targetBlock": "Central Hubs",
          "targetIsJunction": false
        },
        {
          "id": "BOARD_ROOM_to_J_SE",
          "type": "scene",
          "sceneId": "J_SE",
          "yaw": 61.0,
          "pitch": -13,
          "targetYaw": 61.0,
          "targetPitch": 0,
          "text": "SE Corridor \u00b7 14 m",
          "cssClass": "sv-hotspot",
          "dist_m": 14,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "SE 3.66m ramp straight to Board Room (step-free)",
          "targetName": "SE Corridor",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        },
        {
          "id": "BOARD_ROOM_to_MEETING_HALL",
          "type": "scene",
          "sceneId": "MEETING_HALL",
          "yaw": 125.9,
          "pitch": -13,
          "targetYaw": 125.9,
          "targetPitch": 0,
          "text": "Meeting Hall \u00b7 6 m",
          "cssClass": "sv-hotspot",
          "dist_m": 6,
          "corridor_type": "cabin_aisle",
          "stairs": false,
          "crowded": false,
          "note": "Board Room to Meeting Hall",
          "targetName": "Meeting Hall",
          "targetBlock": "G-Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "BOARD_ROOM",
      "shortName": "Board Room",
      "block": "G-Block",
      "roomType": "Executive Board Room",
      "x": 650,
      "y": 648,
      "lat": 17.711633,
      "lng": 83.164385,
      "isJunction": false,
      "description": "G-04 Board Room inside Abdul Kalam Center.",
      "sourceVaov": 87.4,
      "isCylindrical": true,
      "sharedWith": [
        "MEETING_HALL"
      ]
    },
    "MEETING_HALL": {
      "title": "Meeting Hall \u00b7 Conference Meeting Hall",
      "type": "equirectangular",
      "panorama": "/static/panoramas/meeting_hall.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 305.9,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -31.5,
      "maxPitch": 31.5,
      "hotSpots": [
        {
          "id": "MEETING_HALL_to_BOARD_ROOM",
          "type": "scene",
          "sceneId": "BOARD_ROOM",
          "yaw": 305.9,
          "pitch": -13,
          "targetYaw": 305.9,
          "targetPitch": 0,
          "text": "Board Room \u00b7 6 m",
          "cssClass": "sv-hotspot",
          "dist_m": 6,
          "corridor_type": "cabin_aisle",
          "stairs": false,
          "crowded": false,
          "note": "Board Room to Meeting Hall",
          "targetName": "Board Room",
          "targetBlock": "G-Block",
          "targetIsJunction": false
        },
        {
          "id": "MEETING_HALL_to_G-04",
          "type": "scene",
          "sceneId": "G-04",
          "yaw": 246.9,
          "pitch": -13,
          "targetYaw": 246.9,
          "targetPitch": 0,
          "text": "G-04 \u00b7 26 m",
          "cssClass": "sv-hotspot",
          "dist_m": 26,
          "corridor_type": "cabin_aisle",
          "stairs": false,
          "crowded": false,
          "note": "G-04 east cabin aisle",
          "targetName": "G-04",
          "targetBlock": "G-Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "MEETING_HALL",
      "shortName": "Meeting Hall",
      "block": "G-Block",
      "roomType": "Conference Meeting Hall",
      "x": 678,
      "y": 675,
      "lat": 17.711658,
      "lng": 83.164354,
      "isJunction": false,
      "description": "G-04 Meeting Hall adjacent to the Board Room.",
      "sourceVaov": 87.4,
      "isCylindrical": true,
      "sharedWith": [
        "BOARD_ROOM"
      ]
    },
    "A-41": {
      "title": "A-41 \u00b7 IT Staff Room",
      "type": "equirectangular",
      "panorama": "/static/panoramas/a-41.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 38.4,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -30.2,
      "maxPitch": 30.2,
      "hotSpots": [
        {
          "id": "A-41_to_J_SW",
          "type": "scene",
          "sceneId": "J_SW",
          "yaw": 38.4,
          "pitch": -13,
          "targetYaw": 38.4,
          "targetPitch": 0,
          "text": "SW Corridor \u00b7 12 m",
          "cssClass": "sv-hotspot",
          "dist_m": 12,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Aakash corridor to IT Staff Room",
          "targetName": "SW Corridor",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        },
        {
          "id": "A-41_to_A-42",
          "type": "scene",
          "sceneId": "A-42",
          "yaw": 230.9,
          "pitch": -13,
          "targetYaw": 230.9,
          "targetPitch": 0,
          "text": "A-42 \u00b7 11 m",
          "cssClass": "sv-hotspot",
          "dist_m": 11,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Aakash 3.66m wide corridor",
          "targetName": "A-42",
          "targetBlock": "Aakash Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "A-41",
      "shortName": "A-41",
      "block": "Aakash Block",
      "roomType": "IT Staff Room",
      "x": 268,
      "y": 648,
      "lat": 17.711633,
      "lng": 83.164805,
      "isJunction": false,
      "description": "Aakash Block A-41 IT Staff Room.",
      "sourceVaov": 83.8,
      "isCylindrical": true,
      "sharedWith": [
        "A-42"
      ]
    },
    "A-42": {
      "title": "A-42 \u00b7 Lecture Hall",
      "type": "equirectangular",
      "panorama": "/static/panoramas/a-42.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 50.9,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -30.2,
      "maxPitch": 30.2,
      "hotSpots": [
        {
          "id": "A-42_to_A-41",
          "type": "scene",
          "sceneId": "A-41",
          "yaw": 50.9,
          "pitch": -13,
          "targetYaw": 50.9,
          "targetPitch": 0,
          "text": "A-41 \u00b7 11 m",
          "cssClass": "sv-hotspot",
          "dist_m": 11,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Aakash 3.66m wide corridor",
          "targetName": "A-41",
          "targetBlock": "Aakash Block",
          "targetIsJunction": false
        },
        {
          "id": "A-42_to_A-43",
          "type": "scene",
          "sceneId": "A-43",
          "yaw": 230.2,
          "pitch": -13,
          "targetYaw": 230.2,
          "targetPitch": 0,
          "text": "A-43 \u00b7 11 m",
          "cssClass": "sv-hotspot",
          "dist_m": 11,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Aakash 3.66m wide corridor",
          "targetName": "A-43",
          "targetBlock": "Aakash Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "A-42",
      "shortName": "A-42",
      "block": "Aakash Block",
      "roomType": "Lecture Hall",
      "x": 220,
      "y": 700,
      "lat": 17.71168,
      "lng": 83.164858,
      "isJunction": false,
      "description": "Aakash Block A-42 Lecture Hall along the 3.66m wide corridor.",
      "sourceVaov": 83.8,
      "isCylindrical": true,
      "sharedWith": [
        "A-41"
      ]
    },
    "A-43": {
      "title": "A-43 \u00b7 Lecture Hall",
      "type": "equirectangular",
      "panorama": "/static/panoramas/a-43.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 50.2,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -31.2,
      "maxPitch": 31.2,
      "hotSpots": [
        {
          "id": "A-43_to_A-42",
          "type": "scene",
          "sceneId": "A-42",
          "yaw": 50.2,
          "pitch": -13,
          "targetYaw": 50.2,
          "targetPitch": 0,
          "text": "A-42 \u00b7 11 m",
          "cssClass": "sv-hotspot",
          "dist_m": 11,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Aakash 3.66m wide corridor",
          "targetName": "A-42",
          "targetBlock": "Aakash Block",
          "targetIsJunction": false
        },
        {
          "id": "A-43_to_A-44",
          "type": "scene",
          "sceneId": "A-44",
          "yaw": 230.0,
          "pitch": -13,
          "targetYaw": 230.0,
          "targetPitch": 0,
          "text": "A-44 \u00b7 11 m",
          "cssClass": "sv-hotspot",
          "dist_m": 11,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Aakash 3.66m wide corridor",
          "targetName": "A-44",
          "targetBlock": "Aakash Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "A-43",
      "shortName": "A-43",
      "block": "Aakash Block",
      "roomType": "Lecture Hall",
      "x": 166,
      "y": 760,
      "lat": 17.711734,
      "lng": 83.164917,
      "isJunction": false,
      "description": "Aakash Block A-43 Lecture Hall (floor-plan board prints E-43; door sign reads A-43).",
      "sourceVaov": 86.8,
      "isCylindrical": true,
      "sharedWith": []
    },
    "A-44": {
      "title": "A-44 \u00b7 Lecture Hall",
      "type": "equirectangular",
      "panorama": "/static/panoramas/a-44.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 50.0,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -31.9,
      "maxPitch": 31.9,
      "hotSpots": [
        {
          "id": "A-44_to_A-43",
          "type": "scene",
          "sceneId": "A-43",
          "yaw": 50.0,
          "pitch": -13,
          "targetYaw": 50.0,
          "targetPitch": 0,
          "text": "A-43 \u00b7 11 m",
          "cssClass": "sv-hotspot",
          "dist_m": 11,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Aakash 3.66m wide corridor",
          "targetName": "A-43",
          "targetBlock": "Aakash Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "A-44",
      "shortName": "A-44",
      "block": "Aakash Block",
      "roomType": "Lecture Hall",
      "x": 108,
      "y": 825,
      "lat": 17.711793,
      "lng": 83.164981,
      "isJunction": false,
      "description": "Aakash Block A-44 Lecture Hall overlooking the ground (door sign reads A-44).",
      "sourceVaov": 88.6,
      "isCylindrical": true,
      "sharedWith": []
    },
    "F-41": {
      "title": "F-41 \u00b7 Lecture Hall",
      "type": "equirectangular",
      "panorama": "/static/panoramas/f-41.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 318.7,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -24.3,
      "maxPitch": 24.3,
      "hotSpots": [
        {
          "id": "F-41_to_J_SE",
          "type": "scene",
          "sceneId": "J_SE",
          "yaw": 318.7,
          "pitch": -13,
          "targetYaw": 318.7,
          "targetPitch": 0,
          "text": "SE Corridor \u00b7 15 m",
          "cssClass": "sv-hotspot",
          "dist_m": 15,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Agni 3.66m corridor entry",
          "targetName": "SE Corridor",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        },
        {
          "id": "F-41_to_F-42",
          "type": "scene",
          "sceneId": "F-42",
          "yaw": 130.5,
          "pitch": -13,
          "targetYaw": 130.5,
          "targetPitch": 0,
          "text": "F-42 \u00b7 11 m",
          "cssClass": "sv-hotspot",
          "dist_m": 11,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Agni 3.66m wide corridor",
          "targetName": "F-42",
          "targetBlock": "Agni Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "F-41",
      "shortName": "F-41",
      "block": "Agni Block",
      "roomType": "Lecture Hall",
      "x": 788,
      "y": 668,
      "lat": 17.711651,
      "lng": 83.164233,
      "isJunction": false,
      "description": "Agni Block F-41 Lecture Hall off the SE 3.66m corridor.",
      "sourceVaov": 67.5,
      "isCylindrical": true,
      "sharedWith": []
    },
    "F-42": {
      "title": "F-42 \u00b7 Lecture Hall",
      "type": "equirectangular",
      "panorama": "/static/panoramas/f-42.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 310.5,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -26.6,
      "maxPitch": 26.6,
      "hotSpots": [
        {
          "id": "F-42_to_F-41",
          "type": "scene",
          "sceneId": "F-41",
          "yaw": 310.5,
          "pitch": -13,
          "targetYaw": 310.5,
          "targetPitch": 0,
          "text": "F-41 \u00b7 11 m",
          "cssClass": "sv-hotspot",
          "dist_m": 11,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Agni 3.66m wide corridor",
          "targetName": "F-41",
          "targetBlock": "Agni Block",
          "targetIsJunction": false
        },
        {
          "id": "F-42_to_F-43",
          "type": "scene",
          "sceneId": "F-43",
          "yaw": 129.4,
          "pitch": -13,
          "targetYaw": 129.4,
          "targetPitch": 0,
          "text": "F-43 \u00b7 11 m",
          "cssClass": "sv-hotspot",
          "dist_m": 11,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Agni 3.66m wide corridor",
          "targetName": "F-43",
          "targetBlock": "Agni Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "F-42",
      "shortName": "F-42",
      "block": "Agni Block",
      "roomType": "Lecture Hall",
      "x": 838,
      "y": 725,
      "lat": 17.711703,
      "lng": 83.164178,
      "isJunction": false,
      "description": "Agni Block F-42 Lecture Hall.",
      "sourceVaov": 73.8,
      "isCylindrical": true,
      "sharedWith": []
    },
    "F-43": {
      "title": "F-43 \u00b7 Lecture Hall",
      "type": "equirectangular",
      "panorama": "/static/panoramas/f-43.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 309.4,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -40.0,
      "maxPitch": 40.0,
      "hotSpots": [
        {
          "id": "F-43_to_F-42",
          "type": "scene",
          "sceneId": "F-42",
          "yaw": 309.4,
          "pitch": -13,
          "targetYaw": 309.4,
          "targetPitch": 0,
          "text": "F-42 \u00b7 11 m",
          "cssClass": "sv-hotspot",
          "dist_m": 11,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Agni 3.66m wide corridor",
          "targetName": "F-42",
          "targetBlock": "Agni Block",
          "targetIsJunction": false
        },
        {
          "id": "F-43_to_F-44",
          "type": "scene",
          "sceneId": "F-44",
          "yaw": 128.2,
          "pitch": -13,
          "targetYaw": 128.2,
          "targetPitch": 0,
          "text": "F-44 \u00b7 12 m",
          "cssClass": "sv-hotspot",
          "dist_m": 12,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Agni 3.66m wide corridor",
          "targetName": "F-44",
          "targetBlock": "Agni Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "F-43",
      "shortName": "F-43",
      "block": "Agni Block",
      "roomType": "Lecture Hall",
      "x": 890,
      "y": 782,
      "lat": 17.711754,
      "lng": 83.164121,
      "isJunction": false,
      "description": "Agni Block F-43 Lecture Hall.",
      "sourceVaov": 125.7,
      "isCylindrical": true,
      "sharedWith": []
    },
    "F-44": {
      "title": "F-44 \u00b7 Lecture Hall",
      "type": "equirectangular",
      "panorama": "/static/panoramas/f-44.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 308.2,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -40.0,
      "maxPitch": 40.0,
      "hotSpots": [
        {
          "id": "F-44_to_F-43",
          "type": "scene",
          "sceneId": "F-43",
          "yaw": 308.2,
          "pitch": -13,
          "targetYaw": 308.2,
          "targetPitch": 0,
          "text": "F-43 \u00b7 12 m",
          "cssClass": "sv-hotspot",
          "dist_m": 12,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Agni 3.66m wide corridor",
          "targetName": "F-43",
          "targetBlock": "Agni Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "F-44",
      "shortName": "F-44",
      "block": "Agni Block",
      "roomType": "Lecture Hall",
      "x": 950,
      "y": 845,
      "lat": 17.711811,
      "lng": 83.164055,
      "isJunction": false,
      "description": "Agni Block F-44 Lecture Hall at the SE wing tip.",
      "sourceVaov": 123.2,
      "isCylindrical": true,
      "sharedWith": []
    },
    "J_NW": {
      "title": "NW Corridor",
      "type": "equirectangular",
      "panorama": "/static/panoramas/j_nw.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 333.0,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -31.0,
      "maxPitch": 31.0,
      "hotSpots": [
        {
          "id": "J_NW_to_B-41A",
          "type": "scene",
          "sceneId": "B-41A",
          "yaw": 333.0,
          "pitch": -13,
          "targetYaw": 333.0,
          "targetPitch": 0,
          "text": "B-41(A) \u00b7 12 m",
          "cssClass": "sv-hotspot",
          "dist_m": 12,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Vayu corridor to NW junction",
          "targetName": "B-41(A)",
          "targetBlock": "Vayu Block",
          "targetIsJunction": false
        },
        {
          "id": "J_NW_to_AB-04",
          "type": "scene",
          "sceneId": "AB-04",
          "yaw": 233.1,
          "pitch": -13,
          "targetYaw": 233.1,
          "targetPitch": 0,
          "text": "AB-04 \u00b7 12 m",
          "cssClass": "sv-hotspot",
          "dist_m": 12,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "AB-04 north 3.66m wide entry",
          "targetName": "AB-04",
          "targetBlock": "Central Hubs",
          "targetIsJunction": false
        },
        {
          "id": "J_NW_to_C-41",
          "type": "scene",
          "sceneId": "C-41",
          "yaw": 48.5,
          "pitch": -13,
          "targetYaw": 48.5,
          "targetPitch": 0,
          "text": "C-41 \u00b7 14 m",
          "cssClass": "sv-hotspot",
          "dist_m": 14,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Prudhvi labs entrance",
          "targetName": "C-41",
          "targetBlock": "Prudhvi Block",
          "targetIsJunction": false
        },
        {
          "id": "J_NW_to_J_SW",
          "type": "scene",
          "sceneId": "J_SW",
          "yaw": 180.0,
          "pitch": -13,
          "targetYaw": 180.0,
          "targetPitch": 0,
          "text": "SW Corridor \u00b7 22 m",
          "cssClass": "sv-hotspot",
          "dist_m": 22,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "West inner 3.66m ring behind AB-04",
          "targetName": "SW Corridor",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        },
        {
          "id": "J_NW_to_COURTYARD",
          "type": "scene",
          "sceneId": "COURTYARD",
          "yaw": 98.8,
          "pitch": -13,
          "targetYaw": 98.8,
          "targetPitch": 0,
          "text": "Courtyard \u00b7 28 m",
          "cssClass": "sv-hotspot",
          "dist_m": 28,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Step-free ramp NW corner to Courtyard",
          "targetName": "Courtyard",
          "targetBlock": "Central Hubs",
          "targetIsJunction": false
        }
      ],
      "nodeId": "J_NW",
      "shortName": "NW Corridor",
      "block": "Corridor",
      "roomType": "3.66m Junction",
      "x": 312,
      "y": 434,
      "lat": 17.711441,
      "lng": 83.164757,
      "isJunction": true,
      "description": "Main 3.66m intersection between Vayu, AB-04, and Prudhvi.",
      "sourceVaov": 86.1,
      "isCylindrical": true,
      "sharedWith": []
    },
    "J_N": {
      "title": "North Link",
      "type": "equirectangular",
      "panorama": "/static/panoramas/j_n.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 228.8,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -31.5,
      "maxPitch": 31.5,
      "hotSpots": [
        {
          "id": "J_N_to_C-43",
          "type": "scene",
          "sceneId": "C-43",
          "yaw": 228.8,
          "pitch": -13,
          "targetYaw": 228.8,
          "targetPitch": 0,
          "text": "C-43 \u00b7 10 m",
          "cssClass": "sv-hotspot",
          "dist_m": 10,
          "corridor_type": "courtyard",
          "stairs": false,
          "crowded": false,
          "note": "Open-to-sky link to Teja",
          "targetName": "C-43",
          "targetBlock": "Prudhvi Block",
          "targetIsJunction": false
        },
        {
          "id": "J_N_to_D-41",
          "type": "scene",
          "sceneId": "D-41",
          "yaw": 47.4,
          "pitch": -13,
          "targetYaw": 47.4,
          "targetPitch": 0,
          "text": "D-41 \u00b7 12 m",
          "cssClass": "sv-hotspot",
          "dist_m": 12,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "North apex to Teja D-41",
          "targetName": "D-41",
          "targetBlock": "Teja Block",
          "targetIsJunction": false
        }
      ],
      "nodeId": "J_N",
      "shortName": "North Link",
      "block": "Corridor",
      "roomType": "Open-to-Sky Link",
      "x": 478,
      "y": 250,
      "lat": 17.711275,
      "lng": 83.164574,
      "isJunction": true,
      "description": "North passage between Prudhvi C-43 and Teja D-41.",
      "sourceVaov": 87.4,
      "isCylindrical": true,
      "sharedWith": [
        "C-43"
      ]
    },
    "J_NE": {
      "title": "Lift Lobby",
      "type": "equirectangular",
      "panorama": "/static/panoramas/j_ne.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 289.9,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -30.2,
      "maxPitch": 30.2,
      "hotSpots": [
        {
          "id": "J_NE_to_LIFT",
          "type": "scene",
          "sceneId": "LIFT",
          "yaw": 289.9,
          "pitch": -13,
          "targetYaw": 289.9,
          "targetPitch": 0,
          "text": "Lift \u00b7 10 m",
          "cssClass": "sv-hotspot",
          "dist_m": 10,
          "corridor_type": "lift",
          "stairs": false,
          "crowded": false,
          "note": "Lift lobby step-free entrance",
          "targetName": "Lift",
          "targetBlock": "Teja Block",
          "targetIsJunction": false
        },
        {
          "id": "J_NE_to_E-41A",
          "type": "scene",
          "sceneId": "E-41A",
          "yaw": 29.7,
          "pitch": -13,
          "targetYaw": 29.7,
          "targetPitch": 0,
          "text": "E-41(A) \u00b7 14 m",
          "cssClass": "sv-hotspot",
          "dist_m": 14,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Varun corridor past Gents Toilet",
          "targetName": "E-41(A)",
          "targetBlock": "Varun Block",
          "targetIsJunction": false
        },
        {
          "id": "J_NE_to_EF-04",
          "type": "scene",
          "sceneId": "EF-04",
          "yaw": 122.5,
          "pitch": -13,
          "targetYaw": 122.5,
          "targetPitch": 0,
          "text": "EF-04 \u00b7 13 m",
          "cssClass": "sv-hotspot",
          "dist_m": 13,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "EF-04 north 3.66m entry",
          "targetName": "EF-04",
          "targetBlock": "Central Hubs",
          "targetIsJunction": false
        },
        {
          "id": "J_NE_to_J_SE",
          "type": "scene",
          "sceneId": "J_SE",
          "yaw": 183.1,
          "pitch": -13,
          "targetYaw": 183.1,
          "targetPitch": 0,
          "text": "SE Corridor \u00b7 22 m",
          "cssClass": "sv-hotspot",
          "dist_m": 22,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "East inner 3.66m ring behind EF-04",
          "targetName": "SE Corridor",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        }
      ],
      "nodeId": "J_NE",
      "shortName": "Lift Lobby",
      "block": "Corridor",
      "roomType": "3.66m Lift Junction",
      "x": 740,
      "y": 440,
      "lat": 17.711446,
      "lng": 83.164286,
      "isJunction": true,
      "description": "3.66m lobby connecting Teja Lift, Varun, and EF-04.",
      "sourceVaov": 83.8,
      "isCylindrical": true,
      "sharedWith": []
    },
    "J_SW": {
      "title": "SW Corridor",
      "type": "equirectangular",
      "panorama": "/static/panoramas/j_sw.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 311.7,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -30.0,
      "maxPitch": 30.0,
      "hotSpots": [
        {
          "id": "J_SW_to_AB-04",
          "type": "scene",
          "sceneId": "AB-04",
          "yaw": 311.7,
          "pitch": -13,
          "targetYaw": 311.7,
          "targetPitch": 0,
          "text": "AB-04 \u00b7 13 m",
          "cssClass": "sv-hotspot",
          "dist_m": 13,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "AB-04 south 3.66m wide entry",
          "targetName": "AB-04",
          "targetBlock": "Central Hubs",
          "targetIsJunction": false
        },
        {
          "id": "J_SW_to_A-41",
          "type": "scene",
          "sceneId": "A-41",
          "yaw": 218.4,
          "pitch": -13,
          "targetYaw": 218.4,
          "targetPitch": 0,
          "text": "A-41 \u00b7 12 m",
          "cssClass": "sv-hotspot",
          "dist_m": 12,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Aakash corridor to IT Staff Room",
          "targetName": "A-41",
          "targetBlock": "Aakash Block",
          "targetIsJunction": false
        },
        {
          "id": "J_SW_to_G-04",
          "type": "scene",
          "sceneId": "G-04",
          "yaw": 123.5,
          "pitch": -13,
          "targetYaw": 123.5,
          "targetPitch": 0,
          "text": "G-04 \u00b7 36 m",
          "cssClass": "sv-hotspot",
          "dist_m": 36,
          "corridor_type": "cabin_aisle",
          "stairs": false,
          "crowded": false,
          "note": "West cabin aisle inside G-04 Abdul Kalam Center",
          "targetName": "G-04",
          "targetBlock": "G-Block",
          "targetIsJunction": false
        },
        {
          "id": "J_SW_to_J_NW",
          "type": "scene",
          "sceneId": "J_NW",
          "yaw": 0.0,
          "pitch": -13,
          "targetYaw": 0.0,
          "targetPitch": 0,
          "text": "NW Corridor \u00b7 22 m",
          "cssClass": "sv-hotspot",
          "dist_m": 22,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "West inner 3.66m ring behind AB-04",
          "targetName": "NW Corridor",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        }
      ],
      "nodeId": "J_SW",
      "shortName": "SW Corridor",
      "block": "Corridor",
      "roomType": "3.66m Junction",
      "x": 312,
      "y": 574,
      "lat": 17.711567,
      "lng": 83.164757,
      "isJunction": true,
      "description": "3.66m junction linking AB-04, Aakash, and G-04 west approach.",
      "sourceVaov": 83.3,
      "isCylindrical": true,
      "sharedWith": []
    },
    "J_SE": {
      "title": "SE Corridor",
      "type": "equirectangular",
      "panorama": "/static/panoramas/j_se.jpg",
      "haov": 360,
      "vaov": 180,
      "northOffset": 0,
      "yaw": 46.8,
      "pitch": 0,
      "hfov": 88,
      "minHfov": 48,
      "maxHfov": 108,
      "minPitch": -28.0,
      "maxPitch": 28.0,
      "hotSpots": [
        {
          "id": "J_SE_to_EF-04",
          "type": "scene",
          "sceneId": "EF-04",
          "yaw": 46.8,
          "pitch": -13,
          "targetYaw": 46.8,
          "targetPitch": 0,
          "text": "EF-04 \u00b7 15 m",
          "cssClass": "sv-hotspot",
          "dist_m": 15,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "EF-04 south 3.66m entry",
          "targetName": "EF-04",
          "targetBlock": "Central Hubs",
          "targetIsJunction": false
        },
        {
          "id": "J_SE_to_F-41",
          "type": "scene",
          "sceneId": "F-41",
          "yaw": 138.7,
          "pitch": -13,
          "targetYaw": 138.7,
          "targetPitch": 0,
          "text": "F-41 \u00b7 15 m",
          "cssClass": "sv-hotspot",
          "dist_m": 15,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Agni 3.66m corridor entry",
          "targetName": "F-41",
          "targetBlock": "Agni Block",
          "targetIsJunction": false
        },
        {
          "id": "J_SE_to_BOARD_ROOM",
          "type": "scene",
          "sceneId": "BOARD_ROOM",
          "yaw": 241.0,
          "pitch": -13,
          "targetYaw": 241.0,
          "targetPitch": 0,
          "text": "Board Room \u00b7 14 m",
          "cssClass": "sv-hotspot",
          "dist_m": 14,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "SE 3.66m ramp straight to Board Room (step-free)",
          "targetName": "Board Room",
          "targetBlock": "G-Block",
          "targetIsJunction": false
        },
        {
          "id": "J_SE_to_J_NE",
          "type": "scene",
          "sceneId": "J_NE",
          "yaw": 3.1,
          "pitch": -13,
          "targetYaw": 3.1,
          "targetPitch": 0,
          "text": "Lift Lobby \u00b7 22 m",
          "cssClass": "sv-hotspot",
          "dist_m": 22,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "East inner 3.66m ring behind EF-04",
          "targetName": "Lift Lobby",
          "targetBlock": "Corridor",
          "targetIsJunction": true
        },
        {
          "id": "J_SE_to_COURTYARD",
          "type": "scene",
          "sceneId": "COURTYARD",
          "yaw": 291.3,
          "pitch": -13,
          "targetYaw": 291.3,
          "targetPitch": 0,
          "text": "Courtyard \u00b7 28 m",
          "cssClass": "sv-hotspot",
          "dist_m": 28,
          "corridor_type": "wide_3_66m",
          "stairs": false,
          "crowded": false,
          "note": "Step-free ramp SE corner to Courtyard",
          "targetName": "Courtyard",
          "targetBlock": "Central Hubs",
          "targetIsJunction": false
        }
      ],
      "nodeId": "J_SE",
      "shortName": "SE Corridor",
      "block": "Corridor",
      "roomType": "3.66m Junction",
      "x": 734,
      "y": 586,
      "lat": 17.711577,
      "lng": 83.164293,
      "isJunction": true,
      "description": "3.66m junction linking EF-04, Agni, and G-04 Board Room.",
      "sourceVaov": 77.7,
      "isCylindrical": true,
      "sharedWith": []
    }
  }
}
```

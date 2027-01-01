# VIIT 360° Navigator

Full-screen, **360° Street-View-first** indoor/hybrid navigation web app built for **Vignan's Institute of Information Technology (Autonomous), Duvvada — Fourth Floor Plan**, served by Python Flask on port `5000`.

## Highlights
- **Full-Screen 360° World (`Pannellum.js`)** — Edge-to-edge panorama with smooth inertia drag, pulsing green **`NEXT`** floor arrow along the active route, and a floating **AR Turn Guidance Pill** (`← Turn left` / `↑ Straight ahead` / `→ Turn right`) telling you which way to rotate to spot the next hop.
- **Expandable Real Floor-4 Mini-Map** — Bottom-right mini-map showing your real uploaded `static/floor4_plan.jpg` (`1024×768`) with glowing animated Dijkstra path, pulsing **You Are Here** marker, live **60fps facing cone**, cyan **Live GPS** dot + bearing line, and 1-click expand to a full pan/zoom interactive modal.
- **Hybrid Positioning** — **`Live GPS`** (`navigator.geolocation.watchPosition`), **`Simulate Walk`** (smoothly walks a simulated GPS dot along the active route indoors!), **`Room Check-In`** dropdown, and **`piexifjs` Photo EXIF GPS** anchor with graceful Room Tag fallback for chat photos.
- **Weighted Dijkstra Routing** — Switch between **`Step-Free`** (Lift + 3.66m corridors, blocks stairs), **`Balanced`**, and **`Fastest`**.
- **Built-In 360° Photo Capture Checklist** — Open **`Tools`** to see which priority hubs (`AB-04`, `Courtyard`, `Board Room`, `Lift`, `C-43`, `EF-04`, `G-04`) have real drop-in panoramas (`READY`) vs still pending (`PENDING`).

## Quick Start (PowerShell)
```powershell
cd "c:\Users\dimpu\OneDrive\Desktop\360 NAVIGATION SYSTEM"
python app.py
```
Open **http://127.0.0.1:5000**.

## Adding Your Real 360° Photos
Drop equirectangular `2:1` JPEGs into `static/panoramas/` using lowercase node IDs:
- `ab-04.jpg`, `courtyard.jpg`, `board_room.jpg`, `lift.jpg`, `c-43.jpg`, `ef-04.jpg`, `g-04.jpg` (or any other room ID from `data/floor4_graph.json`).

Refresh the browser — `app.py` automatically swaps out the placeholder and marks it **`READY`** in the Tools checklist.

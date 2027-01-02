import hashlib
import hmac
import io
import json
import math
import os
import re
import socket
import threading
import time
from pathlib import Path
from urllib.parse import urlsplit
from flask import (
    Flask,
    abort,
    jsonify,
    redirect,
    render_template,
    request,
    send_file,
    send_from_directory,
    url_for,
)
from PIL import Image
import qrcode

BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "data" / "floor4_graph.json"
TOUR_FILE = BASE_DIR / "data" / "pannellum_tour.json"
ADMIN_FILE = BASE_DIR / "data" / "admin_state.json"
PANORAMA_DIR = BASE_DIR / "static" / "panoramas"
STATIC_DIR = BASE_DIR / "static"

ADMIN_TOKEN = os.environ.get("NAV_ADMIN_TOKEN", "").strip()
DEFAULT_PORT = 5000
DEMO_QR_SPOTS = ["AB-04", "LIFT", "COURTYARD", "G-04", "C-43"]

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

_file_lock = threading.Lock()

app = Flask(__name__)
app.config["TEMPLATES_AUTO_RELOAD"] = True
app.config["SEND_FILE_MAX_AGE_DEFAULT"] = 0
app.config["MAX_CONTENT_LENGTH"] = 256 * 1024  # 256 KB max request body (DoS guard)

# Thread-safe in-memory rate limiter for failed admin / calibration auth attempts
_auth_fail_lock = threading.Lock()
_auth_failures: dict[str, list[float]] = {}
_AUTH_MAX_FAILS = 10
_AUTH_WINDOW_S = 60.0
_SAFE_PANO_BASENAME_RE = re.compile(r"^[A-Za-z0-9._-]+\.(?:jpe?g|png|webp)$", re.I)


def _client_ip() -> str:
    return (request.remote_addr or "unknown").strip()


def _is_rate_limited(ip: str) -> int:
    """Return Retry-After seconds if IP is rate-limited, else 0."""
    now = time.monotonic()
    cutoff = now - _AUTH_WINDOW_S
    with _auth_fail_lock:
        recent = [t for t in _auth_failures.get(ip, []) if t > cutoff]
        if recent:
            _auth_failures[ip] = recent
        else:
            _auth_failures.pop(ip, None)
        if len(recent) >= _AUTH_MAX_FAILS:
            return max(1, int(_AUTH_WINDOW_S - (now - recent[0])))
        return 0


def _record_auth_failure(ip: str) -> None:
    now = time.monotonic()
    cutoff = now - _AUTH_WINDOW_S
    with _auth_fail_lock:
        recent = [t for t in _auth_failures.get(ip, []) if t > cutoff]
        recent.append(now)
        _auth_failures[ip] = recent


def _clear_auth_failures(ip: str) -> None:
    with _auth_fail_lock:
        _auth_failures.pop(ip, None)


@app.errorhandler(413)
def handle_payload_too_large(_err):
    return jsonify({"error": "request body too large"}), 413


@app.after_request
def security_and_no_cache_headers(response):
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    response.headers["Pragma"] = "no-cache"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Cross-Origin-Opener-Policy"] = "same-origin"
    response.headers["Cross-Origin-Resource-Policy"] = "same-origin"
    response.headers["Permissions-Policy"] = (
        "camera=(), payment=(), usb=(), magnetometer=(), gyroscope=(), "
        "microphone=(self), geolocation=(self)"
    )
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; "
        "script-src 'self' 'unsafe-inline'; "
        "style-src 'self' 'unsafe-inline'; "
        "img-src 'self' data: blob:; "
        "font-src 'self' data:; "
        "connect-src 'self'; "
        "worker-src 'self'; "
        "object-src 'none'; "
        "base-uri 'self'; "
        "frame-ancestors 'none'; "
        "form-action 'self'"
    )
    return response


# ---------- Atomic JSON Persistence Helpers ----------
def _atomic_write_json(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = path.with_suffix(path.suffix + f".tmp.{os.getpid()}.{threading.get_ident()}")
    payload = json.dumps(data, indent=2, ensure_ascii=False) + "\n"
    with open(tmp_path, "w", encoding="utf-8") as f:
        f.write(payload)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp_path, path)


def _edge_key(a: str, b: str) -> str:
    return "|".join(sorted((str(a), str(b))))


def _default_admin_state() -> dict:
    return {"rooms": {}, "customRooms": {}, "blockedEdges": []}


def load_admin_state() -> dict:
    with _file_lock:
        if not ADMIN_FILE.exists():
            return _default_admin_state()
        try:
            data = json.loads(ADMIN_FILE.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            return _default_admin_state()
        return {
            "rooms": data.get("rooms") if isinstance(data.get("rooms"), dict) else {},
            "customRooms": data.get("customRooms") if isinstance(data.get("customRooms"), dict) else {},
            "blockedEdges": sorted(
                {str(k) for k in (data.get("blockedEdges") or []) if "|" in str(k)}
            ),
        }


def save_admin_state(state: dict) -> None:
    clean = {
        "rooms": state.get("rooms", {}),
        "customRooms": state.get("customRooms", {}),
        "blockedEdges": sorted({str(k) for k in state.get("blockedEdges", []) if "|" in str(k)}),
    }
    with _file_lock:
        _atomic_write_json(ADMIN_FILE, clean)


PANO_TARGET_SIZE = (2048, 1024)
_pano_dim_cache: dict[tuple[str, int, int], tuple[int, int] | None] = {}


def _get_validated_pano_dims(p: Path) -> tuple[int, int] | None:
    """Return (w, h) if file is a valid 2048x1024 equirectangular image, cached by mtime+size."""
    try:
        st = p.stat()
    except OSError:
        return None
    if st.st_size <= 10_000:
        return None
    key = (p.name, st.st_mtime_ns, st.st_size)
    if key in _pano_dim_cache:
        return _pano_dim_cache[key]
    dims: tuple[int, int] | None = None
    try:
        with Image.open(p) as im:
            if im.size == PANO_TARGET_SIZE and im.format in ("JPEG", "PNG", "WEBP"):
                dims = im.size
    except Exception:
        dims = None
    _pano_dim_cache[key] = dims
    return dims


def _index_local_panoramas() -> dict[str, str]:
    """Map lowercased filename -> exact on-disk filename for validated 2048x1024 panoramas."""
    allowed_exts = {".jpg", ".jpeg", ".png", ".webp"}
    index: dict[str, str] = {}
    if not PANORAMA_DIR.exists():
        return index
    for p in PANORAMA_DIR.iterdir():
        if not p.is_file() or p.suffix.lower() not in allowed_exts:
            continue
        if "floor4_plan" in p.name.lower():
            continue
        if _get_validated_pano_dims(p) != PANO_TARGET_SIZE:
            continue
        index[p.name.lower()] = p.name
    return index


def _is_safe_panorama_url(raw_url: str, pano_index: dict[str, str] | None = None) -> str | None:
    """Return exact-case /static/panoramas/<file> if valid and present on disk, else None."""
    s = str(raw_url or "").strip()
    if not s.startswith("/static/panoramas/") or ".." in s or "?" in s or "#" in s:
        return None
    rel = s[len("/static/panoramas/"):]
    if "/" in rel or "\\" in rel or "floor4_plan" in rel.lower():
        return None
    idx = pano_index if pano_index is not None else _index_local_panoramas()
    exact = idx.get(rel.lower())
    return f"/static/panoramas/{exact}" if exact else None


def _resolve_local_panorama(node_id: str, node: dict, pano_index: dict[str, str] | None = None) -> tuple[str, bool, str]:
    idx = pano_index if pano_index is not None else _index_local_panoramas()
    custom_candidates = [
        f"{node_id}.jpg",
        f"{node_id.lower()}.jpg",
        f"{node_id.replace('-', '_').lower()}.jpg",
    ]
    for fname in custom_candidates:
        exact = idx.get(fname.lower())
        if exact:
            return f"/static/panoramas/{exact}", True, exact

    safe_default = _is_safe_panorama_url(node.get("panorama") or "", idx)
    if safe_default:
        fname = Path(safe_default).name
        return safe_default, False, fname
    fallback_exact = idx.get("ab-04.jpg")
    if fallback_exact:
        return f"/static/panoramas/{fallback_exact}", False, fallback_exact
    if idx:
        first_exact = sorted(idx.values())[0]
        return f"/static/panoramas/{first_exact}", False, first_exact
    return "", False, ""


def _apply_redaction(item: dict, override: dict, include_admin: bool = False) -> dict:
    """Apply room overrides & redact sensitive notes/coordinates for restricted rooms on public APIs."""
    for field in ("name", "shortName", "block", "roomType", "description"):
        if override.get(field):
            item[field] = str(override[field]).strip()

    item["closed"] = bool(override.get("closed", False))
    item["restricted"] = bool(override.get("restricted", False))
    item["publicNote"] = str(override.get("publicNote", "")).strip()

    if include_admin:
        item["internalNote"] = str(override.get("internalNote", "")).strip()
        item["redacted"] = False
        return item

    # Public API redaction
    item.pop("internalNote", None)
    if item["restricted"]:
        item["description"] = "Restricted area — authorized personnel only."
        item["publicNote"] = "Access restricted. Please contact the department office."
        item["lat"] = None
        item["lng"] = None
        item["redacted"] = True
    else:
        item["redacted"] = False
    return item


def _clean_room_id(raw: str) -> str:
    return re.sub(r"[^A-Za-z0-9_-]", "", str(raw or "").strip()).upper()[:24]


def _normalize_base_url(raw: str) -> str:
    """Validate and normalize an http(s) base URL for QR links (rejecting unsafe schemes/userinfo)."""
    candidate = str(raw or "").strip().rstrip("/")
    if not candidate:
        return ""
    if "://" not in candidate:
        candidate = f"http://{candidate}"
    if any(ch.isspace() for ch in candidate):
        return ""
    parts = urlsplit(candidate)
    try:
        _ = parts.port
    except ValueError:
        return ""
    if parts.scheme not in ("http", "https") or not parts.hostname:
        return ""
    if parts.username or parts.password or parts.query or parts.fragment:
        return ""
    path = parts.path.rstrip("/")
    return f"{parts.scheme}://{parts.netloc}{path}"


def _detect_lan_ip() -> str | None:
    """Detect the active non-loopback IPv4 LAN address without sending network traffic."""
    candidates: list[str] = []
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("10.255.255.255", 1))
            candidates.append(s.getsockname()[0])
    except OSError:
        pass
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            candidates.append(info[4][0])
    except OSError:
        pass
    for ip in candidates:
        if ip and not ip.startswith(("127.", "169.254.", "0.")):
            return ip
    return None


def _resolve_server_port() -> int:
    try:
        port = urlsplit(request.host_url).port
        if port:
            return int(port)
    except ValueError:
        pass
    try:
        return int(os.environ.get("NAV_PORT") or os.environ.get("PORT") or DEFAULT_PORT)
    except ValueError:
        return DEFAULT_PORT


def _resolve_qr_base_url() -> tuple[str, str, bool]:
    """Return (base_url, source_label, invalid_query_override)."""
    q_raw = request.args.get("base", "").strip()
    invalid_query = False
    if q_raw:
        q_base = _normalize_base_url(q_raw)
        if q_base:
            return q_base, "query override", False
        invalid_query = True

    for env_name in ("NAV_QR_BASE_URL", "NAV_PUBLIC_BASE_URL"):
        env_base = _normalize_base_url(os.environ.get(env_name, ""))
        if env_base:
            return env_base, f"env: {env_name}", invalid_query

    return request.host_url.rstrip("/"), "active request host", invalid_query


def _extract_admin_token() -> str:
    """Read admin token strictly from headers (never URL query strings or JSON bodies)."""
    header_tok = request.headers.get("X-Admin-Token", "").strip()
    if header_tok:
        return header_tok
    auth_hdr = request.headers.get("Authorization", "").strip()
    if auth_hdr.lower().startswith("bearer "):
        return auth_hdr[7:].strip()
    return ""


def _check_admin_auth():
    expected = ADMIN_TOKEN or os.environ.get("NAV_ADMIN_TOKEN", "").strip()
    if not expected:
        return False
    ip = _client_ip()
    if _is_rate_limited(ip) > 0:
        return False
    token = _extract_admin_token()
    ok = bool(token) and hmac.compare_digest(str(token), str(expected))
    if ok:
        _clear_auth_failures(ip)
    else:
        _record_auth_failure(ip)
    return ok


def _admin_auth_error():
    if not (ADMIN_TOKEN or os.environ.get("NAV_ADMIN_TOKEN", "").strip()):
        return jsonify({"error": "NAV_ADMIN_TOKEN is not configured"}), 401
    retry = _is_rate_limited(_client_ip())
    if retry > 0:
        resp = jsonify({"error": "too many failed attempts, retry shortly"})
        resp.status_code = 429
        resp.headers["Retry-After"] = str(retry)
        return resp
    return jsonify({"error": "unauthorized"}), 401


def load_floor4_graph(include_admin: bool = False) -> dict:
    with open(DATA_FILE, "r", encoding="utf-8") as f:
        graph = json.load(f)

    admin = load_admin_state()
    blocked_set = set(admin["blockedEdges"])
    overrides = admin["rooms"]
    custom_rooms = admin["customRooms"]

    nodes = {}
    checklist = []
    pano_index = _index_local_panoramas()

    for node_id, node in graph["nodes"].items():
        item = dict(node)
        chosen_panorama, has_custom, expected_file = _resolve_local_panorama(node_id, node, pano_index)
        item["panorama"] = chosen_panorama
        item["panoramaValidated"] = bool(chosen_panorama)
        item["panoramaWidth"] = PANO_TARGET_SIZE[0] if chosen_panorama else None
        item["panoramaHeight"] = PANO_TARGET_SIZE[1] if chosen_panorama else None
        # Never expose external CDN URLs on the offline API
        item.pop("fallbackPanorama", None)
        item["hasCustomPanorama"] = has_custom
        item["expectedPanoramaFile"] = expected_file
        item["isCustom"] = False

        # Annotate blocked edges without destroying base geometry
        new_edges = []
        for e in item.get("edges", []):
            ec = dict(e)
            ec["blocked"] = _edge_key(node_id, e["to"]) in blocked_set
            new_edges.append(ec)
        item["edges"] = new_edges

        item = _apply_redaction(item, overrides.get(node_id, {}), include_admin=include_admin)
        nodes[node_id] = item

    # Attach custom admin-created rooms (anchored to nearest real node)
    for cid, cdata in custom_rooms.items():
        anchor_id = cdata.get("anchorId")
        if anchor_id not in nodes:
            continue
        anchor = nodes[anchor_id]
        pano_path = anchor["panorama"]
        item = {
            "id": cid,
            "name": cdata.get("name", cid),
            "shortName": cdata.get("shortName") or cdata.get("name", cid),
            "block": cdata.get("block", anchor["block"]),
            "roomType": cdata.get("roomType", "Custom"),
            "x": float(cdata.get("x", anchor["x"])),
            "y": float(cdata.get("y", anchor["y"])),
            "lat": cdata.get("lat", anchor.get("lat")),
            "lng": cdata.get("lng", anchor.get("lng")),
            "isJunction": False,
            "isCustom": True,
            "anchorId": anchor_id,
            "description": cdata.get("description", "Custom room added via Admin panel."),
            "panorama": pano_path,
            "hasCustomPanorama": False,
            "expectedPanoramaFile": Path(pano_path).name,
            "edges": [
                {
                    "to": anchor_id,
                    "dist_m": int(cdata.get("dist_m", 4)),
                    "corridor_type": "wide_3_66m",
                    "stairs": False,
                    "crowded": False,
                    "yaw": 0,
                    "pitch": 0,
                    "blocked": _edge_key(cid, anchor_id) in blocked_set,
                    "note": f"Custom link to {anchor_id}",
                }
            ],
        }
        item = _apply_redaction(item, cdata, include_admin=include_admin)
        if not include_admin and item.get("redacted"):
            # Suppress custom room's private x/y coordinates on public endpoints as well
            item["x"] = anchor["x"]
            item["y"] = anchor["y"]
        nodes[cid] = item
        # Add symmetric edge on anchor node
        anchor["edges"].append({
            "to": cid,
            "dist_m": int(cdata.get("dist_m", 4)),
            "corridor_type": "wide_3_66m",
            "stairs": False,
            "crowded": False,
            "yaw": 0,
            "pitch": 0,
            "blocked": _edge_key(cid, anchor_id) in blocked_set,
            "note": f"Custom link to {cid}",
        })

    for block_name in BLOCK_ORDER:
        block_nodes = [n for n in nodes.values() if n.get("block") == block_name]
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
    graph["blockedEdges"] = sorted(blocked_set)
    graph["floorPlanExists"] = (STATIC_DIR / "floor4_plan.jpg").exists()
    graph["demoQrSpots"] = DEMO_QR_SPOTS
    graph["updatedAt"] = int(time.time())
    return graph


def load_merged_tour(include_admin: bool = False) -> dict:
    with open(TOUR_FILE, "r", encoding="utf-8") as f:
        tour_data = json.load(f)

    admin = load_admin_state()
    blocked_set = set(admin["blockedEdges"])
    overrides = admin["rooms"]
    custom_rooms = admin["customRooms"]

    scenes = {}
    pano_index = _index_local_panoramas()
    for sid, raw_scene in tour_data.get("scenes", {}).items():
        s = dict(raw_scene)
        safe_pano = _is_safe_panorama_url(raw_scene.get("panorama") or "", pano_index)
        if safe_pano:
            s["panorama"] = safe_pano
        else:
            fallback_pano, _, _ = _resolve_local_panorama(sid, raw_scene, pano_index)
            s["panorama"] = fallback_pano
        s["panoramaValidated"] = bool(s["panorama"])
        s["panoramaWidth"] = PANO_TARGET_SIZE[0] if s["panorama"] else None
        s["panoramaHeight"] = PANO_TARGET_SIZE[1] if s["panorama"] else None
        s = _apply_redaction(
            {
                **s,
                "name": s.get("title", sid),
            },
            overrides.get(sid, {}),
            include_admin=include_admin,
        )
        # Keep Pannellum's expected `title` synced with any admin rename
        if overrides.get(sid, {}).get("name"):
            s["title"] = overrides[sid]["name"]

        hs_out = []
        for hs in raw_scene.get("hotSpots", []):
            hc = dict(hs)
            hc["blocked"] = _edge_key(sid, hs["sceneId"]) in blocked_set
            hc["targetClosed"] = bool(overrides.get(hs["sceneId"], {}).get("closed", False))
            hc["targetRestricted"] = bool(overrides.get(hs["sceneId"], {}).get("restricted", False))
            hs_out.append(hc)
        s["hotSpots"] = hs_out
        scenes[sid] = s

    # Expose custom rooms as linked scenes reusing their anchor panorama
    for cid, cdata in custom_rooms.items():
        anchor_id = cdata.get("anchorId")
        if anchor_id not in scenes:
            continue
        anchor = scenes[anchor_id]
        cs = {
            "title": cdata.get("name", cid),
            "type": "equirectangular",
            "panorama": anchor["panorama"],
            "panoramaValidated": bool(anchor.get("panoramaValidated", False)),
            "panoramaWidth": anchor.get("panoramaWidth"),
            "panoramaHeight": anchor.get("panoramaHeight"),
            "haov": anchor.get("haov", 360),
            "vaov": anchor.get("vaov", 180),
            "northOffset": anchor.get("northOffset", 0),
            "yaw": anchor.get("yaw", 0),
            "pitch": 0,
            "hfov": 88,
            "minHfov": 48,
            "maxHfov": 108,
            "minPitch": anchor.get("minPitch", -26),
            "maxPitch": anchor.get("maxPitch", 26),
            "nodeId": cid,
            "shortName": cdata.get("shortName") or cdata.get("name", cid),
            "block": cdata.get("block", anchor.get("block", "Central Hubs")),
            "roomType": cdata.get("roomType", "Custom"),
            "x": float(cdata.get("x", anchor["x"])),
            "y": float(cdata.get("y", anchor["y"])),
            "lat": cdata.get("lat", anchor.get("lat")),
            "lng": cdata.get("lng", anchor.get("lng")),
            "isJunction": False,
            "isCustom": True,
            "description": cdata.get("description", "Custom room added via Admin panel."),
            "sourceVaov": anchor.get("sourceVaov", 84),
            "isCylindrical": True,
            "sharedWith": [anchor_id],
            "hotSpots": [
                {
                    "id": f"{cid}_to_{anchor_id}",
                    "type": "scene",
                    "sceneId": anchor_id,
                    "yaw": 0,
                    "pitch": -13,
                    "targetYaw": anchor.get("yaw", 0),
                    "targetPitch": 0,
                    "text": f"{anchor['shortName']} · {cdata.get('dist_m', 4)} m",
                    "cssClass": "sv-hotspot",
                    "dist_m": int(cdata.get("dist_m", 4)),
                    "corridor_type": "wide_3_66m",
                    "stairs": False,
                    "crowded": False,
                    "blocked": _edge_key(cid, anchor_id) in blocked_set,
                    "targetName": anchor["shortName"],
                    "targetBlock": anchor["block"],
                    "targetIsJunction": bool(anchor.get("isJunction")),
                }
            ],
        }
        cs = _apply_redaction(cs, cdata, include_admin=include_admin)
        if not include_admin and cs.get("redacted"):
            cs["x"] = anchor["x"]
            cs["y"] = anchor["y"]
        if cdata.get("name") and not cs.get("redacted"):
            cs["title"] = cdata["name"]
        scenes[cid] = cs
        anchor["hotSpots"].append({
            "id": f"{anchor_id}_to_{cid}",
            "type": "scene",
            "sceneId": cid,
            "yaw": round((anchor.get("yaw", 0) + 30) % 360, 1),
            "pitch": -13,
            "targetYaw": 0,
            "targetPitch": 0,
            "text": f"{cs['shortName']} · {cdata.get('dist_m', 4)} m",
            "cssClass": "sv-hotspot",
            "dist_m": int(cdata.get("dist_m", 4)),
            "corridor_type": "wide_3_66m",
            "stairs": False,
            "crowded": False,
            "blocked": _edge_key(cid, anchor_id) in blocked_set,
            "targetClosed": bool(cdata.get("closed", False)),
            "targetRestricted": bool(cdata.get("restricted", False)),
            "targetName": cs["shortName"],
            "targetBlock": cs["block"],
            "targetIsJunction": False,
        })

    tour_data["scenes"] = scenes
    tour_data["blockedEdges"] = sorted(blocked_set)
    tour_data["demoQrSpots"] = DEMO_QR_SPOTS
    tour_data["updatedAt"] = int(time.time())
    return tour_data


# ---------- Pages ----------
@app.route("/")
def index():
    return render_template("index.html")


@app.route("/tour")
def tour():
    return render_template("tour.html")


@app.route("/map")
def map_view():
    return render_template("map.html")


@app.route("/qr")
def qr_sheet():
    graph = load_floor4_graph()
    base_url, base_source, invalid_base = _resolve_qr_base_url()
    lan_ip = _detect_lan_ip()
    port = _resolve_server_port()
    lan_url = f"http://{lan_ip}:{port}" if lan_ip else ""
    base_host = (urlsplit(base_url).hostname or "").lower()
    is_loopback = base_host in ("127.0.0.1", "localhost", "::1")

    spots = []
    for sid in DEMO_QR_SPOTS:
        n = graph["nodes"].get(sid)
        if not n:
            continue
        spots.append({
            "id": sid,
            "name": n["name"],
            "shortName": n["shortName"],
            "block": n["block"],
            "roomType": n["roomType"],
            "locUrl": f"{base_url}/loc/{sid}",
            "tourUrl": f"{base_url}/loc/{sid}?view=tour",
            "mapUrl": f"{base_url}/loc/{sid}?view=map",
        })
    return render_template(
        "qr.html",
        spots=spots,
        base_url=base_url,
        base_source=base_source,
        lan_ip=lan_ip,
        lan_url=lan_url,
        is_loopback=is_loopback,
        invalid_base=invalid_base,
    )


@app.route("/loc/<node_id>")
def qr_deep_link(node_id):
    graph = load_floor4_graph()
    nodes = graph["nodes"]
    # Match exact or case-insensitive ID
    match = node_id if node_id in nodes else next(
        (nid for nid in nodes if nid.lower() == node_id.lower()), None
    )
    if not match:
        return redirect(url_for("index"))
    view = request.args.get("view", "split").lower()
    if view == "map":
        return redirect(url_for("map_view", **{"from": match, "qr": "1"}))
    if view == "tour":
        return redirect(url_for("tour", start=match, qr="1"))
    return redirect(url_for("index", **{"from": match, "qr": "1"}))


@app.route("/admin")
def admin_page():
    return render_template("admin.html")


@app.route("/manifest.webmanifest")
def web_manifest():
    return send_from_directory(
        STATIC_DIR, "manifest.webmanifest", mimetype="application/manifest+json"
    )


@app.route("/sw.js")
def service_worker():
    resp = send_from_directory(STATIC_DIR, "sw.js", mimetype="application/javascript")
    resp.headers["Service-Worker-Allowed"] = "/"
    return resp


# ---------- Public APIs ----------
@app.route("/api/floor4")
def api_floor4():
    return jsonify(load_floor4_graph(include_admin=False))


@app.route("/api/tour")
def api_tour():
    return jsonify(load_merged_tour(include_admin=False))


@app.route("/api/qr/<node_id>.png")
def api_qr_png(node_id):
    graph = load_floor4_graph()
    nodes = graph["nodes"]
    match = node_id if node_id in nodes else next(
        (nid for nid in nodes if nid.lower() == node_id.lower()), None
    )
    if not match:
        return jsonify({"error": "unknown node"}), 404
    base_url, _, _ = _resolve_qr_base_url()
    view = request.args.get("view", "split").lower()
    if view == "map":
        target = f"{base_url}/loc/{match}?view=map"
    elif view == "tour":
        target = f"{base_url}/loc/{match}?view=tour"
    else:
        target = f"{base_url}/loc/{match}"

    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=8,
        border=2,
    )
    qr.add_data(target)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#050505", back_color="#ffffff")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return send_file(buf, mimetype="image/png")


def mean_angle(angles):
    if not angles:
        return 0.0
    x = sum(math.cos(math.radians(a)) for a in angles)
    y = sum(math.sin(math.radians(a)) for a in angles)
    return round(math.degrees(math.atan2(y, x)), 1)


@app.route("/api/align", methods=["POST"])
def api_align():
    """Save where an arrow really is in the photo (used by /tour?edit=1).
    Protected by admin auth token; writes data/pannellum_tour.json atomically.
    """
    if not _check_admin_auth():
        return _admin_auth_error()
    body = request.get_json(silent=True) or {}
    try:
        yaw, pitch = float(body["yaw"]), float(body["pitch"])
        scene_id = str(body["scene"])
        target_id = str(body["target"])
        if not (math.isfinite(yaw) and math.isfinite(pitch)):
            raise ValueError("non-finite angle")
        with _file_lock:
            tour_data = json.loads(TOUR_FILE.read_text(encoding="utf-8"))
            scene = tour_data["scenes"][scene_id]
            arrow = next(h for h in scene["hotSpots"] if h["sceneId"] == target_id)
            arrow.setdefault("bearing", arrow["yaw"])
            # Normalize photo yaw to (-180, 180] and clamp pitch safely
            norm_yaw = ((yaw + 180.0) % 360.0) - 180.0
            norm_pitch = max(-45.0, min(45.0, pitch))
            arrow.update(yaw=round(norm_yaw, 1), pitch=round(norm_pitch, 1), aligned=True)
            scene["northOffset"] = mean_angle(
                [float(h["bearing"]) - float(h["yaw"]) for h in scene["hotSpots"] if h.get("aligned")]
            )
            _atomic_write_json(TOUR_FILE, tour_data)
            saved_north = scene["northOffset"]
    except (KeyError, TypeError, ValueError, StopIteration):
        return jsonify({"error": "bad request"}), 400
    return jsonify({
        "ok": True,
        "scene": scene_id,
        "target": target_id,
        "yaw": round(norm_yaw, 1),
        "pitch": round(norm_pitch, 1),
        "northOffset": saved_north,
    })


# ---------- Admin CRUD & Closure APIs (Atomic JSON Persistence) ----------
@app.route("/api/admin/state", methods=["GET"])
def api_admin_state():
    if not _check_admin_auth():
        return _admin_auth_error()
    graph = load_floor4_graph(include_admin=True)
    admin = load_admin_state()

    # Build clean undirected edge list for corridor toggle UI
    seen = set()
    edges = []
    nodes = graph["nodes"]
    for nid, n in nodes.items():
        for e in n.get("edges", []):
            key = _edge_key(nid, e["to"])
            if key in seen:
                continue
            seen.add(key)
            edges.append({
                "key": key,
                "from": nid,
                "to": e["to"],
                "fromName": nodes[nid]["shortName"],
                "toName": nodes[e["to"]]["shortName"],
                "dist_m": e.get("dist_m", 0),
                "stairs": bool(e.get("stairs", False)),
                "corridor_type": e.get("corridor_type", "wide_3_66m"),
                "blocked": bool(e.get("blocked", False)),
            })
    edges.sort(key=lambda x: (x["fromName"], x["toName"]))

    return jsonify({
        "ok": True,
        "nodes": graph["nodes"],
        "edges": edges,
        "blockedEdges": admin["blockedEdges"],
        "customRoomIds": sorted(admin["customRooms"].keys()),
        "blocks": BLOCK_ORDER,
    })


@app.route("/api/admin/room/<node_id>", methods=["PUT"])
def api_admin_update_room(node_id):
    if not _check_admin_auth():
        return _admin_auth_error()
    body = request.get_json(silent=True) or {}
    state = load_admin_state()

    base_graph = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    is_base = node_id in base_graph["nodes"]
    is_custom = node_id in state["customRooms"]
    if not is_base and not is_custom:
        return jsonify({"error": "room not found"}), 404

    target_dict = state["rooms"] if is_base else state["customRooms"]
    cur = dict(target_dict.get(node_id, {}))

    for field in ("name", "shortName", "block", "roomType", "description", "publicNote", "internalNote"):
        if field in body:
            cur[field] = str(body[field])[:400].strip()
    for bfield in ("closed", "restricted"):
        if bfield in body:
            cur[bfield] = bool(body[bfield])
    if is_custom:
        for nfield in ("x", "y"):
            if nfield in body:
                try:
                    cur[nfield] = max(0.0, min(1000.0, float(body[nfield])))
                except (TypeError, ValueError):
                    pass
    target_dict[node_id] = cur
    save_admin_state(state)
    return jsonify({"ok": True, "id": node_id, "room": cur})


@app.route("/api/admin/room/<node_id>/reset", methods=["POST"])
def api_admin_reset_room(node_id):
    if not _check_admin_auth():
        return _admin_auth_error()
    state = load_admin_state()
    state["rooms"].pop(node_id, None)
    save_admin_state(state)
    return jsonify({"ok": True, "id": node_id})


@app.route("/api/admin/room", methods=["POST"])
def api_admin_create_room():
    if not _check_admin_auth():
        return _admin_auth_error()
    body = request.get_json(silent=True) or {}
    cid = _clean_room_id(body.get("id", ""))
    name = str(body.get("name", "")).strip()
    anchor_id = str(body.get("anchorId", "AB-04")).strip()

    base_graph = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    state = load_admin_state()
    if not cid or not name:
        return jsonify({"error": "id and name are required"}), 400
    if cid in base_graph["nodes"] or cid in state["customRooms"]:
        return jsonify({"error": f"room id {cid} already exists"}), 409
    if anchor_id not in base_graph["nodes"]:
        return jsonify({"error": f"invalid anchor node {anchor_id}"}), 400

    anchor = base_graph["nodes"][anchor_id]
    try:
        x = float(body.get("x", anchor["x"] + 24))
        y = float(body.get("y", anchor["y"] + 16))
        if not (math.isfinite(x) and math.isfinite(y)):
            raise ValueError("non-finite coordinates")
        x = max(0.0, min(1000.0, x))
        y = max(0.0, min(1000.0, y))
        dist_m = max(1, min(60, int(body.get("dist_m", 4))))
    except (TypeError, ValueError):
        return jsonify({"error": "invalid coordinates or distance"}), 400

    state["customRooms"][cid] = {
        "name": name[:80],
        "shortName": str(body.get("shortName") or cid)[:32].strip(),
        "block": str(body.get("block") or anchor["block"])[:40].strip(),
        "roomType": str(body.get("roomType") or "Help Desk")[:40].strip(),
        "anchorId": anchor_id,
        "x": x,
        "y": y,
        "dist_m": dist_m,
        "description": str(body.get("description") or f"Custom spot linked to {anchor_id}.")[:400].strip(),
        "publicNote": str(body.get("publicNote") or "")[:300].strip(),
        "internalNote": str(body.get("internalNote") or "")[:300].strip(),
        "closed": bool(body.get("closed", False)),
        "restricted": bool(body.get("restricted", False)),
    }
    save_admin_state(state)
    return jsonify({"ok": True, "id": cid, "room": state["customRooms"][cid]}), 201


@app.route("/api/admin/room/<node_id>", methods=["DELETE"])
def api_admin_delete_room(node_id):
    if not _check_admin_auth():
        return _admin_auth_error()
    state = load_admin_state()
    if node_id not in state["customRooms"]:
        return jsonify({"error": "only custom rooms can be deleted"}), 404
    state["customRooms"].pop(node_id, None)
    state["blockedEdges"] = [k for k in state["blockedEdges"] if node_id not in k.split("|")]
    save_admin_state(state)
    return jsonify({"ok": True, "deleted": node_id})


@app.route("/api/admin/edge/toggle", methods=["POST"])
def api_admin_toggle_edge():
    if not _check_admin_auth():
        return _admin_auth_error()
    body = request.get_json(silent=True) or {}
    a = str(body.get("from", "")).strip()
    b = str(body.get("to", "")).strip()
    if not a or not b or a == b:
        return jsonify({"error": "from and to are required"}), 400
    base_graph = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    state = load_admin_state()
    valid_nodes = set(base_graph["nodes"].keys()) | set(state["customRooms"].keys())
    if a not in valid_nodes or b not in valid_nodes:
        return jsonify({"error": "unknown node id"}), 400
    key = _edge_key(a, b)
    blocked = set(state["blockedEdges"])
    want = body.get("blocked")
    if want is True:
        blocked.add(key)
    elif want is False:
        blocked.discard(key)
    else:
        if key in blocked:
            blocked.discard(key)
        else:
            blocked.add(key)
    state["blockedEdges"] = sorted(blocked)
    save_admin_state(state)
    return jsonify({"ok": True, "key": key, "blocked": key in blocked})


@app.route("/static/panoramas/<path:filename>")
def serve_panorama(filename):
    name = str(filename or "")
    if (
        not _SAFE_PANO_BASENAME_RE.match(name)
        or ".." in name
        or "floor4_plan" in name.lower()
    ):
        abort(404)
    base_dir = PANORAMA_DIR.resolve()
    target = (base_dir / name).resolve()
    try:
        target.relative_to(base_dir)
    except ValueError:
        abort(404)
    if not target.is_file():
        abort(404)
    return send_from_directory(base_dir, target.name)


@app.route("/health")
def health():
    return jsonify({
        "status": "ok",
        "app": "VIIT 360° Smart Navigator",
        "event": "AGENTIX 2K26",
        "offlineReady": True,
    })


if __name__ == "__main__":
    try:
        port = int(os.environ.get("NAV_PORT") or os.environ.get("PORT") or DEFAULT_PORT)
    except ValueError:
        port = DEFAULT_PORT
    lan_ip = _detect_lan_ip()
    env_qr = _normalize_base_url(
        os.environ.get("NAV_QR_BASE_URL") or os.environ.get("NAV_PUBLIC_BASE_URL") or ""
    )
    print(f"Starting VIIT 360° Smart Navigator on http://127.0.0.1:{port} ...")
    if lan_ip:
        print(f"  LAN access : http://{lan_ip}:{port}/  (QR sheet: http://{lan_ip}:{port}/qr)")
    if env_qr:
        print(f"  QR base URL: {env_qr} (from environment)")
    if ADMIN_TOKEN:
        print("  Admin auth : enabled via NAV_ADMIN_TOKEN")
    else:
        print("  Admin auth : DISABLED (set $env:NAV_ADMIN_TOKEN to unlock /admin)")
    app.run(host="0.0.0.0", port=port, debug=False)

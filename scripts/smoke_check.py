#!/usr/bin/env python3
"""Lightweight pre-demo verification & smoke gate for Navi360 (VIIT Floor-4).

Checks (without modifying protected folders or leaving bytecode in __pycache__/):
  1. py_compile on app.py and scripts/smoke_check.py (compiled to a temp file)
  2. JS syntax checks via Node on classic scripts, ES modules, and inline admin JS
  3. Zero external CDN URLs in templates/ and non-vendor static/ HTML, JS, CSS
  4. HTTP smoke checks across pages, QR PNG generation, and deep-link redirects
  5. 401 enforcement on unauthenticated /api/admin/* endpoints
  6. Admin CRUD, edge block propagation, and public redaction on /api/floor4 & /api/tour
     (restores data/admin_state.json verbatim in a finally block)
"""

from __future__ import annotations

import json
import os
import py_compile
import re
import secrets
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

sys.dont_write_bytecode = True

ROOT = Path(__file__).resolve().parent.parent
ADMIN_STATE_PATH = ROOT / "data" / "admin_state.json"

CLASSIC_JS = [
    ROOT / "static" / "voice_guide.js",
    ROOT / "static" / "map.js",
    ROOT / "static" / "tour.js",
    ROOT / "static" / "sw.js",
]
MODULE_JS = [
    ROOT / "static" / "app.js",
    ROOT / "static" / "env_polish.js",
    ROOT / "static" / "textures.js",
]
TEMPLATES_DIR = ROOT / "templates"
STATIC_DIR = ROOT / "static"

URL_RE = re.compile(r"https?://[^\s\"'<>)]+", re.I)
PROTO_REL_RE = re.compile(r"""(?:src|href)\s*=\s*["']//([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})""", re.I)
INLINE_SCRIPT_RE = re.compile(r"<script(?![^>]*\bsrc=)(?![^>]*\btype\s*=\s*[\"']importmap[\"'])[^>]*>(.*?)</script>", re.I | re.S)

ALLOWED_URL_PREFIXES = (
    "http://www.w3.org/",
    "https://www.w3.org/",
    "http://127.0.0.1",
    "http://localhost",
    "http://192.168.x.x",
)

results: list[tuple[str, bool, str]] = []


def record(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, ok, detail))
    status = "PASS" if ok else "FAIL"
    suffix = f" — {detail}" if detail else ""
    print(f"[{status}] {name}{suffix}")


def check_py_compile() -> None:
    with tempfile.TemporaryDirectory() as td:
        for py_file in (ROOT / "app.py", Path(__file__).resolve()):
            rel = py_file.relative_to(ROOT)
            try:
                out = Path(td) / (py_file.stem + ".pyc")
                py_compile.compile(str(py_file), cfile=str(out), doraise=True)
                record(f"py_compile {rel}", True)
            except py_compile.PyCompileError as exc:
                record(f"py_compile {rel}", False, str(exc))


def check_js_syntax() -> None:
    node = shutil.which("node")
    if not node:
        record("js syntax checks", False, "node binary not found on PATH")
        return

    for js_path in CLASSIC_JS:
        rel = js_path.relative_to(ROOT)
        proc = subprocess.run([node, "--check", str(js_path)], capture_output=True, text=True)
        record(f"node --check {rel}", proc.returncode == 0, proc.stderr.strip() or "")

    for js_path in MODULE_JS:
        rel = js_path.relative_to(ROOT)
        src = js_path.read_text(encoding="utf-8")
        proc = subprocess.run(
            [node, "--input-type=module", "--check"],
            input=src,
            capture_output=True,
            text=True,
            encoding="utf-8",
        )
        record(f"node --module --check {rel}", proc.returncode == 0, proc.stderr.strip() or "")

    for tpl_name in ("admin.html", "index.html", "map.html", "tour.html"):
        tpl_html = (TEMPLATES_DIR / tpl_name).read_text(encoding="utf-8")
        for idx, m in enumerate(re.finditer(r"<script([^>]*)>(.*?)</script>", tpl_html, re.I | re.S), start=1):
            attrs, body = m.group(1), m.group(2)
            if re.search(r"\bsrc\s*=", attrs, re.I) or "importmap" in attrs.lower() or not body.strip():
                continue
            proc = subprocess.run(
                [node, "--check"],
                input=body,
                capture_output=True,
                text=True,
                encoding="utf-8",
            )
            record(f"inline JS templates/{tpl_name}#{idx}", proc.returncode == 0, proc.stderr.strip() or "")


def check_no_external_cdns() -> None:
    offenders: list[str] = []
    for base in (TEMPLATES_DIR, STATIC_DIR):
        for p in sorted(base.rglob("*")):
            if not p.is_file() or p.suffix.lower() not in {".html", ".js", ".css"}:
                continue
            if "vendor" in p.relative_to(ROOT).parts:
                continue
            txt = p.read_text(encoding="utf-8", errors="ignore")
            for m in URL_RE.findall(txt):
                if not any(m.lower().startswith(pref) for pref in ALLOWED_URL_PREFIXES):
                    offenders.append(f"{p.relative_to(ROOT)}: {m}")
            for m in PROTO_REL_RE.findall(txt):
                offenders.append(f"{p.relative_to(ROOT)}: //{m}")
    record(
        "zero external CDN URLs in templates/JS/CSS",
        len(offenders) == 0,
        "; ".join(offenders) if offenders else "0 external URLs found",
    )


def check_index_sync_wiring() -> None:
    idx_html = (TEMPLATES_DIR / "index.html").read_text(encoding="utf-8")
    app_js = (STATIC_DIR / "app.js").read_text(encoding="utf-8")
    map_js = (STATIC_DIR / "map.js").read_text(encoding="utf-8")
    tour_js = (STATIC_DIR / "tour.js").read_text(encoding="utf-8")
    sw_js = (STATIC_DIR / "sw.js").read_text(encoding="utf-8")
    required_html = ["netBanner", "roomSearchInput", "searchResults", "closurePill", "panoRedactedPanel", "syncBtn"]
    required_js = ["viit4f_graph_cache_v1", "blockedEdgesGroup", "customRoomsGroup", "sanitizeFloor4Payload", "graphDijkstra"]
    missing = [f"index.html:{k}" for k in required_html if k not in idx_html]
    missing += [f"app.js:{k}" for k in required_js if k not in app_js]
    record("3D Digital Twin admin sync hooks", not missing, f"missing: {missing}" if missing else "all present")

    cache_ok = (
        'req.method !== "GET"' in sw_js
        and "/api/admin" in sw_js
        and "/api/align" in sw_js
        and "res.status === 200" in sw_js
        and "!res.redirected" in sw_js
        and "res.status !== 200" in app_js
        and "res.status !== 200" in map_js
        and "res.status !== 200" in tour_js
    )
    record("SW & localStorage non-200 / no-admin-mutation cache guard", cache_ok)

    # Splash screen wiring across /, /map, /tour & SW precache
    splash_missing: list[str] = []
    for tpl_name in ("index.html", "map.html", "tour.html"):
        html = (TEMPLATES_DIR / tpl_name).read_text(encoding="utf-8")
        for token in (
            'id="cnSplash"',
            "campusnavi-mark.png",
            "campusnavi_splash_seen",
            'nosplash',
            "prefers-reduced-motion: reduce",
            "Escape",
            "Campus<span>Navi</span>",
            "360&deg; Floor 4 &middot; VIIT",
        ):
            if token not in html:
                splash_missing.append(f"{tpl_name}:{token}")
    for css_name in ("styles.css", "map.css", "tour.css"):
        css = (STATIC_DIR / css_name).read_text(encoding="utf-8")
        for token in (".cn-splash", "cnRingSweep", "prefers-reduced-motion: reduce"):
            if token not in css:
                splash_missing.append(f"{css_name}:{token}")
    if '"/static/campusnavi-mark.png"' not in sw_js:
        splash_missing.append("sw.js:/static/campusnavi-mark.png")
    record("CampusNavi startup splash wiring & SW precache", not splash_missing, f"missing: {splash_missing}" if splash_missing else "all present")

    map_html = (TEMPLATES_DIR / "map.html").read_text(encoding="utf-8")
    voice_js = (STATIC_DIR / "voice_guide.js").read_text(encoding="utf-8")
    voice_missing = []
    if "/static/voice_guide.js" not in sw_js:
        voice_missing.append("sw.js:/static/voice_guide.js")
    for label_name, html_txt in (("index.html", idx_html), ("map.html", map_html)):
        for token in ("voice_guide.js", "voiceBar", "voiceMicBtn", "voiceToggleBtn", "voiceChimesBtn", "voiceRepeatBtn", "voiceCaption"):
            if token not in html_txt:
                voice_missing.append(f"{label_name}:{token}")
    for token in ("AudioContext", "speechSynthesis", "SpeechRecognition", "Restricted area", "internalNote", "voiceschanged"):
        if token not in voice_js:
            voice_missing.append(f"voice_guide.js:{token}")
    record("voice assistant wiring & redaction guard", not voice_missing, f"missing: {voice_missing}" if voice_missing else "all present")

    tour_html = (TEMPLATES_DIR / "tour.html").read_text(encoding="utf-8")
    styles_css = (STATIC_DIR / "styles.css").read_text(encoding="utf-8")
    tour_css = (STATIC_DIR / "tour.css").read_text(encoding="utf-8")
    tx_missing = []
    for label, txt, needles in [
        ("index.html", idx_html, ["panoTxLayer", "panoRedactedPanel", "v=cn-style-2", "v=bim-1", "searchVoiceBtn", 'class="split-mode"', "walkSpeedSlider3d", "walkPauseBtn", "walkReplayBtn", "moreMenuBtn", "moreDrawer"]),
        ("tour.html", tour_html, ["panoTxLayer", "panoRedactedPanel", "v=pwa-1", "voice_guide.js", "searchVoiceBtn", "tourSpeedSelect", "tourMoreBtn", "tourMoreDrawer", "qrShareBtn", "qrShareDrawer", "adjNodesBar", "compassNeedle", "execTrustBar", "proposalToggleBtn", "conciergeDock", "closureAlertBar", "emergencyToggleBtn", "manifest.webmanifest"]),
        ("map.html", map_html, ["v=pwa-1", "v=cn-light-1", "searchVoiceBtn", "searchClearBtn", "walkSpeedVal", "walkSpeedSlider", "mapMoreBtn", "mapMoreDrawer", "mapTrustBar", "mapProposalBtn", "mapQuickChips", "mapClosureAlert", "mapEmergencyBtn", "manifest.webmanifest"]),
        ("app.js", app_js, ["panoTransitionGen", "prefers-reduced-motion", "captureCurrentPanoSnapshot", "revealIncomingPano", "bindSearchMic", "viit4f_walk_speed_v1", "setWalkSpeed", "toggleWalkPause", "replayCurrentRoute", "setMoreDrawerOpen", "cyanRim", "holdingRestrictedSelection", "addAkcnbArchBanner", "/static/akcnb_banner.png"]),
        ("tour.js", tour_js, ["transitionGen", "prefers-reduced-motion", "captureViewerSnapshot", "showRedactedPanel", "sceneFadeDuration: 0", "bindSearchMic", "viit4f_walk_speed_v1", "applyTourSpeed", "tourMoreBtn", "syncMobileCardVsMap"]),
        ("map.js", map_js, ["bindSearchMic", "searchVoiceBtn", "viit4f_walk_speed_v1", "renderTurnSteps", "mapMoreBtn"]),
        ("voice_guide.js", voice_js, ["startDictation", "toggleDictation", "cleanDictationText", "bindSearchMic"]),
        ("styles.css", styles_css, [".pano-tx-snapshot", "prefers-reduced-motion", "#panorama.is-redacted", ".search-voice-btn", ".speed-box", "#00B8F4", "#163A8A", "--hairline", "--elev-1", "tabular-nums", "Roboto"]),
        ("tour.css", tour_css, [".pano-tx-snapshot", "prefers-reduced-motion", ".tour-pano.is-redacted", ".sv-voice-btn", ".sv-speed-row", "#00B8F4", "#163A8A", "--hairline", "--elev-1", "tabular-nums", "Roboto"]),
        ("map.css", (STATIC_DIR / "map.css").read_text(encoding="utf-8"), ["#00B8F4", "#163A8A", ".map-more-drawer", "--hairline", "--elev-1", "tabular-nums", "Roboto"]),
        ("sw.js", sw_js, ["viit-4f-nav-v24", "/manifest.webmanifest", "/static/icon-192.png", "/static/akcnb_banner.png", "/static/voice_guide.js?v=cn-light-1", "tour.js?v=pwa-1", "app.js?v=bim-1", "map.js?v=pwa-1", "tour.css?v=pwa-1", "styles.css?v=cn-style-2", "map.css?v=pwa-1"]),
    ]:
        tx_missing += [f"{label}:{k}" for k in needles if k not in txt]
    record("360° transition, voice keyboard, More drawers, speed & SW precache hooks", not tx_missing, f"missing: {tx_missing}" if tx_missing else "all present")

    # Verify unified CampusNavi Off-White/Slate + Navy/Electric-Cyan palette (zero green/teal remnants)
    neon_hits: list[str] = []
    banned_tokens = ("00e676", "0x00ff88", "2dd4bf", "99f6e4", "14b8a6", "green-pulse", "btn-green", "dot-green", "badge-live", "sv-action-green", "sv-ctrl-green")
    for base in (TEMPLATES_DIR, STATIC_DIR):
        for p in sorted(base.rglob("*")):
            if not p.is_file() or p.suffix.lower() not in {".html", ".js", ".css"}:
                continue
            if "vendor" in p.relative_to(ROOT).parts:
                continue
            txt = p.read_text(encoding="utf-8", errors="ignore").lower()
            bad = [tok for tok in banned_tokens if tok in txt]
            if bad:
                neon_hits.append(f"{p.relative_to(ROOT)}:{bad}")
    record("CampusNavi Navy/Cyan/Slate palette (zero green/teal remnants)", not neon_hits, f"hits: {neon_hits}" if neon_hits else "clean across templates/static")


def check_flask_routes_auth_and_redaction() -> None:
    if not os.environ.get("NAV_ADMIN_TOKEN", "").strip():
        os.environ["NAV_ADMIN_TOKEN"] = secrets.token_urlsafe(18)
    sys.path.insert(0, str(ROOT))
    import app as navi_app  # noqa: PLC0415

    client = navi_app.app.test_client()
    token = navi_app.ADMIN_TOKEN
    headers = {"X-Admin-Token": token}

    # 1. Public pages & assets
    for path in ("/", "/map", "/tour", "/qr", "/admin", "/sw.js", "/manifest.webmanifest", "/health", "/api/floor4", "/api/tour", "/static/campusnavi-mark.png", "/static/icon-192.png", "/static/icon-512.png"):
        resp = client.get(path)
        record(f"GET {path}", resp.status_code == 200, f"HTTP {resp.status_code}")

    qr_resp = client.get("/api/qr/AB-04.png")
    record(
        "GET /api/qr/AB-04.png (valid PNG)",
        qr_resp.status_code == 200 and qr_resp.data.startswith(b"\x89PNG"),
        f"HTTP {qr_resp.status_code}, {len(qr_resp.data)} bytes",
    )

    loc_default = client.get("/loc/C-43", follow_redirects=False)
    loc_tour = client.get("/loc/C-43?view=tour", follow_redirects=False)
    loc_map = client.get("/loc/C-43?view=map", follow_redirects=False)
    record(
        "QR deep-links /loc/C-43 (default 3D split)",
        loc_default.status_code == 302
        and "/?from=C-43&qr=1" in loc_default.headers.get("Location", "")
        and loc_tour.status_code == 302
        and "/tour?start=C-43&qr=1" in loc_tour.headers.get("Location", "")
        and loc_map.status_code == 302
        and "/map?from=C-43&qr=1" in loc_map.headers.get("Location", ""),
        f"default={loc_default.headers.get('Location')} tour={loc_tour.headers.get('Location')} map={loc_map.headers.get('Location')}",
    )

    # 2. Unauthenticated admin access must return 401
    unauth_get = client.get("/api/admin/state")
    bad_tok = client.get("/api/admin/state", headers={"X-Admin-Token": "wrong-token"})
    unauth_put = client.put("/api/admin/room/D-41", json={"closed": True})
    record(
        "401 on unauthenticated /api/admin/state & mutations",
        unauth_get.status_code == 401 and bad_tok.status_code == 401 and unauth_put.status_code == 401,
        f"no_tok={unauth_get.status_code}, bad_tok={bad_tok.status_code}, put={unauth_put.status_code}",
    )

    # 3. Admin CRUD, edge block & public redaction (always restore admin_state.json verbatim!)
    existed = ADMIN_STATE_PATH.exists()
    orig_bytes = ADMIN_STATE_PATH.read_bytes() if existed else None
    secret = "SMOKE_SECRET_EXAM_KEY_999"
    try:
        # Ensure clean baseline inside test run
        c_resp = client.post(
            "/api/admin/room",
            headers=headers,
            json={
                "id": "SMOKE_DESK",
                "name": "Smoke Help Desk",
                "shortName": "Smoke Desk",
                "anchorId": "AB-04",
                "dist_m": 4,
                "x": 340,
                "y": 500,
                "roomType": "Help Desk",
                "description": "Temporary smoke test booth.",
            },
        )
        v_resp = client.post(
            "/api/admin/room",
            headers=headers,
            json={
                "id": "SMOKE_VAULT",
                "name": "Smoke Restricted Vault",
                "shortName": "Smoke Vault",
                "anchorId": "G-04",
                "dist_m": 5,
                "x": 615,
                "y": 740,
                "roomType": "Secure Storage",
                "description": "Secret vault details.",
                "internalNote": secret,
                "restricted": True,
            },
        )
        u_resp = client.put(
            "/api/admin/room/D-41",
            headers=headers,
            json={
                "closed": True,
                "restricted": True,
                "internalNote": secret,
                "publicNote": "Should be replaced when restricted.",
            },
        )
        e_resp = client.post(
            "/api/admin/edge/toggle",
            headers=headers,
            json={"from": "C-41", "to": "J_NW", "blocked": True},
        )
        no_store_ok = all(
            "no-store" in r.headers.get("Cache-Control", "")
            for r in (c_resp, v_resp, u_resp, e_resp)
        )
        record(
            "admin CRUD + restriction + edge block writes (no-store)",
            c_resp.status_code == 201 and v_resp.status_code == 201 and u_resp.status_code == 200 and e_resp.status_code == 200 and no_store_ok,
            f"create={c_resp.status_code}, vault={v_resp.status_code}, update={u_resp.status_code}, edge={e_resp.status_code}, no_store={no_store_ok}",
        )

        # Verify public /api/floor4 redaction & sync
        f4_resp = client.get("/api/floor4")
        f4_raw = f4_resp.get_data(as_text=True)
        f4 = json.loads(f4_raw)
        d41_f4 = f4["nodes"]["D-41"]
        g04_f4 = f4["nodes"]["G-04"]
        sv_f4 = f4["nodes"]["SMOKE_VAULT"]
        c41_edge = next((e for e in f4["nodes"]["C-41"]["edges"] if e["to"] == "J_NW"), {})
        f4_ok = (
            "no-store" in f4_resp.headers.get("Cache-Control", "")
            and "SMOKE_DESK" in f4["nodes"]
            and f4["nodes"]["SMOKE_DESK"].get("isCustom") is True
            and "C-41|J_NW" in f4.get("blockedEdges", [])
            and c41_edge.get("blocked") is True
            and d41_f4.get("redacted") is True
            and d41_f4.get("restricted") is True
            and d41_f4.get("closed") is True
            and d41_f4.get("lat") is None
            and d41_f4.get("lng") is None
            and "internalNote" not in d41_f4
            and sv_f4.get("redacted") is True
            and sv_f4.get("lat") is None
            and sv_f4.get("lng") is None
            and sv_f4.get("x") == g04_f4["x"]
            and sv_f4.get("y") == g04_f4["y"]
            and "internalNote" not in sv_f4
            and secret not in f4_raw
            and "fallbackPanorama" not in f4_raw
        )
        record("public /api/floor4 redaction, custom room & blocked edge", f4_ok)

        # Verify public /api/tour redaction & sync
        tr_resp = client.get("/api/tour")
        tr_raw = tr_resp.get_data(as_text=True)
        tr = json.loads(tr_raw)
        d41_tr = tr["scenes"]["D-41"]
        g04_tr = tr["scenes"]["G-04"]
        sv_tr = tr["scenes"]["SMOKE_VAULT"]
        c41_hs = next((h for h in tr["scenes"]["C-41"]["hotSpots"] if h["sceneId"] == "J_NW"), {})
        tr_ok = (
            "no-store" in tr_resp.headers.get("Cache-Control", "")
            and "SMOKE_DESK" in tr["scenes"]
            and "C-41|J_NW" in tr.get("blockedEdges", [])
            and c41_hs.get("blocked") is True
            and d41_tr.get("redacted") is True
            and d41_tr.get("lat") is None
            and d41_tr.get("lng") is None
            and "internalNote" not in d41_tr
            and sv_tr.get("redacted") is True
            and sv_tr.get("lat") is None
            and sv_tr.get("lng") is None
            and sv_tr.get("x") == g04_tr["x"]
            and sv_tr.get("y") == g04_tr["y"]
            and "internalNote" not in sv_tr
            and secret not in tr_raw
        )
        record("public /api/tour redaction, custom scene & blocked hotspot", tr_ok)

        # Verify authenticated admin state DOES retain internalNote and exact custom coordinates
        adm_resp = client.get("/api/admin/state", headers=headers)
        adm = adm_resp.get_json()
        adm_ok = (
            adm_resp.status_code == 200
            and "no-store" in adm_resp.headers.get("Cache-Control", "")
            and adm["nodes"]["D-41"].get("internalNote") == secret
            and adm["nodes"]["SMOKE_VAULT"].get("internalNote") == secret
            and adm["nodes"]["SMOKE_VAULT"].get("x") == 615.0
            and adm["nodes"]["SMOKE_VAULT"].get("y") == 740.0
            and "SMOKE_DESK" in adm.get("customRoomIds", [])
        )
        record("authenticated /api/admin/state retains internalNote & custom coords", adm_ok)
    finally:
        if existed and orig_bytes is not None:
            tmp = ADMIN_STATE_PATH.with_suffix(".json.smoke_restore")
            tmp.write_bytes(orig_bytes)
            os.replace(tmp, ADMIN_STATE_PATH)
        elif not existed and ADMIN_STATE_PATH.exists():
            ADMIN_STATE_PATH.unlink()

    restored = (ADMIN_STATE_PATH.read_bytes() == orig_bytes) if existed else (not ADMIN_STATE_PATH.exists())
    record("data/admin_state.json restored verbatim", restored)


def main() -> int:
    print("Running Navi360 pre-demo smoke gate...")
    check_py_compile()
    check_js_syntax()
    check_no_external_cdns()
    check_index_sync_wiring()
    check_flask_routes_auth_and_redaction()

    failed = [r for r in results if not r[1]]
    print(f"\nSummary: {len(results) - len(failed)}/{len(results)} passed, {len(failed)} failed.")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())

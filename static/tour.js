/* VIIT Floor-4 — Google Street View-style 360° Walkthrough
 * Uses ONLY local offline assets (/static/vendor/pannellum.js + /api/tour).
 */
(function () {
  "use strict";

  const SPEED_KEY = "viit4f_walk_speed_v1";
  let walkSpeedMps = 1.3;
  try {
    const savedSpd = parseFloat(localStorage.getItem(SPEED_KEY));
    if (Number.isFinite(savedSpd) && savedSpd >= 0.5 && savedSpd <= 4.5) {
      walkSpeedMps = Math.round(savedSpd * 10) / 10;
    }
  } catch {}
  const SVG_NS = "http://www.w3.org/2000/svg";
  const TOUR_CACHE_KEY = "viit4f_tour_cache_v1";
  const PANO_TX_MS = 340;
  const PANO_TX_FALLBACK_MS = 1200;
  const reducedMotionMQ = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const prefersReducedMotion = () => Boolean(reducedMotionMQ && reducedMotionMQ.matches);

  let tourData = null;
  let viewer = null;
  let currentSceneId = null;
  let prevSceneId = null;
  let routeMode = "fastest";
  let destinationId = null;
  let activeRoute = null; // { path: string[], dist: number, stairsCount: number }
  let toastTimer = null;
  let coneRaf = null;
  let lastConeKey = "";
  let transitionGen = 0;
  let txCleanupTimer = null;
  let txFallbackTimer = null;
  let txRaf1 = null;
  let txRaf2 = null;
  let txWaitingReveal = false;
  let pendingJumpTargetId = null;
  let alignRenderFn = null;
  let tourPanoRedacted = false;

  const dom = {
    pano: document.getElementById("tourPano"),
    panoTxLayer: document.getElementById("panoTxLayer"),
    panoRedactedPanel: document.getElementById("panoRedactedPanel"),
    panoRedactedTitle: document.getElementById("panoRedactedTitle"),
    panoRedactedDesc: document.getElementById("panoRedactedDesc"),
    panoRedactedNote: document.getElementById("panoRedactedNote"),
    panoUnavailablePanel: document.getElementById("panoUnavailablePanel"),
    panoUnavailableTitle: document.getElementById("panoUnavailableTitle"),
    panoUnavailableDesc: document.getElementById("panoUnavailableDesc"),
    roomSearch: document.getElementById("roomSearch"),
    searchVoiceBtn: document.getElementById("searchVoiceBtn"),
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
    sceneCodeBadge: document.getElementById("sceneCodeBadge"),
    sceneHeading: document.getElementById("sceneHeading"),
    sceneTitle: document.getElementById("sceneTitle"),
    sceneDesc: document.getElementById("sceneDesc"),
    sceneNote: document.getElementById("sceneNote"),
    compassNeedle: document.getElementById("compassNeedle"),
    adjNodesBar: document.getElementById("adjNodesBar"),
    qrShareBtn: document.getElementById("qrShareBtn"),
    qrShareCloseBtn: document.getElementById("qrShareCloseBtn"),
    qrShareDrawer: document.getElementById("qrShareDrawer"),
    qrShareTitle: document.getElementById("qrShareTitle"),
    qrShareImg: document.getElementById("qrShareImg"),
    qrShareUrl: document.getElementById("qrShareUrl"),
    qrCopyBtn: document.getElementById("qrCopyBtn"),
    zoomInBtn: document.getElementById("zoomInBtn"),
    zoomOutBtn: document.getElementById("zoomOutBtn"),
    resetViewBtn: document.getElementById("resetViewBtn"),
    fullscreenBtn: document.getElementById("fullscreenBtn"),
    navFromHereBtn: document.getElementById("navFromHereBtn"),
    speedSelect: document.getElementById("tourSpeedSelect"),
    svNetBanner: document.getElementById("svNetBanner"),
    minimapCard: document.getElementById("minimapCard"),
    expandMapBtn: document.getElementById("expandMapBtn"),
    toggleMapBtn: document.getElementById("toggleMapBtn"),
    openMapFab: document.getElementById("openMapFab"),
    sceneCard: document.getElementById("sceneCard"),
    tourMoreBtn: document.getElementById("tourMoreBtn"),
    tourMoreCloseBtn: document.getElementById("tourMoreCloseBtn"),
    tourMoreDrawer: document.getElementById("tourMoreDrawer"),
    mapEdges: document.getElementById("mapEdges"),
    mapRouteLine: document.getElementById("mapRouteLine"),
    mapConeGroup: document.getElementById("mapConeGroup"),
    mapNodes: document.getElementById("mapNodes"),
    toast: document.getElementById("svToast"),
    youAreHerePill: document.getElementById("youAreHerePill"),
    tourStatusChip: document.getElementById("tourStatusChip"),
    tourStatusText: document.getElementById("tourStatusText"),
    proposalToggleBtn: document.getElementById("proposalToggleBtn"),
    proposalCard: document.getElementById("proposalCard"),
    proposalCloseBtn: document.getElementById("proposalCloseBtn"),
    proposalResetBtn: document.getElementById("proposalResetBtn"),
    propViewsCount: document.getElementById("propViewsCount"),
    propNodesCount: document.getElementById("propNodesCount"),
    closureAlertBar: document.getElementById("closureAlertBar"),
    closureAlertTitle: document.getElementById("closureAlertTitle"),
    closureAlertDesc: document.getElementById("closureAlertDesc"),
    altRouteBtn: document.getElementById("altRouteBtn"),
    voiceSearchState: document.getElementById("voiceSearchState"),
    quickChips: Array.from(document.querySelectorAll("#conciergeDock .sv-qchip")),
    emergencyToggleBtn: document.getElementById("emergencyToggleBtn"),
    emergencyCard: document.getElementById("emergencyCard"),
    emergencyCloseBtn: document.getElementById("emergencyCloseBtn"),
    emgBtns: Array.from(document.querySelectorAll("#emergencyCard .sv-emg-btn")),
    pwaInstallBtn: document.getElementById("pwaInstallBtn"),
  };
  let deferredInstallPrompt = null;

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

  const SAFE_PANO_RE = /^\/static\/panoramas\/[a-zA-Z0-9._-]+\.(?:jpe?g|png|webp)$/i;
  function isSafePanoramaUrl(url, scene = null) {
    if (typeof url !== "string" || !SAFE_PANO_RE.test(url) || url.includes("..") || /floor4_plan/i.test(url)) {
      return false;
    }
    if (scene && scene.panoramaWidth != null && scene.panoramaHeight != null) {
      const explicitFov = Boolean(
        scene.explicitFov
        || (Number.isFinite(Number(scene.haov)) && Number(scene.haov) < 360)
        || (Number.isFinite(Number(scene.vaov)) && Number(scene.vaov) < 180)
      );
      if (!explicitFov && (Number(scene.panoramaWidth) !== 2048 || Number(scene.panoramaHeight) !== 1024)) {
        return false;
      }
    }
    return true;
  }

  function hideUnavailablePanel() {
    if (dom.panoUnavailablePanel) dom.panoUnavailablePanel.classList.add("hidden");
  }

  function showUnavailablePanel(scene, msg) {
    if (dom.panoUnavailableTitle) dom.panoUnavailableTitle.textContent = scene?.title || scene?.shortName || scene?.nodeId || "Panorama Unavailable";
    if (dom.panoUnavailableDesc) dom.panoUnavailableDesc.textContent = msg || "No 360° photo from static/panoramas/ could be loaded for this spot.";
    if (dom.panoUnavailablePanel) dom.panoUnavailablePanel.classList.remove("hidden");
  }

  function isSceneRedacted(sceneOrId) {
    const s = typeof sceneOrId === "string" ? tourData?.scenes?.[sceneOrId] : sceneOrId;
    return Boolean(s && (s.restricted || s.redacted));
  }

  function clearTransitionTimers() {
    if (txCleanupTimer) { clearTimeout(txCleanupTimer); txCleanupTimer = null; }
    if (txFallbackTimer) { clearTimeout(txFallbackTimer); txFallbackTimer = null; }
    if (txRaf1) { cancelAnimationFrame(txRaf1); txRaf1 = null; }
    if (txRaf2) { cancelAnimationFrame(txRaf2); txRaf2 = null; }
  }

  function clearTransitionLayer() {
    clearTransitionTimers();
    txWaitingReveal = false;
    if (dom.panoTxLayer) dom.panoTxLayer.innerHTML = "";
    if (dom.pano) dom.pano.classList.remove("is-tx-entering", "is-tx-active", "is-tx-from-redacted");
    if (dom.panoRedactedPanel && dom.panoRedactedPanel.classList.contains("is-leaving")) {
      dom.panoRedactedPanel.classList.add("hidden");
      dom.panoRedactedPanel.classList.remove("is-entering", "is-leaving");
    }
  }

  function captureViewerSnapshot(v) {
    if (!v || prefersReducedMotion()) return null;
    try {
      const r = typeof v.getRenderer === "function" ? v.getRenderer() : null;
      if (!r || typeof r.render !== "function") return null;
      const pRad = ((Number(v.getPitch()) || 0) * Math.PI) / 180;
      const yRad = ((Number(v.getYaw()) || 0) * Math.PI) / 180;
      const hRad = ((Number(v.getHfov()) || 88) * Math.PI) / 180;
      const srcCanvas = typeof r.getCanvas === "function" ? r.getCanvas() : null;
      if (srcCanvas && srcCanvas.width > 0 && srcCanvas.height > 0) {
        r.render(pRad, yRad, hRad, {});
        const snap = document.createElement("canvas");
        snap.className = "pano-tx-snapshot";
        snap.width = srcCanvas.width;
        snap.height = srcCanvas.height;
        const ctx = snap.getContext("2d");
        if (ctx) {
          ctx.drawImage(srcCanvas, 0, 0);
          return snap;
        }
      }
      const dataUrl = r.render(pRad, yRad, hRad, { returnImage: true });
      if (dataUrl) {
        const img = document.createElement("img");
        img.className = "pano-tx-snapshot";
        img.alt = "";
        img.src = dataUrl;
        return img;
      }
    } catch {
      /* gracefully fall back to un-snapshotted transition */
    }
    return null;
  }

  function mountSnapshot(snap) {
    if (!dom.panoTxLayer || !snap) return;
    dom.panoTxLayer.innerHTML = "";
    dom.panoTxLayer.appendChild(snap);
  }

  function startRevealTransition(gen, fromRedacted = false) {
    if (gen !== transitionGen) return;
    if (txFallbackTimer) { clearTimeout(txFallbackTimer); txFallbackTimer = null; }
    txWaitingReveal = false;

    if (prefersReducedMotion()) {
      clearTransitionLayer();
      if (dom.panoRedactedPanel && fromRedacted) {
        dom.panoRedactedPanel.classList.add("hidden");
        dom.panoRedactedPanel.classList.remove("is-entering", "is-leaving");
      }
      return;
    }

    if (txRaf1) cancelAnimationFrame(txRaf1);
    txRaf1 = requestAnimationFrame(() => {
      txRaf1 = null;
      if (gen !== transitionGen) return;
      const snap = dom.panoTxLayer ? dom.panoTxLayer.querySelector(".pano-tx-snapshot") : null;
      if (dom.pano) {
        dom.pano.classList.add("is-tx-active");
        dom.pano.classList.remove("is-tx-entering");
      }
      if (snap) snap.classList.add("is-leaving");
      if (fromRedacted && dom.panoRedactedPanel) {
        dom.panoRedactedPanel.classList.add("is-leaving");
      }
      if (txCleanupTimer) clearTimeout(txCleanupTimer);
      txCleanupTimer = setTimeout(() => {
        txCleanupTimer = null;
        if (gen !== transitionGen) return;
        clearTransitionLayer();
        if (fromRedacted && dom.panoRedactedPanel) {
          dom.panoRedactedPanel.classList.add("hidden");
          dom.panoRedactedPanel.classList.remove("is-entering", "is-leaving");
        }
      }, PANO_TX_MS + 40);
    });
  }

  function showRedactedPanel(scene, animate) {
    const panel = dom.panoRedactedPanel;
    if (!panel) return;
    if (dom.panoRedactedTitle) dom.panoRedactedTitle.textContent = scene.title || scene.shortName || scene.nodeId;
    if (dom.panoRedactedDesc) dom.panoRedactedDesc.textContent = "Restricted area — authorized personnel only.";
    if (dom.panoRedactedNote) {
      dom.panoRedactedNote.textContent = "Access restricted. Panorama, exact coordinates, pin, and internal notes are hidden.";
    }
    const alreadyShown = !panel.classList.contains("hidden") && !panel.classList.contains("is-leaving");
    panel.classList.remove("is-leaving");
    if (!animate || prefersReducedMotion() || alreadyShown) {
      panel.classList.remove("hidden", "is-entering");
      return;
    }
    panel.classList.add("is-entering");
    panel.classList.remove("hidden");
    void panel.offsetWidth;
    if (txRaf2) cancelAnimationFrame(txRaf2);
    txRaf2 = requestAnimationFrame(() => {
      txRaf2 = null;
      panel.classList.remove("is-entering");
    });
  }

  function destroyViewerSafely() {
    if (!viewer) return;
    try {
      const r = typeof viewer.getRenderer === "function" ? viewer.getRenderer() : null;
      const c = r && typeof r.getCanvas === "function" ? r.getCanvas() : null;
      const gl = c && (c.getContext("webgl2") || c.getContext("webgl"));
      if (gl) {
        gl.clearColor(0.035, 0.051, 0.086, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      }
    } catch { /* ignore */ }
    try { viewer.destroy(); } catch { /* ignore */ }
    viewer = null;
    if (dom.pano) dom.pano.innerHTML = "";
  }

  function normalizeDeg(deg) {
    return ((deg % 360) + 360) % 360;
  }

  function normalizeSignedDeg(deg) {
    return (((deg + 180) % 360) + 360) % 360 - 180;
  }

  function floorPlanBearingDeg(fromScene, toScene) {
    if (!fromScene || !toScene) return 0;
    const dx = (toScene.x - fromScene.x) * 1.024;
    const dy = (toScene.y - fromScene.y) * 0.768;
    return normalizeDeg((Math.atan2(dx, -dy) * 180) / Math.PI);
  }

  /**
   * Deterministic arrival heading helper:
   *  1) If on a route with a `nextId`, face straight toward `nextId` (corrected by `northOffset`).
   *  2) Otherwise, keep facing the travel direction (`fromId -> toId`, corrected by `northOffset`).
   *  3) Fallback: scene's calibrated default yaw.
   * Ensures minimap cone (`viewer.getYaw() + northOffset`) and ground arrows stay synced.
   */
  function computeArrivalYaw(raw, fromId, toId, nextId = null) {
    const scenes = raw?.scenes || {};
    const toScene = scenes[toId];
    if (!toScene) return 0;
    const north = Number(toScene.northOffset || 0);

    if (nextId && scenes[nextId]) {
      const hs = (toScene.hotSpots || []).find((h) => h.sceneId === nextId);
      if (hs && hs.aligned) return normalizeSignedDeg(Number(hs.yaw));
      const brg = hs && Number.isFinite(Number(hs.bearing))
        ? Number(hs.bearing)
        : floorPlanBearingDeg(toScene, scenes[nextId]);
      return normalizeSignedDeg(brg - north);
    }

    if (fromId && scenes[fromId] && fromId !== toId) {
      const travelBrg = floorPlanBearingDeg(scenes[fromId], toScene);
      return normalizeSignedDeg(travelBrg - north);
    }

    return normalizeSignedDeg(Number(toScene.yaw || 0));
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
        if (hs.blocked) continue;
        if (scenes[v]?.closed && v !== goalId && v !== startId) continue;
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
    if (args.blocked) wrap.classList.add("is-blocked");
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
    const walkSec = Math.max(3, Math.round((Number(args.dist_m) || 8) / walkSpeedMps));
    const actionHint = friendlyDirectionHint(args.sceneId, args.yaw);
    label.textContent = args.blocked
      ? `Closed ahead · ${args.targetName}`
      : args.stairs
      ? `Stairs to ${args.targetName} · ~${walkSec}s`
      : `${actionHint} to ${args.targetName} · ~${walkSec}s`;
    wrap.appendChild(label);

    hotSpotDiv.setAttribute("role", "button");
    hotSpotDiv.setAttribute("tabindex", "0");
    hotSpotDiv.setAttribute("aria-label", label.textContent);
    hotSpotDiv.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        jumpToScene(args.sceneId);
      }
    });

    hotSpotDiv.appendChild(wrap);
    applyNextArrowHighlight();
  }

  function friendlyDirectionHint(targetSceneId, hsYaw) {
    const s = tourData?.scenes?.[currentSceneId];
    if (!s || !Number.isFinite(Number(hsYaw))) return "Go";
    const baseYaw = Number.isFinite(Number(s.yaw)) ? Number(s.yaw) : 0;
    const rel = normalizeSignedDeg(Number(hsYaw) - baseYaw);
    if (Math.abs(rel) <= 35) return "Ahead";
    if (Math.abs(rel) >= 145) return "Back";
    return rel > 0 ? "Turn right" : "Turn left";
  }

  function findBestQuickTarget(kind) {
    if (!tourData?.scenes || !currentSceneId) return null;
    const entries = Object.entries(tourData.scenes).filter(([id]) => id !== currentSceneId);
    let candidates = [];
    if (kind === "restroom") {
      candidates = entries.filter(([, s]) => /toilet|restroom|washroom/i.test(`${s.roomType || ""} ${s.title || ""}`)).map(([id]) => id);
    } else if (kind === "lift") {
      candidates = entries.filter(([id, s]) => id === "LIFT" || /lift|elevator/i.test(`${s.roomType || ""} ${s.title || ""}`)).map(([id]) => id);
    } else if (kind === "exit") {
      candidates = ["COURTYARD", "LIFT", "AB-04"].filter((id) => id !== currentSceneId && tourData.scenes[id]);
    } else if (kind === "hall") {
      candidates = ["G-04", "MEETING_HALL", "COURTYARD"].filter((id) => id !== currentSceneId && tourData.scenes[id]);
    }
    let bestId = null;
    let bestDist = Infinity;
    for (const cid of candidates) {
      const r = dijkstra(currentSceneId, cid, routeMode);
      if (r && r.dist < bestDist) {
        bestDist = r.dist;
        bestId = cid;
      }
    }
    return bestId || candidates[0] || null;
  }

  function updateClosureBanner() {
    if (!dom.closureAlertBar || !tourData) return;
    const blockedCount = (tourData.blockedEdges || []).length;
    const isBlockedRoute = Boolean(destinationId && (!activeRoute || activeRoute.path.length < 2));
    if (blockedCount > 0 || isBlockedRoute) {
      if (isBlockedRoute) {
        dom.closureAlertTitle.textContent = "Path blocked ahead";
        dom.closureAlertDesc.textContent = "Tap Alternate Route for an open bypass.";
      } else {
        dom.closureAlertTitle.textContent = `${blockedCount} corridor${blockedCount === 1 ? "" : "s"} closed`;
        dom.closureAlertDesc.textContent = "Routes avoid closed areas automatically.";
      }
      dom.closureAlertBar.classList.remove("hidden");
    } else {
      dom.closureAlertBar.classList.add("hidden");
    }
  }

  function applyProposalState(open) {
    if (!dom.proposalCard || !dom.proposalToggleBtn) return;
    const show = Boolean(open);
    dom.proposalCard.classList.toggle("hidden", !show);
    dom.proposalToggleBtn.setAttribute("aria-pressed", String(show));
    if (show && tourData) {
      const sceneCount = Object.keys(tourData.scenes || {}).length;
      if (dom.propViewsCount) dom.propViewsCount.textContent = String(sceneCount);
    }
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

  /* Arrive facing deterministically along the direction of travel (corrected by target northOffset) */
  function forwardYaw(raw, fromId, hs) {
    return computeArrivalYaw(raw, fromId, hs.sceneId, null);
  }

  /* ---------- Arrow alignment mode: open /tour?edit=1 ---------- */
  function setupAlignMode() {
    if (!new URLSearchParams(location.search).has("edit")) return;

    const panel = document.createElement("div");
    panel.style.cssText =
      "position:fixed;top:120px;left:12px;z-index:9999;background:#000d;color:#fff;" +
      "padding:10px;border-radius:10px;font:13px sans-serif;max-width:230px;max-height:45vh;overflow:auto";
    document.body.appendChild(panel);
    let picked = null;

    const render = () => {
      picked = null;
      const s = tourData.scenes[currentSceneId];
      panel.innerHTML = `<b>Align ${currentSceneId}</b><br>Pick an arrow, then tap that corridor in the photo.<br>`;
      s.hotSpots.forEach((hs) => {
        const b = document.createElement("button");
        b.textContent = `${hs.aligned ? "✓ " : ""}${hs.targetName}`;
        b.style.cssText = "display:block;margin-top:6px;width:100%;padding:6px";
        b.onclick = () => {
          panel.querySelectorAll("button").forEach((x) => {
            x.style.background = "";
            x.style.color = "";
          });
          b.style.background = "#38bdf8";
          b.style.color = "#061527";
          picked = hs;
        };
        panel.appendChild(b);
      });
    };

    let down = null;
    dom.pano.addEventListener("pointerdown", (e) => (down = [e.clientX, e.clientY]), true);
    window.addEventListener(
      "pointerup",
      async (e) => {
        if (!picked || !down || !dom.pano.contains(e.target)) return;
        if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; // a drag, not a tap
        const [pitch, yaw] = viewer.mouseEventToCoords(e);
        const adminTok = sessionStorage.getItem("viit_admin_token") || "";
        const res = await fetch("/api/align", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Admin-Token": adminTok },
          body: JSON.stringify({ scene: currentSceneId, target: picked.sceneId, yaw, pitch }),
        });
        if (res.status === 401) return showToast("Unlock /admin first to save arrow alignment");
        if (!res.ok) return showToast("Could not save");
        const savedInfo = await res.json().catch(() => ({}));
        showToast(`Saved ${picked.targetName} (northOffset ${savedInfo.northOffset ?? 0}°)`);
        sessionStorage.setItem("alignScene", currentSceneId);
        sessionStorage.setItem("alignYaw", viewer.getYaw());
        setTimeout(() => location.reload(), 260);
      },
      true
    );

    alignRenderFn = render;
    if (viewer) viewer.on("scenechange", render);
    render();
  }

  /* ---------- Prepare Pannellum Config (Clone + attach tooltip builder) ---------- */
  function buildPannellumConfig(raw) {
    const scenes = {};
    for (const [sid, s] of Object.entries(raw.scenes)) {
      if (isSceneRedacted(s) || !isSafePanoramaUrl(s.panorama, s)) continue;
      const hotSpots = (s.hotSpots || []).map((hs) => ({
        id: hs.id,
        type: "info",
        yaw: hs.yaw,
        pitch: hs.pitch,
        text: hs.text,
        cssClass: "sv-hotspot",
        clickHandlerFunc: () => jumpToScene(hs.sceneId),
        createTooltipFunc: buildHotspotTooltip,
        createTooltipArgs: {
          sceneId: hs.sceneId,
          targetName: hs.targetName || hs.sceneId,
          dist_m: hs.dist_m || 0,
          yaw: hs.yaw,
          stairs: Boolean(hs.stairs),
          blocked: Boolean(hs.blocked),
          corridor_type: hs.corridor_type || "wide_3_66m",
        },
      }));

      const isPortrait = window.innerHeight > window.innerWidth;
      const baseHfov = s.hfov || 68;
      const baseMinHfov = s.minHfov || 38;
      const baseMaxHfov = s.maxHfov || 78;
      const sceneCfg = {
        title: s.title,
        type: s.type || "equirectangular",
        panorama: s.panorama,
        haov: Number.isFinite(Number(s.haov)) ? Number(s.haov) : 360,
        vaov: Number.isFinite(Number(s.vaov)) ? Number(s.vaov) : 180,
        vOffset: Number.isFinite(Number(s.vOffset)) ? Number(s.vOffset) : 0,
        northOffset: s.northOffset || 0,
        yaw: s.yaw || 0,
        pitch: s.pitch || 0,
        hfov: isPortrait ? Math.min(baseHfov, 50) : baseHfov,
        minHfov: isPortrait ? Math.min(baseMinHfov, 30) : baseMinHfov,
        maxHfov: isPortrait ? Math.min(baseMaxHfov, 64) : baseMaxHfov,
        minPitch: s.minPitch ?? -12,
        maxPitch: s.maxPitch ?? 12,
        hotSpots,
      };
      if (Number.isFinite(Number(s.minYaw)) && Number.isFinite(Number(s.maxYaw))) {
        sceneCfg.minYaw = Number(s.minYaw);
        sceneCfg.maxYaw = Number(s.maxYaw);
      }
      if (Number.isFinite(Number(s.horizonPitch))) sceneCfg.horizonPitch = Number(s.horizonPitch);
      if (Number.isFinite(Number(s.horizonRoll))) sceneCfg.horizonRoll = Number(s.horizonRoll);
      scenes[sid] = sceneCfg;
    }

    return {
      default: {
        ...raw.default,
        showControls: false,
        sceneFadeDuration: 0,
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
            class: hs.blocked ? "map-edge map-edge-blocked" : hs.stairs ? "map-edge map-edge-stairs" : "map-edge",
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
    if (!tourData || !currentSceneId) return;
    if (!viewer || tourPanoRedacted || isSceneRedacted(currentSceneId)) {
      const key = `REDACTED|${currentSceneId}`;
      if (key !== lastConeKey) {
        lastConeKey = key;
        dom.sceneHeading.textContent = "REDACTED";
        dom.mapConeGroup.innerHTML = "";
      }
      return;
    }
    const s = tourData.scenes[currentSceneId];
    if (!s) return;

    const north = s.northOffset || 0;
    const yaw = normalizeDeg(viewer.getYaw() + north);
    const hfov = viewer.getHfov() || 88;
    const key = `${currentSceneId}|${yaw.toFixed(1)}|${hfov.toFixed(1)}`;
    if (key === lastConeKey) return;
    lastConeKey = key;

    dom.sceneHeading.textContent = formatHeading(yaw);
    if (dom.compassNeedle) {
      dom.compassNeedle.style.transform = `rotate(${(-yaw).toFixed(1)}deg)`;
    }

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
  function alignSceneHeadingOnEnter() {
    if (!viewer || !currentSceneId || tourPanoRedacted) return;
    const hop = nextHopId();
    if (hop) {
      const yaw = computeArrivalYaw(tourData, prevSceneId, currentSceneId, hop);
      viewer.lookAt(-6, yaw, viewer.getHfov() || 88, 0);
    } else if (prevSceneId && prevSceneId !== currentSceneId) {
      const yaw = computeArrivalYaw(tourData, prevSceneId, currentSceneId, null);
      viewer.lookAt(0, yaw, viewer.getHfov() || 88, 0);
    }
    lastConeKey = "";
    updateFovCone();
  }

  function createTourViewer(initialSceneId, pitch, yaw, hfov, txGen = 0, fromRedacted = false) {
    if (!tourData) return null;
    const cfg = buildPannellumConfig(tourData);
    if (!cfg.scenes[initialSceneId]) return null;
    cfg.default.firstScene = initialSceneId;
    cfg.scenes[initialSceneId].pitch = pitch;
    cfg.scenes[initialSceneId].yaw = yaw;
    cfg.scenes[initialSceneId].hfov = hfov;

    destroyViewerSafely();
    hideUnavailablePanel();
    dom.pano.classList.remove("is-redacted");
    tourPanoRedacted = false;

    const v = pannellum.viewer("tourPano", cfg);
    viewer = v;

    v.on("scenechange", (sceneId) => {
      if (viewer !== v) return;
      if (sceneId !== currentSceneId) prevSceneId = currentSceneId;
      currentSceneId = sceneId;
      updateRouteAndUI();
      alignSceneHeadingOnEnter();
      applyNextArrowHighlight();
      if (alignRenderFn) alignRenderFn();
    });

    v.on("load", () => {
      if (viewer !== v) return;
      currentSceneId = v.getScene();
      updateRouteAndUI();
      alignSceneHeadingOnEnter();
      applyNextArrowHighlight();

      if (pendingJumpTargetId && pendingJumpTargetId !== currentSceneId) {
        const queued = pendingJumpTargetId;
        pendingJumpTargetId = null;
        jumpToScene(queued);
        return;
      }
      pendingJumpTargetId = null;

      if (txWaitingReveal) {
        startRevealTransition(transitionGen, fromRedacted && transitionGen === txGen);
      } else if (txGen && txGen === transitionGen && fromRedacted) {
        startRevealTransition(txGen, true);
      }
    });

    v.on("error", () => {
      if (viewer !== v) return;
      clearTransitionLayer();
      destroyViewerSafely();
      pendingJumpTargetId = null;
      showUnavailablePanel(tourData?.scenes?.[currentSceneId], "The 360° panorama failed to load. Pick another spot on the map or try again.");
    });

    return v;
  }

  function jumpToScene(targetId) {
    if (!tourData || !tourData.scenes[targetId]) return;
    if (targetId === currentSceneId && !pendingJumpTargetId) {
      showToast(`Already at ${tourData.scenes[targetId].shortName}`);
      return;
    }

    const target = tourData.scenes[targetId];
    let nextId = null;
    if (destinationId && destinationId !== targetId) {
      const preview = dijkstra(targetId, destinationId, routeMode);
      if (preview && preview.path.length >= 2) nextId = preview.path[1];
    }
    const arrivalYaw = computeArrivalYaw(tourData, currentSceneId, targetId, nextId);
    const arrivalPitch = nextId ? -6 : 0;
    const arrivalHfov = (window.innerHeight > window.innerWidth)
      ? Math.min(target.hfov ?? 68, 50)
      : (target.hfov ?? 68);

    // Switching into a restricted scene: immediately wipe previous frame & transition cleanly to #panoRedactedPanel
    if (isSceneRedacted(target)) {
      const wasRedacted = tourPanoRedacted;
      transitionGen += 1;
      pendingJumpTargetId = null;
      clearTransitionLayer();
      hideUnavailablePanel();
      destroyViewerSafely();
      dom.pano.classList.add("is-redacted");
      tourPanoRedacted = true;
      prevSceneId = currentSceneId;
      currentSceneId = targetId;
      showRedactedPanel(target, !wasRedacted);
      updateRouteAndUI();
      return;
    }

    // Never pass invalid or non-panorama paths (such as floor4_plan.jpg) into the 360° viewer
    if (!isSafePanoramaUrl(target.panorama, target)) {
      transitionGen += 1;
      pendingJumpTargetId = null;
      clearTransitionLayer();
      destroyViewerSafely();
      if (dom.panoRedactedPanel) dom.panoRedactedPanel.classList.add("hidden");
      tourPanoRedacted = false;
      prevSceneId = currentSceneId;
      currentSceneId = targetId;
      showUnavailablePanel(target, "This spot does not have a valid panorama file in static/panoramas/.");
      updateRouteAndUI();
      return;
    }

    // Returning from a restricted room back to an open panorama
    if (!viewer || tourPanoRedacted) {
      const gen = ++transitionGen;
      pendingJumpTargetId = null;
      clearTransitionLayer();
      const reduce = prefersReducedMotion();
      const fromRedacted = Boolean(tourPanoRedacted && !reduce);
      prevSceneId = currentSceneId;
      currentSceneId = targetId;
      if (reduce) {
        if (dom.panoRedactedPanel) {
          dom.panoRedactedPanel.classList.add("hidden");
          dom.panoRedactedPanel.classList.remove("is-entering", "is-leaving");
        }
      } else {
        dom.pano.classList.add("is-tx-entering", "is-tx-from-redacted");
        txWaitingReveal = true;
        txFallbackTimer = setTimeout(() => startRevealTransition(gen, fromRedacted), PANO_TX_FALLBACK_MS);
      }
      createTourViewer(targetId, arrivalPitch, arrivalYaw, arrivalHfov, gen, fromRedacted);
      updateRouteAndUI();
      return;
    }

    // If Pannellum is mid-fetch from an earlier click, queue latest destination instead of dropping it
    if (typeof viewer.isLoaded === "function" && !viewer.isLoaded()) {
      pendingJumpTargetId = targetId;
      return;
    }

    const gen = ++transitionGen;
    pendingJumpTargetId = null;
    const reduce = prefersReducedMotion();

    // Capture live outgoing frame before switching scenes (unless reduced motion)
    let snap = null;
    if (!reduce && !txWaitingReveal) {
      snap = captureViewerSnapshot(viewer);
    } else if (txWaitingReveal && dom.panoTxLayer) {
      snap = dom.panoTxLayer.querySelector(".pano-tx-snapshot");
    }

    clearTransitionTimers();
    if (reduce) {
      clearTransitionLayer();
    } else {
      if (dom.panoRedactedPanel && dom.panoRedactedPanel.classList.contains("is-leaving")) {
        dom.panoRedactedPanel.classList.add("hidden");
        dom.panoRedactedPanel.classList.remove("is-entering", "is-leaving");
      }
      dom.pano.classList.remove("is-tx-active", "is-tx-from-redacted");
      dom.pano.classList.add("is-tx-entering");
      if (snap && (!dom.panoTxLayer || !dom.panoTxLayer.contains(snap))) {
        snap.classList.remove("is-leaving");
        mountSnapshot(snap);
      } else if (snap) {
        snap.classList.remove("is-leaving");
      }
      txWaitingReveal = true;
      txFallbackTimer = setTimeout(() => startRevealTransition(gen, false), PANO_TX_FALLBACK_MS);
    }

    prevSceneId = currentSceneId;
    viewer.loadScene(targetId, arrivalPitch, arrivalYaw, arrivalHfov);
  }

  function updateQrShareDrawer(s) {
    if (!s || !dom.qrShareImg || !dom.qrShareUrl) return;
    const sid = encodeURIComponent(s.nodeId || currentSceneId);
    const relUrl = `/loc/${sid}?view=tour`;
    const fullUrl = `${window.location.origin}${relUrl}`;
    if (dom.qrShareTitle) dom.qrShareTitle.textContent = s.shortName || s.title || currentSceneId;
    dom.qrShareUrl.textContent = relUrl;
    dom.qrShareUrl.dataset.fullUrl = fullUrl;
    dom.qrShareImg.src = `/api/qr/${sid}.png?view=tour`;
    dom.qrShareImg.alt = `QR code for ${s.shortName || currentSceneId}`;
  }

  function renderAdjacentNodesBar(s) {
    if (!dom.adjNodesBar || !s) return;
    dom.adjNodesBar.innerHTML = "";
    const hop = nextHopId();
    const spots = Array.isArray(s.hotSpots) ? s.hotSpots.slice(0, 6) : [];
    if (!spots.length || tourPanoRedacted) {
      dom.adjNodesBar.classList.add("hidden");
      return;
    }
    spots.forEach((hs) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const isNext = hop && hs.sceneId === hop;
      btn.className = `sv-adj-chip${isNext ? " is-next" : ""}${hs.blocked ? " is-blocked" : ""}`;
      const label = hs.targetName || hs.sceneId;
      const distTxt = hs.dist_m ? `${hs.dist_m}m` : "";
      const nameSpan = document.createElement("span");
      nameSpan.textContent = `${isNext ? "→ " : ""}${label}`;
      btn.appendChild(nameSpan);
      if (distTxt) {
        const dSpan = document.createElement("span");
        dSpan.className = "sv-adj-dist";
        dSpan.textContent = distTxt;
        btn.appendChild(dSpan);
      }
      btn.title = hs.blocked ? `${label} (closed corridor)` : `Step to ${label}`;
      btn.addEventListener("click", () => jumpToScene(hs.sceneId));
      dom.adjNodesBar.appendChild(btn);
    });
    dom.adjNodesBar.classList.remove("hidden");
  }

  function updateRouteAndUI() {
    if (!tourData || !currentSceneId) return;
    const s = tourData.scenes[currentSceneId];

    dom.sceneBlock.textContent = s.block;
    if (dom.sceneCodeBadge) dom.sceneCodeBadge.textContent = s.shortName || currentSceneId;
    if (dom.youAreHerePill) {
      dom.youAreHerePill.textContent = `You are here · Floor 4 · ${s.shortName || currentSceneId}`;
    }
    dom.sceneTitle.textContent = s.title;
    dom.sceneDesc.textContent = s.description || `${s.block} · ${s.roomType}`;
    if (dom.navFromHereBtn) {
      dom.navFromHereBtn.href = `/map?from=${encodeURIComponent(currentSceneId)}`;
    }
    updateQrShareDrawer(s);
    renderAdjacentNodesBar(s);

    const notes = [];
    if (s.sharedWith && s.sharedWith.length > 0) {
      notes.push(`Shared wide photo with ${s.sharedWith.join(", ")}`);
    }
    if (s.isCylindrical) {
      notes.push(`Cylindrical sweep (vertical view clamped to ±${Math.abs(s.minPitch)}°)`);
    }
    if (s.closed) notes.unshift("Room currently marked CLOSED by Admin");
    if (s.restricted) notes.unshift("Restricted area — sensitive details redacted");
    if (notes.length > 0 && (s.closed || s.restricted || location.search.includes("edit"))) {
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
          const secs = Math.max(4, Math.round(activeRoute.dist / walkSpeedMps));
          const etaTxt = secs < 60 ? `~${secs} s` : `~${Math.floor(secs / 60)}m ${secs % 60}s`;
          const stepsLeft = activeRoute.path.length - 1;
          dom.routeTitle.textContent = `Next: ${hop.shortName} → ${destScene.shortName}`;
          dom.routeMeta.textContent = `${activeRoute.dist} m · ${etaTxt} @ ${walkSpeedMps.toFixed(1)} m/s · ${stepsLeft} step${stepsLeft === 1 ? "" : "s"} (${routeMode === "step_free" ? "Step-Free" : "Fastest"})`;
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
    updateClosureBanner();
    updateMinimapState();
    updateFovCone();
  }

  function faceNextArrow(instant = false) {
    if (!viewer || !currentSceneId) return;
    const hop = nextHopId();
    if (!hop) return;
    const desiredYaw = computeArrivalYaw(tourData, prevSceneId, currentSceneId, hop);
    viewer.lookAt(-6, desiredYaw, instant ? (viewer.getHfov() || 88) : 86, instant ? 0 : 420);
  }

  /* ---------- "Go to room" Search Autocomplete ---------- */
  function getSearchMatches(query) {
    const q = query.trim().toLowerCase();
    const qComp = q.replace(/[^a-z0-9]/g, "");
    const list = Object.values(tourData.scenes).filter((s) => !s.isJunction);
    list.sort((a, b) => a.shortName.localeCompare(b.shortName));
    if (!q) return list;
    return list.filter((s) => {
      const hay = `${s.nodeId} ${s.shortName} ${s.title} ${s.block} ${s.roomType} ${s.description}`.toLowerCase();
      if (hay.includes(q)) return true;
      if (qComp.length >= 2) {
        const codeHay = `${s.nodeId} ${s.shortName}`.toLowerCase().replace(/[^a-z0-9]/g, "");
        if (codeHay.includes(qComp)) return true;
      }
      return false;
    });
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
        const nm = document.createElement("span");
        nm.className = "sv-result-name";
        nm.textContent = s.title;
        const bk = document.createElement("span");
        bk.className = "sv-result-block";
        bk.textContent = s.block;
        btn.appendChild(nm);
        btn.appendChild(bk);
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
      showToast(`Follow the glowing route arrow to ${dest.shortName}`);
    } else if (nodeId === currentSceneId) {
      showToast(`You are already at ${dest.shortName}`);
    }
  }

  function syncTourSpeedControl(speed) {
    if (!dom.speedSelect) return;
    const valStr = String(speed);
    const customId = "tourSpeedCustomOpt";
    let customOpt = document.getElementById(customId);
    const matched = Array.from(dom.speedSelect.options).find(
      (opt) => opt.id !== customId && Math.abs(parseFloat(opt.value) - speed) < 0.05
    );
    if (matched) {
      if (customOpt) customOpt.remove();
      dom.speedSelect.value = matched.value;
    } else {
      if (!customOpt) {
        customOpt = document.createElement("option");
        customOpt.id = customId;
        dom.speedSelect.appendChild(customOpt);
      }
      customOpt.value = valStr;
      customOpt.textContent = `Custom (${speed.toFixed(1)} m/s)`;
      dom.speedSelect.value = valStr;
    }
  }

  function applyTourSpeed(next, persist = true) {
    const clamped = Math.max(0.5, Math.min(4.5, Math.round(Number(next) * 10) / 10));
    if (!Number.isFinite(clamped)) return;
    walkSpeedMps = clamped;
    if (persist) {
      try { localStorage.setItem(SPEED_KEY, String(clamped)); } catch {}
    }
    syncTourSpeedControl(clamped);
    if (tourData && currentSceneId) updateRouteAndUI();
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

    if (window.NaviVoice && dom.roomSearch && dom.searchVoiceBtn) {
      const setVoiceLabel = (text, listening = false) => {
        if (!dom.voiceSearchState) return;
        if (!text) {
          dom.voiceSearchState.classList.add("hidden");
          dom.voiceSearchState.classList.remove("is-listening");
          return;
        }
        dom.voiceSearchState.textContent = text;
        dom.voiceSearchState.classList.toggle("is-listening", listening);
        dom.voiceSearchState.classList.remove("hidden");
      };
      dom.searchVoiceBtn.addEventListener("click", () => {
        setTimeout(() => {
          const active = dom.searchVoiceBtn.classList.contains("is-listening");
          if (active) setVoiceLabel("Listening… speak a room or Lift", true);
          else setVoiceLabel("", false);
        }, 40);
      });
      window.NaviVoice.bindSearchMic(
        { input: dom.roomSearch, button: dom.searchVoiceBtn },
        {
          onInput: () => {
            const hasVal = dom.roomSearch.value.trim().length > 0;
            dom.clearSearchBtn.classList.toggle("hidden", !hasVal && !destinationId);
            setVoiceLabel("Hearing you…", true);
            if (tourData) renderSearchResults(dom.roomSearch.value);
          },
          onFinal: () => {
            const hasVal = dom.roomSearch.value.trim().length > 0;
            dom.clearSearchBtn.classList.toggle("hidden", !hasVal && !destinationId);
            setVoiceLabel("", false);
            if (tourData) renderSearchResults(dom.roomSearch.value);
          },
          onFallback: (_reason, msg) => {
            setVoiceLabel("Type to search", false);
            setTimeout(() => setVoiceLabel("", false), 2200);
            showToast(msg || "Type a room name to search", 3200);
            if (tourData) renderSearchResults(dom.roomSearch.value);
          },
        }
      );
    }

    dom.quickChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const targetId = findBestQuickTarget(chip.dataset.quick);
        if (!targetId) {
          showToast("No matching open spot found");
          return;
        }
        selectDestination(targetId);
      });
    });

    dom.proposalToggleBtn?.addEventListener("click", () => {
      const open = dom.proposalCard?.classList.contains("hidden");
      applyProposalState(open);
      if (open && dom.emergencyCard && dom.emergencyToggleBtn) {
        dom.emergencyCard.classList.add("hidden");
        dom.emergencyToggleBtn.setAttribute("aria-pressed", "false");
      }
    });
    dom.proposalCloseBtn?.addEventListener("click", () => applyProposalState(false));
    dom.proposalResetBtn?.addEventListener("click", () => applyProposalState(false));

    const setEmergencyOpen = (open) => {
      if (!dom.emergencyCard || !dom.emergencyToggleBtn) return;
      dom.emergencyCard.classList.toggle("hidden", !open);
      dom.emergencyToggleBtn.setAttribute("aria-pressed", String(open));
      if (open) applyProposalState(false);
    };
    dom.emergencyToggleBtn?.addEventListener("click", () => setEmergencyOpen(dom.emergencyCard?.classList.contains("hidden")));
    dom.emergencyCloseBtn?.addEventListener("click", () => setEmergencyOpen(false));
    dom.emgBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const want = btn.dataset.emgTarget;
        let dest = null;
        if (want === "stairwell") {
          const cands = ["J_NW", "J_NE"].filter((id) => tourData?.scenes?.[id]);
          let bestDist = Infinity;
          for (const cid of cands) {
            const r = dijkstra(currentSceneId, cid, "fastest");
            if (r && r.dist < bestDist) { bestDist = r.dist; dest = cid; }
          }
          dest = dest || cands[0] || null;
        } else if (tourData?.scenes?.[want]) {
          dest = want;
        }
        if (!dest) return showToast("No open exit path available");
        routeMode = want === "LIFT" ? "step_free" : "fastest";
        dom.modeBtns.forEach((b) => b.classList.toggle("active", b.dataset.mode === routeMode));
        setEmergencyOpen(false);
        selectDestination(dest);
        showToast(`Safety route to ${tourData.scenes[dest]?.shortName || dest}`, 3200);
      });
    });

    window.addEventListener("beforeinstallprompt", (ev) => {
      ev.preventDefault();
      deferredInstallPrompt = ev;
      dom.pwaInstallBtn?.classList.remove("hidden");
    });
    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      dom.pwaInstallBtn?.classList.add("hidden");
      showToast("Navi360 installed for offline access");
    });
    dom.pwaInstallBtn?.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice.catch(() => {});
      deferredInstallPrompt = null;
      dom.pwaInstallBtn.classList.add("hidden");
    });

    dom.altRouteBtn?.addEventListener("click", () => {
      const altMode = routeMode === "step_free" ? "fastest" : "step_free";
      routeMode = altMode;
      dom.modeBtns.forEach((b) => b.classList.toggle("active", b.dataset.mode === routeMode));
      if (!destinationId) {
        const hall = findBestQuickTarget("lift") || findBestQuickTarget("hall");
        if (hall) destinationId = hall;
      }
      updateRouteAndUI();
      if (nextHopId()) setTimeout(faceNextArrow, 100);
      showToast(`Alternate ${routeMode === "step_free" ? "step-free" : "fastest"} route ready`);
    });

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
    if (dom.fullscreenBtn) {
      dom.fullscreenBtn.addEventListener("click", () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
          document.exitFullscreen?.().catch(() => {});
        }
      });
    }

    dom.expandMapBtn.addEventListener("click", () => {
      const expanded = dom.minimapCard.classList.toggle("expanded");
      dom.expandMapBtn.textContent = expanded ? "Shrink" : "Expand";
    });
    if (dom.speedSelect) {
      syncTourSpeedControl(walkSpeedMps);
      dom.speedSelect.addEventListener("change", () => applyTourSpeed(dom.speedSelect.value, true));
    }
    window.addEventListener("storage", (ev) => {
      if (ev.key === SPEED_KEY && ev.newValue) applyTourSpeed(ev.newValue, false);
    });
    if (dom.tourMoreBtn && dom.tourMoreDrawer) {
      const setTourMoreOpen = (open) => {
        dom.tourMoreDrawer.classList.toggle("hidden", !open);
        dom.tourMoreBtn.setAttribute("aria-expanded", String(open));
      };
      dom.tourMoreBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        setTourMoreOpen(dom.tourMoreDrawer.classList.contains("hidden"));
      });
      dom.tourMoreCloseBtn?.addEventListener("click", () => setTourMoreOpen(false));
      document.addEventListener("click", (ev) => {
        if (!ev.target.closest(".sv-more-wrap")) setTourMoreOpen(false);
      });
      document.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape") setTourMoreOpen(false);
      });
    }

    if (dom.qrShareBtn && dom.qrShareDrawer) {
      const setQrOpen = (open) => {
        dom.qrShareDrawer.classList.toggle("hidden", !open);
        dom.qrShareBtn.setAttribute("aria-expanded", String(open));
        if (open && dom.tourMoreDrawer && dom.tourMoreBtn) {
          dom.tourMoreDrawer.classList.add("hidden");
          dom.tourMoreBtn.setAttribute("aria-expanded", "false");
        }
      };
      dom.qrShareBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        setQrOpen(dom.qrShareDrawer.classList.contains("hidden"));
      });
      dom.qrShareCloseBtn?.addEventListener("click", () => setQrOpen(false));
      dom.qrCopyBtn?.addEventListener("click", async () => {
        const url = dom.qrShareUrl?.dataset.fullUrl || `${window.location.origin}/loc/${encodeURIComponent(currentSceneId || "AB-04")}?view=tour`;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(url);
            showToast("Link copied to clipboard");
            return;
          }
        } catch { /* fallback */ }
        showToast(url, 3200);
      });
      document.addEventListener("click", (ev) => {
        if (!ev.target.closest(".sv-qr-wrap")) setQrOpen(false);
      });
      document.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape") setQrOpen(false);
      });
    }

    document.addEventListener("keydown", (ev) => {
      const tag = (ev.target && ev.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (!viewer || tourPanoRedacted) return;
      if (ev.key === "+" || ev.key === "=") {
        viewer.setHfov(Math.max(48, viewer.getHfov() - 12), 200);
      } else if (ev.key === "-" || ev.key === "_") {
        viewer.setHfov(Math.min(108, viewer.getHfov() + 12), 200);
      } else if (ev.key === "r" || ev.key === "R") {
        const s = tourData?.scenes?.[currentSceneId];
        if (s) viewer.lookAt(0, s.yaw || 0, 88, 380);
      }
    });

    const syncMobileCardVsMap = () => {
      const isMob = window.matchMedia("(max-width: 768px)").matches;
      const mapVisible = !dom.minimapCard.classList.contains("hidden");
      if (dom.adjNodesBar) {
        dom.adjNodesBar.classList.toggle("hidden", (isMob && mapVisible) || tourPanoRedacted);
      }
    };
    dom.toggleMapBtn.addEventListener("click", () => {
      dom.minimapCard.classList.add("hidden");
      dom.openMapFab.classList.remove("hidden");
      syncMobileCardVsMap();
    });
    dom.openMapFab.addEventListener("click", () => {
      dom.minimapCard.classList.remove("hidden");
      dom.openMapFab.classList.add("hidden");
      syncMobileCardVsMap();
    });

    // Mobile: start minimap collapsed so panorama breathes and zero cards overlap
    if (window.matchMedia("(max-width: 768px)").matches) {
      dom.minimapCard.classList.add("hidden");
      dom.openMapFab.classList.remove("hidden");
    }
    syncMobileCardVsMap();
    window.addEventListener("resize", syncMobileCardVsMap);
  }

  /* ---------- Bootstrap ---------- */
  function updateTourNetStatus(usingCache = false) {
    const offline = !navigator.onLine || usingCache;
    if (dom.svNetBanner) dom.svNetBanner.classList.toggle("hidden", !offline);
    if (dom.tourStatusChip) dom.tourStatusChip.classList.toggle("is-offline", offline);
    if (dom.tourStatusText) dom.tourStatusText.textContent = offline ? "Works offline" : "Live";
  }

  async function init() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    window.addEventListener("offline", () => updateTourNetStatus(false));
    window.addEventListener("online", () => updateTourNetStatus(false));
    wireControls();
    let usingCache = false;
    try {
      const res = await fetch("/api/tour", { cache: "no-store" });
      if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
      tourData = await res.json();
      try { localStorage.setItem(TOUR_CACHE_KEY, JSON.stringify(tourData)); } catch {}
    } catch (err) {
      const cached = localStorage.getItem(TOUR_CACHE_KEY);
      if (!cached) {
        updateTourNetStatus(true);
        dom.sceneDesc.textContent = `Could not load tour JSON: ${err.message}`;
        return;
      }
      tourData = JSON.parse(cached);
      usingCache = true;
    }
    updateTourNetStatus(usingCache);

    renderMinimapBase();
    currentSceneId = tourData.default?.firstScene || Object.keys(tourData.scenes)[0];

    // Deep-link support: /tour?start=<NODE_ID>&qr=1 (from /loc/<id> QR cards or /map)
    const params = new URLSearchParams(location.search);
    const qStart = params.get("start");
    if (qStart && tourData.scenes[qStart]) {
      currentSceneId = qStart;
    }

    // After saving an arrow, reopen the same spot and view
    const saved = sessionStorage.getItem("alignScene");
    let initYaw = tourData.scenes[currentSceneId]?.yaw || 0;
    if (saved && tourData.scenes[saved] && !isSceneRedacted(saved) && location.search.includes("edit")) {
      currentSceneId = saved;
      initYaw = Number(sessionStorage.getItem("alignYaw")) || 0;
    }

    window.__viitTour = {
      getViewer: () => viewer,
      getScene: () => currentSceneId,
      getRoute: () => activeRoute,
      setWalkSpeed: (v) => applyTourSpeed(v, true),
      getWalkSpeed: () => walkSpeedMps,
      computeArrivalYaw: (fromId, toId, nextId) => computeArrivalYaw(tourData, fromId, toId, nextId),
      jumpTo: jumpToScene,
      goTo: selectDestination,
      isRedacted: () => tourPanoRedacted,
    };

    if (isSceneRedacted(currentSceneId)) {
      tourPanoRedacted = true;
      dom.pano.classList.add("is-redacted");
      showRedactedPanel(tourData.scenes[currentSceneId], false);
    } else if (!isSafePanoramaUrl(tourData.scenes[currentSceneId]?.panorama, tourData.scenes[currentSceneId])) {
      showUnavailablePanel(tourData.scenes[currentSceneId], "This spot does not have a valid 2048×1024 panorama in static/panoramas/.");
    } else {
      const s = tourData.scenes[currentSceneId];
      createTourViewer(currentSceneId, s?.pitch || 0, initYaw, s?.hfov || 88);
    }

    updateRouteAndUI();
    if (params.get("qr") === "1" && tourData.scenes[currentSceneId]) {
      applyProposalState(false);
      if (dom.tourMoreDrawer && dom.tourMoreBtn) {
        dom.tourMoreDrawer.classList.add("hidden");
        dom.tourMoreBtn.setAttribute("aria-expanded", "false");
      }
      const sc = tourData.scenes[currentSceneId];
      showToast(isSceneRedacted(sc) ? "Restricted area" : `You are here · ${sc.shortName}`);
    }
    startConeLoop();
    setupAlignMode();
  }

  init();
})();

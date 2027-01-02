/* VIIT Floor-4 Interactive 2D Map, Search, Category Filters, Blocked-Edge Dijkstra & Offline Cache */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const SPEED_KEY = "viit4f_walk_speed_v1";
  const SPEED_LABELS = [
    [0.8, "Slow"],
    [1.3, "Normal"],
    [1.8, "Brisk"],
    [3.5, "Demo"],
  ];
  let walkSpeedMps = 1.3;
  try {
    const savedSpd = parseFloat(localStorage.getItem(SPEED_KEY) || "");
    if (Number.isFinite(savedSpd) && savedSpd >= 0.5 && savedSpd <= 4.5) walkSpeedMps = Math.round(savedSpd * 10) / 10;
  } catch {}
  const speedLabelFor = (v) => {
    const hit = SPEED_LABELS.find(([s]) => Math.abs(s - v) < 0.05);
    return hit ? `${v.toFixed(1)} m/s · ${hit[1]}` : `${v.toFixed(1)} m/s · Custom`;
  };
  const CACHE_KEY = "viit4f_graph_cache_v1";

  let graph = null;
  let fromId = "AB-04";
  let toId = "G-04";
  let routeMode = "step_free";
  let category = "all";
  let searchQ = "";
  let activeRoute = null;
  let selectedId = null;
  let toastTimer = null;
  let setWalkSpeedFn = () => walkSpeedMps;

  // Pan/zoom transform state
  let scale = 1;
  let tx = 0;
  let ty = 0;
  let dragStart = null;

  const dom = {
    netBanner: document.getElementById("netBanner"),
    netBannerText: document.getElementById("netBannerText"),
    sidePanel: document.getElementById("sidePanel"),
    togglePanelBtn: document.getElementById("togglePanelBtn"),
    openPanelFab: document.getElementById("openPanelFab"),
    searchInput: document.getElementById("searchInput"),
    searchVoiceBtn: document.getElementById("searchVoiceBtn"),
    searchClearBtn: document.getElementById("searchClearBtn"),
    mapMoreBtn: document.getElementById("mapMoreBtn"),
    mapMoreCloseBtn: document.getElementById("mapMoreCloseBtn"),
    mapMoreDrawer: document.getElementById("mapMoreDrawer"),
    catChips: Array.from(document.querySelectorAll("#catChips .chip")),
    fromSelect: document.getElementById("fromSelect"),
    toSelect: document.getElementById("toSelect"),
    modeBtns: Array.from(document.querySelectorAll(".mode-btn")),
    accCheck: document.getElementById("accCheck"),
    routeBtn: document.getElementById("routeBtn"),
    openTourFromStart: document.getElementById("openTourFromStart"),
    walkSpeedVal: document.getElementById("walkSpeedVal"),
    walkSpeedSlider: document.getElementById("walkSpeedSlider"),
    speedBtns: Array.from(document.querySelectorAll(".speed-btn")),
    routeSummary: document.getElementById("routeSummary"),
    sumDist: document.getElementById("sumDist"),
    sumTime: document.getElementById("sumTime"),
    sumTag: document.getElementById("sumTag"),
    sumNotice: document.getElementById("sumNotice"),
    turnList: document.getElementById("turnList"),
    roomCount: document.getElementById("roomCount"),
    closureBanner: document.getElementById("closureBanner"),
    roomList: document.getElementById("roomList"),
    viewport: document.getElementById("viewport"),
    svg: document.getElementById("floorSvg"),
    svgCorridors: document.getElementById("svgCorridors"),
    svgEdges: document.getElementById("svgEdges"),
    svgRoute: document.getElementById("svgRoute"),
    svgNodes: document.getElementById("svgNodes"),
    zoomInBtn: document.getElementById("zoomInBtn"),
    zoomOutBtn: document.getElementById("zoomOutBtn"),
    zoomResetBtn: document.getElementById("zoomResetBtn"),
    roomCard: document.getElementById("roomCard"),
    rcBlock: document.getElementById("rcBlock"),
    rcClose: document.getElementById("rcClose"),
    rcTitle: document.getElementById("rcTitle"),
    rcBadges: document.getElementById("rcBadges"),
    rcDesc: document.getElementById("rcDesc"),
    rcNote: document.getElementById("rcNote"),
    rcSetStart: document.getElementById("rcSetStart"),
    rcSetDest: document.getElementById("rcSetDest"),
    rcTourLink: document.getElementById("rcTourLink"),
    toast: document.getElementById("toast"),
    voiceMicBtn: document.getElementById("voiceMicBtn"),
    voiceToggleBtn: document.getElementById("voiceToggleBtn"),
    voiceChimesBtn: document.getElementById("voiceChimesBtn"),
    voiceRepeatBtn: document.getElementById("voiceRepeatBtn"),
    voiceCaption: document.getElementById("voiceCaption"),
    voiceChips: Array.from(document.querySelectorAll("#voiceBar .va-chip")),
    mapHerePill: document.getElementById("mapHerePill"),
    mapStatusChip: document.getElementById("mapStatusChip"),
    mapStatusText: document.getElementById("mapStatusText"),
    mapProposalBtn: document.getElementById("mapProposalBtn"),
    mapProposalCard: document.getElementById("mapProposalCard"),
    mapProposalClose: document.getElementById("mapProposalClose"),
    mapProposalReset: document.getElementById("mapProposalReset"),
    mpNodesCount: document.getElementById("mpNodesCount"),
    mpRoomsCount: document.getElementById("mpRoomsCount"),
    mapClosureAlert: document.getElementById("mapClosureAlert"),
    mapClosureTitle: document.getElementById("mapClosureTitle"),
    mapClosureDesc: document.getElementById("mapClosureDesc"),
    mapAltRouteBtn: document.getElementById("mapAltRouteBtn"),
    mapQuickChips: Array.from(document.querySelectorAll("#mapQuickChips .mq-chip[data-quick]")),
    mapShareQrBtn: document.getElementById("mapShareQrBtn"),
    mapQrSheet: document.getElementById("mapQrSheet"),
    mapQrClose: document.getElementById("mapQrClose"),
    mapQrTitle: document.getElementById("mapQrTitle"),
    mapQrImg: document.getElementById("mapQrImg"),
    mapQrUrl: document.getElementById("mapQrUrl"),
    mapQrCopy: document.getElementById("mapQrCopy"),
    mapEmergencyBtn: document.getElementById("mapEmergencyBtn"),
    mapEmergencyCard: document.getElementById("mapEmergencyCard"),
    mapEmergencyClose: document.getElementById("mapEmergencyClose"),
    emgBtns: Array.from(document.querySelectorAll("#mapEmergencyCard .me-btn")),
    mapPwaInstallBtn: document.getElementById("mapPwaInstallBtn"),
  };
  let deferredInstallPrompt = null;
  const voice = window.NaviVoice || null;
  let lastSpokenStep = "";
  let initialBootDone = false;

  function isRedactedNode(n) {
    return Boolean(n && (n.restricted || n.redacted));
  }

  function safeLabelForVoice(n) {
    if (!n) return "destination";
    if (voice && typeof voice.safeRoomName === "function") return voice.safeRoomName(n);
    return isRedactedNode(n) ? "Restricted area" : (n.shortName || n.name || n.id);
  }

  function announceRouteResult(opts = {}) {
    if (!voice) return;
    const fromNode = graph?.nodes?.[fromId];
    const toNode = graph?.nodes?.[toId];
    const speakNow = Boolean(opts.speak);
    if (isRedactedNode(fromNode) || isRedactedNode(toNode)) {
      lastSpokenStep = voice.RESTRICTED_LABEL;
      if (speakNow) voice.announceRestricted({ chime: "reroute" });
      else voice.speak(voice.RESTRICTED_LABEL, { restricted: true, silent: true });
      return;
    }
    if (!activeRoute) {
      const msg = dom.accCheck.checked
        ? "No step-free route right now due to corridor closures. Try switching to Fastest."
        : "No open route right now because of active closures.";
      lastSpokenStep = msg;
      if (speakNow) voice.speak(msg, { chime: "reroute" });
      else voice.speak(msg, { silent: true });
      return;
    }
    if (activeRoute.steps.length === 0) {
      const arrMsg = `You have arrived at ${safeLabelForVoice(toNode)}.`;
      lastSpokenStep = arrMsg;
      if (speakNow) voice.speak(arrMsg, { chime: "arrival" });
      else voice.speak(arrMsg, { silent: true });
      return;
    }
    const secs = Math.max(0, Math.round(activeRoute.dist / walkSpeedMps));
    const first = activeRoute.steps[0];
    const firstNextId = activeRoute.path[1];
    const firstNextNode = firstNextId ? graph?.nodes?.[firstNextId] : null;
    const safeFirst = isRedactedNode(firstNextNode)
      ? `First head toward ${voice.RESTRICTED_LABEL}`
      : (first ? first.label : "");
    const msg = voice.buildFriendlyRouteText({
      destNode: toNode,
      fromNode,
      dist: activeRoute.dist,
      etaSec: secs,
      mode: activeRoute.mode,
      rerouted: activeRoute.reroutedAroundBlock || opts.forceReroute,
      firstStep: safeFirst,
      aliasedFrom: opts.aliasedFrom || null,
    });
    lastSpokenStep = msg;
    const chimeKind = (activeRoute.reroutedAroundBlock || opts.forceReroute) ? "reroute" : "turn";
    if (speakNow) voice.speak(msg, { chime: chimeKind });
    else voice.speak(msg, { silent: true });
  }

  function focusSearchFallback(reason) {
    if (dom.sidePanel.classList.contains("hidden")) {
      dom.sidePanel.classList.remove("hidden");
      dom.openPanelFab.classList.add("hidden");
    }
    dom.searchInput.focus();
    if (reason === "denied") showToast("Mic blocked — type a room name to search");
    else if (reason === "unsupported") showToast("Voice search unavailable — type to search");
  }

  function handleVoiceCommand(rawPhrase, meta = {}) {
    if (!voice || !graph) return;
    const parsed = voice.parseVoiceCommand(rawPhrase, graph.nodes, {
      currentNode: graph.nodes[fromId] || null,
    });
    if (!parsed || parsed.type === "empty") return;

    if (parsed.type === "chimes") {
      voice.setChimesEnabled(parsed.enabled);
      return;
    }
    if (parsed.type === "voice") {
      voice.setVoiceEnabled(parsed.enabled);
      return;
    }
    if (parsed.type === "repeat") {
      voice.repeatLast(lastSpokenStep);
      return;
    }
    if (parsed.type === "reroute") {
      if (parsed.mode) {
        routeMode = parsed.mode;
        dom.accCheck.checked = routeMode === "step_free";
        dom.modeBtns.forEach((b) => b.classList.toggle("active", b.dataset.mode === routeMode));
      }
      runRoute({ speak: true, forceReroute: true });
      return;
    }
    if (parsed.type === "mode") {
      routeMode = parsed.mode;
      dom.accCheck.checked = Boolean(parsed.accessible);
      dom.modeBtns.forEach((b) => b.classList.toggle("active", b.dataset.mode === routeMode));
      runRoute({ speak: true });
      return;
    }
    if (parsed.type === "route") {
      if (parsed.fromId && graph.nodes[parsed.fromId]) {
        dom.fromSelect.value = parsed.fromId;
        fromId = parsed.fromId;
      }
      if (parsed.mode) {
        routeMode = parsed.mode;
        dom.accCheck.checked = routeMode === "step_free";
        dom.modeBtns.forEach((b) => b.classList.toggle("active", b.dataset.mode === routeMode));
      }
      if (parsed.toId && graph.nodes[parsed.toId]) {
        dom.toSelect.value = parsed.toId;
        toId = parsed.toId;
        if (parsed.isRestricted) {
          runRoute({ speak: true });
          showToast(voice.RESTRICTED_LABEL);
          return;
        }
        runRoute({ speak: true, aliasedFrom: parsed.aliasedFrom });
        if (meta.fromChip && window.matchMedia("(max-width: 820px)").matches) {
          dom.sidePanel.classList.add("hidden");
          dom.openPanelFab.classList.remove("hidden");
        }
        return;
      }
    }

    // Fallback: filter room list & map using spoken text
    const query = parsed.query || parsed.transcript || "";
    searchQ = query;
    dom.searchInput.value = query;
    renderRoomList();
    renderMap();
    const hits = getFilteredNodes();
    if (dom.sidePanel.classList.contains("hidden")) {
      dom.sidePanel.classList.remove("hidden");
      dom.openPanelFab.classList.add("hidden");
    }
    if (hits.length === 1 && !isRedactedNode(hits[0])) {
      dom.toSelect.value = hits[0].id;
      runRoute({ speak: true });
    } else if (hits.length > 0) {
      voice.speak(`Found ${hits.length} matching room${hits.length === 1 ? "" : "s"} for ${query}.`, { chime: "turn" });
    } else {
      voice.speak(`No rooms matched ${query}. Try saying a room code like C-43 or Nearest lift.`, { chime: "reroute" });
    }
  }

  function el(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function showToast(msg, ms = 2600) {
    dom.toast.textContent = msg;
    dom.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => dom.toast.classList.add("hidden"), ms);
  }

  function edgeKey(a, b) {
    return [a, b].sort().join("|");
  }

  function matchCategory(node, cat) {
    if (cat === "all") return true;
    const t = `${node.roomType || ""} ${node.name || ""}`.toLowerCase();
    if (cat === "lecture") return t.includes("lecture");
    if (cat === "lab") return t.includes("lab");
    if (cat === "staff") return t.includes("staff");
    if (cat === "hub") return node.block === "Central Hubs" || node.block === "G-Block" || t.includes("lift") || t.includes("board") || t.includes("meeting");
    if (cat === "toilet") return t.includes("toilet") || t.includes("ladies") || t.includes("gents");
    return true;
  }

  function getFilteredNodes() {
    const q = searchQ.trim().toLowerCase();
    const qComp = q.replace(/[^a-z0-9]/g, "");
    return Object.values(graph.nodes)
      .filter((n) => !n.isJunction)
      .filter((n) => matchCategory(n, category))
      .filter((n) => {
        if (!q) return true;
        const hay = `${n.id} ${n.name} ${n.shortName} ${n.block} ${n.roomType} ${n.description}`.toLowerCase();
        if (hay.includes(q)) return true;
        if (qComp.length >= 2) {
          const codeHay = `${n.id} ${n.shortName || ""}`.toLowerCase().replace(/[^a-z0-9]/g, "");
          if (codeHay.includes(qComp)) return true;
        }
        return false;
      })
      .sort((a, b) => a.shortName.localeCompare(b.shortName));
  }

  /* ---------- Bearing & Turn-by-Turn ---------- */
  function bearingDeg(a, b) {
    const dx = (b.x - a.x) * 1.024;
    const dy = (b.y - a.y) * 0.768;
    let deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    return deg;
  }

  function turnWord(prevBrg, nextBrg) {
    const diff = ((nextBrg - prevBrg + 540) % 360) - 180;
    const ad = Math.abs(diff);
    if (ad < 26) return "Continue straight";
    if (ad < 105) return diff > 0 ? "Turn right" : "Turn left";
    if (ad < 155) return diff > 0 ? "Sharp right" : "Sharp left";
    return "Turn around";
  }

  /* Display-only route simplification + subtle quadratic Bézier corner fillet.
     Does NOT modify Dijkstra path, dist_m, blocked-edge checks, or turn steps! */
  function buildSmoothRoutePath(pathIds, nodes) {
    if (!pathIds || pathIds.length < 2) return "";
    const raw = pathIds.map((id) => ({ x: nodes[id].x, y: nodes[id].y }));

    // 1. Simplify redundant near-collinear pass-through points (|turn| < 12 deg)
    const pts = [raw[0]];
    for (let i = 1; i < raw.length - 1; i++) {
      const a = pts[pts.length - 1];
      const b = raw[i];
      const c = raw[i + 1];
      const diff = Math.abs(((bearingDeg(b, c) - bearingDeg(a, b) + 540) % 360) - 180);
      if (diff >= 12) pts.push(b);
    }
    pts.push(raw[raw.length - 1]);

    if (pts.length === 2) {
      return `M ${pts[0].x},${pts[0].y} L ${pts[1].x},${pts[1].y}`;
    }

    // 2. Round genuine corners gently with quadratic Bézier curves
    let d = `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const prev = pts[i - 1];
      const cur = pts[i];
      const next = pts[i + 1];
      const v1x = prev.x - cur.x;
      const v1y = prev.y - cur.y;
      const v2x = next.x - cur.x;
      const v2y = next.y - cur.y;
      const l1 = Math.hypot(v1x, v1y);
      const l2 = Math.hypot(v2x, v2y);
      const r = Math.min(14, l1 * 0.3, l2 * 0.3);
      if (r < 2) {
        d += ` L ${cur.x.toFixed(1)},${cur.y.toFixed(1)}`;
        continue;
      }
      const p1x = cur.x + (v1x / l1) * r;
      const p1y = cur.y + (v1y / l1) * r;
      const p2x = cur.x + (v2x / l2) * r;
      const p2y = cur.y + (v2y / l2) * r;
      d += ` L ${p1x.toFixed(1)},${p1y.toFixed(1)} Q ${cur.x.toFixed(1)},${cur.y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}`;
    }
    const last = pts[pts.length - 1];
    d += ` L ${last.x.toFixed(1)},${last.y.toFixed(1)}`;
    return d;
  }

  /* ---------- Weighted Dijkstra w/ Blocked Edges & Closures ---------- */
  function dijkstra(startId, goalId, mode, forceStepFree) {
    const nodes = graph.nodes;
    if (!nodes[startId] || !nodes[goalId]) return null;
    if (startId === goalId) return { path: [startId], dist: 0, steps: [], stairsUsed: 0, reroutedAroundBlock: false };

    const effMode = forceStepFree ? "step_free" : mode;
    const compute = (ignoreBlocks) => {
      const dist = {};
      const real = {};
      const prev = {};
      const prevEdge = {};
      const unvisited = new Set(Object.keys(nodes));
      for (const id of unvisited) { dist[id] = Infinity; real[id] = Infinity; }
      dist[startId] = 0; real[startId] = 0;

      while (unvisited.size) {
        let u = null; let best = Infinity;
        for (const id of unvisited) if (dist[id] < best) { best = dist[id]; u = id; }
        if (!u || !Number.isFinite(best) || u === goalId) break;
        unvisited.delete(u);

        for (const e of nodes[u].edges || []) {
          const v = e.to;
          if (!unvisited.has(v)) continue;
          if (!ignoreBlocks && e.blocked) continue;
          // Allow arriving/starting at a closed room only if it is start/goal, avoid traversing closed rooms mid-route
          if (!ignoreBlocks && nodes[v].closed && v !== goalId && v !== startId) continue;

          const base = Number(e.dist_m) || 6;
          if (effMode === "step_free" && e.stairs) continue;
          let w = base;
          if (effMode === "balanced") w += (e.stairs ? 12 : 0) + (e.crowded ? 6 : 0);
          else if (effMode === "step_free") w += e.crowded ? 4 : 0;
          else w += e.stairs ? 1.5 : 0;

          const alt = dist[u] + w;
          if (alt < dist[v]) {
            dist[v] = alt;
            real[v] = real[u] + base;
            prev[v] = u;
            prevEdge[v] = e;
          }
        }
      }
      if (!Number.isFinite(dist[goalId])) return null;
      const path = [];
      const edgeSeq = [];
      let cur = goalId;
      while (cur !== undefined) {
        path.unshift(cur);
        if (cur === startId) break;
        edgeSeq.unshift(prevEdge[cur]);
        cur = prev[cur];
      }
      return { path, edgeSeq, dist: Math.round(real[goalId]) };
    };

    const res = compute(false);
    if (!res) return null;
    const ideal = compute(true);
    const reroutedAroundBlock = Boolean(
      ideal && (res.path.join(">") !== ideal.path.join(">")) && (graph.blockedEdges || []).length > 0
    );

    // Build concise visitor-friendly turn-by-turn steps (merge consecutive same-corridor segments)
    const rawSegs = [];
    let stairsUsed = 0;
    for (let i = 0; i < res.edgeSeq.length; i++) {
      const a = nodes[res.path[i]];
      const b = nodes[res.path[i + 1]];
      const e = res.edgeSeq[i];
      if (e.stairs) stairsUsed += 1;
      const brg = bearingDeg(a, b);
      const prevBrg = i > 0 ? bearingDeg(nodes[res.path[i - 1]], a) : brg;
      rawSegs.push({
        fromNode: a,
        toNode: b,
        edge: e,
        distM: Number(e.dist_m) || 6,
        brg,
        turn: i === 0 ? "start" : turnWord(prevBrg, brg),
        name: b.shortName || b.name || b.id,
        isJunction: Boolean(b.isJunction),
      });
    }

    const grouped = [];
    for (const seg of rawSegs) {
      const prev = grouped[grouped.length - 1];
      const canMerge = prev
        && prev.isJunction
        && seg.isJunction
        && !prev.edge.stairs
        && !seg.edge.stairs
        && prev.name === seg.name;
      if (canMerge) {
        prev.distM += seg.distM;
        prev.endBrg = seg.brg;
        prev.toNode = seg.toNode;
        prev.edge = seg.edge;
      } else {
        grouped.push({ ...seg, endBrg: seg.brg });
      }
    }

    const steps = grouped.map((g, i) => {
      const isLast = i === grouped.length - 1;
      const isWide = g.edge.corridor_type === "wide_3_66m";
      let label;
      if (g.edge.stairs) {
        label = `Take stairs to ${g.name}`;
      } else if (i === 0 && g.isJunction) {
        label = `Exit toward ${g.name}`;
      } else if (isLast && !g.isJunction) {
        label = grouped.length === 1 ? `Go to ${g.name}` : `Arrive at ${g.name}`;
      } else if (g.turn === "Continue straight" || i === 0) {
        label = g.isJunction ? `Continue along ${g.name}` : `Continue toward ${g.name}`;
      } else {
        label = g.isJunction ? `${g.turn} onto ${g.name}` : `${g.turn} into ${g.name}`;
      }
      const tag = g.edge.stairs ? " · stairs" : isWide ? " · 3.66m corridor" : "";
      return {
        distM: Math.round(g.distM),
        label,
        detail: `${Math.round(g.distM)} m${tag}`,
        targetId: g.toNode.id,
      };
    });

    return {
      path: res.path,
      dist: res.dist,
      steps,
      stairsUsed,
      mode: effMode,
      reroutedAroundBlock,
    };
  }

  /* ---------- Render Controls, Map & Room Card ---------- */
  function populateSelects() {
    const rooms = Object.values(graph.nodes)
      .filter((n) => !n.isJunction)
      .sort((a, b) => a.shortName.localeCompare(b.shortName));
    const prevF = fromId;
    const prevT = toId;
    dom.fromSelect.innerHTML = "";
    dom.toSelect.innerHTML = "";
    for (const r of rooms) {
      const tag = r.closed ? " [CLOSED]" : r.restricted ? " [RESTRICTED]" : "";
      dom.fromSelect.add(new Option(`${r.shortName} · ${r.block}${tag}`, r.id));
      dom.toSelect.add(new Option(`${r.shortName} · ${r.block}${tag}`, r.id));
    }
    fromId = graph.nodes[prevF] ? prevF : rooms[0]?.id;
    toId = graph.nodes[prevT] ? prevT : rooms[1]?.id;
    dom.fromSelect.value = fromId;
    dom.toSelect.value = toId;
  }

  function renderRoomList() {
    const list = getFilteredNodes();
    dom.roomCount.textContent = `${list.length}`;
    dom.roomList.innerHTML = "";
    for (const n of list) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "room-item";
      const left = document.createElement("span");
      const strong = document.createElement("strong");
      strong.textContent = n.shortName;
      const sub = document.createElement("span");
      sub.className = "room-item-sub";
      sub.textContent = `${n.block} · ${n.roomType}`;
      left.appendChild(strong);
      left.appendChild(sub);
      const right = document.createElement("span");
      if (n.closed) {
        const b = document.createElement("span");
        b.className = "badge badge-closed";
        b.textContent = "Closed";
        right.appendChild(b);
      }
      if (n.restricted) {
        if (right.childNodes.length) right.appendChild(document.createTextNode(" "));
        const b = document.createElement("span");
        b.className = "badge badge-rest";
        b.textContent = "Restricted";
        right.appendChild(b);
      }
      btn.appendChild(left);
      btn.appendChild(right);
      btn.addEventListener("click", () => selectRoom(n.id));
      li.appendChild(btn);
      dom.roomList.appendChild(li);
    }

    const blockedCount = (graph.blockedEdges || []).length;
    if (blockedCount > 0) {
      dom.closureBanner.textContent = `${blockedCount} corridor closure${blockedCount === 1 ? "" : "s"} active — routes automatically avoid blocked paths.`;
      dom.closureBanner.classList.remove("hidden");
    } else {
      dom.closureBanner.classList.add("hidden");
    }
    updateMapClosureAlert();
  }

  function updateMapClosureAlert() {
    if (!dom.mapClosureAlert || !graph) return;
    const blockedCount = (graph.blockedEdges || []).length;
    const isBlockedRoute = Boolean(fromId && toId && fromId !== toId && !activeRoute);
    const isRerouted = Boolean(activeRoute && activeRoute.reroutedAroundBlock);
    if (blockedCount > 0 || isBlockedRoute || isRerouted) {
      if (isBlockedRoute) {
        dom.mapClosureTitle.textContent = "Path blocked ahead";
        dom.mapClosureDesc.textContent = "Tap Alternate Route for an open bypass.";
      } else if (isRerouted) {
        dom.mapClosureTitle.textContent = "Rerouted around closure";
        dom.mapClosureDesc.textContent = "Showing an open alternate corridor.";
      } else {
        dom.mapClosureTitle.textContent = `${blockedCount} corridor${blockedCount === 1 ? "" : "s"} closed`;
        dom.mapClosureDesc.textContent = "Routes avoid closed paths automatically.";
      }
      dom.mapClosureAlert.classList.remove("hidden");
    } else {
      dom.mapClosureAlert.classList.add("hidden");
    }
  }

  function updateMapHereAndQr() {
    const n = graph?.nodes?.[fromId];
    if (!n) return;
    const short = n.shortName || fromId;
    if (dom.mapHerePill) dom.mapHerePill.textContent = `You are here · Floor 4 · ${short}`;
    if (dom.mapQrTitle) dom.mapQrTitle.textContent = `Share / Scan QR · ${short}`;
    const relUrl = `/loc/${encodeURIComponent(fromId)}?view=map`;
    if (dom.mapQrUrl) {
      dom.mapQrUrl.textContent = relUrl;
      dom.mapQrUrl.dataset.fullUrl = `${window.location.origin}${relUrl}`;
    }
    if (dom.mapQrImg) {
      dom.mapQrImg.src = `/api/qr/${encodeURIComponent(fromId)}.png?view=map`;
    }
  }

  function findBestMapQuickTarget(kind) {
    if (!graph?.nodes || !fromId) return null;
    const entries = Object.values(graph.nodes).filter((n) => !n.isJunction && n.id !== fromId);
    let cands = [];
    if (kind === "restroom") cands = entries.filter((n) => /toilet|restroom|washroom/i.test(`${n.roomType || ""} ${n.name || ""}`));
    else if (kind === "lift") cands = entries.filter((n) => n.id === "LIFT" || /lift|elevator/i.test(`${n.roomType || ""} ${n.name || ""}`));
    else if (kind === "exit") cands = ["COURTYARD", "LIFT", "AB-04"].filter((id) => id !== fromId && graph.nodes[id]).map((id) => graph.nodes[id]);
    else if (kind === "hall") cands = ["G-04", "MEETING_HALL", "COURTYARD"].filter((id) => id !== fromId && graph.nodes[id]).map((id) => graph.nodes[id]);
    let bestId = null;
    let bestDist = Infinity;
    for (const c of cands) {
      const r = dijkstra(fromId, c.id, routeMode, dom.accCheck.checked);
      if (r && r.dist < bestDist) {
        bestDist = r.dist;
        bestId = c.id;
      }
    }
    return bestId || cands[0]?.id || null;
  }

  // Explicit label offsets so tight neighboring rooms never overlap on the 2D floor plan
  const LABEL_OFFSETS = {
    "B-41B": { dx: 16, dy: -9, anchor: "start" },
    "B-41A": { dx: 16, dy: 13, anchor: "start" },
    "E-41B": { dx: -16, dy: -9, anchor: "end" },
    "E-41A": { dx: -16, dy: 13, anchor: "end" },
    "COURTYARD": { dx: 0, dy: -21, anchor: "middle" },
    "G-04": { dx: 0, dy: 27, anchor: "middle" },
    "LIFT": { dx: 0, dy: -18, anchor: "middle" },
    "MEETING_HALL": { dx: 0, dy: -18, anchor: "middle" },
  };

  function renderMap() {
    const nodes = graph.nodes;
    if (dom.svgCorridors) dom.svgCorridors.innerHTML = "";
    dom.svgEdges.innerHTML = "";
    dom.svgNodes.innerHTML = "";

    const drawn = new Set();
    const blockedMidpoints = [];
    for (const [id, n] of Object.entries(nodes)) {
      for (const e of n.edges || []) {
        const key = edgeKey(id, e.to);
        if (drawn.has(key)) continue;
        drawn.add(key);
        const t = nodes[e.to];
        if (!t) continue;
        const isSpur = Boolean(e.isSpur);
        const isCustomLink = Boolean(n.isCustom || t.isCustom);

        // 1. Highlight empty walkable 3.66m & courtyard corridors beneath route/pins
        if (dom.svgCorridors && !isSpur && !isCustomLink && !e.stairs) {
          el("line", {
            x1: n.x, y1: n.y, x2: t.x, y2: t.y,
            class: e.blocked ? "corridor-band is-blocked" : "corridor-band",
          }, dom.svgCorridors);
          if (!e.blocked) {
            el("line", {
              x1: n.x, y1: n.y, x2: t.x, y2: t.y,
              class: "corridor-center",
            }, dom.svgCorridors);
          }
        }

        // 2. Render doorway spurs, stairs, and active closure barricades
        if (e.blocked) {
          el("line", { x1: n.x, y1: n.y, x2: t.x, y2: t.y, class: "edge-blocked" }, dom.svgEdges);
          blockedMidpoints.push({ x: (n.x + t.x) / 2, y: (n.y + t.y) / 2 });
        } else if (e.stairs) {
          el("line", { x1: n.x, y1: n.y, x2: t.x, y2: t.y, class: "edge-line edge-stairs" }, dom.svgEdges);
        } else if (isSpur || isCustomLink || !dom.svgCorridors) {
          el("line", { x1: n.x, y1: n.y, x2: t.x, y2: t.y, class: isSpur ? "edge-spur" : "edge-line" }, dom.svgEdges);
        }
      }
    }
    for (const bp of blockedMidpoints) {
      const x = el("text", { x: bp.x, y: bp.y, class: "edge-block-x" }, dom.svgEdges);
      x.textContent = "×";
    }

    // Active Route Path (display-only simplified + smoothed; Dijkstra & dist_m remain exact!)
    if (activeRoute && activeRoute.path.length >= 2) {
      dom.svgRoute.setAttribute("d", buildSmoothRoutePath(activeRoute.path, nodes));
    } else {
      dom.svgRoute.setAttribute("d", "");
    }

    // Visible room set for category/search highlight
    const matchedIds = new Set(getFilteredNodes().map((n) => n.id));
    const ordered = Object.values(nodes).sort((a, b) => Number(Boolean(b.isJunction)) - Number(Boolean(a.isJunction)));

    for (const n of ordered) {
      const g = el("g", { class: "node-g", "data-id": n.id }, dom.svgNodes);
      const t = el("title", null, g);
      t.textContent = `${n.name} (${n.block})`;

      const isEnd = n.id === fromId || n.id === toId;
      const r = isEnd ? 15 : n.isJunction ? (n.isHub ? 6.5 : 3.5) : 11;
      const cls = ["node-dot"];
      if (n.isJunction) cls.push(n.isHub ? "junction" : "junction-minor");
      if (n.id === fromId) cls.push("start");
      else if (n.id === toId) cls.push("dest");
      else if (n.closed) cls.push("closed");
      else if (n.restricted) cls.push("restricted");
      if (!n.isJunction && !matchedIds.has(n.id) && !isEnd) cls.push("dim");

      el("ellipse", { cx: n.x, cy: n.y, rx: (r * 0.75).toFixed(1), ry: r, class: cls.join(" ") }, g);

      if (!n.isJunction && (matchedIds.has(n.id) || isEnd || n.closed || n.restricted)) {
        const off = LABEL_OFFSETS[n.id];
        const lx = off ? n.x + off.dx : n.x;
        const ly = off ? n.y + off.dy : n.y - r - 6;
        const anchor = off ? off.anchor : "middle";
        const lbl = el("text", { x: lx, y: ly, "text-anchor": anchor, class: "node-lbl" }, g);
        lbl.textContent = n.shortName.length > 13 ? n.shortName.slice(0, 13) : n.shortName;
      }

      g.addEventListener("click", (ev) => {
        ev.stopPropagation();
        selectRoom(n.id);
      });
    }
  }

  function selectRoom(id) {
    const n = graph.nodes[id];
    if (!n) return;
    selectedId = id;
    dom.rcBlock.textContent = `${n.block} · ${n.roomType}`;
    dom.rcTitle.textContent = n.name;
    dom.rcBadges.innerHTML = "";
    if (n.closed) dom.rcBadges.innerHTML += '<span class="badge badge-closed">Closed</span>';
    if (n.restricted) dom.rcBadges.innerHTML += '<span class="badge badge-rest">Restricted · Redacted</span>';
    if (n.isCustom) dom.rcBadges.innerHTML += '<span class="badge badge-custom">Custom</span>';
    dom.rcDesc.textContent = n.description || "";
    if (n.publicNote) {
      dom.rcNote.textContent = n.publicNote;
      dom.rcNote.classList.remove("hidden");
    } else {
      dom.rcNote.classList.add("hidden");
    }
    dom.rcTourLink.href = `/tour?start=${encodeURIComponent(id)}`;
    dom.roomCard.classList.remove("hidden");
  }

  function renderTurnSteps() {
    dom.turnList.innerHTML = "";
    if (!activeRoute) return;
    if (activeRoute.steps.length === 0) {
      const li = document.createElement("li");
      li.textContent = "You are already at your destination.";
      dom.turnList.appendChild(li);
      return;
    }
    activeRoute.steps.forEach((st, idx) => {
      const stepSecs = Math.max(1, Math.round((st.distM || 6) / walkSpeedMps));
      const li = document.createElement("li");
      const stBold = document.createElement("strong");
      stBold.textContent = st.label;
      const stMeta = document.createElement("span");
      stMeta.textContent = `(${st.detail} · ~${stepSecs} s)`;
      li.appendChild(stBold);
      li.appendChild(document.createTextNode(" "));
      li.appendChild(stMeta);
      li.style.cursor = "pointer";
      li.title = "Click to hear this step";
      li.addEventListener("click", () => {
        if (!voice) return;
        const nextNode = graph?.nodes?.[st.targetId || activeRoute.path[idx + 1]];
        if (isRedactedNode(nextNode)) {
          voice.announceRestricted({ chime: "reroute" });
        } else {
          const isLast = idx === activeRoute.steps.length - 1;
          voice.speak(`${st.label}. ${st.detail.replace(/·/g, ",")}`, { chime: isLast ? "arrival" : "turn" });
        }
      });
      dom.turnList.appendChild(li);
    });
  }

  function runRoute(opts = {}) {
    fromId = dom.fromSelect.value;
    toId = dom.toSelect.value;
    const forceAcc = dom.accCheck.checked;
    activeRoute = dijkstra(fromId, toId, routeMode, forceAcc);
    dom.routeSummary.classList.remove("hidden");
    dom.turnList.innerHTML = "";
    dom.sumNotice.classList.add("hidden");

    if (!activeRoute) {
      dom.sumDist.textContent = "—";
      dom.sumTime.textContent = "No path";
      dom.sumTag.textContent = "Blocked";
      dom.sumNotice.textContent = forceAcc
        ? "No accessible (step-free) route with current closures. Try unchecking Accessible or check Admin closures."
        : "No open route between these rooms due to active corridor/room closures.";
      dom.sumNotice.classList.remove("hidden");
    } else {
      dom.sumDist.textContent = `${activeRoute.dist} m`;
      const secs = Math.max(0, Math.round(activeRoute.dist / walkSpeedMps));
      const etaTxt = secs < 60 ? `~${secs} s` : `~${Math.floor(secs / 60)}m ${secs % 60}s`;
      dom.sumTime.textContent = `${etaTxt} @ ${walkSpeedMps.toFixed(1)} m/s`;
      dom.sumTag.textContent = activeRoute.mode === "step_free" ? "Step-Free" : activeRoute.mode === "balanced" ? "Balanced" : "Fastest";

      if (activeRoute.reroutedAroundBlock) {
        dom.sumNotice.textContent = "Rerouted automatically around active corridor closure(s).";
        dom.sumNotice.classList.remove("hidden");
      } else if (graph.nodes[toId]?.closed) {
        dom.sumNotice.textContent = "Destination room is currently marked CLOSED.";
        dom.sumNotice.classList.remove("hidden");
      }
      renderTurnSteps();
    }
    renderMap();
    updateMapHereAndQr();
    updateMapClosureAlert();
    announceRouteResult({
      speak: opts.speak !== undefined ? opts.speak : initialBootDone,
      forceReroute: Boolean(opts.forceReroute),
      aliasedFrom: opts.aliasedFrom || null,
    });
  }

  /* ---------- Pan & Zoom ---------- */
  function applyTransform() {
    dom.svg.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
  }
  function wirePanZoom() {
    dom.zoomInBtn.onclick = () => { scale = Math.min(4, scale * 1.25); applyTransform(); };
    dom.zoomOutBtn.onclick = () => { scale = Math.max(0.7, scale / 1.25); applyTransform(); };
    dom.zoomResetBtn.onclick = () => { scale = 1; tx = 0; ty = 0; applyTransform(); };
    dom.viewport.addEventListener("wheel", (e) => {
      e.preventDefault();
      scale = Math.max(0.7, Math.min(4, scale * (e.deltaY < 0 ? 1.14 : 0.88)));
      applyTransform();
    }, { passive: false });
    dom.viewport.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".node-g")) return;
      dragStart = { x: e.clientX, y: e.clientY, tx, ty };
      dom.viewport.setPointerCapture(e.pointerId);
    });
    dom.viewport.addEventListener("pointermove", (e) => {
      if (!dragStart) return;
      tx = dragStart.tx + (e.clientX - dragStart.x);
      ty = dragStart.ty + (e.clientY - dragStart.y);
      applyTransform();
    });
    dom.viewport.addEventListener("pointerup", () => { dragStart = null; });
    dom.viewport.addEventListener("pointercancel", () => { dragStart = null; });
  }

  /* ---------- Offline & Event Wiring ---------- */
  function updateNetStatus(usingCache = false) {
    const offline = !navigator.onLine || usingCache;
    if (offline) {
      dom.netBannerText.textContent = usingCache
        ? "Offline / low-signal mode — loaded cached Floor-4 map & routes"
        : "Offline detected — using cached Floor-4 map & routes";
      dom.netBanner.classList.remove("hidden");
      document.body.classList.add("is-offline");
    } else {
      dom.netBanner.classList.add("hidden");
      document.body.classList.remove("is-offline");
    }
    if (dom.mapStatusChip) dom.mapStatusChip.classList.toggle("is-offline", offline);
    if (dom.mapStatusText) dom.mapStatusText.textContent = offline ? "Works offline" : "Live";
  }

  function registerSW() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    window.addEventListener("offline", () => updateNetStatus(false));
    window.addEventListener("online", () => updateNetStatus(false));
  }

  function syncSearchClearBtn() {
    if (dom.searchClearBtn && dom.searchInput) {
      dom.searchClearBtn.classList.toggle("hidden", !dom.searchInput.value.trim());
    }
  }

  function wireControls() {
    dom.searchInput.addEventListener("input", () => {
      searchQ = dom.searchInput.value;
      syncSearchClearBtn();
      renderRoomList();
      renderMap();
    });
    if (dom.searchClearBtn) {
      dom.searchClearBtn.addEventListener("click", () => {
        dom.searchInput.value = "";
        searchQ = "";
        syncSearchClearBtn();
        renderRoomList();
        renderMap();
        dom.searchInput.focus();
      });
    }
    if (voice && dom.searchVoiceBtn) {
      voice.bindSearchMic(
        { input: dom.searchInput, button: dom.searchVoiceBtn },
        {
          onInput: () => {
            searchQ = dom.searchInput.value;
            syncSearchClearBtn();
            if (graph) {
              renderRoomList();
              renderMap();
            }
          },
          onFinal: () => {
            searchQ = dom.searchInput.value;
            syncSearchClearBtn();
            if (graph) {
              renderRoomList();
              renderMap();
            }
          },
          onFallback: (_reason, msg) => {
            showToast(msg || "Type a room name to search");
          },
        }
      );
    }
    dom.catChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        category = chip.dataset.cat;
        dom.catChips.forEach((c) => c.classList.toggle("active", c === chip));
        renderRoomList();
        renderMap();
      });
    });

    dom.mapQuickChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const dest = findBestMapQuickTarget(chip.dataset.quick);
        if (!dest) return showToast("No matching open spot found");
        dom.toSelect.value = dest;
        runRoute({ speak: true });
        showToast(`Route set to ${graph.nodes[dest]?.shortName || dest}`);
      });
    });

    const setProposalOpen = (open) => {
      if (!dom.mapProposalCard || !dom.mapProposalBtn) return;
      dom.mapProposalCard.classList.toggle("hidden", !open);
      dom.mapProposalBtn.setAttribute("aria-pressed", String(open));
      if (open && graph?.nodes) {
        const all = Object.values(graph.nodes);
        if (dom.mpNodesCount) dom.mpNodesCount.textContent = String(all.length);
        if (dom.mpRoomsCount) dom.mpRoomsCount.textContent = String(all.filter((n) => !n.isJunction).length);
      }
    };
    dom.mapProposalBtn?.addEventListener("click", () => {
      const open = dom.mapProposalCard?.classList.contains("hidden");
      setProposalOpen(open);
      if (open && dom.mapEmergencyCard && dom.mapEmergencyBtn) {
        dom.mapEmergencyCard.classList.add("hidden");
        dom.mapEmergencyBtn.setAttribute("aria-pressed", "false");
      }
    });
    dom.mapProposalClose?.addEventListener("click", () => setProposalOpen(false));
    dom.mapProposalReset?.addEventListener("click", () => setProposalOpen(false));

    const setEmergencyOpen = (open) => {
      if (!dom.mapEmergencyCard || !dom.mapEmergencyBtn) return;
      dom.mapEmergencyCard.classList.toggle("hidden", !open);
      dom.mapEmergencyBtn.setAttribute("aria-pressed", String(open));
      if (open) setProposalOpen(false);
    };
    dom.mapEmergencyBtn?.addEventListener("click", () => setEmergencyOpen(dom.mapEmergencyCard?.classList.contains("hidden")));
    dom.mapEmergencyClose?.addEventListener("click", () => setEmergencyOpen(false));
    dom.emgBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const want = btn.dataset.emgTarget;
        let dest = null;
        if (want === "stairwell") {
          const cands = ["J_NW", "J_NE"].filter((id) => graph?.nodes?.[id]);
          let bestDist = Infinity;
          for (const cid of cands) {
            const r = dijkstra(fromId, cid, "fastest", false);
            if (r && r.dist < bestDist) { bestDist = r.dist; dest = cid; }
          }
          dest = dest || cands[0] || null;
        } else if (graph?.nodes?.[want]) {
          dest = want;
        }
        if (!dest) return showToast("No open exit path available");
        routeMode = want === "LIFT" ? "step_free" : "fastest";
        dom.accCheck.checked = routeMode === "step_free";
        dom.modeBtns.forEach((b) => b.classList.toggle("active", b.dataset.mode === routeMode));
        dom.toSelect.value = dest;
        setEmergencyOpen(false);
        runRoute({ speak: true });
        showToast(`Safety route to ${graph.nodes[dest]?.shortName || dest}`, 3200);
      });
    });

    window.addEventListener("beforeinstallprompt", (ev) => {
      ev.preventDefault();
      deferredInstallPrompt = ev;
      dom.mapPwaInstallBtn?.classList.remove("hidden");
    });
    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      dom.mapPwaInstallBtn?.classList.add("hidden");
      showToast("Navi360 installed for offline access");
    });
    dom.mapPwaInstallBtn?.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice.catch(() => {});
      deferredInstallPrompt = null;
      dom.mapPwaInstallBtn.classList.add("hidden");
    });

    dom.mapAltRouteBtn?.addEventListener("click", () => {
      routeMode = routeMode === "step_free" ? "fastest" : "step_free";
      dom.accCheck.checked = routeMode === "step_free";
      dom.modeBtns.forEach((b) => b.classList.toggle("active", b.dataset.mode === routeMode));
      runRoute({ speak: true, forceReroute: true });
      showToast(`Alternate ${routeMode === "step_free" ? "step-free" : "fastest"} route ready`);
    });

    const setQrOpen = (open) => {
      if (!dom.mapQrSheet || !dom.mapShareQrBtn) return;
      dom.mapQrSheet.classList.toggle("hidden", !open);
      dom.mapShareQrBtn.setAttribute("aria-expanded", String(open));
    };
    dom.mapShareQrBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      setQrOpen(dom.mapQrSheet?.classList.contains("hidden"));
    });
    dom.mapQrClose?.addEventListener("click", () => setQrOpen(false));
    dom.mapQrCopy?.addEventListener("click", async () => {
      const url = dom.mapQrUrl?.dataset.fullUrl || `${window.location.origin}/loc/${encodeURIComponent(fromId)}?view=map`;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(url);
          showToast("Link copied to clipboard");
          return;
        }
      } catch {}
      showToast(url, 3200);
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest("#mapQrSheet") && !e.target.closest("#mapShareQrBtn")) setQrOpen(false);
    });
    dom.modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        routeMode = btn.dataset.mode;
        dom.accCheck.checked = routeMode === "step_free";
        dom.modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
        runRoute();
      });
    });
    dom.accCheck.addEventListener("change", () => {
      if (dom.accCheck.checked) routeMode = "step_free";
      else if (routeMode === "step_free") routeMode = "fastest";
      dom.modeBtns.forEach((b) => b.classList.toggle("active", b.dataset.mode === routeMode));
      runRoute();
    });
    dom.routeBtn.addEventListener("click", () => runRoute({ speak: true }));
    dom.fromSelect.addEventListener("change", () => runRoute({ speak: true }));
    dom.toSelect.addEventListener("change", () => runRoute({ speak: true }));

    const applyWalkSpeed = (next, persist = true) => {
      const clamped = Math.max(0.5, Math.min(4.5, Math.round(Number(next) * 10) / 10));
      if (!Number.isFinite(clamped)) return walkSpeedMps;
      walkSpeedMps = clamped;
      if (persist) {
        try { localStorage.setItem(SPEED_KEY, String(clamped)); } catch {}
      }
      if (dom.walkSpeedVal) dom.walkSpeedVal.textContent = speedLabelFor(clamped);
      if (dom.walkSpeedSlider) dom.walkSpeedSlider.value = String(clamped);
      dom.speedBtns.forEach((b) => b.classList.toggle("active", Math.abs(parseFloat(b.dataset.speed) - clamped) < 0.05));
      if (activeRoute) {
        const secs = Math.max(0, Math.round(activeRoute.dist / walkSpeedMps));
        const etaTxt = secs < 60 ? `~${secs} s` : `~${Math.floor(secs / 60)}m ${secs % 60}s`;
        dom.sumTime.textContent = `${etaTxt} @ ${walkSpeedMps.toFixed(1)} m/s`;
        renderTurnSteps();
      }
      return walkSpeedMps;
    };
    dom.speedBtns.forEach((btn) => btn.addEventListener("click", () => applyWalkSpeed(btn.dataset.speed, true)));
    if (dom.walkSpeedSlider) dom.walkSpeedSlider.addEventListener("input", () => applyWalkSpeed(dom.walkSpeedSlider.value, true));
    window.addEventListener("storage", (ev) => {
      if (ev.key === SPEED_KEY && ev.newValue) applyWalkSpeed(ev.newValue, false);
    });
    applyWalkSpeed(walkSpeedMps, false);
    setWalkSpeedFn = applyWalkSpeed;
    dom.openTourFromStart.addEventListener("click", () => {
      location.href = `/tour?start=${encodeURIComponent(dom.fromSelect.value)}`;
    });

    dom.rcClose.onclick = () => dom.roomCard.classList.add("hidden");
    dom.rcSetStart.onclick = () => {
      if (!selectedId || graph.nodes[selectedId]?.isJunction) return;
      dom.fromSelect.value = selectedId;
      dom.roomCard.classList.add("hidden");
      runRoute();
    };
    dom.rcSetDest.onclick = () => {
      if (!selectedId || graph.nodes[selectedId]?.isJunction) return;
      dom.toSelect.value = selectedId;
      dom.roomCard.classList.add("hidden");
      runRoute();
    };

    dom.togglePanelBtn.onclick = () => {
      dom.sidePanel.classList.add("hidden");
      dom.openPanelFab.classList.remove("hidden");
    };
    dom.openPanelFab.onclick = () => {
      dom.sidePanel.classList.remove("hidden");
      dom.openPanelFab.classList.add("hidden");
    };
    if (window.matchMedia("(max-width: 820px)").matches) {
      dom.sidePanel.classList.add("hidden");
      dom.openPanelFab.classList.remove("hidden");
    }

    if (dom.mapMoreBtn && dom.mapMoreDrawer) {
      const setMoreOpen = (open) => {
        dom.mapMoreDrawer.classList.toggle("hidden", !open);
        dom.mapMoreBtn.setAttribute("aria-expanded", String(open));
      };
      dom.mapMoreBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        setMoreOpen(dom.mapMoreDrawer.classList.contains("hidden"));
      });
      dom.mapMoreCloseBtn?.addEventListener("click", () => setMoreOpen(false));
      document.addEventListener("click", (e) => {
        if (!e.target.closest(".map-more-wrap")) setMoreOpen(false);
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") setMoreOpen(false);
      });
    }

    if (voice) {
      voice.bindBar(
        {
          micBtn: dom.voiceMicBtn,
          voiceBtn: dom.voiceToggleBtn,
          chimesBtn: dom.voiceChimesBtn,
          repeatBtn: dom.voiceRepeatBtn,
          caption: dom.voiceCaption,
          chips: dom.voiceChips,
        },
        {
          onCommand: handleVoiceCommand,
          onFallback: focusSearchFallback,
          onRepeat: () => voice.repeatLast(lastSpokenStep),
        }
      );
    }
  }

  async function init() {
    registerSW();
    wirePanZoom();
    wireControls();

    let usingCache = false;
    try {
      const res = await fetch("/api/floor4", { cache: "no-store" });
      if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
      graph = await res.json();
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(graph)); } catch {}
    } catch {
      const saved = localStorage.getItem(CACHE_KEY);
      if (!saved) {
        updateNetStatus(true);
        showToast("Offline and no cached map found yet.");
        return;
      }
      graph = JSON.parse(saved);
      usingCache = true;
    }
    updateNetStatus(usingCache);

    const params = new URLSearchParams(location.search);
    const qFrom = params.get("from");
    const qTo = params.get("to");
    if (qFrom && graph.nodes[qFrom]) fromId = qFrom;
    if (qTo && graph.nodes[qTo]) toId = qTo;

    if (voice) voice.indexNodesForRedaction(graph.nodes);

    populateSelects();
    renderRoomList();
    runRoute({ speak: false });
    initialBootDone = true;

    if (params.get("qr") === "1" && graph.nodes[fromId]) {
      const checkedNode = graph.nodes[fromId];
      if (dom.mapMoreDrawer && dom.mapMoreBtn) {
        dom.mapMoreDrawer.classList.add("hidden");
        dom.mapMoreBtn.setAttribute("aria-expanded", "false");
      }
      if (isRedactedNode(checkedNode)) {
        showToast("Restricted area");
        if (voice) voice.announceRestricted({ chime: "qr" });
      } else {
        showToast(`You are at ${checkedNode.shortName}`);
        if (voice) voice.speak(`Checked in at ${safeLabelForVoice(checkedNode)}.`, { chime: "qr" });
      }
    }
    window.__viitMap = {
      getRoute: () => activeRoute,
      runRoute,
      selectRoom,
      handleVoiceCommand,
      setWalkSpeed: (v) => setWalkSpeedFn(v, true),
      getWalkSpeed: () => walkSpeedMps,
    };
  }

  init();
})();

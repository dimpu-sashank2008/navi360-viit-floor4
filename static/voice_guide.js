/* Navi360 Offline Voice Assistant, Audio Cues & Voice Search (Zero External CDNs)
 * Attaches window.NaviVoice for use on /map and / (3D + 360 Split Navigator).
 * - Web Audio API chimes: turn, reroute/closure, arrival, qr (respects Mute Chimes)
 * - Web Speech speechSynthesis: friendly concise turns, voiceschanged, safe cancel/queue
 * - SpeechRecognition / webkitSpeechRecognition: states, fallback, safe resume/cleanup
 * - Strict redaction guard: never speaks/transcribes internalNote or suppressed coords
 */
(function (global) {
  "use strict";

  const PREFS_KEY = "viit4f_voice_prefs_v1";
  const RESTRICTED_LABEL = "Restricted area";

  const DEFAULT_PREFS = {
    voiceEnabled: true,
    chimesEnabled: true,
  };

  // Match raw geographic coordinates (e.g. campus lat/lng ~17.71, 83.16 or any high-precision pair)
  const COORD_PAIR_RE = /[-+]?\d{1,3}\.\d{3,}\s*[,;/\s]\s*[-+]?\d{1,3}\.\d{3,}/g;
  const LAT_LNG_LABEL_RE = /\b(?:lat(?:itude)?|lng|lon(?:gitude)?|coords?|coordinates?)\s*[:=]\s*[-+]?\d+(?:\.\d+)?(?:\s*[,;/]\s*[-+]?\d+(?:\.\d+)?)?/gi;
  const CAMPUS_COORD_RE = /\b(?:17\.\d{3,}|83\.\d{3,})\b/g;
  const INTERNAL_KEY_RE = /\binternal\s*note\b\s*[:=]?\s*[^\n.;]*/gi;

  const ROOM_ALIASES = [
    { match: /\b(?:board\s*room|boardroom)\b/i, ids: ["G-04"], label: "G-04" },
    { match: /\b(?:meeting\s*hall|conference\s*(?:hall|room))\b/i, ids: ["MEETING_HALL", "G-04"], label: "Meeting Hall" },
    { match: /\b(?:nearest|closest)?\s*(?:lift|elevator|step[\s-]*free\s*access)\b/i, ids: ["LIFT"], label: "Lift", forceStepFree: true },
    { match: /\b(?:kalam(?:\s*center|\s*centre)?|abdul\s*kalam|g[\s-]*0?4)\b/i, ids: ["G-04"], label: "G-04" },
    { match: /\b(?:courtyard|atrium|center\s*court|centre\s*court)\b/i, ids: ["COURTYARD"], label: "Courtyard" },
    { match: /\b(?:programming(?:\s*hall)?|ab[\s-]*0?4)\b/i, ids: ["AB-04"], label: "AB-04" },
    { match: /\b(?:drawing(?:\s*hall)?|ef[\s-]*0?4)\b/i, ids: ["EF-04"], label: "EF-04" },
    { match: /\b(?:circuits?\s*lab)\b/i, ids: ["C-41"], label: "C-41" },
    { match: /\b(?:measurements?\s*lab)\b/i, ids: ["C-42"], label: "C-42" },
    { match: /\b(?:control(?:\s*systems?)?\s*lab)\b/i, ids: ["C-43"], label: "C-43" },
    { match: /\b(?:it\s*staff)\b/i, ids: ["A-41"], label: "A-41" },
    { match: /\b(?:mca\s*staff)\b/i, ids: ["E-44"], label: "E-44" },
  ];

  // Spoken phonetic fixes for room codes (numbers first so "see forty three" -> "see 43" -> "c 43")
  const PHONETIC_REPLACEMENTS = [
    [/\bforty\s*one\b/gi, "41"],
    [/\bforty\s*two\b/gi, "42"],
    [/\bforty\s*three\b/gi, "43"],
    [/\bforty\s*four\b/gi, "44"],
    [/\bzero\s*four\b/gi, "04"],
    [/\boh\s*four\b/gi, "04"],
    [/\bsee\s*(?=-?\s*\d{2})/gi, "c "],
    [/\bbee\s*(?=-?\s*\d{2})/gi, "b "],
    [/\bdee\s*(?=-?\s*\d{2})/gi, "d "],
    [/\beff\s*(?=-?\s*\d{2})/gi, "f "],
    [/\bgee\s*(?=-?\s*0?4)/gi, "g "],
    [/\beh\s*(?=-?\s*\d{2})/gi, "a "],
    [/\b(?:a\s*b|ay\s*bee)\s*(?=-?\s*0?4)/gi, "ab "],
    [/\b(?:e\s*f|ee\s*eff)\s*(?=-?\s*0?4)/gi, "ef "],
  ];

  const state = {
    prefs: loadPrefs(),
    audioCtx: null,
    voices: [],
    selectedVoice: null,
    voicesBound: false,
    speaking: false,
    speakSeq: 0,
    lastAnnouncement: "",
    lastCaption: "Voice assistant ready. Tap Mic or a quick chip.",
    secretStrings: new Set(),
    restrictedNames: new Map(), // lowercased label/id -> true
    captionListeners: new Set(),
    stateListeners: new Set(),
    micListeners: new Set(),
    // Speech recognition state
    recognition: null,
    micMode: null, // null | "command" | "dictate"
    micState: "idle", // idle | listening | interim | final | unsupported | error | denied
    wantListening: false,
    isStarting: false,
    retryCount: 0,
    pausedByVisibility: false,
    activeCommandHandler: null,
    activeFallbackHandler: null,
    activeDictation: null,
    lifecycleBound: false,
    lastTranscript: "",
    interimTranscript: "",
    lastChimeAt: {},
    unlockBound: false,
  };

  function loadPrefs() {
    try {
      const raw = JSON.parse(global.localStorage?.getItem(PREFS_KEY) || "null");
      if (raw && typeof raw === "object") {
        return {
          voiceEnabled: typeof raw.voiceEnabled === "boolean" ? raw.voiceEnabled : DEFAULT_PREFS.voiceEnabled,
          chimesEnabled: typeof raw.chimesEnabled === "boolean" ? raw.chimesEnabled : DEFAULT_PREFS.chimesEnabled,
        };
      }
    } catch {
      /* ignore storage errors */
    }
    return { ...DEFAULT_PREFS };
  }

  function savePrefs() {
    try {
      global.localStorage?.setItem(PREFS_KEY, JSON.stringify(state.prefs));
    } catch {
      /* ignore storage errors */
    }
  }

  function notify(set, payload) {
    set.forEach((fn) => {
      try {
        fn(payload);
      } catch {
        /* isolate UI listener failures */
      }
    });
  }

  function emitState() {
    notify(state.stateListeners, {
      voiceEnabled: state.prefs.voiceEnabled,
      chimesEnabled: state.prefs.chimesEnabled,
      speaking: state.speaking,
      micState: state.micState,
      micMode: state.micMode,
      recognitionSupported: isRecognitionSupported(),
      synthesisSupported: isSynthesisSupported(),
      lastAnnouncement: state.lastAnnouncement,
      lastCaption: state.lastCaption,
    });
  }

  function setCaption(text, opts = {}) {
    const safe = sanitizeText(text, opts);
    state.lastCaption = safe;
    notify(state.captionListeners, safe);
    return safe;
  }

  function setMicState(nextState, detailText) {
    state.micState = nextState;
    notify(state.micListeners, {
      state: nextState,
      detail: detailText ? sanitizeText(detailText) : "",
      transcript: state.lastTranscript,
      interim: state.interimTranscript,
    });
    if (detailText) setCaption(detailText);
    emitState();
  }

  /* ---------- Strict Redaction Guard ---------- */
  function isRestrictedNode(node) {
    return Boolean(node && (node.restricted || node.redacted));
  }

  function registerSecrets(values) {
    if (!values) return;
    const list = Array.isArray(values) ? values : [values];
    for (const val of list) {
      const s = String(val || "").trim();
      if (s.length >= 4) state.secretStrings.add(s);
    }
  }

  function indexNodesForRedaction(nodesOrList) {
    state.restrictedNames.clear();
    if (!nodesOrList) return;
    const items = Array.isArray(nodesOrList) ? nodesOrList : Object.values(nodesOrList);
    for (const n of items) {
      if (!n) continue;
      if (typeof n.internalNote === "string" && n.internalNote.trim().length >= 4) {
        registerSecrets(n.internalNote);
      }
      if (isRestrictedNode(n)) {
        const id = n.nodeId || n.id;
        [id, n.name, n.shortName].forEach((tok) => {
          const t = String(tok || "").trim().toLowerCase();
          if (t.length >= 2) state.restrictedNames.set(t, true);
        });
      }
    }
  }

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function sanitizeText(input, opts = {}) {
    if (opts && (opts.restricted || opts.redacted || isRestrictedNode(opts.node))) {
      return RESTRICTED_LABEL;
    }
    let text = String(input == null ? "" : input).replace(/\s+/g, " ").trim();
    if (!text) return "";

    // Scrub registered internalNote secrets completely
    for (const secret of state.secretStrings) {
      if (secret && text.toLowerCase().includes(secret.toLowerCase())) {
        return RESTRICTED_LABEL;
      }
    }

    // Never announce or transcribe raw internalNote tags or suppressed coordinates
    if (INTERNAL_KEY_RE.test(text)) {
      INTERNAL_KEY_RE.lastIndex = 0;
      text = text.replace(INTERNAL_KEY_RE, RESTRICTED_LABEL);
    }
    if (LAT_LNG_LABEL_RE.test(text)) {
      LAT_LNG_LABEL_RE.lastIndex = 0;
      text = text.replace(LAT_LNG_LABEL_RE, RESTRICTED_LABEL);
    }
    if (COORD_PAIR_RE.test(text)) {
      COORD_PAIR_RE.lastIndex = 0;
      text = text.replace(COORD_PAIR_RE, RESTRICTED_LABEL);
    }
    if (CAMPUS_COORD_RE.test(text)) {
      CAMPUS_COORD_RE.lastIndex = 0;
      text = text.replace(CAMPUS_COORD_RE, RESTRICTED_LABEL);
    }

    // Collapse duplicate "Restricted area" markers cleanly
    text = text.replace(/(?:Restricted area[\s.,;:-]*){2,}/gi, `${RESTRICTED_LABEL}. `);
    if (opts.strictRestrictedName && state.restrictedNames.size) {
      for (const rName of state.restrictedNames.keys()) {
        if (rName.length >= 3) {
          const rx = new RegExp(`\\b${escapeRegExp(rName)}\\b`, "gi");
          text = text.replace(rx, RESTRICTED_LABEL);
        }
      }
    }
    return text.replace(/\s+/g, " ").trim();
  }

  function sanitizeTranscript(input) {
    return sanitizeText(input);
  }

  function safeRoomName(node) {
    if (!node) return "your destination";
    if (isRestrictedNode(node)) return RESTRICTED_LABEL;
    return sanitizeText(node.shortName || node.name || node.nodeId || node.id || "room");
  }

  /* ---------- Web Audio API Cues ---------- */
  function getAudioContext() {
    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!state.audioCtx) {
      try {
        state.audioCtx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (state.audioCtx.state === "suspended") {
      state.audioCtx.resume().catch(() => {});
    }
    return state.audioCtx;
  }

  function bindAudioUnlock() {
    if (state.unlockBound) return;
    state.unlockBound = true;
    const unlock = () => {
      if (state.prefs.chimesEnabled && state.audioCtx && state.audioCtx.state === "suspended") {
        state.audioCtx.resume().catch(() => {});
      }
    };
    global.document?.addEventListener("pointerdown", unlock, { passive: true });
    global.document?.addEventListener("keydown", unlock, { passive: true });
  }

  function scheduleTone(ctx, freq, startOffset, duration, type, peakGain, slideToFreq) {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideToFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + Math.min(0.018, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        /* ignore cleanup errors */
      }
    };
  }

  const CHIME_PATTERNS = {
    // Crisp friendly ascending two-note guidance chime
    turn: [
      { freq: 587.33, offset: 0.0, dur: 0.13, type: "sine", gain: 0.09 },
      { freq: 880.0, offset: 0.1, dur: 0.18, type: "triangle", gain: 0.07 },
    ],
    // Noticeable warm alert for reroutes, closures, or restricted areas
    reroute: [
      { freq: 466.16, offset: 0.0, dur: 0.14, type: "triangle", gain: 0.1, slide: 415.3 },
      { freq: 349.23, offset: 0.15, dur: 0.17, type: "triangle", gain: 0.09 },
      { freq: 466.16, offset: 0.34, dur: 0.16, type: "sine", gain: 0.075 },
    ],
    closure: [
      { freq: 440.0, offset: 0.0, dur: 0.15, type: "triangle", gain: 0.1, slide: 392.0 },
      { freq: 329.63, offset: 0.16, dur: 0.22, type: "triangle", gain: 0.09 },
    ],
    // Celebratory gentle major chord arpeggio for arrival
    arrival: [
      { freq: 523.25, offset: 0.0, dur: 0.16, type: "sine", gain: 0.085 },
      { freq: 659.25, offset: 0.1, dur: 0.18, type: "sine", gain: 0.085 },
      { freq: 783.99, offset: 0.2, dur: 0.2, type: "sine", gain: 0.08 },
      { freq: 1046.5, offset: 0.31, dur: 0.34, type: "triangle", gain: 0.07 },
    ],
    // Quick crisp double-pip for QR check-in confirmation
    qr: [
      { freq: 659.25, offset: 0.0, dur: 0.09, type: "sine", gain: 0.085 },
      { freq: 987.77, offset: 0.085, dur: 0.17, type: "sine", gain: 0.09 },
    ],
  };

  function playChime(kind, opts = {}) {
    if (!state.prefs.chimesEnabled && !opts.ignoreMute) return false;
    const pattern = CHIME_PATTERNS[kind] || CHIME_PATTERNS.turn;
    const nowMs = Date.now();
    const minGap = opts.minGapMs != null ? opts.minGapMs : 220;
    if (nowMs - (state.lastChimeAt[kind] || 0) < minGap) return false;
    state.lastChimeAt[kind] = nowMs;

    const ctx = getAudioContext();
    if (!ctx) return false;
    try {
      for (const note of pattern) {
        scheduleTone(ctx, note.freq, note.offset, note.dur, note.type, note.gain, note.slide);
      }
      return true;
    } catch {
      return false;
    }
  }

  /* ---------- Web Speech API: speechSynthesis ---------- */
  function isSynthesisSupported() {
    return typeof global.speechSynthesis !== "undefined" && typeof global.SpeechSynthesisUtterance !== "undefined";
  }

  function pickPreferredVoice(voices) {
    if (!voices || !voices.length) return null;
    const rank = (v) => {
      const lang = String(v.lang || "").toLowerCase();
      const name = String(v.name || "").toLowerCase();
      let score = 0;
      if (lang.startsWith("en-in")) score += 40;
      else if (lang.startsWith("en-gb")) score += 32;
      else if (lang.startsWith("en-us")) score += 30;
      else if (lang.startsWith("en")) score += 20;
      if (v.localService) score += 8;
      if (/(natural|google|samantha|rishi|heera|aria|zira|libby|jenny)/.test(name)) score += 6;
      if (v.default) score += 3;
      return score;
    };
    const sorted = [...voices].sort((a, b) => rank(b) - rank(a));
    return rank(sorted[0]) > 0 ? sorted[0] : sorted[0];
  }

  function loadVoices() {
    if (!isSynthesisSupported()) return [];
    try {
      const list = global.speechSynthesis.getVoices() || [];
      if (list.length) {
        state.voices = list;
        state.selectedVoice = pickPreferredVoice(list);
      }
    } catch {
      /* ignore */
    }
    return state.voices;
  }

  function bindVoicesChanged() {
    if (state.voicesBound || !isSynthesisSupported()) return;
    state.voicesBound = true;
    loadVoices();
    try {
      if (typeof global.speechSynthesis.addEventListener === "function") {
        global.speechSynthesis.addEventListener("voiceschanged", loadVoices);
      } else {
        const prev = global.speechSynthesis.onvoiceschanged;
        global.speechSynthesis.onvoiceschanged = function (ev) {
          loadVoices();
          if (typeof prev === "function") prev.call(this, ev);
        };
      }
    } catch {
      /* ignore */
    }
  }

  function cancelSpeech() {
    state.speakSeq += 1;
    state.speaking = false;
    if (isSynthesisSupported()) {
      try {
        global.speechSynthesis.cancel();
      } catch {
        /* ignore */
      }
    }
    emitState();
  }

  function speak(rawText, opts = {}) {
    const safe = sanitizeText(rawText, opts);
    if (!safe) return "";

    if (opts.remember !== false) {
      state.lastAnnouncement = safe;
    }
    if (opts.caption !== false) {
      setCaption(safe);
    }
    if (opts.chime) {
      playChime(opts.chime);
    }

    if (opts.silent || (!state.prefs.voiceEnabled && !opts.ignoreMute)) {
      emitState();
      return safe;
    }
    if (!isSynthesisSupported()) {
      emitState();
      return safe;
    }

    bindVoicesChanged();
    const synth = global.speechSynthesis;
    const queueMode = Boolean(opts.queue);
    if (!queueMode) {
      cancelSpeech();
    }

    const seq = ++state.speakSeq;
    try {
      const utter = new global.SpeechSynthesisUtterance(safe);
      if (state.selectedVoice) {
        utter.voice = state.selectedVoice;
        utter.lang = state.selectedVoice.lang || "en-IN";
      } else {
        utter.lang = "en-IN";
      }
      utter.rate = typeof opts.rate === "number" ? opts.rate : 1.03;
      utter.pitch = typeof opts.pitch === "number" ? opts.pitch : 1.0;
      utter.volume = typeof opts.volume === "number" ? opts.volume : 0.92;

      utter.onstart = () => {
        if (seq !== state.speakSeq && !queueMode) return;
        state.speaking = true;
        emitState();
      };
      utter.onend = () => {
        if (seq === state.speakSeq || !synth.speaking) {
          state.speaking = false;
          emitState();
        }
      };
      utter.onerror = () => {
        state.speaking = false;
        emitState();
      };

      // Chrome/Safari resume safeguard for paused queues
      if (synth.paused) {
        try {
          synth.resume();
        } catch {
          /* ignore */
        }
      }
      synth.speak(utter);
    } catch {
      state.speaking = false;
      emitState();
    }
    return safe;
  }

  function announceRestricted(opts = {}) {
    if (opts.chime !== false) {
      playChime(opts.chime || "reroute");
    }
    return speak(RESTRICTED_LABEL, {
      ...opts,
      restricted: true,
      chime: null,
      remember: opts.remember !== false,
    });
  }

  function announceTurn(text, opts = {}) {
    if (opts.restricted || opts.redacted || isRestrictedNode(opts.node)) {
      return announceRestricted(opts);
    }
    return speak(text, {
      chime: opts.chime === undefined ? "turn" : opts.chime,
      queue: Boolean(opts.queue),
      silent: Boolean(opts.silent),
      remember: true,
    });
  }

  function repeatLast(fallbackText) {
    const msg = sanitizeText(state.lastAnnouncement || fallbackText || "Pick a room first, and I will read your directions.");
    if (!msg) return "";
    state.lastAnnouncement = msg;
    if (!state.prefs.voiceEnabled) {
      playChime("turn");
      setCaption(`${msg} (Voice is muted — tap Voice On to hear it)`);
      emitState();
      return msg;
    }
    return speak(msg, { chime: "turn", remember: true });
  }

  function setVoiceEnabled(enabled) {
    state.prefs.voiceEnabled = Boolean(enabled);
    savePrefs();
    if (!state.prefs.voiceEnabled) {
      cancelSpeech();
      setCaption("Voice muted. Live captions stay on.");
    } else {
      playChime("qr", { minGapMs: 120 });
      setCaption("Voice guide on.");
    }
    emitState();
    return state.prefs.voiceEnabled;
  }

  function toggleVoice() {
    return setVoiceEnabled(!state.prefs.voiceEnabled);
  }

  function setChimesEnabled(enabled) {
    state.prefs.chimesEnabled = Boolean(enabled);
    savePrefs();
    if (state.prefs.chimesEnabled) {
      playChime("qr", { ignoreMute: true, minGapMs: 100 });
      setCaption("Direction chimes on.");
    } else {
      setCaption("Direction chimes muted.");
    }
    emitState();
    return state.prefs.chimesEnabled;
  }

  function toggleChimes() {
    return setChimesEnabled(!state.prefs.chimesEnabled);
  }

  /* ---------- Voice Search (SpeechRecognition / webkitSpeechRecognition) ---------- */
  function getRecognitionCtor() {
    return global.SpeechRecognition || global.webkitSpeechRecognition || null;
  }

  function isRecognitionSupported() {
    return Boolean(getRecognitionCtor());
  }

  function cleanupRecognitionInstance(abortNow) {
    const rec = state.recognition;
    if (!rec) return;
    state.recognition = null;
    rec.onstart = null;
    rec.onresult = null;
    rec.onerror = null;
    rec.onend = null;
    try {
      if (abortNow) rec.abort();
      else rec.stop();
    } catch {
      /* ignore */
    }
  }

  function stopListening(opts = {}) {
    const prevDict = state.activeDictation;
    state.wantListening = false;
    state.isStarting = false;
    state.pausedByVisibility = false;
    state.retryCount = 0;
    state.micMode = null;
    state.activeDictation = null;
    cleanupRecognitionInstance(Boolean(opts.abort));
    if (prevDict && prevDict.input) {
      prevDict.input.classList.remove("is-dictating");
      if (opts.restoreInput && !prevDict.committed) {
        applyDictatedValue(prevDict.input, prevDict.originalValue, prevDict.originalValue.length);
      }
    }
    if (!opts.keepState) {
      setMicState("idle", opts.caption);
    } else {
      emitState();
    }
  }

  function cleanDictationText(raw) {
    let text = sanitizeTranscript(raw);
    if (!text) return "";
    // Fix common spoken room-code phonetics without mangling regular search words
    for (const [rx, rep] of PHONETIC_REPLACEMENTS) {
      text = text.replace(rx, rep);
    }
    // Strip trailing sentence punctuation added automatically by browser dictation engines
    text = text.replace(/[.!?,;:]+$/g, "").replace(/\s+/g, " ").trim();
    // Format spoken VIIT room codes cleanly (e.g. "c 43" -> "C-43", "ab 04" -> "AB-04", "b 41 a" -> "B-41A")
    text = text
      .replace(/\b(ab|ef|[a-g])\s+(\d{2})\s*([ab])?\b/gi, (_, blk, num, sub) =>
        `${blk.toUpperCase()}-${num}${sub ? sub.toUpperCase() : ""}`
      );
    return text;
  }

  function applyDictatedValue(input, value, caretPos) {
    if (!input) return;
    input.value = value;
    try {
      const pos = typeof caretPos === "number" ? caretPos : value.length;
      input.setSelectionRange(pos, pos);
    } catch {
      /* ignore inputs that reject setSelectionRange (e.g. non-text) */
    }
    try {
      input.dispatchEvent(new Event("input", { bubbles: true }));
    } catch {
      /* ignore */
    }
  }

  function startListening(opts = {}) {
    const Ctor = getRecognitionCtor();
    if (typeof opts.onCommand === "function") state.activeCommandHandler = opts.onCommand;
    if (typeof opts.onFallback === "function") state.activeFallbackHandler = opts.onFallback;

    if (!Ctor) {
      setMicState("unsupported", "Voice search isn't supported here — type your room name instead.");
      if (typeof state.activeFallbackHandler === "function") {
        state.activeFallbackHandler("unsupported");
      }
      return false;
    }

    // Resume Web Audio cleanly from the mic button user gesture
    if (state.prefs.chimesEnabled) {
      getAudioContext();
    }
    // Pause ongoing TTS so the mic doesn't transcribe our own speaker output
    cancelSpeech();

    if (
      state.micMode === "command" &&
      state.recognition &&
      (state.isStarting || state.micState === "listening" || state.micState === "interim")
    ) {
      stopListening({ caption: "Stopped listening." });
      return false;
    }

    // Cleanly stop any active search-bar dictation before starting command mic
    if (state.activeDictation) {
      stopListening({ abort: true, keepState: true, restoreInput: true });
    } else {
      cleanupRecognitionInstance(true);
    }
    state.micMode = "command";
    state.wantListening = true;
    state.isStarting = true;
    state.pausedByVisibility = false;
    state.lastTranscript = "";
    state.interimTranscript = "";

    let rec;
    try {
      rec = new Ctor();
    } catch {
      state.wantListening = false;
      state.isStarting = false;
      state.micMode = null;
      setMicState("unsupported", "Voice search couldn't start — use the search box instead.");
      if (typeof state.activeFallbackHandler === "function") {
        state.activeFallbackHandler("unsupported");
      }
      return false;
    }

    rec.lang = opts.lang || "en-IN";
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    state.recognition = rec;

    let gotFinal = false;

    rec.onstart = () => {
      if (state.recognition !== rec) return;
      state.isStarting = false;
      setMicState("listening", "Listening… say a room, \"Nearest lift\", or \"Repeat directions\".");
    };

    rec.onresult = (event) => {
      if (state.recognition !== rec) return;
      let interim = "";
      let finalChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const phrase = res[0]?.transcript || "";
        if (res.isFinal) finalChunk += phrase;
        else interim += phrase;
      }

      if (interim.trim()) {
        state.interimTranscript = sanitizeTranscript(interim);
        setMicState("interim", `Heard: “${state.interimTranscript}”`);
      }

      if (finalChunk.trim()) {
        gotFinal = true;
        state.wantListening = false;
        state.retryCount = 0;
        const safeFinal = sanitizeTranscript(finalChunk);
        state.lastTranscript = safeFinal;
        state.interimTranscript = "";
        setMicState("final", `You said: “${safeFinal}”`);
        const handler = state.activeCommandHandler;
        if (typeof handler === "function") {
          try {
            handler(safeFinal);
          } catch {
            /* isolate caller handler errors */
          }
        }
      }
    };

    rec.onerror = (event) => {
      if (state.recognition !== rec) return;
      const err = String(event?.error || "unknown");
      state.isStarting = false;

      if (err === "not-allowed" || err === "service-not-allowed") {
        state.wantListening = false;
        state.retryCount = 0;
        state.micMode = null;
        setMicState("denied", "Microphone blocked — allow mic access or use text search.");
        if (typeof state.activeFallbackHandler === "function") {
          state.activeFallbackHandler("denied");
        }
        return;
      }
      if (err === "audio-capture") {
        state.wantListening = false;
        state.retryCount = 0;
        state.micMode = null;
        setMicState("error", "No microphone detected — use text search instead.");
        if (typeof state.activeFallbackHandler === "function") {
          state.activeFallbackHandler("audio-capture");
        }
        return;
      }
      if (err === "aborted") {
        return;
      }
      if (err === "no-speech") {
        if (state.wantListening && state.retryCount < 1 && !gotFinal && global.document?.visibilityState === "visible") {
          state.retryCount += 1;
          setMicState("listening", "Didn't catch that — listening once more…");
          return;
        }
        state.wantListening = false;
        state.micMode = null;
        setMicState("idle", "No speech detected. Tap Mic to try again or type to search.");
        return;
      }
      state.wantListening = false;
      state.micMode = null;
      setMicState("error", "Voice search had a hiccup — try again or use text search.");
      if (typeof state.activeFallbackHandler === "function") {
        state.activeFallbackHandler(err);
      }
    };

    rec.onend = () => {
      if (state.recognition !== rec) return;
      state.recognition = null;
      state.isStarting = false;

      if (state.pausedByVisibility) {
        emitState();
        return;
      }

      if (state.wantListening && !gotFinal && state.retryCount === 1 && global.document?.visibilityState === "visible") {
        // Single gentle auto-resume after transient no-speech
        state.retryCount = 2;
        setTimeout(() => {
          if (state.wantListening && !state.recognition && global.document?.visibilityState === "visible") {
            startListening({ lang: opts.lang });
          }
        }, 180);
        return;
      }

      state.wantListening = false;
      state.micMode = null;
      if (state.micState === "listening" || state.micState === "interim") {
        setMicState("idle");
      } else {
        // Return button cleanly to idle shortly after final result while preserving caption
        setTimeout(() => {
          if (!state.recognition && state.micState === "final") {
            setMicState("idle");
          }
        }, 900);
      }
    };

    try {
      rec.start();
      return true;
    } catch {
      state.wantListening = false;
      state.isStarting = false;
      state.micMode = null;
      cleanupRecognitionInstance(true);
      setMicState("error", "Couldn't start the microphone — try text search instead.");
      if (typeof state.activeFallbackHandler === "function") {
        state.activeFallbackHandler("start-failed");
      }
      return false;
    }
  }

  function startDictation(opts = {}) {
    const input = opts.input || null;
    const button = opts.button || null;
    const onFallback = typeof opts.onFallback === "function" ? opts.onFallback : null;
    const onInput = typeof opts.onInput === "function" ? opts.onInput : null;
    const onFinal = typeof opts.onFinal === "function" ? opts.onFinal : null;
    const Ctor = getRecognitionCtor();

    if (!Ctor) {
      const msg = "Voice typing isn't supported here — type or use Win+H / mobile mic key.";
      setMicState("unsupported", msg);
      if (input) input.focus();
      if (onFallback) onFallback("unsupported", msg);
      return false;
    }

    // Resume Web Audio cleanly and mute TTS so we don't dictate our own prompt
    if (state.prefs.chimesEnabled) {
      getAudioContext();
    }
    cancelSpeech();

    // Tapping the same active search mic stops dictation cleanly
    if (
      state.micMode === "dictate" &&
      state.activeDictation &&
      state.activeDictation.button === button &&
      state.recognition
    ) {
      stopListening({ caption: "Voice typing stopped." });
      if (input) input.focus();
      return false;
    }

    // Stop any previous command mic or another search input's dictation
    if (state.recognition || state.activeDictation) {
      stopListening({ abort: true, keepState: true, restoreInput: true });
    }

    const originalValue = input ? String(input.value || "") : "";
    let prefix = "";
    let suffix = "";
    if (input) {
      try {
        const s = input.selectionStart;
        const e = input.selectionEnd;
        if (typeof s === "number" && typeof e === "number" && e > s) {
          prefix = originalValue.slice(0, s);
          suffix = originalValue.slice(e);
        }
      } catch {
        /* default to replacing entire search box query */
      }
    }

    let rec;
    try {
      rec = new Ctor();
    } catch {
      const msg = "Couldn't start voice typing — type or use your OS voice keyboard.";
      setMicState("error", msg);
      if (input) input.focus();
      if (onFallback) onFallback("start-failed", msg);
      return false;
    }

    const session = {
      input,
      button,
      originalValue,
      prefix,
      suffix,
      committed: false,
      onInput,
      onFinal,
      onFallback,
    };

    state.micMode = "dictate";
    state.activeDictation = session;
    state.wantListening = true;
    state.isStarting = true;
    state.pausedByVisibility = false;
    state.retryCount = 0;
    state.lastTranscript = "";
    state.interimTranscript = "";

    rec.lang = opts.lang || "en-IN";
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    state.recognition = rec;

    const composeValue = (chunk) => {
      const joinLeft = prefix && !/\s$/.test(prefix) && chunk ? " " : "";
      const joinRight = suffix && !/^\s/.test(suffix) && chunk ? " " : "";
      const composed = `${prefix}${joinLeft}${chunk}${joinRight}${suffix}`.replace(/\s{2,}/g, " ");
      const caret = `${prefix}${joinLeft}${chunk}`.length;
      return { composed, caret };
    };

    rec.onstart = () => {
      if (state.recognition !== rec || state.activeDictation !== session) return;
      state.isStarting = false;
      if (input) {
        input.classList.add("is-dictating");
        input.focus();
      }
      setMicState("listening", "Voice keyboard listening… speak a room or lab name.");
    };

    rec.onresult = (event) => {
      if (state.recognition !== rec || state.activeDictation !== session) return;
      let interim = "";
      let finalChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const phrase = res[0]?.transcript || "";
        if (res.isFinal) finalChunk += phrase;
        else interim += phrase;
      }

      if (interim.trim()) {
        const cleaned = cleanDictationText(interim);
        state.interimTranscript = cleaned;
        if (cleaned && input) {
          const { composed, caret } = composeValue(cleaned);
          applyDictatedValue(input, composed, caret);
          if (onInput) onInput(composed, { interim: true, chunk: cleaned });
        }
        setMicState("interim", `Typing: “${cleaned}”`);
      }

      if (finalChunk.trim()) {
        const cleaned = cleanDictationText(finalChunk);
        session.committed = true;
        state.wantListening = false;
        state.micMode = null;
        state.activeDictation = null;
        state.lastTranscript = cleaned;
        state.interimTranscript = "";
        if (input) {
          const { composed, caret } = composeValue(cleaned);
          input.classList.remove("is-dictating");
          applyDictatedValue(input, composed, caret);
          input.focus();
          if (onInput) onInput(composed, { interim: false, chunk: cleaned });
          if (onFinal) onFinal(composed, cleaned);
        } else if (onFinal) {
          onFinal(cleaned, cleaned);
        }
        setMicState("final", cleaned ? `Typed: “${cleaned}”` : "Voice typing ready.");
      }
    };

    rec.onerror = (event) => {
      if (state.recognition !== rec || state.activeDictation !== session) return;
      const err = String(event?.error || "unknown");
      state.isStarting = false;
      state.wantListening = false;
      state.micMode = null;
      state.activeDictation = null;
      if (input) {
        input.classList.remove("is-dictating");
        if (!session.committed && err !== "aborted") {
          applyDictatedValue(input, originalValue, originalValue.length);
        }
      }
      if (err === "aborted") return;
      if (err === "not-allowed" || err === "service-not-allowed") {
        const msg = "Mic blocked — allow microphone access or type with your keyboard.";
        setMicState("denied", msg);
        if (onFallback) onFallback("denied", msg);
        return;
      }
      if (err === "audio-capture") {
        const msg = "No microphone found — type or use Win+H / mobile voice keyboard.";
        setMicState("error", msg);
        if (onFallback) onFallback("audio-capture", msg);
        return;
      }
      if (err === "no-speech") {
        const msg = "Didn't hear anything — tap the mic again or type to search.";
        setMicState("idle", msg);
        if (onFallback) onFallback("no-speech", msg);
        return;
      }
      const msg = "Voice typing hiccup — try again or type in the search bar.";
      setMicState("error", msg);
      if (onFallback) onFallback(err, msg);
    };

    rec.onend = () => {
      if (state.recognition !== rec) return;
      state.recognition = null;
      state.isStarting = false;
      if (state.pausedByVisibility) {
        emitState();
        return;
      }
      if (input) {
        input.classList.remove("is-dictating");
        if (!session.committed && state.activeDictation === session) {
          applyDictatedValue(input, originalValue, originalValue.length);
        }
      }
      if (state.activeDictation === session) state.activeDictation = null;
      state.wantListening = false;
      state.micMode = null;
      if (state.micState === "listening" || state.micState === "interim") {
        setMicState("idle");
      } else if (state.micState === "final") {
        setTimeout(() => {
          if (!state.recognition && state.micState === "final") {
            setMicState("idle");
          }
        }, 800);
      } else {
        emitState();
      }
    };

    try {
      rec.start();
      return true;
    } catch {
      state.wantListening = false;
      state.isStarting = false;
      state.micMode = null;
      state.activeDictation = null;
      cleanupRecognitionInstance(true);
      if (input) input.classList.remove("is-dictating");
      const msg = "Couldn't start voice typing — type in the search bar instead.";
      setMicState("error", msg);
      if (onFallback) onFallback("start-failed", msg);
      return false;
    }
  }

  function toggleDictation(opts = {}) {
    if (
      state.micMode === "dictate" &&
      state.activeDictation &&
      state.activeDictation.button === (opts.button || null) &&
      (state.recognition || state.isStarting)
    ) {
      stopListening({ caption: "Voice typing stopped." });
      if (opts.input) opts.input.focus();
      return false;
    }
    return startDictation(opts);
  }

  function toggleListening(opts = {}) {
    if (
      state.micMode === "command" &&
      (state.recognition || state.isStarting || state.micState === "listening" || state.micState === "interim")
    ) {
      stopListening({ caption: "Mic paused." });
      return false;
    }
    return startListening(opts);
  }

  /* ---------- Spoken Command & Room Query Parser ---------- */
  function normalizeQuery(text) {
    let s = String(text || "").toLowerCase();
    for (const [rx, rep] of PHONETIC_REPLACEMENTS) {
      s = s.replace(rx, rep);
    }
    return s
      .replace(/[’'`"“”.,!?]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function compactCode(text) {
    return String(text || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function toNodeList(nodesOrList) {
    if (!nodesOrList) return [];
    const arr = Array.isArray(nodesOrList) ? nodesOrList : Object.values(nodesOrList);
    return arr.filter((n) => n && !n.isJunction);
  }

  function nodeIdOf(n) {
    return String(n.nodeId || n.id || "");
  }

  function scoreNodeMatch(fragment, node) {
    const cleanFrag = normalizeQuery(fragment);
    if (!cleanFrag) return 0;
    const compFrag = compactCode(cleanFrag);

    const id = nodeIdOf(node);
    const idLow = normalizeQuery(id);
    const idComp = compactCode(id);
    const shortLow = normalizeQuery(node.shortName || "");
    const shortComp = compactCode(node.shortName || "");
    const nameLow = normalizeQuery(node.name || "");
    const typeLow = isRestrictedNode(node) ? "" : normalizeQuery(node.roomType || "");
    const blockLow = normalizeQuery(node.block || "");

    // Exact ID or shortName hit
    if (compFrag && (compFrag === idComp || compFrag === shortComp)) return 120;
    if (cleanFrag === idLow || cleanFrag === shortLow || cleanFrag === nameLow) return 118;

    // Room code prefix / substring (e.g. "c43", "b41a", "d41")
    if (compFrag.length >= 3 && (idComp === compFrag || shortComp === compFrag)) return 112;
    if (cleanFrag.length >= 3 && nameLow.includes(cleanFrag)) return 88;
    if (idLow.length >= 2 && new RegExp(`\\b${escapeRegExp(idLow)}\\b`).test(cleanFrag)) return 96;
    if (shortLow.length >= 2 && new RegExp(`\\b${escapeRegExp(shortLow)}\\b`).test(cleanFrag)) return 92;
    if (idComp.length >= 3 && compFrag.includes(idComp)) return 84;
    if (shortComp.length >= 3 && compFrag.includes(shortComp)) return 80;

    // Token overlap (never matches internalNote or redacted descriptions!)
    const tokens = cleanFrag.split(" ").filter((t) => t.length >= 2);
    if (!tokens.length) return 0;
    const haystack = `${idLow} ${shortLow} ${nameLow} ${typeLow} ${blockLow}`;
    let hits = 0;
    for (const tok of tokens) {
      if (haystack.includes(tok)) hits += 1;
    }
    if (!hits) return 0;
    return Math.round((hits / tokens.length) * 65) + hits * 4;
  }

  function findBestNode(fragment, nodes, opts = {}) {
    const cleanFrag = normalizeQuery(fragment);
    if (!cleanFrag) return null;

    const byId = new Map();
    for (const n of nodes) byId.set(nodeIdOf(n), n);

    // 1. Check direct alias dictionary first (e.g. "Abdul Kalam Center", "Nearest Lift", "Kalam Center")
    for (const alias of ROOM_ALIASES) {
      if (!alias.match.test(cleanFrag)) continue;
      for (const candidateId of alias.ids) {
        const hit = byId.get(candidateId);
        if (hit && (!opts.availableIds || opts.availableIds.has(candidateId))) {
          return {
            node: hit,
            id: candidateId,
            aliasedFrom: candidateId !== alias.ids[0] ? alias.label : null,
            forceStepFree: Boolean(alias.forceStepFree),
          };
        }
      }
      // If none in availableIds, still return first existing node (caller can decide fallback)
      for (const candidateId of alias.ids) {
        const hit = byId.get(candidateId);
        if (hit) {
          return {
            node: hit,
            id: candidateId,
            aliasedFrom: candidateId !== alias.ids[0] ? alias.label : null,
            forceStepFree: Boolean(alias.forceStepFree),
          };
        }
      }
    }

    // 2. Score all non-junction rooms
    let best = null;
    let bestScore = 0;
    for (const n of nodes) {
      const sc = scoreNodeMatch(cleanFrag, n);
      if (sc > bestScore) {
        bestScore = sc;
        best = n;
      }
    }
    if (!best || bestScore < 42) return null;
    return { node: best, id: nodeIdOf(best), aliasedFrom: null, forceStepFree: false };
  }

  function findNearestRestroom(nodes, fromNode, distFn) {
    const toilets = nodes.filter((n) => {
      if (isRestrictedNode(n) || n.closed) return false;
      const t = `${n.roomType || ""} ${n.name || ""}`.toLowerCase();
      return t.includes("toilet") || t.includes("ladies") || t.includes("gents") || t.includes("restroom");
    });
    if (!toilets.length) return null;
    if (!fromNode) return toilets[0];
    const measure =
      typeof distFn === "function"
        ? (cand) => distFn(fromNode, cand)
        : (cand) => {
            if (Array.isArray(fromNode.stand) && Array.isArray(cand.stand)) {
              return Math.hypot(cand.stand[0] - fromNode.stand[0], cand.stand[1] - fromNode.stand[1]);
            }
            return Math.hypot((cand.x || 0) - (fromNode.x || 0), (cand.y || 0) - (fromNode.y || 0));
          };
    return toilets.reduce((best, cand) => (measure(cand) < measure(best) ? cand : best), toilets[0]);
  }

  function parseVoiceCommand(rawTranscript, nodesOrList, opts = {}) {
    const safeText = sanitizeTranscript(rawTranscript);
    const norm = normalizeQuery(safeText);
    const nodes = toNodeList(nodesOrList);
    if (!norm) return { type: "empty", transcript: "" };

    // Toggle voice/chimes by speech
    if (/\b(?:mute\s+chimes?|chimes?\s+off|sounds?\s+off|no\s+chimes?)\b/.test(norm)) {
      return { type: "chimes", enabled: false, transcript: safeText };
    }
    if (/\b(?:unmute\s+chimes?|chimes?\s+on|sounds?\s+on|enable\s+chimes?)\b/.test(norm)) {
      return { type: "chimes", enabled: true, transcript: safeText };
    }
    if (/\b(?:mute\s+voice|voice\s+off|stop\s+talking|be\s+quiet|silence)\b/.test(norm)) {
      return { type: "voice", enabled: false, transcript: safeText };
    }
    if (/\b(?:unmute\s+voice|voice\s+on|enable\s+voice|speak\s+directions?)\b/.test(norm)) {
      return { type: "voice", enabled: true, transcript: safeText };
    }

    // Repeat turn / directions
    if (/\b(?:repeat|say\s+again|once\s+more|what\s+did\s+you\s+say|again\s+please)\b/.test(norm)) {
      return { type: "repeat", transcript: safeText };
    }

    // Detect requested routing mode
    let mode = null;
    let accessible = null;
    if (/\b(?:step[\s-]*free|accessible|wheelchair|no\s+stairs?|avoid\s+stairs?)\b/.test(norm)) {
      mode = "step_free";
      accessible = true;
    } else if (/\b(?:fastest|quickest|shortest|express)\b/.test(norm)) {
      mode = "fastest";
      accessible = false;
    } else if (/\b(?:balanced|normal\s+route)\b/.test(norm)) {
      mode = "balanced";
      accessible = false;
    }

    // Explicit reroute command
    if (/\b(?:re[\s-]*route|recalculate|new\s+route|avoid\s+closure|different\s+route)\b/.test(norm)) {
      return { type: "reroute", mode, accessible, transcript: safeText };
    }

    // Nearest restroom helper
    if (/\b(?:nearest|closest)?\s*(?:restroom|washroom|toilet|bathroom|ladies|gents)\b/.test(norm) && !/\bfrom\b/.test(norm)) {
      const toilet = findNearestRestroom(nodes, opts.currentNode, opts.distanceFn);
      if (toilet) {
        return {
          type: "route",
          fromId: null,
          toId: nodeIdOf(toilet),
          toNode: toilet,
          mode,
          accessible,
          isRestricted: isRestrictedNode(toilet),
          transcript: safeText,
        };
      }
    }

    // Origin + destination pattern: "... from <origin> to <dest>"
    let originPart = "";
    let destPart = norm;
    const fromToMatch = norm.match(/\bfrom\s+(.+?)\s+(?:to|toward|towards)\s+(.+)$/);
    if (fromToMatch) {
      originPart = fromToMatch[1].trim();
      destPart = fromToMatch[2].trim();
    } else {
      const toOnly = norm.match(/\b(?:to|toward|towards|directions?\s+to|route\s+to|take\s+me\s+to|go\s+to|navigate\s+to|find|where\s+is|show\s+me|open)\s+(.+)$/);
      if (toOnly) {
        destPart = toOnly[1].trim();
      }
    }

    // Strip routing qualifiers from room fragments so fuzzy matching stays sharp
    const cleanFrag = (frag) =>
      frag
        .replace(/\b(?:step[\s-]*free|accessible|wheelchair|no\s+stairs?|avoid\s+stairs?|fastest|quickest|shortest|balanced|route|directions?|please|the|nearest|closest)\b/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    const originClean = cleanFrag(originPart);
    const destClean = cleanFrag(destPart);

    const originMatch = originClean ? findBestNode(originClean, nodes, opts) : null;
    const destMatch = destClean ? findBestNode(destClean, nodes, opts) : null;

    if (destMatch) {
      const effMode = mode || (destMatch.forceStepFree ? "step_free" : null);
      const effAcc = accessible !== null ? accessible : (destMatch.forceStepFree ? true : null);
      return {
        type: "route",
        fromId: originMatch ? originMatch.id : null,
        fromNode: originMatch ? originMatch.node : null,
        toId: destMatch.id,
        toNode: destMatch.node,
        aliasedFrom: destMatch.aliasedFrom,
        mode: effMode,
        accessible: effAcc,
        isRestricted: isRestrictedNode(destMatch.node) || Boolean(originMatch && isRestrictedNode(originMatch.node)),
        transcript: safeText,
      };
    }

    // Mode-only command (e.g. user said "make it step-free" or "fastest route")
    if (mode && !destClean) {
      return { type: "mode", mode, accessible, transcript: safeText };
    }

    // Search fallback for unrecognized phrases
    const fallbackQuery = destClean || safeText;
    return {
      type: "search",
      query: sanitizeText(fallbackQuery),
      mode,
      accessible,
      transcript: safeText,
    };
  }

  /* ---------- Friendly Announcement Helpers ---------- */
  function buildFriendlyRouteText(opts = {}) {
    const destNode = opts.destNode;
    if (opts.restricted || opts.redacted || isRestrictedNode(destNode) || isRestrictedNode(opts.fromNode)) {
      return RESTRICTED_LABEL;
    }
    const destName = safeRoomName(destNode);
    const dist = Math.max(0, Math.round(Number(opts.dist || 0)));
    const modeLabel = opts.mode === "step_free" ? "Step-free route" : opts.mode === "balanced" ? "Balanced route" : "Fastest route";
    const parts = [];
    if (opts.aliasedFrom) {
      parts.push(`${opts.aliasedFrom} isn't mapped separately, so using ${destName}.`);
    }
    if (opts.rerouted) {
      parts.push(`Heads up — rerouted around a corridor closure.`);
    }
    if (opts.etaSec && opts.etaSec > 0) {
      const eta = opts.etaSec < 60 ? `${opts.etaSec} seconds` : `${Math.floor(opts.etaSec / 60)} min ${opts.etaSec % 60 ? `${opts.etaSec % 60} sec` : ""}`.trim();
      parts.push(`${modeLabel} to ${destName}, about ${dist} meters, around ${eta}.`);
    } else if (dist > 0) {
      parts.push(`${modeLabel} to ${destName}, about ${dist} meters.`);
    } else {
      parts.push(`${modeLabel} to ${destName} is ready.`);
    }
    if (opts.firstStep) {
      parts.push(sanitizeText(opts.firstStep).replace(/\.\s*$/, "") + ".");
    }
    if (destNode && destNode.closed) {
      parts.push(`Note: ${destName} is currently marked closed.`);
    }
    return sanitizeText(parts.join(" "));
  }

  /* ---------- Lifecycle Cleanup ---------- */
  function bindLifecycle() {
    if (state.lifecycleBound) return;
    state.lifecycleBound = true;
    global.document?.addEventListener("visibilitychange", () => {
      if (global.document.visibilityState === "hidden") {
        if (state.wantListening && state.recognition) {
          if (state.micMode === "dictate") {
            stopListening({ abort: true, restoreInput: true, caption: "Voice typing paused." });
          } else {
            state.pausedByVisibility = true;
            cleanupRecognitionInstance(true);
          }
        }
        cancelSpeech();
      } else if (global.document.visibilityState === "visible" && state.pausedByVisibility) {
        state.pausedByVisibility = false;
        if (state.wantListening && state.micMode === "command") {
          setTimeout(() => {
            if (state.wantListening && state.micMode === "command" && !state.recognition) {
              startListening({});
            }
          }, 220);
        }
      }
    });
    const cleanupAll = () => {
      stopListening({ abort: true, keepState: true });
      cancelSpeech();
    };
    global.addEventListener?.("pagehide", cleanupAll);
    global.addEventListener?.("beforeunload", cleanupAll);
  }

  bindAudioUnlock();
  bindVoicesChanged();
  bindLifecycle();

  /* ---------- Simple UI Binder for Compact Assistant Bar ---------- */
  function bindBar(els, handlers = {}) {
    const syncUI = () => {
      if (els.voiceBtn) {
        els.voiceBtn.setAttribute("aria-pressed", String(state.prefs.voiceEnabled));
        els.voiceBtn.classList.toggle("is-off", !state.prefs.voiceEnabled);
        const lbl = els.voiceBtn.querySelector(".va-lbl");
        if (lbl) lbl.textContent = state.prefs.voiceEnabled ? "Voice On" : "Voice Off";
        els.voiceBtn.title = state.prefs.voiceEnabled ? "Mute spoken voice directions" : "Turn spoken voice directions on";
      }
      if (els.chimesBtn) {
        els.chimesBtn.setAttribute("aria-pressed", String(state.prefs.chimesEnabled));
        els.chimesBtn.classList.toggle("is-off", !state.prefs.chimesEnabled);
        const lbl = els.chimesBtn.querySelector(".va-lbl");
        if (lbl) lbl.textContent = state.prefs.chimesEnabled ? "Chimes On" : "Chimes Off";
        els.chimesBtn.title = state.prefs.chimesEnabled ? "Mute direction chimes" : "Turn direction chimes on";
      }
      if (els.micBtn) {
        const active = state.micMode === "command" && (state.micState === "listening" || state.micState === "interim");
        els.micBtn.classList.toggle("is-listening", active);
        els.micBtn.classList.toggle("is-unsupported", !isRecognitionSupported());
        els.micBtn.setAttribute("aria-pressed", String(active));
        const lbl = els.micBtn.querySelector(".va-lbl");
        if (lbl) lbl.textContent = active ? "Listening…" : "Mic";
      }
    };

    const onCaption = (text) => {
      if (els.caption) {
        els.caption.textContent = text;
        els.caption.classList.toggle("is-restricted", text === RESTRICTED_LABEL);
      }
    };

    state.stateListeners.add(syncUI);
    state.captionListeners.add(onCaption);

    if (els.micBtn) {
      els.micBtn.addEventListener("click", () => {
        toggleListening({
          onCommand: handlers.onCommand,
          onFallback: handlers.onFallback,
        });
      });
    }
    if (els.voiceBtn) {
      els.voiceBtn.addEventListener("click", () => toggleVoice());
    }
    if (els.chimesBtn) {
      els.chimesBtn.addEventListener("click", () => toggleChimes());
    }
    if (els.repeatBtn) {
      els.repeatBtn.addEventListener("click", () => {
        if (typeof handlers.onRepeat === "function") handlers.onRepeat();
        else repeatLast();
      });
    }
    if (Array.isArray(els.chips)) {
      els.chips.forEach((chip) => {
        chip.addEventListener("click", () => {
          const phrase = chip.dataset.voiceCmd || chip.textContent || "";
          if (state.prefs.chimesEnabled) getAudioContext();
          if (typeof handlers.onCommand === "function") handlers.onCommand(phrase, { fromChip: true });
        });
      });
    }

    syncUI();
    onCaption(state.lastCaption);

    return () => {
      state.stateListeners.delete(syncUI);
      state.captionListeners.delete(onCaption);
    };
  }

  function bindSearchMic(els, handlers = {}) {
    const input = els?.input || null;
    const button = els?.button || null;
    if (!input || !button) return () => {};

    const syncButton = () => {
      const supported = isRecognitionSupported();
      const active =
        state.micMode === "dictate" &&
        state.activeDictation &&
        state.activeDictation.button === button &&
        (state.micState === "listening" || state.micState === "interim");
      button.classList.toggle("is-listening", Boolean(active));
      button.classList.toggle("is-unsupported", !supported);
      button.setAttribute("aria-pressed", String(Boolean(active)));
      button.setAttribute("aria-label", active ? "Stop voice typing" : "Voice type into search bar");
      if (!supported) {
        button.title = "Voice typing unavailable in this browser — type or use Win+H / mobile mic key";
      } else {
        button.title = active ? "Stop voice typing" : "Type with voice (dictate into search)";
      }
    };

    const onClick = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      toggleDictation({
        input,
        button,
        lang: handlers.lang || "en-IN",
        onInput: handlers.onInput,
        onFinal: handlers.onFinal,
        onFallback: handlers.onFallback,
      });
    };

    state.stateListeners.add(syncButton);
    button.addEventListener("click", onClick);
    syncButton();

    return () => {
      state.stateListeners.delete(syncButton);
      button.removeEventListener("click", onClick);
    };
  }

  global.NaviVoice = {
    RESTRICTED_LABEL,
    playChime,
    chime: playChime,
    speak,
    announceTurn,
    announceRestricted,
    repeatLast,
    cancelSpeech,
    setVoiceEnabled,
    toggleVoice,
    isVoiceEnabled: () => state.prefs.voiceEnabled,
    setChimesEnabled,
    toggleChimes,
    isChimesEnabled: () => state.prefs.chimesEnabled,
    isRecognitionSupported,
    isSynthesisSupported,
    startListening,
    stopListening,
    toggleListening,
    startDictation,
    toggleDictation,
    cleanDictationText,
    bindSearchMic,
    getMicState: () => state.micState,
    getMicMode: () => state.micMode,
    parseVoiceCommand,
    sanitizeText,
    sanitizeTranscript,
    safeRoomName,
    registerSecrets,
    indexNodesForRedaction,
    buildFriendlyRouteText,
    setCaption,
    getLastAnnouncement: () => state.lastAnnouncement,
    getLastCaption: () => state.lastCaption,
    getVoicesCount: () => state.voices.length,
    bindBar,
  };
})(window);

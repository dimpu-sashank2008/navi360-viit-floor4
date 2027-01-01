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

  // Clean tile grout lines + crisp double-bevel specular edge
  g.strokeStyle = "rgba(62, 54, 44, 0.28)";
  g.lineWidth = 2.5;
  for (let i = 0; i <= 512; i += 64) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
    if (i < 512) {
      g.strokeStyle = "rgba(255, 252, 245, 0.14)";
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(i + 2, 0); g.lineTo(i + 2, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i + 2); g.lineTo(512, i + 2); g.stroke();
      g.strokeStyle = "rgba(62, 54, 44, 0.28)";
      g.lineWidth = 2.5;
    }
  }

  // Fine mineral granite speckle & subtle marble veining
  for (let i = 0; i < 4800; i++) {
    g.fillStyle = Math.random() > 0.5 ? "rgba(55,48,40,0.065)" : "rgba(255,252,244,0.10)";
    g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  g.strokeStyle = "rgba(130, 118, 102, 0.09)";
  g.lineWidth = 1.5;
  for (let v = 0; v < 14; v++) {
    const sy = Math.random() * 512;
    g.beginPath();
    g.moveTo(0, sy);
    g.bezierCurveTo(170, sy + (Math.random() - 0.5) * 44, 340, sy + (Math.random() - 0.5) * 44, 512, sy + (Math.random() - 0.5) * 32);
    g.stroke();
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
  g.fillStyle = "#38bdf8"; g.font = "900 18px ui-monospace, monospace"; g.textAlign = "center";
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
    // Deep recessed corridor arch bays with crisp cream archivolts & window mullions
    for (let x = 20; x < 512; x += 128) {
      const bayW = 86;
      const bayH = bandH - 94;
      g.fillStyle = "#2b3746";
      g.beginPath();
      g.roundRect(x, y0 + 32, bayW, bayH, [18, 18, 0, 0]);
      g.fill();
      // Subtle interior floor depth shading inside each recessed arcade bay
      const innerGrad = g.createLinearGradient(0, y0 + 32, 0, y0 + 32 + bayH);
      innerGrad.addColorStop(0, "rgba(0,0,0,0.34)");
      innerGrad.addColorStop(0.65, "rgba(75,92,112,0.12)");
      innerGrad.addColorStop(1, "rgba(210,196,170,0.22)");
      g.fillStyle = innerGrad;
      g.beginPath();
      g.roundRect(x, y0 + 32, bayW, bayH, [18, 18, 0, 0]);
      g.fill();
      // Slim dark mullion bars + transom
      g.strokeStyle = "rgba(18,24,34,0.55)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x + bayW / 2, y0 + 32);
      g.lineTo(x + bayW / 2, y0 + 32 + bayH);
      g.moveTo(x, y0 + 32 + bayH * 0.48);
      g.lineTo(x + bayW, y0 + 32 + bayH * 0.48);
      g.stroke();
      g.strokeStyle = "#f2ede2";
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(x, y0 + 32, bayW, bayH, [18, 18, 0, 0]);
      g.stroke();
    }
    // Iconic VIIT sky-blue parapet floor band with thin shadow drip line
    g.fillStyle = "rgba(15,23,42,0.22)";
    g.fillRect(0, y0 + bandH - 52, 512, 4);
    g.fillStyle = "#2cb5e8";
    g.fillRect(0, y0 + bandH - 46, 512, 34);
    g.fillStyle = "rgba(255,255,255,0.24)";
    g.fillRect(0, y0 + bandH - 44, 512, 3);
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
  g.strokeStyle = "#38bdf8"; g.lineWidth = 6; g.strokeRect(8, 8, 240, 368);
  g.fillStyle = "#f4f7fb"; g.textAlign = "center";
  g.font = "800 18px system-ui, sans-serif"; g.fillText("VIGNAN'S • VIIT", 128, 52);
  g.fillStyle = "#38bdf8"; g.font = "900 34px system-ui, sans-serif"; g.fillText("AGENTIX", 128, 128);
  g.fillStyle = "#ff7b3a"; g.font = "900 30px system-ui, sans-serif"; g.fillText("2K26", 128, 168);
  g.fillStyle = "#dbeafe"; g.font = "700 16px system-ui, sans-serif";
  g.fillText("29 & 30 DEC 2026", 128, 224);
  g.fillText("360° NAVIGATOR", 128, 252);
  g.fillStyle = "rgba(56,189,248,0.22)"; g.fillRect(36, 294, 184, 48);
  g.fillStyle = "#38bdf8"; g.font = "800 17px ui-monospace, monospace"; g.fillText("FLOOR 4 • G-04", 128, 325);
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
  grad.addColorStop(0.0, "#3578c9");
  grad.addColorStop(0.36, "#7ab4ea");
  grad.addColorStop(0.52, "#d8e9f8");
  grad.addColorStop(0.62, "#aebfaf");
  grad.addColorStop(1.0, "#25323d");
  g.fillStyle = grad; g.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 10. Low-contrast architectural concrete apron / plaza grid around the Floor-4 building slab
export function createCampusPlazaTexture() {
  const [c, g] = mkCanvas(256, 256);
  g.fillStyle = "#36414d";
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(180, 198, 218, 0.08)";
  g.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
  }
  g.fillStyle = "rgba(255, 255, 255, 0.03)";
  for (let i = 0; i < 600; i++) {
    g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

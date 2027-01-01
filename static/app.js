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
  createCampusPlazaTexture,
} from "/static/textures.js?v=bim-1";
import { buildEnvironmentPolish } from "/static/env_polish.js?v=bim-1";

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
const GRAPH_CACHE_KEY = "viit4f_graph_cache_v1";
const SPEED_KEY = "viit4f_walk_speed_v1";
const WALK_SPEED_PRESETS = [0.8, 1.3, 1.8, 3.5];
let walkSpeedMps = 1.3;
try {
  const savedSpd = parseFloat(localStorage.getItem(SPEED_KEY) || "");
  if (Number.isFinite(savedSpd) && savedSpd >= 0.5 && savedSpd <= 4.5) {
    walkSpeedMps = Math.round(savedSpd * 10) / 10;
  }
} catch {}
let routeWalkPaused = false;
let routeTotal3dPx = 0;
let lastRouteOrigin = null;
let lastWalkEtaSyncAt = 0;
const edgeKey = (a, b) => [String(a), String(b)].sort().join("|");
const plan1000To1600 = (x, y) => [Number(x) * 1.6, Number(y) * 1.2];
const isNodeRedacted = (n) => Boolean(n && (n.restricted || n.redacted));

const ROOM_NAME_TO_ID = {
  "B-44": "B-44",
  "B-43": "B-43",
  "B-42": "B-42",
  "B-41(B) Ladies": "B-41B",
  "B-41(A) Gents": "B-41A",
  "C-41 Circuits Lab": "C-41",
  "C-42 Measurements Lab": "C-42",
  "C-43 Control Lab": "C-43",
  "D-41": "D-41",
  "D-42": "D-42",
  "D-43": "D-43",
  "D-44": "D-44",
  "Lift": "LIFT",
  "E-44 MCA Staff": "E-44",
  "E-43": "E-43",
  "E-42": "E-42",
  "E-41(B) Ladies": "E-41B",
  "E-41(A) Gents": "E-41A",
  "AB-04 Programming": "AB-04",
  "EF-04 Drawing": "EF-04",
  "A-41 IT Staff": "A-41",
  "A-42": "A-42",
  "A-43 Lecture Hall": "A-43",
  "A-44 Lecture Hall": "A-44",
  "G-04 Kalam Center": "G-04",
  "F-41": "F-41",
  "F-42": "F-42",
  "F-43": "F-43",
  "F-44": "F-44",
  "Meeting Hall": "MEETING_HALL",
  "Courtyard": "COURTYARD",
};

const roomMeshesById = new Map();
const roomLabelMetaById = new Map();
const roomPlaqueMeshesById = new Map();
const roomPolyById = new Map();
const blockedEdgesGroup = new THREE.Group();
const customRoomsGroup = new THREE.Group();
const statusOverlayGroup = new THREE.Group();
let baseRoomClickables = [];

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
  ["", "987,775 1035,733 1087,778 1040,822"],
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
  // Clean rectangular NW landing extending Teja corridor flush past D-41's linear wall to C-43!
  P("775,362 828,298 754,228 690,289"),
  // Seamless SW & SE junction deck aprons sealing the foreground V-cracks between AB-04/A-41/G-04 & EF-04/F-41/G-04!
  P("470,564 560,572 624,672 560,710 476,650"),
  P("1120,568 1220,562 1218,654 1126,712 1068,668"),
];
const OPEN = [[730, 206], [742, 312], [520, 705], [1137, 714]];
const BLOCKS = [
  ["VAYU", 218, 390], ["PRUDHVI", 722, 485], ["TEJA", 955, 492], ["VARUN", 1482, 385],
  ["AAKASH", 202, 800], ["AGNI", 1470, 795], ["G BLOCK", 840, 715], ["COURTYARD", 833, 583],
];

// =====================================================================
// THREE.JS RENDERER, LIGHTING, & SKY DOME
// =====================================================================
const host = document.getElementById("threeHost");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe8eff7);
scene.fog = new THREE.FogExp2(0xe8eff7, 0.0018);

const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 1200);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
host.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;

// Balanced Hemisphere + Tight Shadow-Clamped Directional Key + Subtle Cyan Rim Fill
const hemi = new THREE.HemisphereLight(0xf0f7ff, 0xa8b6c7, 1.08);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff9f0, 1.34);
sun.position.set(34, 68, 24);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -58;
sun.shadow.camera.right = 58;
sun.shadow.camera.top = 48;
sun.shadow.camera.bottom = -48;
sun.shadow.camera.near = 26;
sun.shadow.camera.far = 158;
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.025;
sun.shadow.radius = 3.0;
scene.add(sun);
const rimFill = new THREE.DirectionalLight(0xa6d0ff, 0.34);
rimFill.position.set(-46, 34, 36);
scene.add(rimFill);
const cyanRim = new THREE.DirectionalLight(0x00b8f4, 0.18);
cyanRim.position.set(-42, 24, -38);
scene.add(cyanRim);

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
const akcnbBannerTex = new THREE.TextureLoader().load("/static/akcnb_banner.png?v=akcnb-1");
akcnbBannerTex.colorSpace = THREE.SRGBColorSpace;
akcnbBannerTex.anisotropy = 8;
const plazaTex = createCampusPlazaTexture();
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
// Roof colour palette matching your real printed VIIT Fourth Floor Plan (matte for strong signal contrast!)
const matRoofByName = (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.78, metalness: 0.04 });
const matCeiling = new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.92, emissive: 0x808792, emissiveIntensity: 0.56, side: THREE.DoubleSide });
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
scene.add(statusOverlayGroup);
scene.add(customRoomsGroup);
scene.add(blockedEdgesGroup);

function disposeObjectTree(group) {
  while (group.children.length) {
    const child = group.children.pop();
    child.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      }
    });
  }
}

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
function buildLabelTexture(text, opts = {}) {
  const c = document.createElement("canvas");
  const g = c.getContext("2d");
  const font = opts.font || "700 40px system-ui, -apple-system, sans-serif";
  g.font = font;
  const padX = opts.bg ? 42 : 26;
  c.width = Math.ceil(g.measureText(text).width) + padX;
  c.height = 60;
  if (opts.bg) {
    const r = 18;
    const x = 4;
    const y = 6;
    const w = c.width - 8;
    const h = c.height - 12;
    g.beginPath();
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y);
    g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r);
    g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
    g.fillStyle = opts.bg;
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = opts.border || "rgba(255,255,255,0.45)";
    g.stroke();
  }
  g.font = font;
  g.textBaseline = "middle";
  g.textAlign = "center";
  if (!opts.bg) {
    g.lineWidth = 8;
    g.strokeStyle = "rgba(5,8,14,0.92)";
    g.strokeText(text, c.width / 2, 30);
  }
  g.fillStyle = opts.color || "#f4f7fb";
  g.fillText(text, c.width / 2, 30);
  return { tex: new THREE.CanvasTexture(c), width: c.width, height: c.height };
}

function label(text, px, py, y, size = 1.5, depthTest = false, opts = {}) {
  const { tex, width, height } = buildLabelTexture(text, opts);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest, transparent: true }));
  const [x, z] = W([px, py]);
  sp.position.set(x, y, z);
  sp.scale.set((size * width) / height, size, 1);
  (opts.parent || scene).add(sp);
  if (!depthTest && opts.trackTag !== false) tags.push(sp);
  return sp;
}

function updateRoomLabelSprite(nodeId, text, opts = {}) {
  const meta = roomLabelMetaById.get(nodeId);
  if (!meta) return;
  const { tex, width, height } = buildLabelTexture(text, opts);
  if (meta.sprite.material.map) meta.sprite.material.map.dispose();
  meta.sprite.material.map = tex;
  meta.sprite.material.needsUpdate = true;
  meta.sprite.scale.set((meta.size * width) / height, meta.size, 1);
}

const mid = (pts) => [0, 1].map((k) => pts.reduce((a, p) => a + p[k], 0) / pts.length);

// Distant Visakhapatnam hills & low-contrast campus ground plane (grounds the Floor-4 slab cleanly!)
const campusGroundMat = new THREE.MeshStandardMaterial({ color: 0x263532, roughness: 0.96, metalness: 0.02 });
const campusGround = new THREE.Mesh(
  new THREE.PlaneGeometry(760, 760),
  campusGroundMat
);
campusGround.rotation.x = -Math.PI / 2;
campusGround.position.y = -13.2;
campusGround.receiveShadow = true;
scene.add(campusGround);

// Iconic basketball & volleyball court patch blended cleanly into the campus ground!
const courtPatch = new THREE.Mesh(new THREE.PlaneGeometry(52, 52), new THREE.MeshStandardMaterial({ map: courtTex, roughness: 0.9 }));
courtPatch.rotation.x = -Math.PI / 2;
courtPatch.position.set(-68, -13.08, -6);
scene.add(courtPatch);

// Dec 30 real-world detail: White peaked AGENTIX 2K26 event canopy tents on the East lawn (seen outside F-42..F-44 & E-43..E-44!)
{
  const tentMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.62, metalness: 0.02 });
  const tentEdgeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72 });
  const tentPoleMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.45 });
  const tentBaseY = -12.9;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const tx = 58 + col * 11.5;
      const tz = 18 + row * 11.5;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 3.6, 4), tentMat);
      roof.position.set(tx, tentBaseY + 5.1, tz);
      roof.rotation.y = Math.PI / 4;
      scene.add(roof);
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.55, 10.2), tentEdgeMat);
      skirt.position.set(tx, tentBaseY + 3.25, tz);
      scene.add(skirt);
      [[-4.8, -4.8], [4.8, -4.8], [-4.8, 4.8], [4.8, 4.8]].forEach(([px, pz]) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.3, 6), tentPoleMat);
        pole.position.set(tx + px, tentBaseY + 1.65, tz + pz);
        scene.add(pole);
      });
    }
  }
}

// Dec 30 real-world detail: Potted corridor plants along AKCNB balcony & stair hubs (matching #02..#17 & #39!)
{
  const plantCoords = [
    [682, 745], [750, 818], [930, 818], [998, 745],
    [540, 560], [1142, 560], [728, 868], [954, 868],
  ];
  plantCoords.forEach(([px, py]) => {
    const [wx, wz] = W([px, py]);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.42, 10), matPot);
    pot.position.set(wx, 0.21, wz);
    pot.castShadow = true;
    walkOnlyGroup.add(pot);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), matLeaf);
    bush.position.set(wx, 0.58, wz);
    bush.scale.set(1.0, 1.15, 1.0);
    walkOnlyGroup.add(bush);
  });
}

// Dec 30 real-world detail: AGENTIX 2K26 circular rangoli floor medallion outside G-04 AKCNB main entrance (#10)
{
  const rc = document.createElement("canvas");
  rc.width = 256;
  rc.height = 256;
  const rg = rc.getContext("2d");
  rg.clearRect(0, 0, 256, 256);
  const cx = 128, cy = 128;
  [[118, "#0ea5e9"], [98, "#f59e0b"], [76, "#163A8A"], [52, "#f97316"], [30, "#00B8F4"]].forEach(([rad, col]) => {
    rg.beginPath();
    rg.arc(cx, cy, rad, 0, Math.PI * 2);
    rg.fillStyle = col;
    rg.fill();
  });
  rg.fillStyle = "#ffffff";
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 2) / 12;
    rg.beginPath();
    rg.arc(cx + Math.cos(a) * 86, cy + Math.sin(a) * 86, 6, 0, Math.PI * 2);
    rg.fill();
  }
  rg.font = "800 18px system-ui, sans-serif";
  rg.textAlign = "center";
  rg.textBaseline = "middle";
  rg.fillStyle = "#ffffff";
  rg.fillText("AGENTIX", cx, cy - 4);
  rg.font = "700 12px system-ui, sans-serif";
  rg.fillText("2K26", cx, cy + 12);
  const rTex = new THREE.CanvasTexture(rc);
  rTex.colorSpace = THREE.SRGBColorSpace;
  const [rx, rz] = W([840, 860]);
  const rMesh = new THREE.Mesh(
    new THREE.CircleGeometry(1.45, 28),
    new THREE.MeshBasicMaterial({ map: rTex, transparent: true, opacity: 0.92, depthWrite: false })
  );
  rMesh.rotation.x = -Math.PI / 2;
  rMesh.position.set(rx, 0.025, rz);
  walkOnlyGroup.add(rMesh);
}
const courtBorder = new THREE.Line(
  new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-94, -13.04, -32),
    new THREE.Vector3(-42, -13.04, -32),
    new THREE.Vector3(-42, -13.04, 20),
    new THREE.Vector3(-94, -13.04, 20),
    new THREE.Vector3(-94, -13.04, -32),
  ]),
  new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.38 })
);
scene.add(courtBorder);

// Subtle low-contrast horizon hills around campus (fade softly into atmospheric fog!)
const hillMat = new THREE.MeshStandardMaterial({ color: 0x25383e, roughness: 1.0, metalness: 0 });
[[-168, -158, 108, 38], [150, -182, 122, 44], [198, 108, 98, 34], [-184, 146, 98, 30]].forEach(([hx, hz, rad, hh]) => {
  const hMesh = new THREE.Mesh(new THREE.ConeGeometry(rad, hh, 14), hillMat);
  hMesh.position.set(hx, -13 + hh / 2 - 4, hz);
  hMesh.castShadow = false;
  hMesh.receiveShadow = false;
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

// Lower floor blue parapet tiers + continuous vertical white atrium piers tying Floors 1–3 into Floor 4!
const ptsLowerRing = [...COURTYARD, COURTYARD[0]];
for (let i = 0; i < COURTYARD.length; i++) {
  const [ax, az] = W(ptsLowerRing[i]);
  const [bx, bz] = W(ptsLowerRing[i + 1]);
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 0.8) continue;
  const ang = -Math.atan2(bz - az, bx - ax);
  for (let fl = 1; fl <= 3; fl++) {
    const tierY = -fl * 3.35;
    const band = new THREE.Mesh(new THREE.BoxGeometry(len, 0.38, 0.56), matParapetBlue);
    band.position.set((ax + bx) / 2, tierY, (az + bz) / 2);
    band.rotation.y = ang;
    scene.add(band);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.04, 0.09, 0.62), matGraniteCap);
    cap.position.set((ax + bx) / 2, tierY + 0.22, (az + bz) / 2);
    cap.rotation.y = ang;
    scene.add(cap);
  }
  const pierCount = Math.max(1, Math.round(len / 5.2));
  for (let s = 0; s < pierCount; s++) {
    const t = s / pierCount;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.46, 13.0, 0.52), matCol);
    pier.position.set(ax + (bx - ax) * t, -6.5, az + (bz - az) * t);
    pier.rotation.y = ang;
    scene.add(pier);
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
  // Vayu outer SW balcony — flush to AB-04 corner (372,492) & WALKS[0] SW edge!
  [[104, 254], [372, 492]],
  // Aakash outer NW balcony — flush!
  [[34, 956], [344, 700]],
  // Varun outer SE balcony — flush to corridor edge!
  [[1606, 274], [1345, 506]],
  // Agni outer NE balcony — tightly flush to corridor edge!
  [[1656, 954], [1352, 690]],
  // SW Open-to-Sky lightwell railings (seals missing walls between A-41 / AB-04 and G-04!)
  [[476, 650], [430, 718]],
  [[560, 710], [642, 736]],
  [[476, 650], [560, 710]],
  // SE Open-to-Sky lightwell railings (seals missing walls between F-41 / EF-04 and G-04!)
  [[1218, 654], [1254, 720]],
  [[1126, 712], [1058, 736]],
  [[1218, 654], [1126, 712]],
];
// Clean straight open-air ending parapet connecting D-41 NW corner directly to C-43 NE corner!
WING_ENDS.push([[690, 289], [754, 228]]);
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
// Set curvedArch=true for full curved VIIT arch spandrel matching the real panorama photos (j_se.jpg, f-41.jpg, ef-04.jpg).
function addArchBanner(px, py, rotDeg, line1, line2, width = 5.2, curvedArch = false) {
  const tex = createArchBannerTexture(line1, line2);
  const grp = new THREE.Group();
  const [x, z] = W([px, py]);
  grp.position.set(x, 0, z);
  grp.rotation.y = (rotDeg * Math.PI) / 180;

  const bannerH = width < 4 ? 0.96 : 1.18;
  const bannerMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide });
  const archBlueMat = new THREE.MeshStandardMaterial({ color: 0x154b98, roughness: 0.52, metalness: 0.08 });

  if (curvedArch) {
    // True curved VIIT royal-blue arch fascia spanning wall-to-wall with generous walking headroom
    const halfW = width / 2;
    const archTop = 3.56;
    const archSpring = 2.08;
    const archCrown = 2.72;
    const aShape = new THREE.Shape();
    aShape.moveTo(-halfW, archSpring);
    aShape.quadraticCurveTo(0, archCrown + 0.64, halfW, archSpring);
    aShape.lineTo(halfW, archTop);
    aShape.lineTo(-halfW, archTop);
    aShape.closePath();
    const archGeo = new THREE.ExtrudeGeometry(aShape, { depth: 0.24, bevelEnabled: false });
    archGeo.translate(0, 0, -0.12);
    const archMesh = new THREE.Mesh(archGeo, archBlueMat);
    archMesh.castShadow = true;
    grp.add(archMesh);

    // Crisp upright sign faces on BOTH sides of the arch header (zero clipping, readable both directions!)
    const signW = width * 0.94;
    const signH = 0.78;
    const signY = 3.14;
    const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), bannerMat);
    frontSign.position.set(0, signY, 0.13);
    const backSign = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), bannerMat);
    backSign.position.set(0, signY, -0.13);
    backSign.rotation.y = Math.PI;
    grp.add(frontSign, backSign);
  } else {
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(width, bannerH, 0.16),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
    );
    banner.position.set(0, 3.56 - bannerH / 2, 0);
    grp.add(banner);
  }

  // Solid white masonry portal header + left/right support columns (so NO banner ever floats in mid-air!)
  const header = new THREE.Mesh(new THREE.BoxGeometry(width + 0.56, 0.24, 0.34), matCol);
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
// Authentic AKCNB arched overhead hoarding banner modeled from real g-04.jpg pano (upright on both sides!)
function addAkcnbArchBanner(px, py, rotDeg, width = 6.2) {
  const grp = new THREE.Group();
  const [x, z] = W([px, py]);
  grp.position.set(x, 0, z);
  grp.rotation.y = (rotDeg * Math.PI) / 180;

  const halfW = width / 2;
  const archTop = 3.58;
  const archSpring = 2.08;
  const archCrown = 2.58;

  // Royal-blue curved arch hoarding backing spanning pillar-to-pillar with walking headroom
  const aShape = new THREE.Shape();
  aShape.moveTo(-halfW, archSpring);
  aShape.quadraticCurveTo(0, archCrown + 0.56, halfW, archSpring);
  aShape.lineTo(halfW, archTop);
  aShape.lineTo(-halfW, archTop);
  aShape.closePath();
  const archGeo = new THREE.ExtrudeGeometry(aShape, { depth: 0.22, bevelEnabled: false });
  archGeo.translate(0, 0, -0.11);
  const archBlueMat = new THREE.MeshStandardMaterial({ color: 0x155298, roughness: 0.5, metalness: 0.06 });
  const archMesh = new THREE.Mesh(archGeo, archBlueMat);
  archMesh.castShadow = true;
  grp.add(archMesh);

  // Subtle white fascia border trim along top edge matching campus banner hem
  const trimTop = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.08, 0.06, 0.25),
    new THREE.MeshBasicMaterial({ color: 0xf4f7fb })
  );
  trimTop.position.set(0, archTop - 0.02, 0);
  grp.add(trimTop);

  // Upright, un-mirrored real AKCNB banner face on BOTH sides (portrait + full lettering readable either direction!)
  const signW = width * 0.96;
  const signH = signW * (280 / 1280);
  const signY = archTop - signH / 2 - 0.06;
  const bannerMat = new THREE.MeshBasicMaterial({ map: akcnbBannerTex, side: THREE.FrontSide });
  const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), bannerMat);
  frontSign.position.set(0, signY, 0.125);
  const backSign = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), bannerMat);
  backSign.position.set(0, signY, -0.125);
  backSign.rotation.y = Math.PI;
  grp.add(frontSign, backSign);

  // Solid white masonry portal header + left/right support columns so hoarding anchors cleanly
  const header = new THREE.Mesh(new THREE.BoxGeometry(width + 0.56, 0.24, 0.34), matCol);
  header.position.set(0, 3.68, 0);
  grp.add(header);
  [-halfW - 0.16, halfW + 0.16].forEach((ox) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.66, 0.32), matCol);
    pillar.position.set(ox, 1.83, 0);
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
// Placed cleanly PERPENDICULAR across the Varun corridor opening, right BEFORE E-41(A)/E-41(B) washrooms!
addArchBanner(1282, 489, -50.1, "DEPARTMENT OF", "CIVIL ENGINEERING", 3.05);
// Real MCA curved royal-blue arch spanning EF-04 SE wall <-> F-41 NW corner (perpendicular at +49.6°, per j_se.jpg & f-41.jpg!)
addArchBanner(1280, 698, 49.6, "DEPARTMENT OF", "MASTER IN COMPUTER APP.", 3.55, true);
// Real AKCNB (Abdul Kalam Centre for Nation Building, G-04) banners at BOTH entry junction points (SW & SE)!
addAkcnbArchBanner(672, 703, 49.1, 6.2);  // SW entry junction (from AB-04 / Aakash into G-04 AKCNB)
addAkcnbArchBanner(1009, 703, -49.5, 6.1); // SE entry junction (from EF-04 / Agni into G-04 AKCNB)

// (Duplicate floating iron bars removed: WING_ENDS already draws a single crisp parapet + cap + balusters!)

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
  const nodeId = ROOM_NAME_TO_ID[name] || name;
  const sideMat = isLift
    ? new THREE.MeshStandardMaterial({ color: 0x9aa4b2, roughness: 0.35, metalness: 0.55 })
    : g04
    ? new THREE.MeshStandardMaterial({ map: glassHallTex, roughness: 0.25, metalness: 0.25 })
    : new THREE.MeshStandardMaterial({ map: getWallTex("#ebe3d2"), roughness: 0.78 });

  // Use each room's EXACT VIIT floor-plan pastel colour on the roof + clean cream/taupe on the walls!
  const mesh = solid(shapeOf(pts), [matRoofByName(color), sideMat], 0, h, isLift ? 0x38bdf8 : 0x2a364a);
  mesh.userData.roomName = name;
  mesh.userData.nodeId = nodeId;
  mesh.userData.baseRoofHex = color;
  mesh.userData.height = h;
  clickableRoomMeshes.push(mesh);
  roomMeshesById.set(nodeId, mesh);
  roomPolyById.set(nodeId, pts);

  // Solid architectural roof parapet coping lip + recessed mechanical skylight frame (matches real VIIT roof edges!)
  const rimPts = [...pts, pts[0]].map((pt) => { const [rx, rz] = W(pt); return new THREE.Vector3(rx, h + 0.09, rz); });
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(rimPts), new THREE.LineBasicMaterial({ color: isLift ? 0x00b8f4 : 0x1e293b, transparent: true, opacity: 0.72 })));
  if (!g04 && !isLift && (name.startsWith("B-44") || name.startsWith("D-42") || name.startsWith("E-43") || name.startsWith("F-43") || name.startsWith("A-43"))) {
    const [hx, hz] = W(mid(pts));
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.48, 0.82), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.55, metalness: 0.35 }));
    hvac.position.set(hx + 0.9, h + 0.24, hz - 0.6);
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12), matIron);
    fan.position.set(hx + 0.9, h + 0.5, hz - 0.6);
    scene.add(hvac, fan);
  }

  const [x, y] = g04 ? [834, 925] : mid(pts);
  const sz = isLift ? 1.15 : 1.42;
  const sp = label(name, x, y, h + 0.85, sz);
  roomLabelMetaById.set(nodeId, { sprite: sp, baseText: name, x, y, yElev: h + 0.85, size: sz });
}
baseRoomClickables = [...clickableRoomMeshes];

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
// G-04 interior rooms with clean cream header bands (zero UV stripe artifact!)
for (const [name, str] of INNER) {
  const pts = P(str);
  const innerMesh = solid(shapeOf(pts), [new THREE.MeshStandardMaterial({ color: 0xc4b078, roughness: 0.7 }), matRoofFascia], 2.6, 0.85, 0x38bdf8);
  const [mx, my] = mid(pts);
  if (!name) {
    // Unlabeled interior partition inside Abdul Kalam Center — clicking routes to G-04 only
    innerMesh.userData.roomName = "G-04 Kalam Center";
    innerMesh.userData.nodeId = "G-04";
    clickableRoomMeshes.push(innerMesh);
    baseRoomClickables.push(innerMesh);
    continue;
  }
  const sp = label(name, mx, my, 3.9, 1.05);
  const innerId = ROOM_NAME_TO_ID[name];
  if (innerId) {
    innerMesh.userData.roomName = name;
    innerMesh.userData.nodeId = innerId;
    innerMesh.userData.baseRoofHex = "#c4b078";
    innerMesh.userData.height = 3.45;
    clickableRoomMeshes.push(innerMesh);
    baseRoomClickables.push(innerMesh);
    roomMeshesById.set(innerId, innerMesh);
    roomPolyById.set(innerId, pts);
    roomLabelMetaById.set(innerId, { sprite: sp, baseText: name, x: mx, y: my, yElev: 3.9, size: 1.05 });
  }
}

// AGENTIX 2K26 Standee Banner right outside G-04 Abdul Kalam Center entrance (seen in real photo!)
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
BLOCKS.forEach(([t, x, y]) => {
  const sp = label(t, x, y, 1.35, 1.95);
  if (t === "COURTYARD") {
    roomLabelMetaById.set("COURTYARD", { sprite: sp, baseText: "Courtyard", x, y, yElev: 1.35, size: 1.95 });
  }
});

// Electric cyan architectural courtyard accent rim
const courtRimPts = [...COURTYARD, COURTYARD[0]].map((p) => { const [x, z] = W(p); return new THREE.Vector3(x, 0.06, z); });
scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(courtRimPts), new THREE.LineBasicMaterial({ color: 0x00b8f4, transparent: true, opacity: 0.62 })));

// Enclosed VIIT Granite Stairwells matching j_nw.jpg (NW beside AB-04/C-41) & lift.jpg (beside Teja Lift):
// solid two-tone masonry walls, sunlit upper transom window wall, ascending granite flight with concrete
// waist slab, center balustrade + brushed steel handrail, diagonal overhead soffit, and neat recessed down-shaft.
function addWallSegment(aPx, bPx, yBase = 0, height = 3.55, thick = 0.28, mat = solidMasonryMat) {
  const [ax, az] = W(aPx);
  const [bx, bz] = W(bPx);
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 0.08) return null;
  const g = new THREE.BoxGeometry(len, height, thick);
  // Keep UV vertical framing crisp on two-tone plaster walls
  const m = new THREE.Mesh(g, mat);
  m.position.set((ax + bx) / 2, yBase + height / 2, (az + bz) / 2);
  m.rotation.y = -Math.atan2(bz - az, bx - ax);
  m.castShadow = true;
  m.receiveShadow = true;
  scene.add(m);
  return m;
}

function addFloorApron(pts, holePolys = []) {
  const s = shapeOf(pts);
  holePolys.forEach((hp) => s.holes.push(shapeOf(hp, THREE.Path)));
  solid(s, floorMat, -0.305, 0.295, 0x3b4d66);
  const pGeo = new THREE.ExtrudeGeometry(s, { depth: 12.695, bevelEnabled: false }).rotateX(-Math.PI / 2);
  fixExtrudeWallUVs(pGeo, 12.695);
  const plinth = new THREE.Mesh(pGeo, [matRoofFascia, lowerFacadeMat]);
  plinth.position.y = -13.0;
  scene.add(plinth);
  // Matching corridor ceiling slab in 3D Walk (hidden in cutaway 3D Map/Plan!)
  const cg = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: false }).rotateX(-Math.PI / 2);
  const cm = new THREE.Mesh(cg, matRoofFascia);
  cm.position.y = 3.55;
  walkOnlyGroup.add(cm);
  const soffit = new THREE.Mesh(new THREE.ShapeGeometry(s), matCeiling);
  soffit.rotation.x = -Math.PI / 2;
  soffit.position.y = 3.54;
  walkOnlyGroup.add(soffit);
}

function stairwellLocalToPlan(px, py, rotDeg, lx, lz) {
  const r = (rotDeg * Math.PI) / 180;
  return [
    px + (lx * Math.cos(r) + lz * Math.sin(r)) / S,
    py + (-lx * Math.sin(r) + lz * Math.cos(r)) / S,
  ];
}

function createFloorPlanBoardTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 192;
  const g = c.getContext("2d");
  g.fillStyle = "#e8f2ee";
  g.fillRect(0, 0, 256, 192);
  g.strokeStyle = "#166534";
  g.lineWidth = 6;
  g.strokeRect(5, 5, 246, 182);
  g.fillStyle = "#14532d";
  g.font = "800 18px system-ui, sans-serif";
  g.textAlign = "center";
  g.fillText("VIIT · FOURTH FLOOR", 128, 30);
  // Stylized X-wing plan diamond
  g.save();
  g.translate(128, 108);
  g.rotate(Math.PI / 4);
  g.fillStyle = "#0ea5e9";
  g.fillRect(-38, -38, 76, 76);
  g.fillStyle = "#ffffff";
  g.fillRect(-20, -20, 40, 40);
  g.restore();
  g.fillStyle = "#1e293b";
  g.font = "700 12px system-ui, sans-serif";
  g.fillText("YOU ARE HERE", 128, 174);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addEnclosedStairwell({ px, py, rotDeg, width = 4.2, depth = 4.8, variant = "nw" }) {
  const [sx, sz] = W([px, py]);
  const grp = new THREE.Group();
  grp.position.set(sx, 0, sz);
  grp.rotation.y = (rotDeg * Math.PI) / 180;

  const wallH = 3.55;
  const wallT = 0.24;
  const halfW = width / 2;
  const upW = width * 0.5;
  const downW = width - upW;
  const upCenterX = -halfW + upW / 2;
  const downCenterX = halfW - downW / 2;

  const treadMat = new THREE.MeshStandardMaterial({ color: 0x1b2027, roughness: 0.34, metalness: 0.18 });
  const riserMat = new THREE.MeshStandardMaterial({ color: 0xede6d8, roughness: 0.78 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.74, roughness: 0.24 });
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xede6d8, roughness: 0.8 });
  const soffitMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e7, roughness: 0.88, emissive: 0x3b3730, emissiveIntensity: 0.35, side: THREE.DoubleSide });
  const transomMat = new THREE.MeshBasicMaterial({ color: 0xe8f3ff });
  const shaftDarkMat = new THREE.MeshStandardMaterial({ color: 0x28303b, roughness: 0.92, side: THREE.BackSide });

  // 1. Solid left & right enclosing two-tone stairwell walls + crisp front corner pilasters
  [-halfW - wallT / 2, halfW + wallT / 2].forEach((wx) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, depth), solidMasonryMat);
    sideWall.position.set(wx, wallH / 2, -depth / 2);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    grp.add(sideWall);
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(wallT + 0.08, wallH, 0.28), matCol);
    pilaster.position.set(wx, wallH / 2, 0.02);
    pilaster.castShadow = true;
    grp.add(pilaster);
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(wallT + 0.14, 0.22, 0.34), matGraniteCap);
    pBase.position.set(wx, 0.11, 0.02);
    grp.add(pBase);
  });

  // 2. Solid back stairwell enclosure wall with horizontal sunlit ventilator transoms (matches j_nw.jpg & lift.jpg!)
  const backLower = new THREE.Mesh(new THREE.BoxGeometry(width + wallT * 2, 2.25, wallT), solidMasonryMat);
  backLower.position.set(0, 1.125, -depth - wallT / 2);
  backLower.receiveShadow = true;
  grp.add(backLower);
  const backBand = new THREE.Mesh(new THREE.BoxGeometry(width + wallT * 2, 0.18, wallT + 0.04), matCol);
  backBand.position.set(0, 3.46, -depth - wallT / 2);
  grp.add(backBand);
  // Bright frosted transom window bays across the upper stairwell back wall
  const transomGlow = new THREE.Mesh(new THREE.BoxGeometry(width - 0.2, 1.12, 0.08), transomMat);
  transomGlow.position.set(0, 2.81, -depth - wallT / 2);
  grp.add(transomGlow);
  for (let m = -1; m <= 1; m++) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.16, 0.18), matCol);
    mullion.position.set(m * (width * 0.26), 2.81, -depth - wallT / 2);
    grp.add(mullion);
  }

  // 3. Ascending granite flight (left half) + solid concrete waist slab underneath (zero floating treads!)
  const stepCount = 11;
  const stepRise = 0.20;
  const stepRun = 0.31;
  const flightLen = stepCount * stepRun;
  const flightTopY = stepCount * stepRise;
  for (let i = 0; i < stepCount; i++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(upW - 0.04, stepRise, stepRun),
      [riserMat, riserMat, treadMat, plasterMat, riserMat, riserMat]
    );
    step.position.set(upCenterX, stepRise * (i + 0.5), -0.22 - (i + 0.5) * stepRun);
    step.castShadow = true;
    step.receiveShadow = true;
    grp.add(step);
    // Crisp dark-granite bullnose nosing lip matching j_nw.jpg & lift.jpg steps from eye level!
    const nosing = new THREE.Mesh(
      new THREE.BoxGeometry(upW - 0.03, 0.048, stepRun + 0.035),
      treadMat
    );
    nosing.position.set(upCenterX, stepRise * (i + 1) - 0.016, -0.22 - (i + 0.5) * stepRun + 0.016);
    grp.add(nosing);
  }
  // Solid triangular side/under-stair masonry fill under ascending flight (rotateY(+PI/2) sends +X -> -Z, +Z -> +X!)
  const underShape = new THREE.Shape();
  underShape.moveTo(0, 0);
  underShape.lineTo(flightLen + 0.22, 0);
  underShape.lineTo(flightLen + 0.22, flightTopY);
  underShape.lineTo(0.22, 0);
  underShape.closePath();
  const underGeo = new THREE.ExtrudeGeometry(underShape, { depth: upW - 0.04, bevelEnabled: false });
  underGeo.rotateY(Math.PI / 2);
  const underFill = new THREE.Mesh(underGeo, plasterMat);
  underFill.position.set(upCenterX - (upW - 0.04) / 2, 0, 0);
  grp.add(underFill);

  // Upper mid-landing slab sealing cleanly to the back wall
  const landingDepth = Math.max(0.95, depth - (0.22 + flightLen));
  const landing = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.04, 0.26, landingDepth),
    [plasterMat, plasterMat, treadMat, soffitMat, plasterMat, plasterMat]
  );
  landing.position.set(0, flightTopY - 0.13, -depth + landingDepth / 2);
  landing.receiveShadow = true;
  grp.add(landing);

  // 4. Center divider concrete half-wall balustrade + brushed stainless-steel handrail (+slope tilts -Z UP!)
  const diagLen = Math.hypot(flightLen, flightTopY);
  const slope = Math.atan2(flightTopY, flightLen);
  const balWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, diagLen + 0.25), plasterMat);
  balWall.position.set(0, flightTopY / 2 + 0.26, -0.22 - flightLen / 2);
  balWall.rotation.x = slope;
  grp.add(balWall);
  const balCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, diagLen + 0.3), treadMat);
  balCap.position.set(0, flightTopY / 2 + 0.64, -0.22 - flightLen / 2);
  balCap.rotation.x = slope;
  grp.add(balCap);
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, diagLen + 0.35, 8), railMat);
  rail.position.set(0, flightTopY / 2 + 0.88, -0.22 - flightLen / 2);
  // Negative rotation sends CylinderGeometry (+Y) toward (-Z, +Y) ascending up the stairs!
  rail.rotation.x = -(Math.PI / 2 - slope);
  grp.add(rail);
  [0, 0.5, 1].forEach((t) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 6), railMat);
    post.position.set(0, flightTopY * t + 0.75, -0.22 - flightLen * t);
    grp.add(post);
  });

  // 5. Right half: neat enclosed descending shaft + crisp granite curb + steel safety railing (zero clumsy floating blocks!)
  const shaftDepth = depth - landingDepth - 0.22;
  const shaftBox = new THREE.Mesh(new THREE.BoxGeometry(downW - 0.04, 2.2, shaftDepth), shaftDarkMat);
  shaftBox.position.set(downCenterX, -1.1, -(0.22 + shaftDepth / 2));
  grp.add(shaftBox);
  for (let i = 0; i < 6; i++) {
    const dStep = new THREE.Mesh(new THREE.BoxGeometry(downW - 0.14, 0.18, 0.30), [riserMat, riserMat, treadMat, plasterMat, riserMat, riserMat]);
    dStep.position.set(downCenterX, -0.18 * (i + 0.5), -0.42 - i * 0.30);
    grp.add(dStep);
  }
  // Low concrete safety curb & stainless steel guard rail across the right descending mouth
  const curb = new THREE.Mesh(new THREE.BoxGeometry(downW, 0.24, 0.18), matGraniteCap);
  curb.position.set(downCenterX, 0.12, -0.06);
  grp.add(curb);
  const topGuard = new THREE.Mesh(new THREE.BoxGeometry(downW, 0.05, 0.05), railMat);
  topGuard.position.set(downCenterX, 0.96, -0.06);
  grp.add(topGuard);
  const midGuard = new THREE.Mesh(new THREE.BoxGeometry(downW, 0.04, 0.04), railMat);
  midGuard.position.set(downCenterX, 0.58, -0.06);
  grp.add(midGuard);
  for (let b = 0; b <= 3; b++) {
    const gx = downCenterX - downW / 2 + 0.08 + (b / 3) * (downW - 0.16);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.86, 0.045), railMat);
    post.position.set(gx, 0.53, -0.06);
    grp.add(post);
  }

  // Smooth white diagonal concrete soffit slab sweeping DOWN toward the mid-landing & UP to front ceiling!
  const soffitSlopeLen = Math.hypot(depth - landingDepth, 1.48);
  const soffitSlope = Math.atan2(1.48, depth - landingDepth);
  const upperSoffit = new THREE.Mesh(new THREE.BoxGeometry(downW - 0.04, 0.22, soffitSlopeLen), soffitMat);
  upperSoffit.position.set(downCenterX, flightTopY + 0.68, -(depth - landingDepth) / 2 - 0.2);
  upperSoffit.rotation.x = -soffitSlope;
  grp.add(upperSoffit);

  // Subtle exterior fascia header above mouth (visible in 3D Walk, blends seamlessly with corridor ceiling!)
  const mouthBeam = new THREE.Mesh(new THREE.BoxGeometry(width + wallT * 2 + 0.06, 0.34, 0.32), matCol);
  mouthBeam.position.set(0, wallH - 0.12, 0.02);
  walkOnlyGroup.add(mouthBeam);
  // Align walk-only beam cleanly in world space
  mouthBeam.position.set(sx, wallH - 0.12, sz);
  mouthBeam.rotation.y = (rotDeg * Math.PI) / 180;

  // Photo-matched bonus details: green VIIT Floor-4 Plan board (j_nw.jpg) & framed blue-iron Lift corner rail (lift.jpg)
  if (variant === "nw") {
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 1.15),
      new THREE.MeshBasicMaterial({ map: createFloorPlanBoardTexture() })
    );
    board.position.set(halfW + wallT + 0.02, 1.85, -1.2);
    board.rotation.y = Math.PI / 2;
    grp.add(board);
  } else if (variant === "lift") {
    const nicheFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.62, 0.08), matParapetBlue);
    nicheFrame.position.set(-halfW - wallT - 0.45, 0.31, -0.05);
    const nicheRail = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.06), matIron);
    nicheRail.position.set(-halfW - wallT - 0.45, 0.88, -0.05);
    grp.add(nicheFrame, nicheRail);
  }

  label("Stairs", px, py, 3.85, 0.92);
  scene.add(grp);
}

// Seamless granite lobby floor aprons + masonry plinths filling the empty floor voids around both stairwells,
// with crisp rectangular cutout holes directly over each descending stairwell shaft so steps go cleanly down!
const nwPitHole = [
  stairwellLocalToPlan(480, 470, 49.5, 0.08, -0.24),
  stairwellLocalToPlan(480, 470, 49.5, 2.02, -0.24),
  stairwellLocalToPlan(480, 470, 49.5, 2.02, -3.55),
  stairwellLocalToPlan(480, 470, 49.5, 0.08, -3.55),
];
const liftPitHole = [
  stairwellLocalToPlan(1138, 484, -49.5, 0.08, -0.24),
  stairwellLocalToPlan(1138, 484, -49.5, 2.02, -0.24),
  stairwellLocalToPlan(1138, 484, -49.5, 2.02, -3.55),
  stairwellLocalToPlan(1138, 484, -49.5, 0.08, -3.55),
];
addFloorApron(P("393,453 482,381 500,440 588,515 512,566 432,506"), [nwPitHole]);
addFloorApron(P("1064,490 1153,415 1188,393 1282,465 1204,548 1104,530"), [liftPitHole]);

// Build both enclosed symmetrical staircases (zero clipping into B-41A, C-41, D-44, Lift, or E-41A!)
addEnclosedStairwell({ px: 480, py: 470, rotDeg: 49.5, width: 4.2, depth: 5.0, variant: "nw" });
addEnclosedStairwell({ px: 1138, py: 484, rotDeg: -49.5, width: 4.2, depth: 4.8, variant: "lift" });

// Neat connecting two-tone masonry wing walls sealing corner gaps between stairwells and neighboring rooms
addWallSegment([482, 381], [456, 405], 0, 3.55, 0.28); // B-41(A) SE corner -> NW stairwell back-right
addWallSegment([393, 453], [420, 447], 0, 3.55, 0.28); // B-41(A) SW corner -> NW stairwell back-left
addWallSegment([500, 440], [503, 445], 0, 3.55, 0.30); // C-41 NW corner -> NW stairwell front-right
addWallSegment([1115, 500], [1119, 462], 0, 3.55, 0.28); // Lift SE corner -> Lift stairwell front-left
addWallSegment([1153, 415], [1165, 423], 0, 3.55, 0.28); // D-44 back corner -> Lift stairwell back-left
addWallSegment([1188, 393], [1203, 468], 0, 3.55, 0.28); // E-41(A) NW corner -> Lift stairwell back-right

// Build full VIIT surrounding campus & interior polish (solar panels, waving flag, hoops, instanced trees, massing, LEDs, desks, fountain!)
const envPolish = buildEnvironmentPolish({ scene, walkOnlyGroup, W, COURTYARD, WALKS, rooms: ROOMS, plazaTex });
let nightMode = false;
let campusContextVisible = true;
let activeCategory = "all";
let routeSheetOpen = false;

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
    "D-41": 3,                  // SW edge — keeps D-41, D-42, D-43, D-44 in one straight linear Teja row!
    "D-42": 3,                  // SW edge straight into Teja corridor
    "D-43": 3,                  // SW edge straight into Teja corridor
    "D-44": 3,                  // SW edge straight into Teja corridor
    "B-44": 3, "B-43": 3, "B-42": 3, "B-41(B) Ladies": 3, "B-41(A) Gents": 3,
    "E-44 MCA Staff": 2, "E-43": 2, "E-42": 2, "E-41(B) Ladies": 2, "E-41(A) Gents": 2,
    "A-41 IT Staff": 0, "A-42": 0, "A-43 Lecture Hall": 0, "A-44 Lecture Hall": 0,
    "G-04 Kalam Center": 2,     // Center north entrance notch under Abdul Kalam Center arch banner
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

    // Detailed Door / Stainless Steel Lift Shaft + Recessed Dark Granite Architrave Frame
    const [dx, dz] = W(out(1.2));
    const doorW = isLift ? 1.55 : 1.32;
    const doorH = 2.28;
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(doorW, doorH, 0.16),
      new THREE.MeshStandardMaterial({ map: isLift ? liftDoorTex : woodDoorTex, roughness: isLift ? 0.3 : 0.72, metalness: isLift ? 0.65 : 0.05 })
    );
    door.position.set(dx, doorH / 2, dz);
    door.rotation.y = doorAng;
    const frameGrp = new THREE.Group();
    frameGrp.position.set(dx, 0, dz);
    frameGrp.rotation.y = doorAng;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.28, 0.16, 0.24), matGraniteCap);
    lintel.position.set(0, doorH + 0.08, 0.02);
    const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.14, doorH, 0.24), matGraniteCap);
    jambL.position.set(-(doorW / 2 + 0.07), doorH / 2, 0.02);
    const jambR = new THREE.Mesh(new THREE.BoxGeometry(0.14, doorH, 0.24), matGraniteCap);
    jambR.position.set(doorW / 2 + 0.07, doorH / 2, 0.02);
    frameGrp.add(lintel, jambL, jambR);
    scene.add(door, frameGrp);

    // Authentic Red+Blue Enameled VIIT Room Sign Plaque right over every doorway!
    const [px, pz] = W(out(2.2));
    const nodeId = ROOM_NAME_TO_ID[name] || name;
    const plaqueLabel = isLift ? "Lift Elevator · 4F" : name;
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.39, 0.08),
      new THREE.MeshBasicMaterial({ map: createRoomPlaqueTexture(plaqueLabel) })
    );
    plaque.position.set(px, 2.58, pz);
    plaque.rotation.y = doorAng;
    plaque.userData.baseLabel = plaqueLabel;
    scene.add(plaque);
    roomPlaqueMeshesById.set(nodeId, plaque);

    // Decorative potted plants outside key halls & labs (matches real photos!)
    if (name.startsWith("D-4") || name.startsWith("C-4") || name.startsWith("AB-04") || name.startsWith("EF-04")) {
      const [plx, plz] = W([m[0] + nx * 4 * side - (b[0] - a[0]) / len * 16, m[1] + ny * 4 * side - (b[1] - a[1]) / len * 16]);
      addPottedPlant(plx, plz);
    }

    const stand = [34, 28, 22, 16, 10].map(out).find(free) || out(22);
    places.push({
      nodeId,
      name,
      baseName: name,
      shortName: name,
      baseShortName: name,
      block: "",
      roomType: "",
      description: "",
      publicNote: "",
      closed: false,
      restricted: false,
      redacted: false,
      isCustom: false,
      anchorId: null,
      stand,
      face: m,
      center: mid(q),
      photoFile,
      panorama: photoFile ? `/static/panoramas/${photoFile}` : null,
      axisLeft,
      axisRight,
      baseStand: [...stand],
      baseFace: [...m],
      baseCenter: mid(q),
      basePhotoFile: photoFile,
    });
    break;
  }
});

// Precompute walkable grid cells for fast nearest-corridor snapping (junctions, inner rooms, custom rooms)
const FREE_SNAP_PTS = [];
for (let gx = 0; gx <= PLAN_W; gx += 14) {
  for (let gy = 0; gy <= PLAN_H; gy += 14) {
    if (free([gx, gy])) FREE_SNAP_PTS.push([gx, gy]);
  }
}
function nearestFreePoint(targetPt) {
  if (free(targetPt)) return [targetPt[0], targetPt[1]];
  let best = FREE_SNAP_PTS[0] || [505, 582];
  let bestD = Infinity;
  for (const p of FREE_SNAP_PTS) {
    const d = (p[0] - targetPt[0]) ** 2 + (p[1] - targetPt[1]) ** 2;
    if (d < bestD) { bestD = d; best = p; }
  }
  return [best[0], best[1]];
}

// Register remaining 2 graph rooms so ALL 31 rooms in /api/floor4 are routable & overridable on /
const basePlaceById = new Map(places.map((p) => [p.nodeId, p]));
[
  { nodeId: "MEETING_HALL", name: "Meeting Hall", shortName: "Meeting Hall", center: [1084.8, 810], photoFile: "meeting_hall.jpg", axisLeft: 270, axisRight: 90 },
  { nodeId: "COURTYARD", name: "Courtyard", shortName: "Courtyard", center: [833, 583], standOverride: [840, 799], photoFile: "courtyard.jpg", axisLeft: 270, axisRight: 90 },
].forEach((extra) => {
  if (basePlaceById.has(extra.nodeId)) return;
  const stand = extra.standOverride ? nearestFreePoint(extra.standOverride) : nearestFreePoint(extra.center);
  const pl = {
    nodeId: extra.nodeId,
    name: extra.name,
    baseName: extra.name,
    shortName: extra.shortName,
    baseShortName: extra.shortName,
    block: extra.nodeId === "COURTYARD" ? "Central Hubs" : "G-Block",
    roomType: "",
    description: "",
    publicNote: "",
    closed: false,
    restricted: false,
    redacted: false,
    isCustom: false,
    anchorId: null,
    stand,
    face: [...extra.center],
    center: [...extra.center],
    photoFile: extra.photoFile,
    panorama: `/static/panoramas/${extra.photoFile}`,
    axisLeft: extra.axisLeft,
    axisRight: extra.axisRight,
    baseStand: [...stand],
    baseFace: [...extra.center],
    baseCenter: [...extra.center],
    basePhotoFile: extra.photoFile,
  };
  places.push(pl);
  basePlaceById.set(extra.nodeId, pl);
});
const basePlaces = [...places];
let placeById = new Map(places.map((p) => [p.nodeId, p]));

// =====================================================================
// ASPHALT / FLIGHT-SIM GLOWING 3D CHEVRON PATHWAY + DESTINATION BEACON
// =====================================================================
const chevronGroup = new THREE.Group();
scene.add(chevronGroup);
const chevronMeshes = [];
let routeRibbonMesh = null;
let routeCasingMesh = null;

// Subtle, clean glowing destination floor ring (never blocks the room view!)
const beaconGroup = new THREE.Group();
const beaconRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.78, 0.068, 8, 32),
  new THREE.MeshBasicMaterial({ color: 0x00b8f4, transparent: true, opacity: 0.94 })
);
beaconRing.rotation.x = Math.PI / 2;
beaconRing.position.y = 0.09;
const beaconBeam = new THREE.Mesh(
  new THREE.CylinderGeometry(0.16, 0.62, 2.5, 16, 1, true),
  new THREE.MeshBasicMaterial({ color: 0x00b8f4, transparent: true, opacity: 0.15, side: THREE.DoubleSide, depthWrite: false })
);
beaconBeam.position.y = 1.25;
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
const laneGlowMat = new THREE.MeshBasicMaterial({ color: 0x00b8f4, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
const laneCasingMat = new THREE.MeshBasicMaterial({ color: 0x163a8a, transparent: true, opacity: 0.68, side: THREE.DoubleSide, depthWrite: false });

function rebuildAsphaltChevrons(pathPts) {
  while (chevronGroup.children.length) chevronGroup.remove(chevronGroup.children[0]);
  chevronMeshes.length = 0;
  if (routeRibbonMesh) { scene.remove(routeRibbonMesh); routeRibbonMesh.geometry.dispose(); routeRibbonMesh = null; }
  if (routeCasingMesh) { scene.remove(routeCasingMesh); routeCasingMesh.geometry.dispose(); routeCasingMesh = null; }
  if (!pathPts || pathPts.length < 2) { beaconGroup.visible = false; return; }

  const worldPts = pathPts.map((p) => { const [x, z] = W(p); return new THREE.Vector3(x, 0.10, z); });
  const curve = new THREE.CatmullRomCurve3(worldPts, false, "catmullrom", 0.1);
  const segs = Math.max(12, worldPts.length * 6);
  routeCasingMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, 0.30, 6, false), laneCasingMat);
  routeCasingMesh.position.y = -0.015;
  scene.add(routeCasingMesh);
  routeRibbonMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, 0.20, 6, false), laneGlowMat);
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
        new THREE.MeshBasicMaterial({ color: 0x38d2ff, transparent: true, opacity: 0.96, side: THREE.DoubleSide, depthWrite: false })
      );
      mesh.position.set(pos.x, 0.16, pos.z);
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
// GRAPH-SYNCED WEIGHTED DIJKSTRA + CORRIDOR BARRIER SEALING
// Matches /map & /tour routing, blockedEdges, closed rooms & redactions!
// =====================================================================
let routeMode = "step_free";
let lastDijkstraStats = { explored: 0, cost: 0, meters: 0 };
let graphData = null;
let blockedEdgeSet = new Set();
let blockedBarriers = [];
let lastGraphFingerprint = "";
let usingOfflineCache = false;
let syncInFlight = false;
let lastBlockToastAt = 0;
let activeRouteMeta = {
  nodePath: [],
  dist: 0,
  mode: "step_free",
  stairsUsed: 0,
  reroutedAroundBlock: false,
  blockedReason: null,
};

function segmentsIntersect(a, b, c, d) {
  const orient = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const onSeg = (p, q, r) =>
    Math.min(p[0], r[0]) - 0.5 <= q[0] &&
    q[0] <= Math.max(p[0], r[0]) + 0.5 &&
    Math.min(p[1], r[1]) - 0.5 <= q[1] &&
    q[1] <= Math.max(p[1], r[1]) + 0.5;
  const o1 = orient(a, b, c);
  const o2 = orient(a, b, d);
  const o3 = orient(c, d, a);
  const o4 = orient(c, d, b);
  if ((o1 > 0 && o2 < 0 || o1 < 0 && o2 > 0) && (o3 > 0 && o4 < 0 || o3 < 0 && o4 > 0)) return true;
  if (Math.abs(o1) < 1e-6 && onSeg(a, c, b)) return true;
  if (Math.abs(o2) < 1e-6 && onSeg(a, d, b)) return true;
  if (Math.abs(o3) < 1e-6 && onSeg(c, a, d)) return true;
  if (Math.abs(o4) < 1e-6 && onSeg(c, b, d)) return true;
  return false;
}

function segmentCrossesAnyBarrier(a, b, barriers) {
  if (!barriers || !barriers.length) return false;
  for (const br of barriers) {
    if (!br.isCorridor || !br.segA || !br.segB) continue;
    if (segmentsIntersect(a, b, br.segA, br.segB)) return true;
  }
  return false;
}

function getNodeWalkPoint(nodeId) {
  const pl = placeById.get(nodeId);
  if (pl && !isNodeRedacted(pl)) return pl.stand;
  const n = graphData?.nodes?.[nodeId];
  if (n && !isNodeRedacted(n) && Number.isFinite(Number(n.x)) && Number.isFinite(Number(n.y))) {
    return nearestFreePoint(plan1000To1600(n.x, n.y));
  }
  if (n?.anchorId && n.anchorId !== nodeId) return getNodeWalkPoint(n.anchorId);
  return [505, 582];
}

function cellPenalty(px, py) {
  // Prefer wide corridor centerlines in Step-Free/Balanced; penalize wall-hugging & crowded corners
  const nearWall =
    !free([px + 10, py]) || !free([px - 10, py]) || !free([px, py + 10]) || !free([px, py - 10]);
  const crowded =
    Math.hypot(px - 505, py - 582) < 60 ||
    Math.hypot(px - 1140, py - 595) < 60 ||
    Math.hypot(px - 835, py - 745) < 65;

  if (routeMode === "fastest") return 1.0;
  if (routeMode === "balanced") {
    return 1.0 + (nearWall ? 0.35 : 0) + (crowded ? 0.45 : 0);
  }
  const nearLift = Math.hypot(px - 1090, py - 498) < 85;
  return (nearLift ? 0.78 : 1.0) + (nearWall ? 0.95 : 0) + (crowded ? 0.25 : 0);
}

function gridRouteBetween(from, to, barriers = []) {
  const C = 7;
  const key = (x, y) => `${x},${y}`;
  const start = from.map((v) => Math.round(v / C));
  const end = to.map((v) => Math.round(v / C));
  const startK = key(...start);

  const distCost = new Map([[startK, 0]]);
  const prev = new Map([[startK, null]]);
  const visited = new Set();
  const pq = [{ x: start[0], y: start[1], k: startK, g: 0 }];
  let explored = 0;

  const dirs = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
  ];

  while (pq.length) {
    let minIdx = 0;
    for (let i = 1; i < pq.length; i++) if (pq[i].g < pq[minIdx].g) minIdx = i;
    const cur = pq.splice(minIdx, 1)[0];
    if (visited.has(cur.k)) continue;
    visited.add(cur.k);
    explored += 1;

    if (Math.abs(cur.x - end[0]) < 2 && Math.abs(cur.y - end[1]) < 2) {
      const endPt = [cur.x * C, cur.y * C];
      if (barriers.length && segmentCrossesAnyBarrier(endPt, to, barriers)) continue;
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

    const curPt = [cur.x * C, cur.y * C];
    for (const [dx, dy, stepLen] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const nk = key(nx, ny);
      if (visited.has(nk)) continue;
      const px = nx * C;
      const py = ny * C;
      if (!free([px, py])) continue;
      if (barriers.length && segmentCrossesAnyBarrier(curPt, [px, py], barriers)) continue;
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

function graphDijkstra(startId, goalId, mode) {
  const nodes = graphData?.nodes;
  if (!nodes || !nodes[startId] || !nodes[goalId]) return null;
  if (isNodeRedacted(nodes[startId]) || isNodeRedacted(nodes[goalId])) {
    return { blockedReason: "restricted", path: [], edgeSeq: [], dist: 0, stairsUsed: 0, reroutedAroundBlock: false };
  }
  if (startId === goalId) {
    return { path: [startId], edgeSeq: [], dist: 0, stairsUsed: 0, mode, reroutedAroundBlock: false, blockedReason: null };
  }

  const compute = (ignoreBlocks) => {
    const dist = {};
    const real = {};
    const prev = {};
    const prevEdge = {};
    const unvisited = new Set(Object.keys(nodes));
    for (const id of unvisited) { dist[id] = Infinity; real[id] = Infinity; }
    dist[startId] = 0; real[startId] = 0;

    while (unvisited.size) {
      let u = null;
      let best = Infinity;
      for (const id of unvisited) if (dist[id] < best) { best = dist[id]; u = id; }
      if (!u || !Number.isFinite(best) || u === goalId) break;
      unvisited.delete(u);

      for (const e of nodes[u].edges || []) {
        const v = e.to;
        if (!unvisited.has(v)) continue;
        if (!ignoreBlocks && (e.blocked || blockedEdgeSet.has(edgeKey(u, v)))) continue;
        if (!ignoreBlocks && (nodes[v].closed || isNodeRedacted(nodes[v])) && v !== goalId && v !== startId) continue;

        const base = Number(e.dist_m) || 6;
        if (mode === "step_free" && e.stairs) continue;
        let w = base;
        if (mode === "balanced") w += (e.stairs ? 12 : 0) + (e.crowded ? 6 : 0);
        else if (mode === "step_free") w += e.crowded ? 4 : 0;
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
    const nodePath = [];
    const edgeSeq = [];
    let cur = goalId;
    while (cur !== undefined) {
      nodePath.unshift(cur);
      if (cur === startId) break;
      edgeSeq.unshift(prevEdge[cur]);
      cur = prev[cur];
    }
    return { path: nodePath, edgeSeq, dist: Math.round(real[goalId]) };
  };

  const res = compute(false);
  if (!res) return null;
  const ideal = compute(true);
  const reroutedAroundBlock = Boolean(
    ideal && res.path.join(">") !== ideal.path.join(">") && blockedEdgeSet.size > 0
  );
  const stairsUsed = res.edgeSeq.filter((e) => e.stairs).length;
  return { ...res, stairsUsed, mode, reroutedAroundBlock, blockedReason: null };
}

function isLineWalkable3D(a, b, barriers = []) {
  if (barriers.length && segmentCrossesAnyBarrier(a, b, barriers)) return false;
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const steps = Math.max(1, Math.ceil(dist / 4));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (!free([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])) return false;
  }
  return true;
}

function smoothPath3D(pts, barriers = []) {
  if (!pts || pts.length <= 2) return pts ? [...pts] : [];
  const out = [pts[0]];
  let i = 0;
  while (i < pts.length - 1) {
    let best = i + 1;
    for (let j = pts.length - 1; j > i + 1; j--) {
      if (isLineWalkable3D(pts[i], pts[j], barriers)) {
        best = j;
        break;
      }
    }
    out.push(pts[best]);
    i = best;
  }
  return out;
}

function traceGraphRoute3D(startPt, routeRes) {
  if (!routeRes || !routeRes.path || routeRes.path.length < 2) return [];
  const full = [];
  let hasStairHop = false;
  for (let i = 0; i < routeRes.path.length - 1; i++) {
    const u = routeRes.path[i];
    const v = routeRes.path[i + 1];
    const e = routeRes.edgeSeq[i] || {};
    const pU = i === 0 ? startPt : getNodeWalkPoint(u);
    const pV = getNodeWalkPoint(v);
    if (Math.hypot(pU[0] - pV[0], pU[1] - pV[1]) < 4) continue;

    let seg = [];
    if (e.stairs) {
      hasStairHop = true;
      if (!segmentCrossesAnyBarrier(pU, pV, blockedBarriers)) seg = [pU, pV];
    } else if (isLineWalkable3D(pU, pV, blockedBarriers)) {
      seg = [pU, pV];
    } else {
      seg = smoothPath3D(gridRouteBetween(pU, pV, blockedBarriers), blockedBarriers);
      if (!seg.length && !segmentCrossesAnyBarrier(pU, pV, blockedBarriers)) {
        seg = [pU, pV];
      }
    }
    if (!seg.length) return [];
    for (let k = 0; k < seg.length; k++) {
      if (full.length && Math.hypot(full[full.length - 1][0] - seg[k][0], full[full.length - 1][1] - seg[k][1]) < 2) continue;
      full.push(seg[k]);
    }
  }
  return hasStairHop ? full : smoothPath3D(full, blockedBarriers);
}

function routePath(from, to, opts = {}) {
  const fromPlace = opts.fromPlace || nearestPlaceTo(from);
  const toPlace = opts.toPlace || nearestPlaceTo(to);
  if (graphData && fromPlace?.nodeId && toPlace?.nodeId) {
    const res = graphDijkstra(fromPlace.nodeId, toPlace.nodeId, routeMode);
    if (!res) {
      activeRouteMeta = { nodePath: [], dist: 0, mode: routeMode, stairsUsed: 0, reroutedAroundBlock: false, blockedReason: "closure" };
      lastDijkstraStats = { explored: 0, cost: 0, meters: 0 };
      return [];
    }
    if (res.blockedReason === "restricted") {
      activeRouteMeta = { nodePath: [], dist: 0, mode: routeMode, stairsUsed: 0, reroutedAroundBlock: false, blockedReason: "restricted" };
      lastDijkstraStats = { explored: 0, cost: 0, meters: 0 };
      return [];
    }
    const pts = traceGraphRoute3D(from, res);
    if (!pts.length && fromPlace.nodeId !== toPlace.nodeId) {
      activeRouteMeta = { nodePath: [], dist: 0, mode: routeMode, stairsUsed: 0, reroutedAroundBlock: false, blockedReason: "closure" };
      lastDijkstraStats = { explored: 0, cost: 0, meters: 0 };
      return [];
    }
    activeRouteMeta = {
      nodePath: res.path,
      steps: buildGraphTurnSteps(res.path, res.edgeSeq),
      dist: res.dist,
      mode: res.mode,
      stairsUsed: res.stairsUsed,
      reroutedAroundBlock: res.reroutedAroundBlock,
      blockedReason: null,
    };
    lastDijkstraStats = { explored: res.path.length, cost: res.dist, meters: res.dist };
    return pts;
  }
  return smoothPath3D(gridRouteBetween(from, to, blockedBarriers), blockedBarriers);
}

function nodeBearingDeg(a, b) {
  const dx = (b.x - a.x) * 1.024;
  const dy = (b.y - a.y) * 0.768;
  let deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
  if (deg < 0) deg += 360;
  return deg;
}

function turnInstructionWord(prevBrg, nextBrg) {
  const diff = ((nextBrg - prevBrg + 540) % 360) - 180;
  const ad = Math.abs(diff);
  if (ad < 26) return "Continue straight";
  if (ad < 105) return diff > 0 ? "Turn right" : "Turn left";
  if (ad < 155) return diff > 0 ? "Sharp right" : "Sharp left";
  return "Turn around";
}

function buildGraphTurnSteps(nodePath, edgeSeq) {
  const nodes = graphData?.nodes;
  if (!nodes || !Array.isArray(nodePath) || nodePath.length < 2) return [];
  const steps = [];
  for (let i = 0; i < nodePath.length - 1; i++) {
    const a = nodes[nodePath[i]];
    const b = nodes[nodePath[i + 1]];
    const e = edgeSeq?.[i] || {};
    if (!a || !b) continue;
    const bRed = isNodeRedacted(b);
    const destName = bRed ? "Restricted area" : (b.shortName || b.name || nodePath[i + 1]);
    let action = i === 0 ? "Start toward" : "Continue straight to";
    if (e.stairs) {
      action = "Take stairs to";
    } else if (i > 0) {
      const pNode = nodes[nodePath[i - 1]];
      if (pNode && !isNodeRedacted(pNode) && !isNodeRedacted(a) && !bRed) {
        action = turnInstructionWord(nodeBearingDeg(pNode, a), nodeBearingDeg(a, b));
      }
    }
    const distM = Number(e.dist_m) || 6;
    const tag = e.stairs ? "stairs" : e.corridor_type === "wide_3_66m" ? "3.66m corridor" : "corridor";
    steps.push({ label: `${action} ${destName}`, detail: `${distM} m · ${tag}`, stairs: Boolean(e.stairs) });
  }
  return steps;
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
const tourMetaByNode = new Map();
let lastSyncedPanoYaw = null;
let panoUserInteractUntil = 0;
let panoViewer = null;
let panoOpen = true;
let splitMode = true;
let layoutMode = "split"; // "split" | "3d" | "real"
let splitPct = 50;
let splitSwapped = false;
let activePanoPlace = null;
let activePanoKey = "";
let usingImgFallback = false;
const PANO_TX_MS = 340;
const PANO_TX_FALLBACK_MS = 1200;
const reducedMotionMQ = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
const prefersReducedMotion = () => Boolean(reducedMotionMQ && reducedMotionMQ.matches);
let panoTransitionGen = 0;
let panoTxCleanupTimer = null;
let panoTxFallbackTimer = null;
let panoTxRaf = null;
let panoRedactedRaf = null;
let panoTxWaitingReveal = false;

const CAL_VERSION = "dec30-v2";
try {
  const saved = JSON.parse(localStorage.getItem("viit_twin_cal") || "null");
  if (saved) {
    if (typeof saved.rotDeg === "number") gpsRotDeg = saved.rotDeg;
    if (saved.offset) gpsOffset = saved.offset;
    if (saved.povOffsets && saved.calVersion === CAL_VERSION) customPovOffsets = saved.povOffsets;
  }
} catch { /* ignore */ }

const saveCal = () => {
  try { localStorage.setItem("viit_twin_cal", JSON.stringify({ calVersion: CAL_VERSION, rotDeg: gpsRotDeg, offset: gpsOffset, povOffsets: customPovOffsets })); } catch { /* ignore */ }
};

const voice = window.NaviVoice || null;
let lastSpokenTurnText = "";
let lastTurnCueAt = 0;
let lastTurnBearing = null;
let lastBlockedSignature = "";
let qrBootDone = false;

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

function placeOptionLabel(p) {
  const tagsArr = [];
  if (p.closed) tagsArr.push("CLOSED");
  if (isNodeRedacted(p)) tagsArr.push("RESTRICTED");
  if (p.isCustom) tagsArr.push("CUSTOM");
  const suffix = tagsArr.length ? ` [${tagsArr.join(" · ")}]` : "";
  return `${p.name}${suffix}`;
}

function populatePlaceSelects(preferredFromId, preferredDestId) {
  const prevFromId = preferredFromId || fromSel.value || "AB-04";
  const prevDestId = preferredDestId || destSel.value || "C-43";
  fromSel.innerHTML = "";
  destSel.innerHTML = "";
  places.forEach((p) => {
    const lbl = placeOptionLabel(p);
    fromSel.add(new Option(lbl, p.nodeId));
    destSel.add(new Option(lbl, p.nodeId));
  });
  const nextFrom = placeById.has(prevFromId) ? prevFromId : (places[0]?.nodeId || "");
  const nextDest = placeById.has(prevDestId) ? prevDestId : (places[1]?.nodeId || nextFrom);
  fromSel.value = nextFrom;
  destSel.value = nextDest;
}

function updateRoomBadge(pl, prefix = "Near") {
  const el = $("roomBadge");
  if (!el || !pl) return;
  el.classList.remove("is-rest", "is-closed");
  if (isNodeRedacted(pl)) {
    el.textContent = `${pl.shortName} · RESTRICTED`;
    el.classList.add("is-rest");
  } else if (pl.closed) {
    el.textContent = `${pl.shortName} · CLOSED`;
    el.classList.add("is-closed");
  } else {
    el.textContent = `${prefix} ${pl.shortName || pl.name}`;
  }
}

function openRoomDetailCard(pl, extraNote = "") {
  const card = $("roomDetailCard");
  if (!card || !pl) return;
  const redacted = isNodeRedacted(pl);
  card.classList.remove("hidden", "is-restricted", "is-closed");
  if (redacted) card.classList.add("is-restricted");
  else if (pl.closed) card.classList.add("is-closed");

  $("rdMeta").textContent = [pl.block || "Floor 4", pl.roomType || (pl.isCustom ? "Custom" : "Room")].join(" · ");
  $("rdTitle").textContent = pl.name;

  const badges = [];
  if (pl.closed) badges.push('<span class="tag-badge badge-closed">Closed</span>');
  if (redacted) badges.push('<span class="tag-badge badge-rest">Restricted · Redacted</span>');
  if (pl.isCustom) badges.push('<span class="tag-badge badge-custom">Custom</span>');
  $("rdBadges").innerHTML = badges.join("");

  $("rdDesc").textContent = redacted
    ? "Restricted area — authorized personnel only."
    : (pl.description || `${pl.block || "VIIT Floor 4"} · ${pl.name}`);

  const noteEl = $("rdNote");
  noteEl.classList.remove("hidden", "rd-note-rest");
  if (redacted) {
    noteEl.classList.add("rd-note-rest");
    noteEl.textContent = extraNote || "Access restricted. Exact coordinates, pin, panorama, and internal notes are hidden.";
  } else if (extraNote || pl.publicNote) {
    noteEl.textContent = extraNote || pl.publicNote;
  } else {
    noteEl.classList.add("hidden");
  }
}

function hideRoomDetailCard() {
  const card = $("roomDetailCard");
  if (card) card.classList.add("hidden");
}

function updateGpsCoordsReadout(pl, defaultText) {
  const el = $("gpsCoords");
  if (!el) return;
  if (isNodeRedacted(pl) || isNodeRedacted(goal)) {
    el.textContent = "Coordinates suppressed (restricted area)";
    gpsPinGroup.visible = false;
    return;
  }
  el.textContent = defaultText;
}

populatePlaceSelects("AB-04", "C-43");
fromSel.onchange = () => {
  const pl = placeById.get(fromSel.value);
  if (!pl) return;
  if (isNodeRedacted(pl)) {
    path = [];
    rebuildAsphaltChevrons([]);
    updateRoomBadge(pl, "Restricted");
    updateGpsCoordsReadout(pl, "");
    openRoomDetailCard(pl, "Restricted room selected — coordinates, exact pin, and public routing are suppressed.");
    if (layoutMode !== "3d") openRealPanoFor(pl, true);
    toast("Restricted area — coordinates & routing suppressed");
    return;
  }
  me.p = [...pl.stand];
  updateRoomBadge(pl, "At");
  if (!gpsActive && !isNodeRedacted(goal)) updateGpsCoordsReadout(pl, "QR / landmark position ready");
  if (pl.closed || pl.isCustom) openRoomDetailCard(pl);
  else hideRoomDetailCard();
  if (goal) routeToPlace(goal);
  else {
    if (layoutMode !== "3d") openRealPanoFor(pl, true);
    toast(`Starting from ${pl.name}`);
  }
};

const nearestPlaceTo = (p) => places.reduce((best, pl) => {
  if (pl.isCustom && isNodeRedacted(pl)) return best;
  return Math.hypot(pl.stand[0] - p[0], pl.stand[1] - p[1]) < Math.hypot(best.stand[0] - p[0], best.stand[1] - p[1]) ? pl : best;
}, places[0]);
const PANO_HUBS = [
  { nodeId: "J_SE", name: "SE Courtyard Junction", shortName: "SE Courtyard", photoFile: "j_se.jpg", panorama: "/static/panoramas/j_se.jpg", center: [1120, 665], axisLeft: 251, axisRight: 71, isHub: true },
  { nodeId: "J_NE", name: "East Lift Junction", shortName: "East Lift Lobby", photoFile: "j_ne.jpg", panorama: "/static/panoramas/j_ne.jpg", center: [1148, 524], axisLeft: 315, axisRight: 135, isHub: true },
  { nodeId: "J_SW", name: "SW Courtyard Junction", shortName: "SW Courtyard", photoFile: "j_sw.jpg", panorama: "/static/panoramas/j_sw.jpg", center: [558, 636], axisLeft: 230, axisRight: 50, isHub: true },
  { nodeId: "J_NW", name: "NW Courtyard Junction", shortName: "NW Courtyard", photoFile: "j_nw.jpg", panorama: "/static/panoramas/j_nw.jpg", center: [526, 526], axisLeft: 230, axisRight: 50, isHub: true },
  { nodeId: "J_N", name: "North Courtyard Link", shortName: "North Link", photoFile: "j_n.jpg", panorama: "/static/panoramas/j_n.jpg", center: [772, 304], axisLeft: 230, axisRight: 50, isHub: true },
].map((h) => ({ ...h, stand: nearestFreePoint(h.center), closed: false, restricted: false, redacted: false, isCustom: false }));
const panoHubById = new Map(PANO_HUBS.map((h) => [h.nodeId, h]));
const nearestPanoAnchor = (p) => {
  let best = places[0];
  let bestD = Infinity;
  for (const pl of places) {
    if (pl.isCustom && isNodeRedacted(pl)) continue;
    const d = Math.hypot(pl.stand[0] - p[0], pl.stand[1] - p[1]);
    if (d < bestD) { bestD = d; best = pl; }
  }
  for (const h of PANO_HUBS) {
    const d = Math.hypot(h.stand[0] - p[0], h.stand[1] - p[1]);
    if (d < bestD) { bestD = d; best = h; }
  }
  return best;
};
const compassDegFromWalkDir = (dx, dy) => norm360(radToDeg(Math.atan2(dx, -dy)));

function computePovYawForPlace(place, walkCompassDeg) {
  const manual = customPovOffsets[place?.name] || 0;
  const meta = place?.nodeId ? tourMetaByNode.get(place.nodeId) : null;
  if (meta && Number.isFinite(meta.northOffset)) {
    // Exact compass-locked sync: panoYaw = wrap(-180..180, 3D_heading - scene.northOffset)
    return signedDelta(0, walkCompassDeg - meta.northOffset + manual);
  }
  const dLeft = Math.abs(signedDelta(walkCompassDeg, place.axisLeft));
  const dRight = Math.abs(signedDelta(walkCompassDeg, place.axisRight));
  const baseYaw = dLeft <= dRight ? -82 : 82;
  return signedDelta(0, baseYaw + manual);
}

function getCurrentWalkHeadingDeg() {
  return norm360(-radToDeg(me.yaw));
}

function resizeRendererForLayout() {
  const hostEl = $("threeHost");
  if (!hostEl) return;
  const rect = hostEl.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  if (panoViewer && !usingImgFallback) {
    try { panoViewer.resize(); } catch { /* ignore */ }
  }
}

function updateSplitButtons() {
  $("splitBtn").classList.toggle("active", layoutMode === "split");
  $("splitBtn").setAttribute("aria-pressed", String(layoutMode === "split"));
  $("expand3dBtn").classList.toggle("active", layoutMode === "3d");
  $("openPanoBtn").classList.toggle("active", layoutMode === "real");
  $("swapBtn").classList.toggle("active", splitSwapped);
  $("closePanoBtn").textContent = layoutMode === "real" ? "Back to Split" : "Hide 360°";
  $("closePanoBtn").title = layoutMode === "real" ? "Return to side-by-side split" : "Show 3D view full screen";
  document.body.classList.toggle("split-mode", layoutMode === "split");
  document.body.classList.toggle("expand-3d", layoutMode === "3d");
  document.body.classList.toggle("expand-real", layoutMode === "real");
  document.body.classList.toggle("split-swapped", splitSwapped);
  const divider = $("splitDivider");
  if (divider) {
    divider.setAttribute("aria-orientation", innerWidth <= 900 ? "horizontal" : "vertical");
  }
}

function clearPanoTxTimers() {
  if (panoTxCleanupTimer) { clearTimeout(panoTxCleanupTimer); panoTxCleanupTimer = null; }
  if (panoTxFallbackTimer) { clearTimeout(panoTxFallbackTimer); panoTxFallbackTimer = null; }
  if (panoTxRaf) { cancelAnimationFrame(panoTxRaf); panoTxRaf = null; }
  if (panoRedactedRaf) { cancelAnimationFrame(panoRedactedRaf); panoRedactedRaf = null; }
}

function clearPanoTxLayer() {
  clearPanoTxTimers();
  panoTxWaitingReveal = false;
  const txLayer = $("panoTxLayer");
  if (txLayer) txLayer.innerHTML = "";
  const panoEl = $("panorama");
  const imgEl = $("panoImgFallback");
  if (panoEl) panoEl.classList.remove("is-tx-entering", "is-tx-active", "is-tx-from-redacted");
  if (imgEl) imgEl.classList.remove("is-tx-entering", "is-tx-active", "is-tx-from-redacted");
  const redactedPanel = $("panoRedactedPanel");
  if (redactedPanel && redactedPanel.classList.contains("is-leaving")) {
    redactedPanel.classList.add("hidden");
    redactedPanel.classList.remove("is-entering", "is-leaving");
  }
}

function captureCurrentPanoSnapshot() {
  if (prefersReducedMotion()) return null;
  const imgEl = $("panoImgFallback");
  if (usingImgFallback && imgEl && !imgEl.classList.contains("hidden") && imgEl.complete && imgEl.naturalWidth > 0) {
    const snapImg = document.createElement("img");
    snapImg.className = "pano-tx-snapshot";
    snapImg.alt = "";
    snapImg.src = imgEl.currentSrc || imgEl.src;
    return snapImg;
  }
  if (panoViewer) {
    try {
      const r = typeof panoViewer.getRenderer === "function" ? panoViewer.getRenderer() : null;
      if (!r || typeof r.render !== "function") return null;
      const pRad = ((Number(panoViewer.getPitch()) || 0) * Math.PI) / 180;
      const yRad = ((Number(panoViewer.getYaw()) || 0) * Math.PI) / 180;
      const hRad = ((Number(panoViewer.getHfov()) || 88) * Math.PI) / 180;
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
        const snapImg = document.createElement("img");
        snapImg.className = "pano-tx-snapshot";
        snapImg.alt = "";
        snapImg.src = dataUrl;
        return snapImg;
      }
    } catch {
      return null;
    }
  }
  return null;
}

function revealIncomingPano(gen, fromRedacted = false) {
  if (gen !== panoTransitionGen) return;
  if (panoTxFallbackTimer) { clearTimeout(panoTxFallbackTimer); panoTxFallbackTimer = null; }
  panoTxWaitingReveal = false;

  const redactedPanel = $("panoRedactedPanel");
  const panoEl = $("panorama");
  const imgEl = $("panoImgFallback");
  if (prefersReducedMotion()) {
    clearPanoTxLayer();
    if (fromRedacted && redactedPanel) {
      redactedPanel.classList.add("hidden");
      redactedPanel.classList.remove("is-entering", "is-leaving");
    }
    return;
  }

  if (panoTxRaf) cancelAnimationFrame(panoTxRaf);
  panoTxRaf = requestAnimationFrame(() => {
    panoTxRaf = null;
    if (gen !== panoTransitionGen) return;
    const txLayer = $("panoTxLayer");
    const snap = txLayer ? txLayer.querySelector(".pano-tx-snapshot") : null;
    if (panoEl) {
      panoEl.classList.add("is-tx-active");
      panoEl.classList.remove("is-tx-entering");
    }
    if (imgEl && !imgEl.classList.contains("hidden")) {
      imgEl.classList.add("is-tx-active");
      imgEl.classList.remove("is-tx-entering");
    }
    if (snap) snap.classList.add("is-leaving");
    if (fromRedacted && redactedPanel) redactedPanel.classList.add("is-leaving");

    if (panoTxCleanupTimer) clearTimeout(panoTxCleanupTimer);
    panoTxCleanupTimer = setTimeout(() => {
      panoTxCleanupTimer = null;
      if (gen !== panoTransitionGen) return;
      clearPanoTxLayer();
      if (fromRedacted && redactedPanel) {
        redactedPanel.classList.add("hidden");
        redactedPanel.classList.remove("is-entering", "is-leaving");
      }
    }, PANO_TX_MS + 40);
  });
}

function setLayoutMode(next) {
  layoutMode = next;
  splitMode = next === "split";
  panoOpen = next !== "3d";
  updateSplitButtons();
  if (next === "3d") {
    panoTransitionGen += 1;
    activePanoKey = "";
    clearPanoTxLayer();
    if (panoViewer) {
    try {
      const r = typeof panoViewer.getRenderer === "function" ? panoViewer.getRenderer() : null;
      const c = r && typeof r.getCanvas === "function" ? r.getCanvas() : null;
      const gl = c && (c.getContext("webgl2") || c.getContext("webgl"));
      if (gl) {
        gl.clearColor(0.035, 0.051, 0.086, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      }
    } catch { /* ignore */ }
    try { panoViewer.destroy(); } catch { /* ignore */ }
    panoViewer = null;
  }
  } else {
    openRealPanoFor(nearestPanoAnchor(me.p), true);
  }
  requestAnimationFrame(resizeRendererForLayout);
}

function setSplitMode(enabled) {
  setLayoutMode(enabled ? "split" : "3d");
}

function closeRealPano() {
  if (layoutMode === "real") setLayoutMode("split");
  else setLayoutMode("3d");
}

function syncPanoRouteOverlay() {
  const badge = $("panoRouteBadge");
  const textEl = $("panoRouteText");
  const pBtn = $("panoPathwayBtn");
  const pLabel = $("panoPathwayLabel");
  if (!badge || !pBtn) return;
  badge.classList.remove("is-alert", "is-rest");

  if (goal && isNodeRedacted(goal)) {
    badge.classList.remove("hidden");
    badge.classList.add("is-rest");
    textEl.textContent = "Restricted · public routing blocked";
    pBtn.classList.add("hidden");
    return;
  }
  if (activePanoPlace && isNodeRedacted(activePanoPlace)) {
    badge.classList.remove("hidden");
    badge.classList.add("is-rest");
    textEl.textContent = "Restricted · redacted";
    pBtn.classList.add("hidden");
    return;
  }
  if (activeRouteMeta.blockedReason === "closure" && goal) {
    badge.classList.remove("hidden");
    badge.classList.add("is-alert");
    textEl.textContent = `No open route → ${goal.shortName} (closure active)`;
    pBtn.classList.add("hidden");
    return;
  }
  if (path.length > 0 && goal) {
    const { meters, etaTxt, modeLabel, rerouteTxt } = getRouteDisplayMetrics();
    const pausePrefix = routeWalkPaused ? "Paused · " : "";
    badge.classList.remove("hidden");
    textEl.textContent = `${pausePrefix}${modeLabel}${rerouteTxt} → ${goal.shortName || goal.name} (${meters} m · ${etaTxt} @ ${walkSpeedMps.toFixed(1)} m/s)`;
    pBtn.classList.remove("hidden");
    pLabel.textContent = `TO ${(goal.shortName || goal.name).toUpperCase()} · WALK →`;
  } else if (goal && Math.hypot(me.p[0] - goal.stand[0], me.p[1] - goal.stand[1]) < 32) {
    badge.classList.remove("hidden");
    textEl.textContent = `Arrived at ${goal.shortName || goal.name}`;
    pBtn.classList.add("hidden");
  } else {
    badge.classList.add("hidden");
    pBtn.classList.add("hidden");
  }
}

const SAFE_PANO_RE = /^\/static\/panoramas\/[a-zA-Z0-9._-]+\.(?:jpe?g|png|webp)$/i;
function isSafePanoramaUrl(url, place = null) {
  if (typeof url !== "string" || !SAFE_PANO_RE.test(url) || url.includes("..") || /floor4_plan/i.test(url)) {
    return false;
  }
  if (place && place.panoramaWidth != null && place.panoramaHeight != null) {
    const meta = place?.nodeId ? tourMetaByNode.get(place.nodeId) : null;
    const explicitFov = Boolean(
      place.explicitFov
      || (meta && ((Number.isFinite(meta.haov) && meta.haov < 360) || (Number.isFinite(meta.vaov) && meta.vaov < 180)))
    );
    if (!explicitFov && (Number(place.panoramaWidth) !== 2048 || Number(place.panoramaHeight) !== 1024)) {
      return false;
    }
  }
  return true;
}

function hidePanoUnavailable() {
  const p = $("panoUnavailablePanel");
  if (p) p.classList.add("hidden");
}

function showPanoUnavailable(place, msg, gen = panoTransitionGen, fromRedacted = false) {
  if (gen !== panoTransitionGen) return;
  usingImgFallback = false;
  if (panoViewer) {
    try {
      const r = typeof panoViewer.getRenderer === "function" ? panoViewer.getRenderer() : null;
      const c = r && typeof r.getCanvas === "function" ? r.getCanvas() : null;
      const gl = c && (c.getContext("webgl2") || c.getContext("webgl"));
      if (gl) {
        gl.clearColor(0.035, 0.051, 0.086, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      }
    } catch { /* ignore */ }
    try { panoViewer.destroy(); } catch { /* ignore */ }
    panoViewer = null;
  }
  const panoEl = $("panorama");
  if (panoEl) {
    panoEl.innerHTML = "";
    panoEl.classList.remove("is-redacted");
  }
  const img = $("panoImgFallback");
  if (img) {
    img.onload = null;
    img.onerror = null;
    img.classList.add("hidden");
    img.removeAttribute("src");
  }
  const panel = $("panoUnavailablePanel");
  if (panel) {
    const titleEl = $("panoUnavailableTitle");
    const descEl = $("panoUnavailableDesc");
    if (titleEl) titleEl.textContent = place?.shortName || place?.name || "Panorama Unavailable";
    if (descEl) descEl.textContent = msg || "No 360° photo from static/panoramas/ is available for this spot.";
    panel.classList.remove("hidden");
  }
  const modeTag = $("panoModeTag");
  if (modeTag) {
    modeTag.classList.remove("is-rest", "is-closed");
    modeTag.textContent = "UNAVAILABLE";
  }
  revealIncomingPano(gen, fromRedacted);
}

function showImgFallback(place, src, gen = panoTransitionGen, fromRedacted = false) {
  if (gen !== panoTransitionGen) return;
  if (!isSafePanoramaUrl(src, place)) {
    showPanoUnavailable(place, "This spot does not have a valid 2048×1024 panorama in static/panoramas/.", gen, fromRedacted);
    return;
  }
  hidePanoUnavailable();
  usingImgFallback = true;
  if (panoViewer) {
    try {
      const r = typeof panoViewer.getRenderer === "function" ? panoViewer.getRenderer() : null;
      const c = r && typeof r.getCanvas === "function" ? r.getCanvas() : null;
      const gl = c && (c.getContext("webgl2") || c.getContext("webgl"));
      if (gl) {
        gl.clearColor(0.035, 0.051, 0.086, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      }
    } catch { /* ignore */ }
    try { panoViewer.destroy(); } catch { /* ignore */ }
    panoViewer = null;
  }
  const panoEl = $("panorama");
  if (panoEl) {
    panoEl.innerHTML = "";
    panoEl.classList.remove("is-redacted");
  }
  const img = $("panoImgFallback");
  img.onload = () => {
    if (gen !== panoTransitionGen) return;
    hidePanoUnavailable();
    revealIncomingPano(gen, fromRedacted);
  };
  img.onerror = () => {
    if (gen !== panoTransitionGen) return;
    showPanoUnavailable(place, "The 360° panorama failed to load. Try again or continue in the 3D view.", gen, fromRedacted);
  };
  img.src = src;
  img.alt = `${place.name} panorama preview`;
  if (!prefersReducedMotion()) {
    img.classList.add("is-tx-entering");
    if (fromRedacted) img.classList.add("is-tx-from-redacted");
  }
  img.classList.remove("hidden");
  $("panoModeTag").textContent = "STATIC PANO";
  if (img.complete && img.naturalWidth > 0) revealIncomingPano(gen, fromRedacted);
}

function openRealPanoFor(place, keepSplit = true) {
  if (!place) return;
  if (!keepSplit) {
    layoutMode = "real";
    splitMode = false;
    updateSplitButtons();
  }
  panoOpen = true;
  const redactedPanel = $("panoRedactedPanel");
  const modeTag = $("panoModeTag");
  const img = $("panoImgFallback");
  const povDirEl = $("panoPovDir");
  const panoEl = $("panorama");
  const txLayer = $("panoTxLayer");
  const isRedacted = isNodeRedacted(place);
  const rawPano = !isRedacted ? (place.panorama || (place.photoFile ? `/static/panoramas/${place.photoFile}` : null)) : null;
  const safeLocalPano = isSafePanoramaUrl(rawPano, place) ? rawPano : null;
  const nextKey = isRedacted
    ? `REDACTED:${place.nodeId}`
    : `${place.nodeId}|${safeLocalPano || "UNAVAILABLE"}|${place.closed ? 1 : 0}`;

  // Avoid redundant destroy/re-animate when admin sync refreshes the exact same scene
  const alreadyMounted = isRedacted
    ? Boolean(redactedPanel && !redactedPanel.classList.contains("hidden") && !redactedPanel.classList.contains("is-leaving"))
    : Boolean(panoViewer || usingImgFallback || (!$("panoUnavailablePanel")?.classList.contains("hidden") && !safeLocalPano));
  if (activePanoKey === nextKey && alreadyMounted) {
    activePanoPlace = place;
    $("panoRoomTitle").textContent = place.shortName || place.name;
    if (!isRedacted) {
      const povYaw = computePovYawForPlace(place, getCurrentWalkHeadingDeg());
      povDirEl.textContent = `POV ${Math.round(norm360(povYaw))}°`;
      if (panoViewer && !usingImgFallback) {
        try { panoViewer.setYaw(povYaw, 0); } catch { /* ignore */ }
      }
    }
    syncPanoRouteOverlay();
    return;
  }

  const wasRedacted = Boolean(redactedPanel && !redactedPanel.classList.contains("hidden") && !redactedPanel.classList.contains("is-leaving"));
  const hadActiveView = Boolean(activePanoKey) && !wasRedacted;
  activePanoPlace = place;
  activePanoKey = nextKey;

  modeTag.classList.remove("is-rest", "is-closed");
  $("panoRoomTitle").textContent = place.shortName || place.name;

  // Enforce strict visual & detail redaction inside the 360° pane!
  if (isRedacted) {
    panoTransitionGen += 1;
    clearPanoTxLayer();
    hidePanoUnavailable();
    usingImgFallback = false;
    if (panoViewer) {
    try {
      const r = typeof panoViewer.getRenderer === "function" ? panoViewer.getRenderer() : null;
      const c = r && typeof r.getCanvas === "function" ? r.getCanvas() : null;
      const gl = c && (c.getContext("webgl2") || c.getContext("webgl"));
      if (gl) {
        gl.clearColor(0.035, 0.051, 0.086, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      }
    } catch { /* ignore */ }
    try { panoViewer.destroy(); } catch { /* ignore */ }
    panoViewer = null;
  }
    if (panoEl) {
      panoEl.innerHTML = "";
      panoEl.classList.add("is-redacted");
    }
    img.classList.add("hidden");
    img.removeAttribute("src");
    if (redactedPanel) {
      $("panoRedactedTitle").textContent = place.name;
      $("panoRedactedDesc").textContent = "Restricted area — authorized personnel only.";
      $("panoRedactedNote").textContent = "Access restricted. Panorama, exact coordinates, pin, and internal notes are hidden.";
      redactedPanel.classList.remove("is-leaving");
      if (prefersReducedMotion() || wasRedacted) {
        redactedPanel.classList.remove("hidden", "is-entering");
      } else {
        redactedPanel.classList.add("is-entering");
        redactedPanel.classList.remove("hidden");
        void redactedPanel.offsetWidth;
        panoRedactedRaf = requestAnimationFrame(() => {
          panoRedactedRaf = null;
          redactedPanel.classList.remove("is-entering");
        });
      }
    }
    modeTag.textContent = "RESTRICTED";
    modeTag.classList.add("is-rest");
    povDirEl.textContent = "REDACTED";
    syncPanoRouteOverlay();
    return;
  }

  const gen = ++panoTransitionGen;
  const reduce = prefersReducedMotion();
  const fromRedacted = Boolean(wasRedacted && !reduce);

  let snap = null;
  if (!reduce && hadActiveView) {
    if (!panoTxWaitingReveal) {
      snap = captureCurrentPanoSnapshot();
    } else if (txLayer) {
      snap = txLayer.querySelector(".pano-tx-snapshot");
    }
  }

  clearPanoTxTimers();
  if (reduce) {
    clearPanoTxLayer();
    if (redactedPanel) {
      redactedPanel.classList.add("hidden");
      redactedPanel.classList.remove("is-entering", "is-leaving");
    }
  } else {
    if (panoEl) panoEl.classList.remove("is-tx-active", "is-tx-from-redacted");
    img.classList.remove("is-tx-active", "is-tx-from-redacted");
    if (fromRedacted) {
      if (txLayer) txLayer.innerHTML = "";
      if (panoEl) panoEl.classList.add("is-tx-entering", "is-tx-from-redacted");
      panoTxWaitingReveal = true;
      panoTxFallbackTimer = setTimeout(() => revealIncomingPano(gen, true), PANO_TX_FALLBACK_MS);
    } else if (snap && txLayer) {
      if (redactedPanel && redactedPanel.classList.contains("is-leaving")) {
        redactedPanel.classList.add("hidden");
        redactedPanel.classList.remove("is-entering", "is-leaving");
      }
      snap.classList.remove("is-leaving");
      if (!txLayer.contains(snap)) {
        txLayer.innerHTML = "";
        txLayer.appendChild(snap);
      }
      if (panoEl) panoEl.classList.add("is-tx-entering");
      panoTxWaitingReveal = true;
      panoTxFallbackTimer = setTimeout(() => revealIncomingPano(gen, false), PANO_TX_FALLBACK_MS);
    } else {
      clearPanoTxLayer();
      if (redactedPanel) {
        redactedPanel.classList.add("hidden");
        redactedPanel.classList.remove("is-entering", "is-leaving");
      }
    }
  }

  const povYaw = computePovYawForPlace(place, getCurrentWalkHeadingDeg());
  povDirEl.textContent = `POV ${Math.round(norm360(povYaw))}°`;
  syncPanoRouteOverlay();

  if (panoEl) panoEl.classList.remove("is-redacted");

  if (!safeLocalPano) {
    showPanoUnavailable(place, "This spot does not have a valid panorama file in static/panoramas/.", gen, fromRedacted);
    return;
  }

  hidePanoUnavailable();
  usingImgFallback = false;
  img.classList.add("hidden");
  img.removeAttribute("src");
  modeTag.textContent = place.closed ? "CLOSED · 360°" : "360° VIEW";
  if (place.closed) modeTag.classList.add("is-closed");

  if (panoViewer) {
    try {
      const r = typeof panoViewer.getRenderer === "function" ? panoViewer.getRenderer() : null;
      const c = r && typeof r.getCanvas === "function" ? r.getCanvas() : null;
      const gl = c && (c.getContext("webgl2") || c.getContext("webgl"));
      if (gl) {
        gl.clearColor(0.035, 0.051, 0.086, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      }
    } catch { /* ignore */ }
    try { panoViewer.destroy(); } catch { /* ignore */ }
    panoViewer = null;
  }
  if (panoEl) panoEl.innerHTML = "";
  const meta = place?.nodeId ? tourMetaByNode.get(place.nodeId) : null;
  const minP = meta && Number.isFinite(meta.minPitch) ? meta.minPitch : -10;
  const maxP = meta && Number.isFinite(meta.maxPitch) ? meta.maxPitch : 10;
  const isUW = !meta || !Number.isFinite(meta.sourceVaov) || meta.sourceVaov <= 58;
  const viewerCfg = {
    type: "equirectangular",
    panorama: safeLocalPano,
    haov: meta && Number.isFinite(meta.haov) ? meta.haov : 360,
    vaov: meta && Number.isFinite(meta.vaov) ? meta.vaov : 180,
    vOffset: meta && Number.isFinite(meta.vOffset) ? meta.vOffset : 0,
    autoLoad: true,
    showControls: false,
    yaw: povYaw,
    pitch: 0,
    hfov: meta && Number.isFinite(meta.hfov) ? meta.hfov : (isUW ? 60 : 72),
    minHfov: meta && Number.isFinite(meta.minHfov) ? meta.minHfov : 38,
    maxHfov: meta && Number.isFinite(meta.maxHfov) ? meta.maxHfov : (isUW ? 74 : 88),
    minPitch: minP,
    maxPitch: maxP,
    friction: 0.16,
  };
  if (meta && Number.isFinite(meta.minYaw) && Number.isFinite(meta.maxYaw)) {
    viewerCfg.minYaw = meta.minYaw;
    viewerCfg.maxYaw = meta.maxYaw;
  }
  try {
    const v = pannellum.viewer("panorama", viewerCfg);
    panoViewer = v;
    lastSyncedPanoYaw = povYaw;
    panoEl.onpointerdown = () => { panoUserInteractUntil = performance.now() + 2400; };
    v.on("load", () => {
      if (gen !== panoTransitionGen || panoViewer !== v) return;
      revealIncomingPano(gen, fromRedacted);
    });
    v.on("error", () => {
      if (gen !== panoTransitionGen || panoViewer !== v) return;
      showImgFallback(place, safeLocalPano, gen, fromRedacted);
    });
  } catch {
    showImgFallback(place, safeLocalPano, gen, fromRedacted);
  }
}

$("splitBtn").onclick = () => setLayoutMode("split");
$("expand3dBtn").onclick = () => setLayoutMode("3d");
$("openPanoBtn").onclick = () => setLayoutMode("real");
$("swapBtn").onclick = () => {
  if (layoutMode !== "split") setLayoutMode("split");
  splitSwapped = !splitSwapped;
  updateSplitButtons();
  requestAnimationFrame(resizeRendererForLayout);
};
$("closePanoBtn").onclick = closeRealPano;

// Draggable splitter (desktop horizontal col-resize, mobile vertical row-resize, dblclick resets 50%)
const splitDivider = $("splitDivider");
if (splitDivider) {
  let divDrag = null;
  const applyPct = (pct) => {
    splitPct = Math.max(24, Math.min(76, pct));
    document.documentElement.style.setProperty("--split-pct", `${splitPct.toFixed(1)}%`);
    resizeRendererForLayout();
  };
  splitDivider.addEventListener("pointerdown", (e) => {
    if (layoutMode !== "split") return;
    divDrag = e.pointerId;
    splitDivider.classList.add("dragging");
    splitDivider.setPointerCapture(e.pointerId);
  });
  splitDivider.addEventListener("pointermove", (e) => {
    if (divDrag !== e.pointerId) return;
    const isMob = innerWidth <= 900;
    const raw = isMob ? (e.clientY / innerHeight) * 100 : (e.clientX / innerWidth) * 100;
    applyPct(splitSwapped ? 100 - raw : raw);
  });
  const endDiv = () => {
    divDrag = null;
    splitDivider.classList.remove("dragging");
    resizeRendererForLayout();
  };
  splitDivider.addEventListener("pointerup", endDiv);
  splitDivider.addEventListener("pointercancel", endDiv);
  splitDivider.addEventListener("dblclick", () => applyPct(50));
}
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
  if (path.length >= 2 && goal && !isNodeRedacted(goal)) {
    me.p = [...path[Math.min(4, path.length - 1)]];
    const fromPl = placeById.get(fromSel.value) || nearestPlaceTo(me.p);
    path = routePath(me.p, goal.stand, { fromPlace: nearestPlaceTo(me.p) || fromPl, toPlace: goal });
    routeTotal3dPx = Math.max(computePathPx(path, me.p), 1);
    rebuildAsphaltChevrons(path);
    openRealPanoFor(nearestPanoAnchor(me.p));
    refreshActiveRouteEtaUi();
    updateWalkPlaybackUi();
    if (Math.hypot(me.p[0] - goal.stand[0], me.p[1] - goal.stand[1]) < 26) {
      toast(`Arrived at ${goal.name}!`);
      path = [];
      routeWalkPaused = false;
      updateWalkPlaybackUi();
      syncPanoRouteOverlay();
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
  const activeDest = placeById.get(destSel.value) || goal;
  const redactedCtx = isNodeRedacted(nearest) || isNodeRedacted(activeDest);

  $("gpsText").textContent = `GPS ±${Math.round(gpsFix.acc)}m`;
  if (redactedCtx) {
    gpsPinGroup.visible = false;
    updateGpsCoordsReadout(nearest, "");
  } else {
    const destGeo = activeDest ? planToLatLngNoOffset(activeDest.stand[0], activeDest.stand[1]) : null;
    const brg = destGeo ? compassBearing(gpsFix.lat, gpsFix.lng, destGeo.lat + (gpsOffset.dLat || 0), destGeo.lng + (gpsOffset.dLng || 0)) : 0;
    const distM = destGeo ? haversineM(gpsFix.lat, gpsFix.lng, destGeo.lat + (gpsOffset.dLat || 0), destGeo.lng + (gpsOffset.dLng || 0)) : 0;
    updateGpsCoordsReadout(nearest, `${gpsFix.lat.toFixed(5)}, ${gpsFix.lng.toFixed(5)} · ${Math.round(distM)}m ${CARDINALS[Math.round(brg / 45) % 8]}`);
  }

  if (dCampus < 150) {
    if (!isNodeRedacted(nearest)) {
      me.p = [...nearest.stand];
      fromSel.value = nearest.nodeId;
      updateRoomBadge(nearest, "GPS:");
    } else {
      updateRoomBadge(nearest, "Restricted");
    }
    if (navigateAfter && activeDest) {
      routeToPlace(activeDest);
      toast(isNodeRedacted(activeDest) ? "Restricted area — routing blocked" : `Located at ${nearest.shortName} → Routing to ${activeDest.shortName}`);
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
  if (isNodeRedacted(cur)) { toast("Cannot lock GPS to a restricted area"); return; }
  const raw = planToLatLngNoOffset(cur.stand[0], cur.stand[1]);
  gpsOffset = { dLat: gpsFix.lat - raw.lat, dLng: gpsFix.lng - raw.lng };
  saveCal();
  toast(`GPS locked to ${cur.name}!`);
};
$("roomBadge").onclick = null;
if ($("roomStatusBtn")) {
  $("roomStatusBtn").onclick = () => {
    const cur = goal || placeById.get(fromSel.value) || nearestPlaceTo(me.p);
    if (cur) openRoomDetailCard(cur);
  };
}
$("rdClose").onclick = hideRoomDetailCard;

function setRouteSheetOpen(open) {
  routeSheetOpen = Boolean(open);
  const sheet = $("routeSheet");
  const toggle = $("sheetToggleBtn");
  const chev = $("sheetChevron");
  if (!sheet) return;
  sheet.classList.toggle("collapsed", !routeSheetOpen);
  sheet.classList.toggle("expanded", routeSheetOpen);
  if (toggle) toggle.setAttribute("aria-expanded", String(routeSheetOpen));
  if (chev) chev.textContent = routeSheetOpen ? "⌄" : "⌃";
  document.body.classList.toggle("sheet-open", routeSheetOpen);
}
if ($("sheetToggleBtn")) {
  $("sheetToggleBtn").onclick = () => setRouteSheetOpen(!routeSheetOpen);
}

function renderSheetTurns(steps, emptyMsg) {
  const list = $("turnSteps3d");
  if (!list) return;
  list.innerHTML = "";
  if (!steps || !steps.length) {
    if (emptyMsg) {
      const li = document.createElement("li");
      li.className = "turn-empty";
      li.textContent = emptyMsg;
      list.appendChild(li);
    }
    return;
  }
  steps.forEach((st) => {
    const li = document.createElement("li");
    if (st.stairs) li.classList.add("is-stairs");
    const strong = document.createElement("strong");
    strong.textContent = st.label;
    const span = document.createElement("span");
    span.textContent = ` (${st.detail})`;
    li.append(strong, span);
    list.appendChild(li);
  });
}

function speedTierName(v) {
  if (v < 1.05) return "Slow";
  if (v < 1.55) return "Normal";
  if (v < 2.5) return "Brisk";
  return "Demo";
}

function speedLabelFor(v) {
  return `${Number(v).toFixed(1)} m/s · ${speedTierName(v)}`;
}

function formatEtaSec(secs) {
  const s = Math.max(0, Math.round(secs));
  return s < 60 ? `~${s} s` : `~${Math.floor(s / 60)}m ${s % 60}s`;
}

function computePathPx(pts, curPt = null) {
  if (!pts || !pts.length) return 0;
  let total = 0;
  let prev = curPt || pts[0];
  const startIdx = curPt ? 0 : 1;
  for (let i = startIdx; i < pts.length; i++) {
    total += Math.hypot(pts[i][0] - prev[0], pts[i][1] - prev[1]);
    prev = pts[i];
  }
  return total;
}

function getRouteDisplayMetrics() {
  const modeLabel = routeMode === "step_free" ? "Step-Free" : routeMode === "balanced" ? "Balanced" : "Fastest";
  const rerouteTxt = activeRouteMeta.reroutedAroundBlock ? " · Rerouted around closure" : "";
  const fullMeters = activeRouteMeta.dist || lastDijkstraStats.meters || 0;
  let meters = fullMeters;
  if (path.length && routeTotal3dPx > 0 && fullMeters > 0) {
    const frac = Math.min(1, Math.max(0, computePathPx(path, me.p) / routeTotal3dPx));
    meters = Math.max(1, Math.round(fullMeters * frac));
  }
  const secs = meters > 0 ? Math.max(4, Math.round(meters / walkSpeedMps)) : 0;
  return {
    meters,
    secs,
    etaTxt: formatEtaSec(secs),
    modeLabel,
    rerouteTxt,
  };
}

function updateWalkPlaybackUi() {
  const spdValEl = $("walkSpeedVal3d");
  if (spdValEl) spdValEl.textContent = speedLabelFor(walkSpeedMps);
  const sliderEl = $("walkSpeedSlider3d");
  if (sliderEl) sliderEl.value = String(walkSpeedMps);
  const pillEl = $("sheetSpeedPill");
  if (pillEl) pillEl.textContent = `${walkSpeedMps.toFixed(1)} m/s`;
  document.querySelectorAll(".speed-btn").forEach((btn) => {
    btn.classList.toggle("active", Math.abs(parseFloat(btn.dataset.speed) - walkSpeedMps) < 0.05);
  });

  const hasActiveWalk = Boolean(goal && path.length > 0 && !isNodeRedacted(goal));
  const canReplay = Boolean(
    goal &&
      !isNodeRedacted(goal) &&
      !activeRouteMeta.blockedReason &&
      (path.length > 0 || activeRouteMeta.dist > 0 || lastRouteOrigin)
  );

  const pauseBtn = $("walkPauseBtn");
  if (pauseBtn) {
    pauseBtn.disabled = !hasActiveWalk;
    pauseBtn.textContent = routeWalkPaused ? "Resume" : "Pause";
    pauseBtn.classList.toggle("active", routeWalkPaused);
    pauseBtn.setAttribute("aria-pressed", String(routeWalkPaused));
  }
  const sheetPause = $("sheetPauseBtn");
  if (sheetPause) {
    sheetPause.classList.toggle("hidden", !hasActiveWalk);
    sheetPause.textContent = routeWalkPaused ? "▶" : "⏸";
    sheetPause.classList.toggle("is-paused", routeWalkPaused);
    sheetPause.setAttribute("aria-pressed", String(routeWalkPaused));
  }
  const replayBtn = $("walkReplayBtn");
  if (replayBtn) replayBtn.disabled = !canReplay;
}

function refreshActiveRouteEtaUi() {
  if (!goal || isNodeRedacted(goal) || activeRouteMeta.blockedReason) return;
  if (!path.length && !(activeRouteMeta.dist > 0)) return;
  const { meters, etaTxt, modeLabel, rerouteTxt } = getRouteDisplayMetrics();
  const spdStr = `${walkSpeedMps.toFixed(1)} m/s`;
  if (path.length) {
    const pausePrefix = routeWalkPaused ? "Paused · " : "";
    $("routeInfo").textContent = `${modeLabel} · ${meters} m · ${etaTxt} @ ${spdStr}${rerouteTxt}`;
    if ($("routeSheetEta")) $("routeSheetEta").textContent = `${routeWalkPaused ? "⏸ " : ""}${meters} m · ${etaTxt}`;
    $("statusMsg").textContent = `${pausePrefix}${modeLabel}${rerouteTxt} → ${goal.shortName || goal.name} (${meters} m · ${etaTxt})`;
    $("statusArrow").textContent = routeWalkPaused ? "⏸" : (activeRouteMeta.reroutedAroundBlock ? "↱" : "↑");
  } else if (activeRouteMeta.dist > 0) {
    const fullMeters = activeRouteMeta.dist;
    const fullEta = formatEtaSec(Math.max(4, Math.round(fullMeters / walkSpeedMps)));
    $("routeInfo").textContent = `Arrived · ${fullMeters} m (${fullEta} @ ${spdStr})`;
    if ($("routeSheetEta")) $("routeSheetEta").textContent = `Arrived · ${fullMeters} m`;
  }
  syncPanoRouteOverlay();
}

function setWalkSpeed(next, opts = {}) {
  const clamped = Math.max(0.5, Math.min(4.5, Math.round(Number(next) * 10) / 10));
  if (!Number.isFinite(clamped)) return walkSpeedMps;
  walkSpeedMps = clamped;
  if (opts.persist !== false) {
    try { localStorage.setItem(SPEED_KEY, String(clamped)); } catch {}
  }
  updateWalkPlaybackUi();
  refreshActiveRouteEtaUi();
  if (!opts.silent) toast(`Walk speed: ${speedLabelFor(clamped)}`);
  return walkSpeedMps;
}

function toggleWalkPause(forcePaused) {
  if (!goal || !path.length || isNodeRedacted(goal)) return false;
  routeWalkPaused = typeof forcePaused === "boolean" ? forcePaused : !routeWalkPaused;
  updateWalkPlaybackUi();
  refreshActiveRouteEtaUi();
  toast(routeWalkPaused ? "Route walk paused" : `Resumed route walk (${walkSpeedMps.toFixed(1)} m/s)`);
  return routeWalkPaused;
}

function replayCurrentRoute() {
  const target = goal || (lastRouteOrigin?.toId ? placeById.get(lastRouteOrigin.toId) : null);
  if (!target) {
    toast("Pick a destination first");
    return false;
  }
  if (isNodeRedacted(target)) {
    toast("Restricted area — public routing blocked");
    return false;
  }
  const fromPl = (lastRouteOrigin?.fromId ? placeById.get(lastRouteOrigin.fromId) : null) || placeById.get(fromSel.value);
  if (fromPl && !isNodeRedacted(fromPl)) {
    fromSel.value = fromPl.nodeId;
    me.p = lastRouteOrigin?.startPt && free(lastRouteOrigin.startPt)
      ? [...lastRouteOrigin.startPt]
      : [...fromPl.stand];
  }
  routeWalkPaused = false;
  routeToPlace(target, { silent: true });
  toast(`Replaying route to ${target.shortName || target.name} (${walkSpeedMps.toFixed(1)} m/s)`);
  return true;
}

document.querySelectorAll(".speed-btn").forEach((btn) => {
  btn.onclick = () => setWalkSpeed(btn.dataset.speed);
});
if ($("walkSpeedSlider3d")) {
  $("walkSpeedSlider3d").oninput = (e) => setWalkSpeed(e.target.value, { silent: true });
}
if ($("walkPauseBtn")) {
  $("walkPauseBtn").onclick = () => toggleWalkPause();
}
if ($("sheetPauseBtn")) {
  $("sheetPauseBtn").onclick = (e) => {
    e.stopPropagation();
    toggleWalkPause();
  };
}
if ($("walkReplayBtn")) {
  $("walkReplayBtn").onclick = () => replayCurrentRoute();
}
if ($("sheetSpeedPill")) {
  $("sheetSpeedPill").onclick = (e) => {
    e.stopPropagation();
    const idx = WALK_SPEED_PRESETS.findIndex((s) => Math.abs(s - walkSpeedMps) < 0.15);
    const next = WALK_SPEED_PRESETS[(idx + 1) % WALK_SPEED_PRESETS.length];
    setWalkSpeed(next);
  };
}
window.addEventListener("storage", (ev) => {
  if (ev.key === SPEED_KEY && ev.newValue) setWalkSpeed(ev.newValue, { persist: false, silent: true });
});
updateWalkPlaybackUi();

function applyLightingAndAtmosphere() {
  const walking = mode === "walk";
  if (nightMode) {
    hemi.color.setHex(0x7ea3e6);
    hemi.groundColor.setHex(0x162238);
    hemi.intensity = 0.56;
    sun.color.setHex(0xdbe8ff);
    sun.intensity = 0.48;
    rimFill.color.setHex(0x60a5fa);
    rimFill.intensity = 0.44;
    cyanRim.intensity = 0.62;
    renderer.toneMappingExposure = 1.04;
    scene.environmentIntensity = 0.24;
    campusGroundMat.color.setHex(0x152033);
    hillMat.color.setHex(0x142136);
    if (envPolish.contextMaterials) {
      envPolish.contextMaterials.apronMat.color.setHex(0x516075);
      envPolish.contextMaterials.roadMat.color.setHex(0x1c2738);
      envPolish.contextMaterials.pathMat.color.setHex(0x2d3c52);
      envPolish.contextMaterials.blockMat.color.setHex(0x28364c);
      envPolish.contextMaterials.roofTrimMat.color.setHex(0x455975);
    }
    scene.background.set(walking ? 0x08101f : 0x0b1528);
    scene.fog.color.set(0x0b1528);
    scene.fog.density = walking ? 0.004 : 0.0024;
  } else if (walking) {
    hemi.color.setHex(0xe8f4ff);
    hemi.groundColor.setHex(0x9aa5b2);
    hemi.intensity = 1.08;
    sun.color.setHex(0xfff8ec);
    sun.intensity = 1.32;
    rimFill.color.setHex(0xa8d4ff);
    rimFill.intensity = 0.34;
    cyanRim.intensity = 0.14;
    renderer.toneMappingExposure = 1.02;
    scene.environmentIntensity = 0.46;
    campusGroundMat.color.setHex(0x5c735a);
    hillMat.color.setHex(0x6f8fa0);
    if (envPolish.contextMaterials) {
      envPolish.contextMaterials.apronMat.color.setHex(0xd8e1eb);
      envPolish.contextMaterials.roadMat.color.setHex(0x64748b);
      envPolish.contextMaterials.pathMat.color.setHex(0x8ea0b5);
      envPolish.contextMaterials.blockMat.color.setHex(0x9fb0c2);
      envPolish.contextMaterials.roofTrimMat.color.setHex(0xbdcbd9);
    }
    scene.background.set(0x7fb8ed);
    scene.fog.color.set(0xddecf8);
    scene.fog.density = 0.0028;
  } else {
    hemi.color.setHex(0xf4f9ff);
    hemi.groundColor.setHex(0xb8c5d6);
    hemi.intensity = 1.08;
    sun.color.setHex(0xfff9f0);
    sun.intensity = 1.34;
    rimFill.color.setHex(0xa6d0ff);
    rimFill.intensity = 0.36;
    cyanRim.intensity = 0.18;
    renderer.toneMappingExposure = 1.02;
    scene.environmentIntensity = 0.48;
    campusGroundMat.color.setHex(0xd3dce7);
    hillMat.color.setHex(0xcbd8e6);
    if (envPolish.contextMaterials) {
      envPolish.contextMaterials.apronMat.color.setHex(0xeaf0f7);
      envPolish.contextMaterials.roadMat.color.setHex(0xa6b5c8);
      envPolish.contextMaterials.pathMat.color.setHex(0xbcc8d8);
      envPolish.contextMaterials.blockMat.color.setHex(0xdce4ef);
      envPolish.contextMaterials.roofTrimMat.color.setHex(0xafbed0);
    }
    scene.background.set(0xe8eff7);
    scene.fog.color.set(0xe8eff7);
    scene.fog.density = 0.0017;
  }
  skyDome.visible = walking && !nightMode;
  envPolish.animState.ledMaterials.forEach((m) => m.color.setHex(nightMode ? 0xffeec9 : 0xf6fbff));
}

if ($("layersBtn") && $("layersPopover")) {
  $("layersBtn").onclick = (e) => {
    e.stopPropagation();
    const open = $("layersPopover").classList.toggle("hidden") === false;
    $("layersBtn").setAttribute("aria-expanded", String(open));
  };
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".layers-wrap")) {
      $("layersPopover")?.classList.add("hidden");
      $("layersBtn")?.setAttribute("aria-expanded", "false");
    }
  });
}
if ($("campusLayerBtn")) {
  $("campusLayerBtn").onclick = () => {
    campusContextVisible = !campusContextVisible;
    envPolish.campusContextGroup.visible = campusContextVisible;
    $("campusLayerBtn").classList.toggle("on", campusContextVisible);
    $("campusLayerBtn").setAttribute("aria-pressed", String(campusContextVisible));
    toast(campusContextVisible ? "Campus context visible" : "Campus context hidden");
  };
}
if ($("recenterBtn")) {
  $("recenterBtn").onclick = () => {
    if (mode === "walk") {
      if (path.length >= 2) me.yaw = yawTo(me.p, path[1]);
      me.pitch = 0;
      toast("Recentered on your walking path");
    } else {
      const tilt = mode === "top" ? 0 : 0.72;
      const t = Math.tan(THREE.MathUtils.degToRad(24));
      const d = Math.max(46 / t, 68 / (t * camera.aspect));
      camera.position.set(0, d * Math.cos(tilt), d * Math.sin(tilt) + 0.01);
      controls.target.set(0, 0, 0);
      controls.update();
      toast("Recentered on Floor 4");
    }
  };
}
function zoomOrbit(factor) {
  if (mode === "walk") {
    camera.fov = Math.max(46, Math.min(82, camera.fov * factor));
    camera.updateProjectionMatrix();
    return;
  }
  const offset = camera.position.clone().sub(controls.target).multiplyScalar(factor);
  const len = Math.max(18, Math.min(220, offset.length()));
  camera.position.copy(controls.target).add(offset.normalize().multiplyScalar(len));
  controls.update();
}
if ($("zoomIn3dBtn")) $("zoomIn3dBtn").onclick = () => zoomOrbit(0.82);
if ($("zoomOut3dBtn")) $("zoomOut3dBtn").onclick = () => zoomOrbit(1.22);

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
  applyLightingAndAtmosphere();
  toast(nightMode ? "Night Campus Showcase" : "Daylight Campus View");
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
  ROOMS.forEach(([name, color, str]) => {
    const nid = ROOM_NAME_TO_ID[name];
    const pl = nid ? placeById.get(nid) : null;
    if (pl && isNodeRedacted(pl)) {
      drawPoly(P(str), "#6d28d9");
      r.strokeStyle = "#e9d5ff";
      r.lineWidth = 8;
      r.stroke();
    } else if (pl && pl.closed) {
      drawPoly(P(str), color);
      r.strokeStyle = "#ff4d00";
      r.lineWidth = 10;
      r.stroke();
    } else {
      drawPoly(P(str), color);
    }
  });

  // Blocked corridor edges on radar (dashed red + X)
  for (const br of blockedBarriers) {
    const a = br.isCorridor && br.segA ? br.segA : br.pA;
    const b = br.isCorridor && br.segB ? br.segB : br.pB;
    if (!a || !b) continue;
    r.save();
    r.setLineDash([28, 18]);
    r.beginPath();
    r.moveTo(br.pA[0], br.pA[1]);
    r.lineTo(br.pB[0], br.pB[1]);
    r.strokeStyle = "#ff4d00";
    r.lineWidth = 20;
    r.stroke();
    r.restore();
    if (br.isCorridor && br.segA && br.segB) {
      r.beginPath();
      r.moveTo(a[0], a[1]);
      r.lineTo(b[0], b[1]);
      r.strokeStyle = "#ff8547";
      r.lineWidth = 16;
      r.stroke();
    }
    const [mx, my] = br.midPt;
    r.beginPath();
    r.moveTo(mx - 24, my - 24); r.lineTo(mx + 24, my + 24);
    r.moveTo(mx + 24, my - 24); r.lineTo(mx - 24, my + 24);
    r.strokeStyle = "#fff";
    r.lineWidth = 10;
    r.stroke();
  }

  // Non-redacted custom rooms as bright cyan diamonds on radar (never plot redacted exact pins!)
  for (const pl of places) {
    if (!pl.isCustom || isNodeRedacted(pl) || !pl.pinPt) continue;
    const [cx, cy] = pl.pinPt;
    drawPoly([[cx, cy - 30], [cx + 30, cy], [cx, cy + 30], [cx - 30, cy]], pl.closed ? "#ff4d00" : "#00b8f4");
  }

  if (path.length > 1) {
    r.beginPath();
    path.forEach(([x, y], i) => (i ? r.lineTo(x, y) : r.moveTo(x, y)));
    r.strokeStyle = "#00b8f4";
    r.lineWidth = 22;
    r.lineCap = "round";
    r.lineJoin = "round";
    r.stroke();
  }
  const [x, y] = me.p;
  const a = me.yaw;
  const pt = (t, d) => [x - Math.sin(a + t) * d, y - Math.cos(a + t) * d];
  const curNearest = nearestPlaceTo(me.p);
  if (gpsFix && !isNodeRedacted(curNearest) && !isNodeRedacted(goal)) {
    const gp = latLngToPlan(gpsFix.lat, gpsFix.lng);
    const gx = Math.max(40, Math.min(1560, gp[0]));
    const gy = Math.max(40, Math.min(1160, gp[1]));
    r.beginPath();
    r.arc(gx, gy, 34, 0, Math.PI * 2);
    r.fillStyle = "rgba(251,191,36,0.9)";
    r.fill();
  }
  drawPoly([[x, y], pt(0.42, 130), pt(-0.42, 130)], "rgba(56,189,248,0.28)");
  drawPoly([pt(0, 62), pt(2.45, 38), pt(-2.45, 38)], "#38bdf8");
}

// =====================================================================
// VIEW MODES + CLICK-ANY-3D-ROOM TO ROUTE!
// =====================================================================
function safeVoiceLabel(pl) {
  if (!pl) return "destination";
  if (voice && typeof voice.safeRoomName === "function") return voice.safeRoomName(pl);
  return isNodeRedacted(pl) ? "Restricted area" : (pl.shortName || pl.name || pl.nodeId);
}

function getNextTurnHint() {
  if (!path || path.length < 2) return "";
  const target = path[Math.min(2, path.length - 1)];
  const dx = target[0] - me.p[0];
  const dy = target[1] - me.p[1];
  const nextDeg = norm360(radToDeg(Math.atan2(dx, -dy)));
  const curDeg = norm360(-radToDeg(me.yaw));
  const diff = signedDelta(curDeg, nextDeg);
  if (Math.abs(diff) < 30) return "Head straight ahead";
  if (Math.abs(diff) < 115) return diff > 0 ? "Turn right ahead" : "Turn left ahead";
  return "Turn around and follow the pathway";
}

function focusSearchFallback3d(reason) {
  const input = $("roomSearchInput");
  if (input) {
    input.focus();
    if (typeof refreshRoomSearchResults === "function") refreshRoomSearchResults();
  }
  if (reason === "denied") toast("Mic blocked — type a room name to search");
  else if (reason === "unsupported") toast("Voice search unavailable — type to search");
}

function handleVoiceCommand3d(rawPhrase) {
  if (!voice) return;
  const currentPl = placeById.get(fromSel.value) || nearestPlaceTo(me.p);
  const availableIds = graphData?.nodes ? new Set(Object.keys(graphData.nodes)) : null;
  const parsed = voice.parseVoiceCommand(rawPhrase, places, {
    currentNode: currentPl,
    availableIds,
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
    voice.repeatLast(lastSpokenTurnText);
    return;
  }
  if (parsed.type === "reroute") {
    if (parsed.mode) {
      routeMode = parsed.mode;
      const ms = $("modeSelect");
      if (ms) ms.value = routeMode;
    }
    if (goal) routeToPlace(goal, { forceReroute: true });
    else voice.speak("Pick a destination first, then I can reroute you.", { chime: "turn" });
    return;
  }
  if (parsed.type === "mode") {
    routeMode = parsed.mode;
    const ms = $("modeSelect");
    if (ms) ms.value = routeMode;
    if (goal) routeToPlace(goal);
    else voice.speak(`Switched to ${routeMode === "step_free" ? "step-free" : routeMode} routing.`, { chime: "turn" });
    return;
  }
  if (parsed.type === "route") {
    if (parsed.fromId && placeById.has(parsed.fromId)) {
      const fp = placeById.get(parsed.fromId);
      fromSel.value = fp.nodeId;
      if (!isNodeRedacted(fp)) {
        me.p = [...fp.stand];
        updateRoomBadge(fp, "At");
      }
    }
    if (parsed.mode) {
      routeMode = parsed.mode;
      const ms = $("modeSelect");
      if (ms) ms.value = routeMode;
    }
    const targetPl = parsed.toId ? placeById.get(parsed.toId) : null;
    if (targetPl) {
      routeToPlace(targetPl, { aliasedFrom: parsed.aliasedFrom });
      return;
    }
  }

  // Fallback: populate live room search
  const query = parsed.query || parsed.transcript || "";
  const input = $("roomSearchInput");
  if (input) {
    input.value = query;
    input.focus();
    if (typeof refreshRoomSearchResults === "function") refreshRoomSearchResults();
  }
  const matches = getSearchMatches(query);
  if (matches.length === 1) {
    routeToPlace(matches[0]);
  } else if (matches.length > 1) {
    voice.speak(`Found ${matches.length} matching rooms for ${query}.`, { chime: "turn" });
  } else {
    voice.speak(`No rooms matched ${query}. Try saying C-43 or Nearest lift.`, { chime: "reroute" });
  }
}

function routeToPlace(place, opts = {}) {
  if (!place) return;
  goal = place;
  destSel.value = place.nodeId;
  const statusHudEl = $("statusHud");
  statusHudEl.classList.remove("is-alert", "is-rest");

  if (!opts.keepView) {
    autoTour = false;
    controls.autoRotate = false;
    $("tourBtn").classList.remove("on");
    setView("walk");
  }

  // Strictly block public routing & detail/pin leaks for restricted/redacted rooms!
  if (isNodeRedacted(place)) {
    path = [];
    activeRouteMeta = { nodePath: [], steps: [], dist: 0, mode: routeMode, stairsUsed: 0, reroutedAroundBlock: false, blockedReason: "restricted" };
    rebuildAsphaltChevrons([]);
    beaconGroup.visible = false;
    statusHudEl.classList.add("is-rest");
    $("statusArrow").textContent = "🔒";
    $("statusMsg").textContent = "Restricted area — public routing blocked";
    $("routeInfo").textContent = "Restricted · details & coordinates redacted";
    if ($("routeSheetEta")) $("routeSheetEta").textContent = "Restricted";
    routeTotal3dPx = 0;
    routeWalkPaused = false;
    updateWalkPlaybackUi();
    renderSheetTurns([], "Restricted area — directions hidden.");
    updateGpsCoordsReadout(place, "");
    openRoomDetailCard(place, "Public routing, exact pin, coordinates, panorama, and internal notes are blocked for this restricted area.");
    syncPanoRouteOverlay();
    if (layoutMode !== "3d") openRealPanoFor(place, true);
    if (!opts.silent) {
      toast("Restricted area — public routing blocked");
      lastSpokenTurnText = "Restricted area";
      if (voice) voice.announceRestricted({ chime: "reroute" });
    }
    return;
  }

  const fromSelVal = placeById.get(fromSel.value);
  const fromPl = fromSelVal && (isNodeRedacted(fromSelVal) || Math.hypot(me.p[0] - fromSelVal.stand[0], me.p[1] - fromSelVal.stand[1]) < 110)
    ? fromSelVal
    : nearestPlaceTo(me.p);
  if (isNodeRedacted(fromPl)) {
    path = [];
    activeRouteMeta = { nodePath: [], steps: [], dist: 0, mode: routeMode, stairsUsed: 0, reroutedAroundBlock: false, blockedReason: "restricted" };
    rebuildAsphaltChevrons([]);
    beaconGroup.visible = false;
    statusHudEl.classList.add("is-rest");
    $("statusArrow").textContent = "🔒";
    $("statusMsg").textContent = "Start room is restricted — pick an open start room";
    $("routeInfo").textContent = "Restricted · details & coordinates redacted";
    if ($("routeSheetEta")) $("routeSheetEta").textContent = "Restricted";
    routeTotal3dPx = 0;
    routeWalkPaused = false;
    updateWalkPlaybackUi();
    renderSheetTurns([], "Pick an open start room.");
    openRoomDetailCard(fromPl);
    syncPanoRouteOverlay();
    if (!opts.silent && voice) {
      lastSpokenTurnText = "Restricted area";
      voice.announceRestricted({ chime: "reroute" });
    }
    return;
  }

  path = routePath(me.p, goal.stand, { fromPlace: fromPl, toPlace: goal });
  rebuildAsphaltChevrons(path);
  if (!gpsActive) updateGpsCoordsReadout(fromPl, "Tap GPS button or pick From");
  const modeLabel = routeMode === "step_free" ? "Step-Free" : routeMode === "balanced" ? "Balanced" : "Fastest";
  if ($("gpsCoords")?.textContent === "Coordinates suppressed (restricted area)") {
    $("gpsCoords").textContent = "Tap GPS button or pick From";
  }

  // Also call toast hide when switching from restricted warning into a valid route
  if (!opts.silent && $("toast")?.textContent.startsWith("Restricted area")) {
    $("toast").classList.add("hidden");
  }
  if (path.length) {
    routeWalkPaused = false;
    routeTotal3dPx = Math.max(computePathPx(path, me.p), 1);
    lastRouteOrigin = { fromId: fromPl?.nodeId || fromSel.value, startPt: [...me.p], toId: goal.nodeId };
    const { meters, secs, etaTxt, modeLabel: rModeLabel, rerouteTxt } = getRouteDisplayMetrics();
    $("routeInfo").textContent = `${rModeLabel} · ${meters} m · ${etaTxt} @ ${walkSpeedMps.toFixed(1)} m/s${rerouteTxt}`;
    if ($("routeSheetEta")) $("routeSheetEta").textContent = `${meters} m · ${etaTxt}`;
    renderSheetTurns(activeRouteMeta.steps || [], "You are already at your destination.");
    $("statusMsg").textContent = `${rModeLabel}${rerouteTxt} → ${goal.shortName || goal.name} (${meters} m · ${etaTxt})`;
    $("statusArrow").textContent = activeRouteMeta.reroutedAroundBlock ? "↱" : "↑";
    updateWalkPlaybackUi();
    if (goal.closed) {
      statusHudEl.classList.add("is-alert");
      openRoomDetailCard(goal, goal.publicNote || "Destination room is currently marked CLOSED by Admin.");
    } else if (goal.isCustom) {
      openRoomDetailCard(goal);
    } else if (!opts.silent) {
      hideRoomDetailCard();
    }
    if (path.length >= 2) me.yaw = yawTo(me.p, path[1]);
    lastTurnBearing = path.length >= 2 ? norm360(radToDeg(Math.atan2(path[1][0] - me.p[0], -(path[1][1] - me.p[1])))) : null;
    if (voice && (!opts.silent || opts.announceReroute)) {
      const msg = voice.buildFriendlyRouteText({
        destNode: goal,
        fromNode: fromPl,
        dist: meters,
        etaSec: secs,
        mode: routeMode,
        rerouted: activeRouteMeta.reroutedAroundBlock || opts.forceReroute || opts.announceReroute,
        firstStep: getNextTurnHint(),
        aliasedFrom: opts.aliasedFrom || null,
      });
      lastSpokenTurnText = msg;
      voice.speak(msg, { chime: (activeRouteMeta.reroutedAroundBlock || opts.forceReroute || opts.announceReroute) ? "reroute" : "turn" });
    }
  } else if (activeRouteMeta.blockedReason === "closure") {
    routeTotal3dPx = 0;
    routeWalkPaused = false;
    updateWalkPlaybackUi();
    statusHudEl.classList.add("is-alert");
    $("statusArrow").textContent = "⛔";
    $("statusMsg").textContent = routeMode === "step_free"
      ? "No step-free route — corridor closure active (try Fastest)"
      : "No open route — blocked by corridor closure(s)";
    $("routeInfo").textContent = "Blocked by active corridor closure(s)";
    if ($("routeSheetEta")) $("routeSheetEta").textContent = "Blocked";
    renderSheetTurns([], "No open path due to active closure(s).");
    openRoomDetailCard(goal, "All corridor routes to this room are currently blocked by Admin closures.");
    if (!opts.silent) toast("No open route — corridor closure active");
    if (voice && (!opts.silent || opts.announceReroute)) {
      const msg = routeMode === "step_free"
        ? "No step-free route right now due to a corridor closure. Try Fastest mode."
        : "Route blocked by a corridor closure.";
      lastSpokenTurnText = msg;
      voice.speak(msg, { chime: "reroute" });
    }
  } else {
    routeTotal3dPx = 0;
    routeWalkPaused = false;
    updateWalkPlaybackUi();
    $("statusMsg").textContent = "No corridor route found";
    if ($("routeSheetEta")) $("routeSheetEta").textContent = "No path";
    renderSheetTurns([], "No corridor route found.");
  }
  syncPanoRouteOverlay();
  if (layoutMode !== "3d") openRealPanoFor(nearestPanoAnchor(me.p), true);
}

function setView(next) {
  mode = next;
  const walking = mode === "walk";
  tags.forEach((t) => (t.visible = !walking));
  walkOnlyGroup.visible = walking; // Real ceilings & blue arch banners in Walk; crisp cutaway in 3D Map & Plan!
  $("pad").style.display = walking ? "flex" : "none";
  controls.enabled = !walking;
  camera.fov = walking ? 66 : 48;
  camera.updateProjectionMatrix();
  applyLightingAndAtmosphere();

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
$("goBtn").onclick = () => routeToPlace(placeById.get(destSel.value));

// Raycaster: use exact canvas bounding rect so clicks match rooms in split/swapped/resized panes!
const raycaster = new THREE.Raycaster();
const ptr = new THREE.Vector2();
let downPos = null;
renderer.domElement.addEventListener("pointerdown", (e) => { downPos = [e.clientX, e.clientY]; drag = [e.clientX, e.clientY, e.pointerId]; });
renderer.domElement.addEventListener("pointerup", (e) => {
  if (mode !== "walk" && downPos && Math.hypot(e.clientX - downPos[0], e.clientY - downPos[1]) < 6) {
    const rect = renderer.domElement.getBoundingClientRect();
    ptr.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    ptr.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    raycaster.setFromCamera(ptr, camera);
    const hits = raycaster.intersectObjects(clickableRoomMeshes, false);
    if (hits.length) {
      const targetId = hits[0].object.userData.nodeId;
      const pl = (targetId && placeById.get(targetId)) || places.find((p) => p.name === hits[0].object.userData.roomName);
      if (pl) {
        if (isNodeRedacted(pl)) toast("Restricted area — public routing blocked");
        else toast(`Routing to ${pl.shortName || pl.name}`);
        routeToPlace(pl);
      }
    }
  }
  downPos = null;
});

// Controls
const keys = {};
const stopPath = () => {
  if (path.length) {
    path = [];
    routeWalkPaused = false;
    $("statusMsg").textContent = "Search a destination above to start directions";
    syncPanoRouteOverlay();
    updateWalkPlaybackUi();
  }
};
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
  if (path.length && !routeWalkPaused) {
    moving = true;
    const t = path[0];
    const dx = t[0] - me.p[0];
    const dy = t[1] - me.p[1];
    const d = Math.hypot(dx, dy);
    const totalRealM = activeRouteMeta.dist || Math.max(1, routeTotal3dPx * S);
    const total3dM = Math.max(0.5, routeTotal3dPx * S);
    const pathScale = Math.max(0.5, Math.min(2.0, total3dM / Math.max(1, totalRealM)));
    const mv = ((walkSpeedMps * pathScale) / S) * dt;
    if (d <= mv) {
      me.p = [...t];
      path.shift();
      if (!path.length && goal) {
        me.yaw = yawTo(me.p, goal.face);
        beaconGroup.visible = false;
        routeWalkPaused = false;
        $("statusMsg").textContent = `Arrived at ${goal.name}`;
        $("statusArrow").textContent = "✓";
        toast(`Arrived at ${goal.name}!`);
        updateWalkPlaybackUi();
        refreshActiveRouteEtaUi();
        if (voice) {
          if (isNodeRedacted(goal)) {
            lastSpokenTurnText = "Restricted area";
            voice.announceRestricted({ chime: "arrival" });
          } else {
            const arrMsg = `You have arrived at ${safeVoiceLabel(goal)}.`;
            lastSpokenTurnText = arrMsg;
            voice.speak(arrMsg, { chime: "arrival" });
          }
        }
        syncPanoRouteOverlay();
        if (autoPanoOnArrive || layoutMode !== "3d") openRealPanoFor(goal, true);
      } else if (path.length >= 2 && voice) {
        const nextBrg = norm360(radToDeg(Math.atan2(path[1][0] - me.p[0], -(path[1][1] - me.p[1]))));
        if (lastTurnBearing !== null) {
          const turnDiff = signedDelta(lastTurnBearing, nextBrg);
          const nowMs = performance.now();
          if (Math.abs(turnDiff) >= 42 && nowMs - lastTurnCueAt > 3600) {
            lastTurnCueAt = nowMs;
            const hint = turnDiff > 0 ? "Turn right ahead." : "Turn left ahead.";
            lastSpokenTurnText = hint;
            voice.speak(hint, { chime: "turn" });
          }
        }
        lastTurnBearing = nextBrg;
      }
    } else {
      me.p = [me.p[0] + (dx / d) * mv, me.p[1] + (dy / d) * mv];
      const lookTarget = path[Math.min(2, path.length - 1)];
      const diff = yawTo(me.p, lookTarget) - me.yaw;
      if (!drag) me.yaw += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, 5.2 * dt);
    }
    const nowMs = performance.now();
    if (path.length && nowMs - lastWalkEtaSyncAt > 250) {
      lastWalkEtaSyncAt = nowMs;
      refreshActiveRouteEtaUi();
    }
  } else if (f) {
    moving = true;
    const manSpeed = Math.max(1.8, Math.min(5.2, walkSpeedMps * 2.4));
    const vx = -Math.sin(me.yaw) * f * (manSpeed / S) * dt;
    const vy = -Math.cos(me.yaw) * f * (manSpeed / S) * dt;
    for (const n of [[me.p[0] + vx, me.p[1] + vy], [me.p[0] + vx, me.p[1]], [me.p[0], me.p[1] + vy]]) {
      if (!free(n)) continue;
      if (segmentCrossesAnyBarrier(me.p, n, blockedBarriers)) {
        const now = performance.now();
        if (now - lastBlockToastAt > 1800) {
          lastBlockToastAt = now;
          toast("Corridor closed by Admin — take an open path");
        }
        continue;
      }
      me.p = n;
      break;
    }
  }

  // Natural subtle eye-bob while walking!
  walkBobPhase = moving ? walkBobPhase + dt * Math.max(6.5, walkSpeedMps * 5.2) : 0;
  const bob = moving ? Math.sin(walkBobPhase) * 0.04 : 0;
  const [wx, wz] = W(me.p);
  camera.position.set(wx, 1.65 + bob, wz);
  camera.rotation.set(me.pitch, me.yaw, 0, "YXZ");

  const nearest = nearestPlaceTo(me.p);
  const nearestPano = nearestPanoAnchor(me.p);
  const holdingRestrictedSelection =
    !moving && Boolean(activePanoPlace && isNodeRedacted(activePanoPlace));
  if (!gpsActive && !holdingRestrictedSelection) {
    updateRoomBadge(nearest, "Near");
    if (isNodeRedacted(nearest) || isNodeRedacted(goal)) {
      $("gpsCoords").textContent = "Coordinates suppressed (restricted area)";
      gpsPinGroup.visible = false;
    } else if ($("gpsCoords").textContent === "Coordinates suppressed (restricted area)") {
      $("gpsCoords").textContent = "QR / landmark position ready";
    }
  }
  const headingDeg = norm360(-radToDeg(me.yaw));
  $("headingText").textContent = `${String(Math.round(headingDeg) % 360).padStart(3, "0")}° ${CARDINALS[Math.round(headingDeg / 45) % 8]}`;

  // Side-by-Side live sync: switch the right real VIIT photo automatically as you walk!
  if (layoutMode !== "3d" && activePanoPlace !== nearestPano) {
    if (!(goal && isNodeRedacted(goal)) && !holdingRestrictedSelection) {
      openRealPanoFor(nearestPano, true);
    }
  } else if (
    layoutMode !== "3d"
    && panoViewer
    && !usingImgFallback
    && activePanoPlace
    && !isNodeRedacted(activePanoPlace)
  ) {
    if (performance.now() <= panoUserInteractUntil) {
      // Bidirectional sync: dragging the 360° view rotates the 3D camera to the exact same compass heading!
      const meta = activePanoPlace.nodeId ? tourMetaByNode.get(activePanoPlace.nodeId) : null;
      if (meta && Number.isFinite(meta.northOffset)) {
        try {
          const pYaw = Number(panoViewer.getYaw());
          if (Number.isFinite(pYaw)) {
            const manual = customPovOffsets[activePanoPlace.name] || 0;
            const liveHeading = norm360(pYaw + meta.northOffset - manual);
            me.yaw = -liveHeading * Math.PI / 180;
            lastSyncedPanoYaw = pYaw;
            const pd = $("panoPovDir");
            if (pd) pd.textContent = `POV ${Math.round(norm360(pYaw))}°`;
          }
        } catch { /* ignore */ }
      }
    } else {
      const wantYaw = computePovYawForPlace(activePanoPlace, headingDeg);
      if (lastSyncedPanoYaw === null || Math.abs(signedDelta(wantYaw, lastSyncedPanoYaw)) > 0.8) {
        lastSyncedPanoYaw = wantYaw;
        try {
          panoViewer.setYaw(wantYaw, 0);
          const pd = $("panoPovDir");
          if (pd) pd.textContent = `POV ${Math.round(norm360(wantYaw))}°`;
        } catch { /* ignore */ }
      }
    }
  }
}

// =====================================================================
// LIVE ADMIN SYNC (blockedEdges, custom/overridden rooms, redactions)
// Shares localStorage cache key `viit4f_graph_cache_v1` with /map!
// =====================================================================
// Crisp high-contrast hazard stripe texture for × BLOCKED barricades
function makeHazardStripeTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#101216";
  g.fillRect(0, 0, 256, 64);
  g.fillStyle = "#ff5200";
  for (let x = -64; x < 320; x += 48) {
    g.beginPath();
    g.moveTo(x, 64);
    g.lineTo(x + 24, 64);
    g.lineTo(x + 48, 0);
    g.lineTo(x + 24, 0);
    g.closePath();
    g.fill();
  }
  g.fillStyle = "rgba(255,255,255,0.6)";
  g.fillRect(0, 0, 256, 4);
  g.fillRect(0, 60, 256, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makeDashedLine3D(pts, colorHex = 0xff4d00, y = 0.24) {
  const v = pts.map((p) => { const [x, z] = W(p); return new THREE.Vector3(x, y, z); });
  const geo = new THREE.BufferGeometry().setFromPoints(v);
  const mat = new THREE.LineDashedMaterial({ color: colorHex, dashSize: 0.75, gapSize: 0.45, transparent: true, opacity: 0.96 });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  return line;
}

const INTERIOR_ONLY_NODES = new Set(["G-04", "MEETING_HALL"]);

function rebuildBlockedEdges3D() {
  disposeObjectTree(blockedEdgesGroup);
  blockedBarriers = [];
  if (!graphData?.nodes) return;

  const nodes = graphData.nodes;
  const postMatProto = { color: 0x1e242c, roughness: 0.4, metalness: 0.6 };

  for (const key of blockedEdgeSet) {
    const [aId, bId] = key.split("|");
    const nA = nodes[aId];
    const nB = nodes[bId];
    if (!nA || !nB) continue;

    // Never expose exact pin/coordinates of a redacted custom room in a barrier line!
    const aRedCustom = Boolean(nA.isCustom && isNodeRedacted(nA));
    const bRedCustom = Boolean(nB.isCustom && isNodeRedacted(nB));
    if (aRedCustom && bRedCustom) continue;
    const effA = aRedCustom ? (nA.anchorId && nodes[nA.anchorId] ? nA.anchorId : bId) : aId;
    const effB = bRedCustom ? (nB.anchorId && nodes[nB.anchorId] ? nB.anchorId : aId) : bId;
    if (effA === effB) continue;

    const pA = getNodeWalkPoint(effA);
    const pB = getNodeWalkPoint(effB);
    const edgeObj = (nA.edges || []).find((e) => e.to === bId) || (nB.edges || []).find((e) => e.to === aId) || {};
    const isStairOrCourt = Boolean(edgeObj.stairs) || effA === "COURTYARD" || effB === "COURTYARD";
    const isInteriorG04 = INTERIOR_ONLY_NODES.has(effA) && INTERIOR_ONLY_NODES.has(effB);

    let midPt = [(pA[0] + pB[0]) / 2, (pA[1] + pB[1]) / 2];
    let segA = null;
    let segB = null;
    let isCorridor = false;
    let tracePts = [pA, pB];
    let lineY = 0.24;

    if (isInteriorG04) {
      // Draw cleanly above G-04's roof slab so exterior courtyard walkways stay unobstructed!
      const cA = placeById.get(effA)?.center || plan1000To1600(nA.x, nA.y);
      const cB = placeById.get(effB)?.center || plan1000To1600(nB.x, nB.y);
      tracePts = [cA, cB];
      midPt = [(cA[0] + cB[0]) / 2, (cA[1] + cB[1]) / 2];
      lineY = 3.68;
    } else if (!isStairOrCourt && !aRedCustom && !bRedCustom) {
      const centerTrace = gridRouteBetween(pA, pB, []);
      if (centerTrace.length >= 2) {
        tracePts = centerTrace;
        const mi = Math.floor(centerTrace.length / 2);
        midPt = centerTrace[mi];
        const prevPt = centerTrace[Math.max(0, mi - 1)];
        const nextPt = centerTrace[Math.min(centerTrace.length - 1, mi + 1)];
        const dx = nextPt[0] - prevPt[0];
        const dy = nextPt[1] - prevPt[1];
        const dlen = Math.hypot(dx, dy) || 1;
        const nx = -dy / dlen;
        const ny = dx / dlen;

        // Clip perpendicular barrier span tightly to corridor walls so neighboring wings stay open!
        const walkSide = (sign) => {
          let best = [...midPt];
          for (let step = 4; step <= 44; step += 4) {
            const cand = [midPt[0] + nx * step * sign, midPt[1] + ny * step * sign];
            if (!free(cand)) {
              best = [midPt[0] + nx * (step + 2) * sign, midPt[1] + ny * (step + 2) * sign];
              break;
            }
            best = cand;
          }
          return best;
        };
        segA = walkSide(-1);
        segB = walkSide(1);
        isCorridor = true;
      }
    }

    blockedBarriers.push({ key, from: aId, to: bId, pA: tracePts[0], pB: tracePts[tracePts.length - 1], segA, segB, midPt, isCorridor });

    // Dashed red corridor closure trace (visible in 3D Map / Plan & Walk!)
    blockedEdgesGroup.add(makeDashedLine3D(tracePts, 0xff4d00, lineY));

    if (isCorridor && segA && segB) {
      const [ax, az] = W(segA);
      const [bx, bz] = W(segB);
      const span = Math.max(1.2, Math.hypot(bx - ax, bz - az));
      const ang = -Math.atan2(bz - az, bx - ax);
      const mx = (ax + bx) / 2;
      const mz = (az + bz) / 2;

      const beamTex = makeHazardStripeTexture();
      beamTex.repeat.set(Math.max(1, span / 2.2), 1);

      // Glowing floor stop-line strip
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(span, 0.08, 0.26),
        new THREE.MeshBasicMaterial({ color: 0xff4d00, transparent: true, opacity: 0.85 })
      );
      strip.position.set(mx, 0.14, mz);
      strip.rotation.y = ang;
      blockedEdgesGroup.add(strip);

      // Striped hazard barricade crossbar
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(span, 0.34, 0.14),
        new THREE.MeshStandardMaterial({ map: beamTex, roughness: 0.45, emissive: 0x3b0c00, emissiveIntensity: 0.45 })
      );
      bar.position.set(mx, 0.92, mz);
      bar.rotation.y = ang;
      blockedEdgesGroup.add(bar);

      // Stanchion posts at both walls
      [[ax, az], [bx, bz]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.25, 8), new THREE.MeshStandardMaterial(postMatProto));
        post.position.set(px, 0.62, pz);
        blockedEdgesGroup.add(post);
      });
    }

    // Floating BLOCKED badge at midpoint (depthTest: false so visible through cutaway/walk!)
    label("× BLOCKED", midPt[0], midPt[1], isInteriorG04 ? 4.45 : isCorridor ? 2.0 : 2.35, 0.8, false, {
      parent: blockedEdgesGroup,
      trackTag: false,
      bg: "rgba(92, 22, 4, 0.92)",
      border: "#ff4d00",
      color: "#fed7aa",
      font: "800 34px system-ui, -apple-system, sans-serif",
    });
  }
}

function updateRoomDoorPlaque(nodeId, displayText) {
  const plaque = roomPlaqueMeshesById.get(nodeId);
  if (!plaque) return;
  const finalLabel = nodeId === "LIFT" && displayText === "Lift" ? "Lift Elevator · 4F" : displayText;
  const oldMap = plaque.material.map;
  plaque.material.map = createRoomPlaqueTexture(finalLabel);
  plaque.material.needsUpdate = true;
  if (oldMap) oldMap.dispose();
}

function updateBuiltInRoomVisuals(pl) {
  const mesh = roomMeshesById.get(pl.nodeId);
  const redacted = isNodeRedacted(pl);
  const baseHex = mesh?.userData?.baseRoofHex;

  if (mesh && Array.isArray(mesh.material) && mesh.material[0] && baseHex) {
    if (redacted) {
      mesh.material[0].color.set("#6d28d9");
      mesh.material[0].emissive.set("#2e1065");
      mesh.material[0].emissiveIntensity = 0.55;
    } else if (pl.closed) {
      mesh.material[0].color.set("#9a3412");
      mesh.material[0].emissive.set("#431407");
      mesh.material[0].emissiveIntensity = 0.45;
    } else {
      mesh.material[0].color.set(baseHex);
      mesh.material[0].emissive.setHex(0x000000);
      mesh.material[0].emissiveIntensity = 0;
    }
  }

  // Translucent floor/roof status plate for built-in closed/restricted rooms
  const poly = roomPolyById.get(pl.nodeId);
  if (poly && (redacted || pl.closed)) {
    const h = mesh?.userData?.height || 3.45;
    const plate = new THREE.Mesh(
      new THREE.ShapeGeometry(shapeOf(poly)),
      new THREE.MeshBasicMaterial({
        color: redacted ? 0xa855f7 : 0xff4d00,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    plate.rotation.x = -Math.PI / 2;
    plate.position.y = h + 0.06;
    statusOverlayGroup.add(plate);
  }

  // Update floating 3D label sprite
  const labelText = redacted
    ? `${pl.shortName} · RESTRICTED`
    : pl.closed
    ? `${pl.shortName} · CLOSED`
    : (pl.name !== pl.baseName ? pl.shortName : roomLabelMetaById.get(pl.nodeId)?.baseText || pl.name);
  updateRoomLabelSprite(
    pl.nodeId,
    labelText,
    redacted
      ? { bg: "rgba(46, 16, 101, 0.94)", border: "#c084fc", color: "#f3e8ff", font: "800 34px system-ui, -apple-system, sans-serif" }
      : pl.closed
      ? { bg: "rgba(92, 22, 4, 0.92)", border: "#ff4d00", color: "#fed7aa", font: "800 34px system-ui, -apple-system, sans-serif" }
      : {}
  );

  // Update physical 3D doorway enamel plaque
  updateRoomDoorPlaque(
    pl.nodeId,
    redacted ? `${pl.shortName} · RESTRICTED` : pl.closed ? `${pl.shortName} · CLOSED` : (pl.shortName || pl.baseName)
  );
}

function buildCustomRoomVisuals(pl) {
  const redacted = isNodeRedacted(pl);
  if (redacted) {
    // Broad, generalized zone halo on its anchor block — NEVER place a pin at exact secret x/y!
    const anchorPl = pl.anchorId ? placeById.get(pl.anchorId) : null;
    if (!anchorPl) return;
    const [ax, az] = W(anchorPl.stand);
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.3, 28),
      new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.set(ax, 0.16, az);
    statusOverlayGroup.add(halo);
    label(`${pl.shortName} · RESTRICTED`, anchorPl.stand[0], anchorPl.stand[1], 3.1, 1.05, false, {
      parent: statusOverlayGroup,
      trackTag: false,
      bg: "rgba(46, 16, 101, 0.94)",
      border: "#c084fc",
      color: "#f3e8ff",
      font: "800 32px system-ui, -apple-system, sans-serif",
    });
    return;
  }

  if (!pl.pinPt) return;
  const [kx, kz] = W(pl.pinPt);
  const kioskColor = pl.closed ? 0xff5200 : 0x22d3ee;
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.22, 1.38, 0.24, 20),
    new THREE.MeshStandardMaterial({ color: kioskColor, roughness: 0.3, metalness: 0.35, emissive: kioskColor, emissiveIntensity: 0.42 })
  );
  pad.position.set(kx, 0.12, kz);
  pad.userData.nodeId = pl.nodeId;
  pad.userData.roomName = pl.name;
  customRoomsGroup.add(pad);

  const booth = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 1.92, 1.56),
    new THREE.MeshStandardMaterial({
      color: kioskColor,
      transparent: true,
      opacity: 0.86,
      roughness: 0.24,
      metalness: 0.22,
      emissive: pl.closed ? 0x7c1d00 : 0x066580,
      emissiveIntensity: 0.58,
    })
  );
  booth.position.set(kx, 1.18, kz);
  booth.userData.nodeId = pl.nodeId;
  booth.userData.roomName = pl.name;
  booth.add(new THREE.LineSegments(new THREE.EdgesGeometry(booth.geometry), new THREE.LineBasicMaterial({ color: 0xf0f9ff, transparent: true, opacity: 0.88 })));
  customRoomsGroup.add(booth);

  // Crisp glowing mast beacon cap so custom booths stand out immediately in 3D Map & Plan
  const cap = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 0),
    new THREE.MeshBasicMaterial({ color: pl.closed ? 0xfdba74 : 0xa5f3fc })
  );
  cap.position.set(kx, 2.52, kz);
  customRoomsGroup.add(cap);
  clickableRoomMeshes.push(pad, booth);

  // Dashed cyan/orange connector line to its anchor corridor stand
  if (pl.anchorId && placeById.has(pl.anchorId)) {
    const aStand = placeById.get(pl.anchorId).stand;
    customRoomsGroup.add(makeDashedLine3D([pl.pinPt, aStand], kioskColor, 0.2));
  }

  label(pl.closed ? `${pl.shortName} · CLOSED` : `${pl.shortName} · CUSTOM`, pl.pinPt[0], pl.pinPt[1], 3.15, 1.18, false, {
    parent: customRoomsGroup,
    trackTag: false,
    bg: pl.closed ? "rgba(92, 22, 4, 0.92)" : "rgba(8, 47, 73, 0.92)",
    border: pl.closed ? "#ff4d00" : "#38bdf8",
    color: pl.closed ? "#fed7aa" : "#e0f2fe",
    font: "800 34px system-ui, -apple-system, sans-serif",
  });
}

function makeGraphFingerprint(data) {
  if (!data?.nodes) return "";
  const nodeSig = Object.keys(data.nodes).sort().map((id) => {
    const n = data.nodes[id];
    return [
      id,
      n.name || "",
      n.shortName || "",
      n.block || "",
      n.roomType || "",
      n.closed ? 1 : 0,
      isNodeRedacted(n) ? 1 : 0,
      n.isCustom ? 1 : 0,
      n.x,
      n.y,
      n.anchorId || "",
      n.publicNote || "",
      n.description || "",
    ].join(":");
  }).join("|");
  return `${[...(data.blockedEdges || [])].sort().join(",")}#${nodeSig}`;
}

function sanitizeFloor4Payload(data) {
  if (!data || typeof data !== "object" || !data.nodes) return null;
  const cleanNodes = {};
  for (const [id, raw] of Object.entries(data.nodes)) {
    const copy = { ...raw };
    delete copy.internalNote;
    delete copy.fallbackPanorama;
    copy.edges = Array.isArray(raw.edges) ? raw.edges.map((e) => ({ ...e })) : [];
    if (isNodeRedacted(copy)) {
      copy.description = "Restricted area — authorized personnel only.";
      copy.publicNote = "Access restricted. Please contact the department office.";
      copy.lat = null;
      copy.lng = null;
      copy.redacted = true;
    } else {
      copy.redacted = false;
    }
    cleanNodes[id] = copy;
  }
  const bSet = new Set((data.blockedEdges || []).map(String));
  for (const [id, n] of Object.entries(cleanNodes)) {
    for (const e of n.edges) {
      if (e.blocked) bSet.add(edgeKey(id, e.to));
      else if (bSet.has(edgeKey(id, e.to))) e.blocked = true;
    }
  }
  return { ...data, nodes: cleanNodes, blockedEdges: Array.from(bSet).sort() };
}

function applyGraphState(data, opts = {}) {
  const sanitized = sanitizeFloor4Payload(data);
  if (!sanitized) return false;
  const fp = makeGraphFingerprint(sanitized);
  if (!opts.force && fp === lastGraphFingerprint) return false;
  lastGraphFingerprint = fp;

  const prevFromId = fromSel.value || "AB-04";
  const prevDestId = destSel.value || goal?.nodeId || "C-43";

  const cleanNodes = sanitized.nodes;
  graphData = sanitized;
  blockedEdgeSet = new Set(sanitized.blockedEdges);

  // Clear old overlays, custom room meshes, and reset base room clickables
  disposeObjectTree(statusOverlayGroup);
  disposeObjectTree(customRoomsGroup);
  clickableRoomMeshes.length = 0;
  clickableRoomMeshes.push(...baseRoomClickables);

  // Merge built-in room overrides
  places.length = 0;
  for (const bp of basePlaces) {
    const n = cleanNodes[bp.nodeId];
    if (n) {
      const redacted = isNodeRedacted(n);
      bp.name = n.name || bp.baseName;
      bp.shortName = n.shortName || bp.baseShortName;
      bp.block = n.block || bp.block;
      bp.roomType = n.roomType || bp.roomType;
      bp.description = redacted ? "Restricted area — authorized personnel only." : (n.description || "");
      bp.publicNote = redacted ? "Access restricted. Please contact the department office." : (n.publicNote || "");
      bp.closed = Boolean(n.closed);
      bp.restricted = Boolean(n.restricted);
      bp.redacted = redacted;
      bp.panorama = redacted
        ? null
        : (isSafePanoramaUrl(n.hasCustomPanorama ? n.panorama : null)
            ? n.panorama
            : (isSafePanoramaUrl(n.panorama)
                ? n.panorama
                : (bp.basePhotoFile && isSafePanoramaUrl(`/static/panoramas/${bp.basePhotoFile}`)
                    ? `/static/panoramas/${bp.basePhotoFile}`
                    : null)));
      bp.photoFile = redacted ? null : bp.basePhotoFile;
    } else {
      bp.name = bp.baseName;
      bp.shortName = bp.baseShortName;
      bp.closed = false;
      bp.restricted = false;
      bp.redacted = false;
    }
    places.push(bp);
  }
  placeById = new Map(places.map((p) => [p.nodeId, p]));

  // Attach live custom rooms from Admin panel
  for (const [id, n] of Object.entries(cleanNodes)) {
    if (!n.isCustom || placeById.has(id)) continue;
    const redacted = isNodeRedacted(n);
    const anchorPl = n.anchorId ? placeById.get(n.anchorId) : null;
    const pinPt = !redacted && Number.isFinite(Number(n.x)) && Number.isFinite(Number(n.y))
      ? plan1000To1600(n.x, n.y)
      : null;
    const stand = redacted
      ? (anchorPl ? [...anchorPl.stand] : [505, 582])
      : (pinPt ? nearestFreePoint(pinPt) : (anchorPl ? [...anchorPl.stand] : [505, 582]));
    const cPlace = {
      nodeId: id,
      name: n.name || id,
      baseName: n.name || id,
      shortName: n.shortName || id,
      baseShortName: n.shortName || id,
      block: n.block || anchorPl?.block || "Floor 4",
      roomType: n.roomType || "Custom",
      description: redacted ? "Restricted area — authorized personnel only." : (n.description || "Custom room added via Admin panel."),
      publicNote: redacted ? "Access restricted. Please contact the department office." : (n.publicNote || ""),
      closed: Boolean(n.closed),
      restricted: Boolean(n.restricted),
      redacted,
      isCustom: true,
      anchorId: n.anchorId || null,
      pinPt,
      stand,
      face: pinPt || [...stand],
      center: pinPt || [...stand],
      photoFile: null,
      panorama: redacted
        ? null
        : (isSafePanoramaUrl(n.hasCustomPanorama ? n.panorama : null)
            ? n.panorama
            : (isSafePanoramaUrl(anchorPl?.panorama)
                ? anchorPl.panorama
                : (isSafePanoramaUrl(n.panorama) ? n.panorama : null))),
      axisLeft: anchorPl?.axisLeft ?? 0,
      axisRight: anchorPl?.axisRight ?? 180,
    };
    places.push(cPlace);
    placeById.set(id, cPlace);
  }

  // Update 3D built-in room visuals + custom booths + blocked edge barricades
  for (const pl of places) {
    if (pl.isCustom) buildCustomRoomVisuals(pl);
    else updateBuiltInRoomVisuals(pl);
  }
  rebuildBlockedEdges3D();

  // Sync closure alert badge, mobile/desktop closure pill & dropdowns
  const closureBadge = $("closureBadge");
  const closurePill = $("closurePill");
  const syncBtn = $("syncBtn");
  const bCount = blockedEdgeSet.size;
  if (closureBadge) {
    closureBadge.textContent = `${bCount} CLOSED`;
    closureBadge.classList.toggle("hidden", bCount === 0);
  }
  if (closurePill) {
    closurePill.textContent = `${bCount} corridor closure${bCount === 1 ? "" : "s"} active — paths avoid blocked edges`;
    closurePill.classList.toggle("hidden", bCount === 0);
  }
  document.body.classList.toggle("has-closures", bCount > 0);
  if (syncBtn) syncBtn.classList.toggle("has-alert", bCount > 0);

  populatePlaceSelects(prevFromId, prevDestId);
  if (typeof applyCategoryHighlight3D === "function" && activeCategory !== "all") {
    applyCategoryHighlight3D();
  }
  if (typeof refreshRoomSearchResults === "function" && !$("searchResults")?.classList.contains("hidden")) {
    refreshRoomSearchResults();
  }

  // Re-evaluate active destination / panorama / redaction state immediately!
  const nextBlockedSig = [...blockedEdgeSet].sort().join(",");
  const closuresChanged = Boolean(lastBlockedSignature && lastBlockedSignature !== nextBlockedSig);
  lastBlockedSignature = nextBlockedSig;
  if (voice) voice.indexNodesForRedaction(cleanNodes);

  const updatedGoal = goal ? placeById.get(goal.nodeId) : null;
  if (updatedGoal) {
    goal = updatedGoal;
    routeToPlace(updatedGoal, { silent: true, keepView: true, announceReroute: closuresChanged });
  } else if (goal) {
    // Deleted custom room
    goal = null;
    path = [];
    rebuildAsphaltChevrons([]);
    hideRoomDetailCard();
    $("routeInfo").textContent = "Pick destination for route";
    syncPanoRouteOverlay();
  }

  const curPl = placeById.get(fromSel.value) || nearestPlaceTo(me.p);
  updateRoomBadge(curPl, "Near");
  if (isNodeRedacted(curPl) || isNodeRedacted(goal)) updateGpsCoordsReadout(curPl, "");
  else if (!gpsActive) updateGpsCoordsReadout(curPl, "QR / landmark position ready");
  if (layoutMode !== "3d" && activePanoPlace) {
    const refreshed = panoHubById.get(activePanoPlace.nodeId) || placeById.get(activePanoPlace.nodeId) || curPl;
    if (refreshed) openRealPanoFor(refreshed, true);
  }
  return true;
}

function updateNetStatus(isOfflineCache = false) {
  usingOfflineCache = isOfflineCache || !navigator.onLine;
  const banner = $("netBanner");
  const text = $("netBannerText");
  if (usingOfflineCache) {
    if (text) {
      text.textContent = isOfflineCache
        ? "Offline / low-signal mode — loaded cached Floor-4 map & routes"
        : "Offline detected — using cached Floor-4 map & routes";
    }
    banner?.classList.remove("hidden");
    document.body.classList.add("is-offline");
  } else {
    banner?.classList.add("hidden");
    document.body.classList.remove("is-offline");
  }
}

async function fetchAndApplyAdminState(opts = {}) {
  if (syncInFlight) return false;
  syncInFlight = true;
  const syncBtn = $("syncBtn");
  if (syncBtn && opts.manual) syncBtn.classList.add("syncing");
  try {
    const [res, tourRes] = await Promise.all([
      fetch("/api/floor4", { cache: "no-store" }),
      fetch("/api/tour", { cache: "no-store" }).catch(() => null),
    ]);
    if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
    const data = sanitizeFloor4Payload(await res.json());
    if (!data) throw new Error("Invalid Floor-4 graph payload");
    if (tourRes && tourRes.status === 200) {
      try {
        const td = await tourRes.json();
        tourMetaByNode.clear();
        for (const [sid, sc] of Object.entries(td?.scenes || {})) {
          tourMetaByNode.set(sid, {
            northOffset: Number(sc.northOffset ?? 0),
            initYaw: Number(sc.yaw ?? 0),
            haov: Number.isFinite(Number(sc.haov)) ? Number(sc.haov) : 360,
            vaov: Number.isFinite(Number(sc.vaov)) ? Number(sc.vaov) : 180,
            vOffset: Number.isFinite(Number(sc.vOffset)) ? Number(sc.vOffset) : 0,
            hfov: Number.isFinite(Number(sc.hfov)) ? Number(sc.hfov) : null,
            minHfov: Number.isFinite(Number(sc.minHfov)) ? Number(sc.minHfov) : null,
            maxHfov: Number.isFinite(Number(sc.maxHfov)) ? Number(sc.maxHfov) : null,
            minPitch: Number(sc.minPitch ?? -10),
            maxPitch: Number(sc.maxPitch ?? 10),
            minYaw: Number.isFinite(Number(sc.minYaw)) ? Number(sc.minYaw) : null,
            maxYaw: Number.isFinite(Number(sc.maxYaw)) ? Number(sc.maxYaw) : null,
            sourceVaov: Number(sc.sourceVaov ?? 50),
          });
        }
        localStorage.setItem("viit4f_tour_meta_v1", JSON.stringify(Object.fromEntries(tourMetaByNode)));
      } catch { /* ignore optional meta failure */ }
    }
    try { localStorage.setItem(GRAPH_CACHE_KEY, JSON.stringify(data)); } catch { /* ignore */ }
    updateNetStatus(false);
    const changed = applyGraphState(data, { force: opts.force });
    if (opts.manual) toast(changed ? "Synced live Floor-4 state" : "Floor-4 state is up to date");
    return true;
  } catch {
    let cached = null;
    try { cached = sanitizeFloor4Payload(JSON.parse(localStorage.getItem(GRAPH_CACHE_KEY) || "null")); } catch { cached = null; }
    try {
      const tm = JSON.parse(localStorage.getItem("viit4f_tour_meta_v1") || "null");
      if (tm && typeof tm === "object") {
        tourMetaByNode.clear();
        for (const [sid, m] of Object.entries(tm)) tourMetaByNode.set(sid, m);
      }
    } catch { /* ignore */ }
    if (cached && cached.nodes) {
      updateNetStatus(true);
      applyGraphState(cached, { force: opts.force || !graphData });
      if (opts.manual) toast("Offline — using cached Floor-4 map & routes");
      return true;
    }
    updateNetStatus(true);
    if (opts.manual) toast("Offline and no cached map found yet");
    return false;
  } finally {
    syncInFlight = false;
    if (syncBtn) syncBtn.classList.remove("syncing");
  }
}

function sanitizePlaceForPublic(pl) {
  if (!pl) return null;
  const redacted = isNodeRedacted(pl);
  return {
    nodeId: pl.nodeId,
    name: pl.name,
    shortName: pl.shortName,
    block: pl.block,
    roomType: pl.roomType,
    closed: Boolean(pl.closed),
    restricted: Boolean(pl.restricted),
    redacted,
    isCustom: Boolean(pl.isCustom),
    description: redacted ? "Restricted area — authorized personnel only." : (pl.description || ""),
    publicNote: redacted ? "Access restricted. Please contact the department office." : (pl.publicNote || ""),
    lat: null,
    lng: null,
    stand: redacted ? null : [...pl.stand],
    pinPt: redacted ? null : (pl.pinPt ? [...pl.pinPt] : null),
  };
}

// Live Room Search + Category Chips (syncs custom rooms, overridden names & redactions; NEVER matches internalNote!)
const roomSearchInput = $("roomSearchInput");
const searchClearBtn = $("searchClearBtn");
const searchResultsList = $("searchResults");
const catChips = Array.from(document.querySelectorAll("#catChips3d .cat-chip"));

function matchRoomCategory(p, cat) {
  if (!cat || cat === "all") return true;
  if (cat === "custom") return Boolean(p.isCustom);
  const t = `${p.roomType || ""} ${isNodeRedacted(p) ? "" : (p.name || "")}`.toLowerCase();
  if (cat === "lecture") return t.includes("lecture");
  if (cat === "lab") return t.includes("lab");
  if (cat === "staff") return t.includes("staff");
  if (cat === "hub") return p.block === "Central Hubs" || p.block === "G-Block" || t.includes("lift") || t.includes("board") || t.includes("meeting");
  if (cat === "toilet") return t.includes("toilet") || t.includes("ladies") || t.includes("gents");
  return true;
}

function applyCategoryHighlight3D() {
  for (const [nid, mesh] of roomMeshesById.entries()) {
    const pl = placeById.get(nid);
    if (!pl || !mesh || !Array.isArray(mesh.material) || !mesh.material[0]) continue;
    if (isNodeRedacted(pl) || pl.closed) continue;
    const hit = matchRoomCategory(pl, activeCategory);
    if (activeCategory === "all") {
      mesh.material[0].color.set(mesh.userData.baseRoofHex || "#dfd8ca");
      mesh.material[0].emissive.setHex(0x000000);
      mesh.material[0].emissiveIntensity = 0;
    } else if (hit) {
      mesh.material[0].color.set(mesh.userData.baseRoofHex || "#dfd8ca");
      mesh.material[0].emissive.set("#0e4b7a");
      mesh.material[0].emissiveIntensity = 0.55;
    } else {
      mesh.material[0].color.set("#364150");
      mesh.material[0].emissive.setHex(0x000000);
      mesh.material[0].emissiveIntensity = 0;
    }
  }
}

function getSearchMatches(query) {
  const q = String(query || "").trim().toLowerCase();
  const qComp = q.replace(/[^a-z0-9]/g, "");
  const sorted = [...places]
    .filter((p) => matchRoomCategory(p, activeCategory))
    .sort((a, b) => (a.shortName || a.name).localeCompare(b.shortName || b.name));
  if (!q) return sorted;
  return sorted.filter((p) => {
    const desc = isNodeRedacted(p) ? "restricted area" : (p.description || "");
    const hay = `${p.nodeId} ${p.shortName || ""} ${p.name || ""} ${p.block || ""} ${p.roomType || ""} ${desc}`.toLowerCase();
    if (hay.includes(q)) return true;
    if (qComp.length >= 2) {
      const codeHay = `${p.nodeId} ${p.shortName || ""}`.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (codeHay.includes(qComp)) return true;
    }
    return false;
  });
}

function syncSearchClearBtn() {
  if (searchClearBtn && roomSearchInput) {
    searchClearBtn.classList.toggle("hidden", !roomSearchInput.value.trim());
  }
}

function closeRoomSearch() {
  if (!searchResultsList || !roomSearchInput) return;
  searchResultsList.classList.add("hidden");
  roomSearchInput.setAttribute("aria-expanded", "false");
}

function refreshRoomSearchResults() {
  if (!searchResultsList || !roomSearchInput) return;
  syncSearchClearBtn();
  const matches = getSearchMatches(roomSearchInput.value);
  searchResultsList.innerHTML = "";
  if (!matches.length) {
    const li = document.createElement("li");
    li.className = "search-result-empty";
    li.textContent = activeCategory === "custom"
      ? "No custom booths active right now."
      : "No matching room or custom booth on Floor 4.";
    searchResultsList.appendChild(li);
  } else {
    matches.slice(0, 14).forEach((pl) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "search-result-btn";
      btn.setAttribute("role", "option");

      const main = document.createElement("span");
      main.className = "search-result-main";
      const nm = document.createElement("span");
      nm.className = "search-result-name";
      nm.textContent = pl.name;
      const sub = document.createElement("span");
      sub.className = "search-result-sub";
      sub.textContent = [pl.block || "Floor 4", pl.roomType || (pl.isCustom ? "Custom" : "Room")].join(" · ");
      main.append(nm, sub);
      btn.appendChild(main);

      const badgeWrap = document.createElement("span");
      badgeWrap.className = "admin-badge-row";
      if (pl.closed) {
        const b = document.createElement("span");
        b.className = "ab-badge ab-closed";
        b.textContent = "Closed";
        badgeWrap.appendChild(b);
      }
      if (isNodeRedacted(pl)) {
        const b = document.createElement("span");
        b.className = "ab-badge ab-rest";
        b.textContent = "Restricted";
        badgeWrap.appendChild(b);
      }
      if (pl.isCustom) {
        const b = document.createElement("span");
        b.className = "ab-badge ab-custom";
        b.textContent = "Custom";
        badgeWrap.appendChild(b);
      }
      if (badgeWrap.childNodes.length) btn.appendChild(badgeWrap);

      btn.addEventListener("click", () => {
        roomSearchInput.value = pl.shortName || pl.name;
        syncSearchClearBtn();
        closeRoomSearch();
        routeToPlace(pl);
      });
      li.appendChild(btn);
      searchResultsList.appendChild(li);
    });
  }
  searchResultsList.classList.remove("hidden");
  roomSearchInput.setAttribute("aria-expanded", "true");
}

catChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    activeCategory = chip.dataset.cat || "all";
    catChips.forEach((c) => c.classList.toggle("active", c === chip));
    applyCategoryHighlight3D();
    const count = getSearchMatches(roomSearchInput?.value || "").length;
    if (activeCategory !== "all" || (searchResultsList && !searchResultsList.classList.contains("hidden"))) {
      refreshRoomSearchResults();
      toast(`${chip.textContent}: ${count} spot${count === 1 ? "" : "s"}`);
    }
  });
});

if (searchClearBtn && roomSearchInput) {
  searchClearBtn.addEventListener("click", () => {
    roomSearchInput.value = "";
    syncSearchClearBtn();
    roomSearchInput.focus();
    refreshRoomSearchResults();
  });
}

if (roomSearchInput && searchResultsList) {
  roomSearchInput.addEventListener("focus", refreshRoomSearchResults);
  roomSearchInput.addEventListener("input", refreshRoomSearchResults);
  roomSearchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const matches = getSearchMatches(roomSearchInput.value);
      if (matches.length) {
        e.preventDefault();
        roomSearchInput.value = matches[0].shortName || matches[0].name;
        syncSearchClearBtn();
        closeRoomSearch();
        routeToPlace(matches[0]);
      }
    } else if (e.key === "Escape") {
      closeRoomSearch();
      roomSearchInput.blur();
    }
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".gmaps-search-stack")) closeRoomSearch();
  });
}

// Start in SIDE-BY-SIDE SPLIT by default (3D Map left, Real 360° right)!
setView("walk");
setLayoutMode("split");
if ("ResizeObserver" in window) {
  const ro = new ResizeObserver(() => resizeRendererForLayout());
  ro.observe($("threeHost"));
  ro.observe($("panoOverlay"));
}
// Zero unprompted geolocation console warnings — user triggers GPS cleanly via "Find Me"!
addEventListener("resize", () => {
  updateSplitButtons();
  resizeRendererForLayout();
});
$("syncBtn").onclick = () => fetchAndApplyAdminState({ manual: true, force: false });
addEventListener("online", () => fetchAndApplyAdminState({ manual: false }));
addEventListener("offline", () => updateNetStatus(false));
addEventListener("focus", () => { if (navigator.onLine) fetchAndApplyAdminState({ manual: false }); });
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && navigator.onLine) fetchAndApplyAdminState({ manual: false });
});
setInterval(() => {
  if (document.visibilityState === "visible" && navigator.onLine) fetchAndApplyAdminState({ manual: false });
}, 20000);

// Bind voice keyboard dictation inside the search bar (shared SpeechRecognition with voiceBar)
if (voice && roomSearchInput && $("searchVoiceBtn")) {
  voice.bindSearchMic(
    { input: roomSearchInput, button: $("searchVoiceBtn") },
    {
      onInput: () => {
        syncSearchClearBtn();
        refreshRoomSearchResults();
      },
      onFinal: () => {
        syncSearchClearBtn();
        refreshRoomSearchResults();
      },
      onFallback: (_reason, msg) => {
        toast(msg || "Type a room name to search");
        refreshRoomSearchResults();
      },
    }
  );
}

// Bind offline voice assistant bar
if (voice) {
  voice.bindBar(
    {
      micBtn: $("voiceMicBtn"),
      voiceBtn: $("voiceToggleBtn"),
      chimesBtn: $("voiceChimesBtn"),
      repeatBtn: $("voiceRepeatBtn"),
      caption: $("voiceCaption"),
      chips: Array.from(document.querySelectorAll("#voiceBar .va-chip")),
    },
    {
      onCommand: handleVoiceCommand3d,
      onFallback: focusSearchFallback3d,
      onRepeat: () => voice.repeatLast(lastSpokenTurnText),
    }
  );
}

// Wire "More" progressive disclosure drawer on /
const moreMenuBtn = $("moreMenuBtn");
const moreDrawer = $("moreDrawer");
const moreCloseBtn = $("moreCloseBtn");
function setMoreDrawerOpen(open) {
  if (!moreDrawer || !moreMenuBtn) return;
  moreDrawer.classList.toggle("hidden", !open);
  moreMenuBtn.setAttribute("aria-expanded", String(open));
}
if (moreMenuBtn && moreDrawer) {
  moreMenuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = moreDrawer.classList.contains("hidden");
    setMoreDrawerOpen(isOpen);
    if (isOpen) {
      $("layersPopover")?.classList.add("hidden");
      $("layersBtn")?.setAttribute("aria-expanded", "false");
    }
  });
  moreCloseBtn?.addEventListener("click", () => setMoreDrawerOpen(false));
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".more-wrap")) setMoreDrawerOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setMoreDrawerOpen(false);
  });
}

// Initial live fetch (falls back seamlessly to localStorage cache if offline)
fetchAndApplyAdminState({ force: true }).then(() => {
  if (qrBootDone) return;
  qrBootDone = true;
  const params = new URLSearchParams(location.search);
  const qFrom = params.get("from");
  const qTo = params.get("to");
  if (qFrom && placeById.has(qFrom)) {
    const fp = placeById.get(qFrom);
    fromSel.value = fp.nodeId;
    if (!isNodeRedacted(fp)) {
      me.p = [...fp.stand];
      // Orient 3D camera directly down the node's primary corridor so 3D and 360° open looking at the exact same view!
      const tm = tourMetaByNode.get(fp.nodeId);
      if (tm && Number.isFinite(tm.northOffset) && Number.isFinite(tm.initYaw)) {
        me.yaw = -(tm.initYaw + tm.northOffset) * Math.PI / 180;
        lastSyncedPanoYaw = null;
      }
      updateRoomBadge(fp, "At");
      if (layoutMode !== "3d") openRealPanoFor(fp, true);
    } else {
      updateRoomBadge(fp, "Restricted");
      updateGpsCoordsReadout(fp, "");
      openRoomDetailCard(fp, "Restricted room selected — coordinates, exact pin, and public routing are suppressed.");
      if (layoutMode !== "3d") openRealPanoFor(fp, true);
    }
    if (params.get("qr") === "1") {
      setMoreDrawerOpen(false);
      setRouteSheetOpen(false);
      $("layersPopover")?.classList.add("hidden");
      toast(isNodeRedacted(fp) ? "Restricted area" : `You are at ${fp.shortName || fp.name}`);
      if (voice) {
        if (isNodeRedacted(fp)) voice.announceRestricted({ chime: "qr" });
        else voice.speak(`Checked in at ${safeVoiceLabel(fp)}.`, { chime: "qr" });
      }
    }
  }
  if (qTo && placeById.has(qTo)) {
    routeToPlace(placeById.get(qTo), { keepView: false });
  }
});

window.__viitSplit = {
  getLayout: () => ({
    layoutMode,
    splitPct,
    splitSwapped,
    activePano: activePanoPlace ? (isNodeRedacted(activePanoPlace) ? "RESTRICTED" : activePanoPlace.name) : null,
    activePanoId: activePanoPlace ? (isNodeRedacted(activePanoPlace) ? "RESTRICTED" : activePanoPlace.nodeId) : null,
    mePos: [...me.p],
    headingDeg: norm360(-radToDeg(me.yaw)),
    usingImgFallback,
  }),
  setPose: (pt, headingDeg) => {
    if (Array.isArray(pt) && pt.length === 2) me.p = nearestFreePoint(pt);
    if (Number.isFinite(headingDeg)) {
      me.yaw = -norm360(headingDeg) * Math.PI / 180;
      lastSyncedPanoYaw = null;
    }
    const targetPano = nearestPanoAnchor(me.p);
    if (layoutMode !== "3d" && targetPano) openRealPanoFor(targetPano, true);
  },
  getSyncState: () => ({
    online: !usingOfflineCache,
    blockedEdges: [...blockedEdgeSet].sort(),
    customRoomIds: places.filter((p) => p.isCustom).map((p) => p.nodeId).sort(),
    restrictedRoomIds: places.filter((p) => isNodeRedacted(p)).map((p) => p.nodeId).sort(),
    closedRoomIds: places.filter((p) => p.closed).map((p) => p.nodeId).sort(),
    route: { ...activeRouteMeta },
  }),
  getPlaces: () => places.map(sanitizePlaceForPublic),
  searchPlaces: (q) => getSearchMatches(q).map(sanitizePlaceForPublic),
  setLayout: setLayoutMode,
  routeTo: (target) => {
    const pl = typeof target === "string" ? placeById.get(target) : places[target];
    if (pl) routeToPlace(pl);
  },
  voiceCommand: handleVoiceCommand3d,
  setWalkSpeed: (v) => setWalkSpeed(v),
  getWalkSpeed: () => walkSpeedMps,
  toggleWalkPause: (p) => toggleWalkPause(p),
  replayRoute: () => replayCurrentRoute(),
  setSheetOpen: setRouteSheetOpen,
  setCategory: (cat) => {
    activeCategory = cat || "all";
    catChips.forEach((c) => c.classList.toggle("active", c.dataset.cat === activeCategory));
    applyCategoryHighlight3D();
  },
  refresh: () => fetchAndApplyAdminState({ manual: false, force: false }),
};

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

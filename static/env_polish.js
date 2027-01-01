import * as THREE from "three";

// High-craft architectural & surrounding campus props modeled straight from the
// uploaded VIIT Duvvada photos: rooftop solar arrays, waving Indian tricolour flag,
// 3D basketball hoops, lush instanced campus trees, courtyard garden, corridor
// LED lights, study tables outside G-04, and drinking-water cooler by the Lift.

export function buildEnvironmentPolish({ scene, walkOnlyGroup, W, COURTYARD, WALKS, rooms, plazaTex = null }) {
  const animState = { flagMesh: null, ledMaterials: [], glassMaterials: [], trees: [] };
  const campusContextGroup = new THREE.Group();
  campusContextGroup.name = "campusContextGroup";
  scene.add(campusContextGroup);

  // ---------- 1. Lush Instanced Campus Trees (zero shadow-pass overhead!) ----------
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3b2e, roughness: 0.94 });
  const leafPalette = [0x2f5e3b, 0x3b6f44, 0x487a4c, 0x284e33];
  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.5, 4.8, 6);
  const crownGeo = new THREE.DodecahedronGeometry(3.2, 1);

  const treeCoords = [];
  for (let i = 0; i < 88; i++) {
    const ang = (i / 88) * Math.PI * 2 + (i % 3) * 0.14;
    const rad = 74 + (i % 5) * 14 + Math.sin(i * 1.9) * 8;
    const tx = Math.cos(ang) * rad;
    const tz = Math.sin(ang) * rad;
    // Keep basketball court patch clear on the west side
    if (tx < -40 && tx > -98 && tz > -36 && tz < 24) continue;
    treeCoords.push([tx, tz, 0.78 + (i % 4) * 0.18, i % leafPalette.length]);
  }

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  trunks.castShadow = false;
  trunks.receiveShadow = false;
  const crownsByColor = leafPalette.map((col) => {
    const count = treeCoords.filter((t) => t[3] === leafPalette.indexOf(col)).length;
    const m = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 }), Math.max(1, count));
    m.castShadow = false;
    m.receiveShadow = false;
    return { mesh: m, idx: 0 };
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
  campusContextGroup.add(trunks);
  crownsByColor.forEach((b) => campusContextGroup.add(b.mesh));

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

  // ---------- 4. Courtyard Ground Garden, Ornamental Palms, Walkways & Fountain ----------
  const [gcX, gcZ] = W([838, 562]);
  const walkCrossMat = new THREE.MeshStandardMaterial({ color: 0xcfc8b9, roughness: 0.85 });
  const crossA = new THREE.Mesh(new THREE.PlaneGeometry(24, 2.6), walkCrossMat);
  crossA.rotation.x = -Math.PI / 2;
  crossA.position.set(gcX, -12.76, gcZ);
  const crossB = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 20), walkCrossMat);
  crossB.rotation.x = -Math.PI / 2;
  crossB.position.set(gcX, -12.76, gcZ);
  scene.add(crossA, crossB);

  // Central multi-tier ornamental fountain planter
  const fountainBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.85, 24), new THREE.MeshStandardMaterial({ color: 0xd6d1c4, roughness: 0.65 }));
  fountainBase.position.set(gcX, -12.35, gcZ);
  const fountainRim = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.14, 8, 24), new THREE.MeshStandardMaterial({ color: 0x242a33, roughness: 0.4 }));
  fountainRim.rotation.x = Math.PI / 2;
  fountainRim.position.set(gcX, -11.9, gcZ);
  const waterDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 0.16, 24), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.1, metalness: 0.45 }));
  waterDisc.position.set(gcX, -11.9, gcZ);
  const spoutTier = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.45, 0.9, 16), new THREE.MeshStandardMaterial({ color: 0xe6e0d2, roughness: 0.55 }));
  spoutTier.position.set(gcX, -11.55, gcZ);
  scene.add(fountainBase, fountainRim, waterDisc, spoutTier);

  // Courtyard ornamental palms (visible looking straight down over the blue Floor-4 railings!)
  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x6b533b, roughness: 0.92 });
  const palmFrondMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.72, side: THREE.DoubleSide });
  [[-7.2, -5.2], [7.2, -5.2], [-7.2, 5.2], [7.2, 5.2]].forEach(([ox, oz], idx) => {
    const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), new THREE.MeshStandardMaterial({ color: 0x2f7d40, roughness: 0.82 }));
    shrub.position.set(gcX + ox * 0.72, -12.0, gcZ + oz * 0.72);
    shrub.scale.set(1.25, 0.85, 1.25);
    scene.add(shrub);

    const pGrp = new THREE.Group();
    pGrp.position.set(gcX + ox, -12.8, gcZ + oz);
    const hPalm = 6.2 + (idx % 2) * 1.1;
    const pTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, hPalm, 8), palmTrunkMat);
    pTrunk.position.y = hPalm / 2;
    pGrp.add(pTrunk);
    for (let f = 0; f < 7; f++) {
      const ang = (f / 7) * Math.PI * 2 + idx * 0.4;
      const frond = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 2.3), palmFrondMat);
      frond.position.set(Math.sin(ang) * 1.05, hPalm - 0.15, Math.cos(ang) * 1.05);
      frond.rotation.y = ang;
      frond.rotation.x = 0.28;
      pGrp.add(frond);
    }
    scene.add(pGrp);
  });

  // Curved Campus Streetlights around the Perimeter Road Ring
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
  const lampGlobeMat = new THREE.MeshBasicMaterial({ color: 0xfff4d6 });
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + 0.12;
    const lx = Math.cos(ang) * 63.2;
    const lz = Math.sin(ang) * 63.2;
    const lGrp = new THREE.Group();
    lGrp.position.set(lx, -13.15, lz);
    lGrp.rotation.y = -ang + Math.PI;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 6.2, 6), lampPoleMat);
    stem.position.y = 3.1;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.09, 0.09), lampPoleMat);
    arm.position.set(0.65, 6.15, 0);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), lampGlobeMat);
    globe.position.set(1.25, 6.02, 0);
    lGrp.add(stem, arm, globe);
    campusContextGroup.add(lGrp);
    animState.ledMaterials.push(lampGlobeMat);
  }

  // Subtle Painted Parking Bay Stripes along East/South Outer Apron
  const bayMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.32 });
  for (let b = 0; b < 8; b++) {
    const ang = -0.35 + b * 0.085;
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 4.4), bayMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.rotation.z = -ang;
    stripe.position.set(Math.cos(ang) * 68.2, -13.09, Math.sin(ang) * 68.2);
    campusContextGroup.add(stripe);
  }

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

  // ---------- 9. Ground-Level Apron Plaza, Perimeter Road & Radial Campus Walkways ----------
  const apronMat = plazaTex
    ? new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.92, metalness: 0.04 })
    : new THREE.MeshStandardMaterial({ color: 0x35404d, roughness: 0.94 });
  const campusApron = new THREE.Mesh(new THREE.CircleGeometry(64, 48), apronMat);
  campusApron.rotation.x = -Math.PI / 2;
  campusApron.position.y = -13.15;
  campusApron.receiveShadow = true;
  campusContextGroup.add(campusApron);

  const roadMat = new THREE.MeshStandardMaterial({ color: 0x222933, roughness: 0.94 });
  const road = new THREE.Mesh(new THREE.RingGeometry(64, 72.5, 64), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.y = -13.12;
  road.receiveShadow = true;
  campusContextGroup.add(road);

  const curbLine = new THREE.Mesh(
    new THREE.RingGeometry(72.5, 73.2, 64),
    new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.22 })
  );
  curbLine.rotation.x = -Math.PI / 2;
  curbLine.position.y = -13.11;
  campusContextGroup.add(curbLine);

  // Subtle radial pedestrian paths radiating out to neighboring academic blocks
  const pathMat = new THREE.MeshStandardMaterial({ color: 0x394552, roughness: 0.95 });
  for (const angDeg of [0, 72, 140, 228, 300]) {
    const rad = (angDeg * Math.PI) / 180;
    const walk = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 42), pathMat);
    walk.rotation.x = -Math.PI / 2;
    walk.rotation.z = -rad + Math.PI / 2;
    walk.position.set(Math.cos(rad) * 92, -13.13, Math.sin(rad) * 92);
    campusContextGroup.add(walk);
  }

  // ---------- 10. Low-Contrast Surrounding Campus Massing (2 batched InstancedMesh draws!) ----------
  const massSpecs = [
    // [x, z, w, h, d, rotDeg] — well outside Floor-4 slab & west basketball court
    [108, -74, 34, 15, 16, -24],
    [126, -12, 22, 19, 42, 6],
    [112, 58, 32, 13, 18, 32],
    [68, 108, 38, 11, 18, -14],
    [-12, 116, 46, 10, 20, 4],
    [-76, 98, 28, 14, 18, 28],
    [-118, 52, 24, 12, 34, -18],
    [-124, -68, 32, 16, 20, 22],
    [-58, -110, 44, 12, 18, -10],
    [14, -118, 34, 18, 20, 8],
    [68, -116, 26, 14, 16, -32],
    [154, -46, 24, 9, 28, 12],
    [152, 34, 28, 10, 22, -22],
    [18, 152, 36, 9, 20, 10],
    [-156, 2, 26, 11, 30, 8],
    [-98, -126, 30, 10, 22, -26],
  ];
  const blockMat = new THREE.MeshStandardMaterial({ color: 0x3b4754, roughness: 0.92, metalness: 0.04 });
  const roofTrimMat = new THREE.MeshStandardMaterial({ color: 0x526273, roughness: 0.88, metalness: 0.06 });
  const blockGeo = new THREE.BoxGeometry(1, 1, 1);
  const massMesh = new THREE.InstancedMesh(blockGeo, blockMat, massSpecs.length);
  const trimMesh = new THREE.InstancedMesh(blockGeo, roofTrimMat, massSpecs.length);
  massMesh.castShadow = false;
  massMesh.receiveShadow = false;
  trimMesh.castShadow = false;
  trimMesh.receiveShadow = false;

  massSpecs.forEach(([bx, bz, bw, bh, bd, rotDeg], i) => {
    const ry = (rotDeg * Math.PI) / 180;
    dummy.position.set(bx, -13.2 + bh / 2, bz);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(bw, bh, bd);
    dummy.updateMatrix();
    massMesh.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bx, -13.2 + bh + 0.45, bz);
    dummy.scale.set(bw + 0.8, 0.9, bd + 0.8);
    dummy.updateMatrix();
    trimMesh.setMatrixAt(i, dummy.matrix);
  });
  campusContextGroup.add(massMesh, trimMesh);

  // Subtle low-contrast courtyard accent perimeter halo inside the atrium lawn
  const [crX, crZ] = W([838, 562]);
  const innerPlazaRing = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 5.1, 28),
    new THREE.MeshBasicMaterial({ color: 0xd6cfc2, transparent: true, opacity: 0.25, side: THREE.DoubleSide })
  );
  innerPlazaRing.rotation.x = -Math.PI / 2;
  innerPlazaRing.position.set(crX, -12.74, crZ);
  scene.add(innerPlazaRing);

  // ---------- 11. Real-Time Animation Hook ----------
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

  return {
    animate,
    animState,
    campusContextGroup,
    contextMaterials: { apronMat, roadMat, pathMat, blockMat, roofTrimMat },
  };
}

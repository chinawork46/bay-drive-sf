import * as THREE from "three";

// ---------- shared materials ----------
const MAT = {
  land: new THREE.MeshStandardMaterial({ color: 0x5a6b52, roughness: 1 }),
  road: new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: 0.95 }),
  line: new THREE.MeshStandardMaterial({ color: 0xe7c34a, roughness: 1 }),
  sidewalk: new THREE.MeshStandardMaterial({ color: 0x9a9f9a, roughness: 1 }),
  water: new THREE.MeshStandardMaterial({
    color: 0x2f6f9e, roughness: 0.25, metalness: 0.55, transparent: true, opacity: 0.92,
  }),
  bridge: new THREE.MeshStandardMaterial({ color: 0xc1452a, roughness: 0.6, metalness: 0.2 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x8d949c, roughness: 0.5, metalness: 0.7 }),
  white: new THREE.MeshStandardMaterial({ color: 0xeae6dc, roughness: 0.7 }),
  hill: new THREE.MeshStandardMaterial({ color: 0x6e8159, roughness: 1 }),
  trunk: new THREE.MeshStandardMaterial({ color: 0x5a3d28, roughness: 1 }),
  leaf: new THREE.MeshStandardMaterial({ color: 0x3f7d4e, roughness: 1 }),
};

const BUILDING_COLORS = [0xb9c2cc, 0xa7b0bb, 0xcad2d8, 0x8f99a3, 0xd8d2c4, 0x6f7a85];
const VICTORIAN = [0xf2c0c0, 0xc7d8e8, 0xf3e2b3, 0xd7c2e0, 0xbfe0cf, 0xeccaa6];

let _seed = 1337;
function rand() { _seed = (_seed * 1664525 + 1013904223) % 4294967296; return _seed / 4294967296; }
function rr(a, b) { return a + (b - a) * rand(); }

function labelSprite(text) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 128;
  const x = c.getContext("2d");
  x.font = "bold 54px Segoe UI, sans-serif";
  x.textAlign = "center"; x.textBaseline = "middle";
  x.fillStyle = "rgba(8,12,18,0.55)";
  const w = x.measureText(text).width + 60;
  roundRect(x, 256 - w / 2, 30, w, 70, 18); x.fill();
  x.fillStyle = "#ffe7a8"; x.fillText(text, 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  spr.scale.set(26, 6.5, 1);
  return spr;
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function buildWorld() {
  const group = new THREE.Group();
  const obstacles = [];   // {x, z, hx, hz}
  const landmarks = [];   // {name, desc, x, z, r, found}

  const addBox = (x, z, hx, hz) => obstacles.push({ x, z, hx, hz });

  // ---------- water (whole bay) ----------
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400, 1, 1), MAT.water);
  water.rotation.x = -Math.PI / 2;
  water.position.y = -1.4;
  water.receiveShadow = false;
  group.add(water);

  // ---------- land mass ----------
  const LAND = { x0: -240, x1: 240, z0: -200, z1: 260 };
  const lw = LAND.x1 - LAND.x0, ld = LAND.z1 - LAND.z0;
  const land = new THREE.Mesh(new THREE.BoxGeometry(lw, 3, ld), MAT.land);
  land.position.set((LAND.x0 + LAND.x1) / 2, -1.5, (LAND.z0 + LAND.z1) / 2);
  land.receiveShadow = true;
  group.add(land);

  // a small sandy edge
  const beach = new THREE.Mesh(new THREE.BoxGeometry(lw + 12, 1.6, ld + 12), new THREE.MeshStandardMaterial({ color: 0xd8c89a, roughness: 1 }));
  beach.position.set((LAND.x0 + LAND.x1) / 2, -1.9, (LAND.z0 + LAND.z1) / 2);
  group.add(beach);

  // ---------- road grid ----------
  const roadY = 0.06, roadW = 11;
  const xs = []; for (let x = LAND.x0 + 30; x <= LAND.x1 - 30; x += 52) xs.push(x);
  const zs = []; for (let z = LAND.z0 + 30; z <= LAND.z1 - 30; z += 52) zs.push(z);
  const roadGeoV = new THREE.PlaneGeometry(roadW, ld - 40);
  const roadGeoH = new THREE.PlaneGeometry(lw - 40, roadW);
  for (const x of xs) {
    const r = new THREE.Mesh(roadGeoV, MAT.road);
    r.rotation.x = -Math.PI / 2; r.position.set(x, roadY, (LAND.z0 + LAND.z1) / 2);
    r.receiveShadow = true; group.add(r);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.4, ld - 40), MAT.line);
    line.rotation.x = -Math.PI / 2; line.position.set(x, roadY + 0.02, (LAND.z0 + LAND.z1) / 2); group.add(line);
  }
  for (const z of zs) {
    const r = new THREE.Mesh(roadGeoH, MAT.road);
    r.rotation.x = -Math.PI / 2; r.position.set((LAND.x0 + LAND.x1) / 2, roadY, z);
    r.receiveShadow = true; group.add(r);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(lw - 40, 0.4), MAT.line);
    line.rotation.x = -Math.PI / 2; line.position.set((LAND.x0 + LAND.x1) / 2, roadY + 0.02, z); group.add(line);
  }

  // landmark keep-out zones so the generator avoids stacking buildings on them
  const keepOut = [
    { x: 40, z: -90, r: 34 },   // Transamerica
    { x: 92, z: -64, r: 30 },   // Salesforce
    { x: 150, z: -120, r: 30 }, // Ferry building
    { x: 62, z: -150, r: 26 },  // Coit / Telegraph hill
    { x: -120, z: 30, r: 40 },  // Painted Ladies
    { x: 18, z: -140, r: 30 },  // Lombard
    { x: -170, z: 150, r: 60 }, // Twin Peaks
  ];
  const blocked = (x, z, pad = 0) => keepOut.some(k => Math.hypot(x - k.x, z - k.z) < k.r + pad);

  // downtown center for height falloff
  const DT = { x: 70, z: -80 };

  // ---------- city blocks & buildings ----------
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < zs.length - 1; j++) {
      const cx = (xs[i] + xs[i + 1]) / 2;
      const cz = (zs[j] + zs[j + 1]) / 2;
      const bw = (xs[i + 1] - xs[i]) - roadW - 8;
      const bd = (zs[j + 1] - zs[j]) - roadW - 8;
      if (blocked(cx, cz, 6)) continue;

      const distDT = Math.hypot(cx - DT.x, cz - DT.z);
      const downtown = distDT < 110;
      const count = downtown ? 1 : (rand() < 0.5 ? 1 : 4);

      const place = (px, pz, pw, pd) => {
        if (blocked(px, pz, 2)) return;
        const t = Math.max(0, 1 - distDT / 240);
        const h = downtown ? rr(26, 70) * (0.6 + t) : rr(6, 16);
        const useVic = !downtown && rand() < 0.5;
        const col = (useVic ? VICTORIAN : BUILDING_COLORS)[Math.floor(rand() * 6)];
        const mat = new THREE.MeshStandardMaterial({ color: col, roughness: useVic ? 0.85 : 0.6, metalness: useVic ? 0 : 0.2 });
        const b = new THREE.Mesh(new THREE.BoxGeometry(pw, h, pd), mat);
        b.position.set(px, h / 2, pz);
        b.castShadow = true; b.receiveShadow = true;
        group.add(b);
        if (useVic) { // little peaked roof
          const roof = new THREE.Mesh(new THREE.ConeGeometry(pw * 0.62, 3.5, 4), new THREE.MeshStandardMaterial({ color: 0x6b4a3a, roughness: 1 }));
          roof.rotation.y = Math.PI / 4; roof.position.set(px, h + 1.6, pz); group.add(roof);
        }
        addBox(px, pz, pw / 2 + 0.6, pd / 2 + 0.6);
      };

      if (count === 1) {
        place(cx, cz, bw * 0.82, bd * 0.82);
      } else {
        const qw = bw / 2 - 2, qd = bd / 2 - 2;
        place(cx - qw / 2 - 1, cz - qd / 2 - 1, qw, qd);
        place(cx + qw / 2 + 1, cz - qd / 2 - 1, qw, qd);
        place(cx - qw / 2 - 1, cz + qd / 2 + 1, qw, qd);
        place(cx + qw / 2 + 1, cz + qd / 2 + 1, qw, qd);
      }
    }
  }

  // ---------- helpers for landmarks ----------
  const addLandmark = (name, desc, x, z, r, label = true) => {
    landmarks.push({ name, desc, x, z, r, found: false });
    if (label) { const s = labelSprite(name); s.position.set(x, 0, z); group.add(s); return s; }
  };

  // ===== Transamerica Pyramid =====
  {
    const x = 40, z = -90;
    const py = new THREE.Mesh(new THREE.ConeGeometry(13, 78, 4), MAT.white);
    py.rotation.y = Math.PI / 4; py.position.set(x, 39, z);
    py.castShadow = true; group.add(py);
    for (const sgn of [-1, 1]) { // the two "ears"
      const w = new THREE.Mesh(new THREE.BoxGeometry(3, 26, 3), MAT.white);
      w.position.set(x + sgn * 9.5, 22, z); group.add(w);
    }
    addBox(x, z, 14, 14);
    addLandmark("Transamerica Pyramid", "SF's iconic 1972 spire — 853 ft tall.", x, z, 30).position.y = 86;
  }

  // ===== Salesforce Tower =====
  {
    const x = 92, z = -64;
    const t = new THREE.Mesh(new THREE.CylinderGeometry(7, 9, 92, 24), new THREE.MeshStandardMaterial({ color: 0x9fb6c4, metalness: 0.5, roughness: 0.25 }));
    t.position.set(x, 46, z); t.castShadow = true; group.add(t);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(2, 7, 12, 24), new THREE.MeshStandardMaterial({ color: 0xcfe0ea, emissive: 0x335577, emissiveIntensity: 0.3 }));
    cap.position.set(x, 96, z); group.add(cap);
    addBox(x, z, 9, 9);
    addLandmark("Salesforce Tower", "The tallest building on the SF skyline.", x, z, 30).position.y = 108;
  }

  // ===== Ferry Building =====
  {
    const x = 150, z = -120;
    const hall = new THREE.Mesh(new THREE.BoxGeometry(60, 12, 16), MAT.white);
    hall.position.set(x, 6, z); hall.castShadow = true; group.add(hall);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(9, 34, 9), MAT.white);
    tower.position.set(x, 17, z); tower.castShadow = true; group.add(tower);
    const clock = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 0.6, 16), new THREE.MeshStandardMaterial({ color: 0x222, emissive: 0x111 }));
    clock.rotation.x = Math.PI / 2; clock.position.set(x, 30, z - 4.6); group.add(clock);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.5, 8, 4), new THREE.MeshStandardMaterial({ color: 0x7a8a6a }));
    roof.rotation.y = Math.PI / 4; roof.position.set(x, 38, z); group.add(roof);
    addBox(x, z, 31, 9);
    addLandmark("Ferry Building", "1898 marketplace & clock tower on the Embarcadero.", x, z, 32).position.y = 46;
  }

  // ===== Coit Tower on Telegraph Hill =====
  {
    const x = 62, z = -150;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(34, 20, 24), MAT.hill);
    hill.position.set(x, 8.5, z); hill.receiveShadow = true; group.add(hill);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5, 34, 20), MAT.white);
    col.position.set(x, 18 + 17, z); col.castShadow = true; group.add(col);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.2, 5, 20), MAT.white);
    top.position.set(x, 18 + 36.5, z); group.add(top);
    addBox(x, z, 30, 30);
    addLandmark("Coit Tower", "Art-deco column atop Telegraph Hill (1933).", x, z, 30).position.y = 60;
  }

  // ===== Lombard Street (crooked) =====
  {
    const x = 18, z = -140;
    const slope = new THREE.Mesh(new THREE.BoxGeometry(16, 10, 40), MAT.hill);
    slope.position.set(x, 2, z); group.add(slope);
    // zig-zag ribbon
    let zz = z - 18;
    for (let k = 0; k < 8; k++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 6), new THREE.MeshStandardMaterial({ color: 0x9a9f9a }));
      seg.position.set(x + (k % 2 ? 3.5 : -3.5), 7.2 - k * 0.7, zz); group.add(seg);
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(3, 1.4, 5), MAT.leaf);
      hedge.position.set(x + (k % 2 ? -3.5 : 3.5), 7.6 - k * 0.7, zz); group.add(hedge);
      zz += 4.6;
    }
    addBox(x, z, 9, 21);
    addLandmark("Lombard Street", "“The crookedest street in the world.”", x, z, 26).position.y = 16;
  }

  // ===== Painted Ladies =====
  {
    const x0 = -150, z = 30;
    for (let k = 0; k < 6; k++) {
      const x = x0 + k * 13;
      const h = 14 + (k % 2) * 2;
      const col = VICTORIAN[k % VICTORIAN.length];
      const house = new THREE.Mesh(new THREE.BoxGeometry(10, h, 12), new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }));
      house.position.set(x, h / 2, z); house.castShadow = true; group.add(house);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(7.5, 6, 4), new THREE.MeshStandardMaterial({ color: 0x5b4636 }));
      roof.rotation.y = Math.PI / 4; roof.position.set(x, h + 3, z); group.add(roof);
      addBox(x, z, 5.4, 6.4);
    }
    addLandmark("Painted Ladies", "The postcard row of Victorian houses at Alamo Square.", x0 + 32, z, 40).position.y = 24;
  }

  // ===== Twin Peaks =====
  {
    for (const [x, z] of [[-180, 150], [-150, 168]]) {
      const peak = new THREE.Mesh(new THREE.ConeGeometry(46, 60, 28), MAT.hill);
      peak.position.set(x, 28, z); peak.castShadow = true; peak.receiveShadow = true; group.add(peak);
      addBox(x, z, 30, 30);
    }
    addLandmark("Twin Peaks", "Panoramic hills at the geographic heart of the city.", -165, 159, 70).position.y = 70;
  }

  // ===== Golden Gate Bridge (NW, over water) =====
  {
    const baseX = -150, z0 = -200, z1 = -360; // spans north into the bay
    const deckY = 0.12, span = z1 - z0;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(16, 0.6, Math.abs(span) + 40), MAT.road);
    deck.position.set(baseX, deckY, (z0 + z1) / 2); deck.receiveShadow = true; group.add(deck);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.4, Math.abs(span) + 30), MAT.line);
    line.rotation.x = -Math.PI / 2; line.position.set(baseX, deckY + 0.32, (z0 + z1) / 2); group.add(line);
    const towersZ = [z0 - 30, z1 + 30];
    for (const tz of towersZ) {
      for (const sgn of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(3.4, 70, 3.4), MAT.bridge);
        leg.position.set(baseX + sgn * 7, 35, tz); leg.castShadow = true; group.add(leg);
      }
      for (let yy = 26; yy < 64; yy += 12) {
        const cross = new THREE.Mesh(new THREE.BoxGeometry(17, 2, 2.4), MAT.bridge);
        cross.position.set(baseX, yy, tz); group.add(cross);
      }
    }
    // main cables (catenary) both sides
    for (const sgn of [-1, 1]) {
      const pts = [];
      const segs = 40, topY = 66, lowY = deckY + 4;
      for (let s = 0; s <= segs; s++) {
        const t = s / segs;
        const zz = z0 - 30 + t * ((z1 + 30) - (z0 - 30));
        const sag = Math.sin(t * Math.PI);
        const y = topY - (topY - lowY) * (1 - Math.pow(2 * t - 1, 2));
        pts.push(new THREE.Vector3(baseX + sgn * 7, y, zz));
      }
      const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.5, 6), MAT.bridge);
      group.add(cable);
    }
    addBox(baseX + 7, z0 - 30, 2.5, 2.5); addBox(baseX - 7, z0 - 30, 2.5, 2.5);
    addBox(baseX + 7, z1 + 30, 2.5, 2.5); addBox(baseX - 7, z1 + 30, 2.5, 2.5);
    addLandmark("Golden Gate Bridge", "Drive across the world's most famous span.", baseX, z0 - 30, 50).position.set(baseX, 80, z0 - 30);
  }

  // ===== Bay Bridge (east, over water) =====
  {
    const z = -40, x0 = 240, x1 = 380, deckY = 0.12;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 + 30, 0.6, 14), MAT.road);
    deck.position.set((x0 + x1) / 2, deckY, z); deck.receiveShadow = true; group.add(deck);
    for (let tx = x0 + 20; tx < x1; tx += 50) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(3, 52, 3), MAT.steel);
      tower.position.set(tx, 26, z); tower.castShadow = true; group.add(tower);
      // suspension lines
      for (const dir of [-1, 1]) {
        const pts = [new THREE.Vector3(tx, 50, z), new THREE.Vector3(tx + dir * 25, deckY + 2, z)];
        const c = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.25, 5), MAT.steel);
        group.add(c);
      }
    }
    addLandmark("Bay Bridge", "The workhorse span to the East Bay.", x0 + 40, z, 45).position.set(x0 + 40, 64, z);
  }

  // ===== Alcatraz =====
  {
    const x = -30, z = -300;
    const island = new THREE.Mesh(new THREE.CylinderGeometry(26, 32, 8, 20), new THREE.MeshStandardMaterial({ color: 0x7d7f6f }));
    island.position.set(x, 0, z); group.add(island);
    const prison = new THREE.Mesh(new THREE.BoxGeometry(34, 12, 14), new THREE.MeshStandardMaterial({ color: 0xb8b3a3 }));
    prison.position.set(x, 10, z); prison.castShadow = true; group.add(prison);
    const light = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.4, 16, 12), MAT.white);
    light.position.set(x + 14, 12, z - 4); group.add(light);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 12), new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffb000, emissiveIntensity: 1.2 }));
    beacon.position.set(x + 14, 21, z - 4); group.add(beacon);
    addLandmark("Alcatraz Island", "The infamous island prison in the bay.", x, z, 45).position.set(x, 30, z);
  }

  // start position: on a downtown intersection, facing +X
  const start = { x: -2, z: 38, heading: 0 };

  // ---------- street trees ----------
  for (let n = 0; n < 140; n++) {
    const x = rr(LAND.x0 + 14, LAND.x1 - 14);
    const z = rr(LAND.z0 + 14, LAND.z1 - 14);
    if (blocked(x, z, 4)) continue;
    if (Math.hypot(x - start.x, z - start.z) < 16) continue;
    // keep trees off the roadway (sidewalks/blocks only)
    const nearRoad = (arr, v) => arr.some((c) => Math.abs(v - c) < roadW / 2 + 2.5);
    if (nearRoad(xs, x) || nearRoad(zs, z)) continue;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 2.4, 6), MAT.trunk);
    trunk.position.set(x, 1.2, z); group.add(trunk);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(rr(1.4, 2.4), 7, 6), MAT.leaf);
    leaf.position.set(x, 3.4, z); leaf.castShadow = true; group.add(leaf);
  }

  function update(t) {
    // gentle water shimmer
    water.material.opacity = 0.9 + Math.sin(t * 0.8) * 0.03;
    water.position.y = -1.4 + Math.sin(t * 0.6) * 0.08;
  }

  return { group, obstacles, landmarks, start, update, bounds: LAND, water };
}

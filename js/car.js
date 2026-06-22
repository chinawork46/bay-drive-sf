import * as THREE from "three";

// Build a stylised low-poly car. Forward = +X. Returns a group plus wheel refs.
export function buildCar(spec, colorHex) {
  const g = new THREE.Group();
  const d = spec.dims;
  const L = d.len, W = d.wid;
  const wheelR = 0.36 + d.ride * 0.22;
  const tireW = 0.32 + d.wid * 0.04;

  const bodyBottom = wheelR * 0.62;
  const hoodH = bodyBottom + 0.5 + d.ride * 0.35;
  const roofH = hoodH + 0.4 + d.cabin * 0.45 + d.roof;
  const half = L / 2;

  // --- side silhouette (X = length, Y = height) ---
  const s = new THREE.Shape();
  s.moveTo(-half, bodyBottom + 0.04);
  s.lineTo(-half + 0.02, hoodH * 0.72);
  s.lineTo(-half + L * 0.07, hoodH);                 // nose top
  s.lineTo(-half + L * 0.36, hoodH);                 // windshield base
  s.lineTo(-half + L * 0.47, roofH);                 // windshield top
  s.lineTo(-half + L * (0.70 + d.roof * 0.1), roofH);// roof rear
  s.lineTo(half - L * 0.04, hoodH * 0.9);            // rear glass / trunk
  s.lineTo(half, hoodH * 0.6);                        // tail top
  s.lineTo(half, bodyBottom + 0.04);                 // tail bottom
  s.lineTo(-half, bodyBottom + 0.04);

  const extrude = new THREE.ExtrudeGeometry(s, {
    depth: W,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 3,
    steps: 1,
  });
  extrude.translate(0, 0, -W / 2);
  extrude.computeVertexNormals();

  const paint = new THREE.MeshStandardMaterial({
    color: colorHex,
    metalness: 0.55,
    roughness: 0.35,
  });
  const body = new THREE.Mesh(extrude, paint);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  g.userData.paint = paint;

  // --- greenhouse glass (tinted) sitting in the cabin zone ---
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x10141a,
    metalness: 0.3,
    roughness: 0.1,
    transparent: true,
    opacity: 0.78,
  });
  const cabinLen = L * (0.70 + d.roof * 0.1) - (-half + L * 0.36);
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(cabinLen * 0.92, (roofH - hoodH) * 0.9 + 0.02, W - 0.18),
    glassMat
  );
  glass.position.set(-half + L * 0.36 + cabinLen / 2, (hoodH + roofH) / 2 + 0.05, 0);
  glass.scale.set(1, 1, 1);
  g.add(glass);

  // --- lights ---
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff0c0, emissiveIntensity: 1.2 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff1010, emissiveIntensity: 0.9 });
  const lightGeo = new THREE.BoxGeometry(0.08, 0.16, 0.22);
  for (const sgn of [-1, 1]) {
    const h = new THREE.Mesh(lightGeo, headMat);
    h.position.set(-half + 0.06, hoodH * 0.78, sgn * (W / 2 - 0.28));
    g.add(h);
    const t = new THREE.Mesh(lightGeo, tailMat);
    t.position.set(half - 0.02, hoodH * 0.7, sgn * (W / 2 - 0.28));
    g.add(t);
  }

  // --- wheels ---
  const wheels = [];
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x15171b, metalness: 0.4, roughness: 0.7 });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0xcfd4da, metalness: 0.9, roughness: 0.25 });
  const wheelGeo = new THREE.CylinderGeometry(wheelR, wheelR, tireW, 18);
  wheelGeo.rotateX(Math.PI / 2); // axle along Z
  const hubGeo = new THREE.CylinderGeometry(wheelR * 0.45, wheelR * 0.45, tireW + 0.02, 10);
  hubGeo.rotateX(Math.PI / 2);

  const wx = L * 0.31;
  const wz = W / 2 - tireW * 0.4;
  for (const [fx, fz, front] of [
    [wx, wz, true], [wx, -wz, true], [-wx, wz, false], [-wx, -wz, false],
  ]) {
    const steer = new THREE.Group();      // yaw for steering
    steer.position.set(fx, wheelR, fz);
    const roll = new THREE.Group();        // spin for rolling
    const tire = new THREE.Mesh(wheelGeo, wheelMat);
    tire.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, hubMat);
    roll.add(tire, hub);
    steer.add(roll);
    g.add(steer);
    wheels.push({ steer, roll, front });
  }

  g.userData.wheels = wheels;
  g.userData.size = { L, W, wheelR };
  return g;
}

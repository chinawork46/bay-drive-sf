import * as THREE from "three";
import { buildCar } from "./car.js";
import { buildWorld } from "./world.js";
import { HUD } from "./ui.js";

const MPH = 1.7; // unit/s -> displayed mph

export class Game {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xc7d3dc, 180, 620);

    this.camera = new THREE.PerspectiveCamera(62, 1, 0.5, 2000);
    this.camOffset = new THREE.Vector3(-9, 4.6, 0);

    this._buildSky();
    this._buildLights();

    this.world = buildWorld();
    this.scene.add(this.world.group);

    // car holders: outer = yaw + position, inner = pitch/roll juice
    this.chassis = new THREE.Group();
    this.tilt = new THREE.Group();
    this.chassis.add(this.tilt);
    this.scene.add(this.chassis);
    this.car = null;

    this.state = {
      x: 0, z: 0, yaw: 0, speed: 0,
      phys: null, near: new Set(),
    };
    this.keys = new Set();
    this.camMode = 0; // 0 chase, 1 hood, 2 far
    this.minimap = document.getElementById("minimap").getContext("2d");

    this._bindKeys();
    this.resize();
    addEventListener("resize", () => this.resize());
  }

  _buildSky() {
    const geo = new THREE.SphereGeometry(1200, 32, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        top: { value: new THREE.Color(0x3f7fbf) },
        bottom: { value: new THREE.Color(0xd9e4ec) },
      },
      vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 bottom;
        void main(){ float h = clamp(normalize(vP).y*0.5+0.5,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, pow(h,0.8)),1.0); }`,
    });
    this.scene.add(new THREE.Mesh(geo, mat));
  }

  _buildLights() {
    this.scene.add(new THREE.HemisphereLight(0xbcd4ec, 0x586051, 1.15));
    const sun = new THREE.DirectionalLight(0xfff0d6, 2.9);
    sun.position.set(80, 140, 60);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const s = 150;
    sun.shadow.camera.left = -s; sun.shadow.camera.right = s;
    sun.shadow.camera.top = s; sun.shadow.camera.bottom = -s;
    sun.shadow.camera.near = 10; sun.shadow.camera.far = 480;
    sun.shadow.bias = -0.0004;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sun = sun;
  }

  setCar(spec, color) {
    if (this.car) this.tilt.remove(this.car);
    this.car = buildCar(spec, color);
    this.tilt.add(this.car);
    this.state.phys = spec.phys;
  }

  reset() {
    const s = this.world.start;
    this.state.x = s.x; this.state.z = s.z; this.state.yaw = s.heading; this.state.speed = 0;
    this.state.near.clear();
    for (const lm of this.world.landmarks) lm.found = false;
    HUD.setDiscovered(0, this.world.landmarks.length);
  }

  _bindKeys() {
    addEventListener("keydown", (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
      this.keys.add(e.key.toLowerCase());
      if (e.key.toLowerCase() === "c") this.camMode = (this.camMode + 1) % 3;
      if (e.key.toLowerCase() === "r") this.reset();
    });
    addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    addEventListener("blur", () => this.keys.clear());
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // keep car on land or on a bridge corridor
  _clampDrivable(x, z) {
    const regions = [
      { x0: -240, x1: 240, z0: -200, z1: 260 },     // land
      { x0: -159, x1: -141, z0: -360, z1: -198 },    // golden gate corridor
      { x0: 238, x1: 380, z0: -48, z1: -32 },        // bay bridge corridor
    ];
    for (const r of regions) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return null;
    // outside all -> clamp to nearest region edge
    let best = null, bd = Infinity;
    for (const r of regions) {
      const cx = Math.min(Math.max(x, r.x0), r.x1);
      const cz = Math.min(Math.max(z, r.z0), r.z1);
      const d = (cx - x) ** 2 + (cz - z) ** 2;
      if (d < bd) { bd = d; best = { x: cx, z: cz }; }
    }
    return best;
  }

  _collide() {
    const R = 1.7;
    for (const o of this.world.obstacles) {
      const dx = this.state.x - o.x, dz = this.state.z - o.z;
      const px = o.hx + R - Math.abs(dx);
      const pz = o.hz + R - Math.abs(dz);
      if (px > 0 && pz > 0) {
        if (px < pz) this.state.x += dx >= 0 ? px : -px;
        else this.state.z += dz >= 0 ? pz : -pz;
        this.state.speed *= 0.45;
      }
    }
  }

  update(dt, t) {
    const k = this.keys, st = this.state, p = st.phys;
    const throttle = (k.has("arrowup") || k.has("w") ? 1 : 0) - (k.has("arrowdown") || k.has("s") ? 1 : 0);
    const steerIn = (k.has("arrowleft") || k.has("a") ? 1 : 0) - (k.has("arrowright") || k.has("d") ? 1 : 0);
    const brake = k.has(" ");

    // longitudinal
    st.speed += throttle * p.power * dt;
    st.speed -= Math.sign(st.speed) * 6 * dt;                 // rolling resistance
    st.speed *= 1 - 0.6 * dt * (1 / p.grip);                  // drag
    if (brake) st.speed *= 1 - 3.2 * dt;
    const maxF = p.maxSpeed, maxR = -p.maxSpeed * 0.35;
    st.speed = Math.min(maxF, Math.max(maxR, st.speed));
    if (Math.abs(st.speed) < 0.05 && throttle === 0) st.speed = 0;

    // steering (scaled by speed, reversed in reverse)
    const speedFactor = Math.min(1, Math.abs(st.speed) / 12);
    const turn = steerIn * p.steer * dt * speedFactor * Math.sign(st.speed || 1);
    st.yaw += turn;

    // integrate
    const fx = Math.cos(st.yaw), fz = -Math.sin(st.yaw);
    st.x += fx * st.speed * dt;
    st.z += fz * st.speed * dt;

    this._collide();
    const clamp = this._clampDrivable(st.x, st.z);
    if (clamp) { st.x = clamp.x; st.z = clamp.z; st.speed *= 0.6; }

    // place car
    this.chassis.position.set(st.x, 0, st.z);
    this.chassis.rotation.y = st.yaw;
    // juice: pitch from accel, roll from turning
    const targetPitch = -throttle * 0.025 + (brake ? 0.03 : 0);
    const targetRoll = -turn * 9;
    this.tilt.rotation.z = THREE.MathUtils.lerp(this.tilt.rotation.z, targetRoll, 0.15);
    this.tilt.rotation.x = THREE.MathUtils.lerp(this.tilt.rotation.x, targetPitch, 0.1);

    // wheels
    const wr = this.car.userData.size.wheelR;
    const roll = (st.speed * dt) / wr;
    for (const w of this.car.userData.wheels) {
      w.roll.rotation.z -= roll;
      if (w.front) w.steer.rotation.y = steerIn * 0.5;
    }

    this._updateCamera(dt, fx, fz);
    this._proximity();
    this.world.update(t);
    this.sun.position.set(st.x + 80, 140, st.z + 60);
    this.sun.target.position.set(st.x, 0, st.z);

    HUD.setSpeed(Math.abs(st.speed) * MPH);
    this._drawMinimap();
  }

  _updateCamera(dt, fx, fz) {
    const st = this.state;
    let dist, height, look;
    if (this.camMode === 1) { dist = -1.5; height = 2.0; look = 12; }       // hood
    else if (this.camMode === 2) { dist = 16; height = 9; look = 6; }       // far
    else { dist = 9; height = 4.4; look = 8; }                              // chase
    const desired = new THREE.Vector3(
      st.x - fx * dist, height, st.z - fz * dist
    );
    this.camera.position.lerp(desired, 1 - Math.pow(0.0015, dt));
    this.camera.lookAt(st.x + fx * look, 1.2, st.z + fz * look);
    // speed FOV
    const targetFov = 62 + Math.min(16, Math.abs(st.speed) * 0.22);
    this.camera.fov += (targetFov - this.camera.fov) * 0.08;
    this.camera.updateProjectionMatrix();
  }

  _proximity() {
    const st = this.state;
    let found = 0;
    for (const lm of this.world.landmarks) {
      if (lm.found) found++;
      const d = Math.hypot(st.x - lm.x, st.z - lm.z);
      const id = lm.name;
      if (d < lm.r) {
        if (!st.near.has(id)) {
          st.near.add(id);
          if (!lm.found) { lm.found = true; found++; }
          HUD.showLandmark(lm.name, lm.desc);
        }
      } else {
        st.near.delete(id);
      }
    }
    HUD.setDiscovered(found, this.world.landmarks.length);
  }

  _drawMinimap() {
    const ctx = this.minimap, S = 200;
    const WX0 = -400, WX1 = 400, WZ0 = -380, WZ1 = 300;
    const sx = (x) => ((x - WX0) / (WX1 - WX0)) * S;
    const sz = (z) => ((z - WZ0) / (WZ1 - WZ0)) * S;
    ctx.clearRect(0, 0, S, S);
    ctx.fillStyle = "#1c3346"; ctx.fillRect(0, 0, S, S);
    // land
    ctx.fillStyle = "#3c4a39";
    ctx.fillRect(sx(-240), sz(-200), sx(240) - sx(-240), sz(260) - sz(-200));
    // landmarks
    for (const lm of this.world.landmarks) {
      ctx.beginPath();
      ctx.arc(sx(lm.x), sz(lm.z), 3.2, 0, Math.PI * 2);
      ctx.fillStyle = lm.found ? "#ffd23f" : "#9aa7b4";
      ctx.fill();
    }
    // car
    const cx = sx(this.state.x), cz = sz(this.state.z);
    ctx.save();
    ctx.translate(cx, cz);
    ctx.rotate(-this.state.yaw + Math.PI / 2);
    ctx.fillStyle = "#ff5a36";
    ctx.beginPath();
    ctx.moveTo(0, -6); ctx.lineTo(4, 5); ctx.lineTo(-4, 5);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  render() { this.renderer.render(this.scene, this.camera); }
}

import * as THREE from "three";
import { buildCar } from "./car.js";

// Rotating car preview shown in the garage screen.
export class Preview {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    this.camera.position.set(5.5, 2.6, 6.2);
    this.camera.lookAt(0, 0.6, 0);

    const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x39414d, 1.0);
    this.scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff2dd, 2.2);
    key.position.set(6, 9, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -8; key.shadow.camera.right = 8;
    key.shadow.camera.top = 8; key.shadow.camera.bottom = -8;
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0xff8a5c, 1.1);
    rim.position.set(-6, 4, -5);
    this.scene.add(rim);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(7, 48),
      new THREE.MeshStandardMaterial({ color: 0x1b212b, roughness: 0.6, metalness: 0.2 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    this.turntable = new THREE.Group();
    this.scene.add(this.turntable);
    this.car = null;
  }

  setCar(spec, color) {
    if (this.car) this.turntable.remove(this.car);
    this.car = buildCar(spec, color);
    this.turntable.add(this.car);
  }

  resize() {
    const c = this.renderer.domElement;
    const w = c.clientWidth, h = c.clientHeight;
    if (w === 0 || h === 0) return;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  render(t) {
    this.resize();
    this.turntable.rotation.y = t * 0.5;
    this.renderer.render(this.scene, this.camera);
  }
}

// HUD helpers
export const HUD = {
  speedEl: () => document.getElementById("speedVal"),
  setSpeed(mph) { document.getElementById("speedVal").textContent = Math.max(0, Math.round(mph)); },
  setDiscovered(found, total) {
    document.getElementById("discovered").innerHTML = `Landmarks<br><b>${found}</b> / ${total}`;
  },
  _popTimer: null,
  showLandmark(name, desc) {
    const el = document.getElementById("landmarkPop");
    el.innerHTML = `<div class="lp-name">📍 ${name}</div><div class="lp-desc">${desc}</div>`;
    el.classList.add("show");
    clearTimeout(this._popTimer);
    this._popTimer = setTimeout(() => el.classList.remove("show"), 4200);
  },
};

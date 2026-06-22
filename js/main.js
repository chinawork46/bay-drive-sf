import { CARS } from "./cars.js";
import { Preview, HUD } from "./ui.js";
import { Game } from "./game.js";

const $ = (id) => document.getElementById(id);
const hex = (n) => "#" + n.toString(16).padStart(6, "0");

const preview = new Preview($("preview"));
const game = new Game($("scene"));

let carIndex = 0;
let colorIndex = 0;
let mode = "menu"; // "menu" | "drive"

function syncMenu() {
  const spec = CARS[carIndex];
  const color = spec.colors[colorIndex];
  $("carName").textContent = spec.name;
  $("carTagline").textContent = spec.tagline;

  const s = spec.stats;
  $("carStats").innerHTML = [
    ["Top Speed", s.top], ["Acceleration", s.accel], ["Grip", s.grip],
  ].map(([label, v]) => `
    <div class="stat"><label>${label}</label><div class="bar"><i style="width:${Math.round(v * 100)}%"></i></div></div>
  `).join("");

  $("swatches").innerHTML = spec.colors.map((c, i) =>
    `<div class="swatch ${i === colorIndex ? "active" : ""}" data-i="${i}" style="background:${hex(c)}"></div>`
  ).join("");
  $("swatches").querySelectorAll(".swatch").forEach((el) =>
    el.addEventListener("click", () => { colorIndex = +el.dataset.i; syncMenu(); })
  );

  preview.setCar(spec, color);
}

function changeCar(dir) {
  carIndex = (carIndex + dir + CARS.length) % CARS.length;
  colorIndex = 0;
  syncMenu();
}

$("prevCar").addEventListener("click", () => changeCar(-1));
$("nextCar").addEventListener("click", () => changeCar(1));

$("startBtn").addEventListener("click", startDriving);
$("backBtn").addEventListener("click", toGarage);

function startDriving() {
  game.setCar(CARS[carIndex], CARS[carIndex].colors[colorIndex]);
  game.reset();
  game.resize();
  mode = "drive";
  $("menu").classList.add("hidden");
  $("hud").classList.remove("hidden");
}

function toGarage() {
  mode = "menu";
  $("hud").classList.add("hidden");
  $("menu").classList.remove("hidden");
}

// menu arrow keys
addEventListener("keydown", (e) => {
  if (mode !== "menu") return;
  if (e.key === "ArrowLeft") changeCar(-1);
  if (e.key === "ArrowRight") changeCar(1);
  if (e.key === "Enter") startDriving();
});

// ---- main loop ----
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (mode === "menu") {
    preview.render(t);
  } else {
    game.update(dt, t);
    game.render();
  }
  requestAnimationFrame(loop);
}

syncMenu();
$("loading").classList.add("hidden");
requestAnimationFrame(loop);

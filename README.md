# Bay Drive — San Francisco

A small 3D driving game built with [Three.js](https://threejs.org/) (vendored locally, no build step, no internet required). Pick a car in the garage, then cruise a stylized San Francisco and discover its landmarks.

## Run it

ES modules need to be served over HTTP (opening `index.html` directly via `file://` will be blocked by the browser). From this folder:

```bash
python3 -m http.server 8000
```

Then open **http://localhost:8000** in a modern browser (Chrome, Edge, Firefox, Safari).

> Any static server works, e.g. `npx serve` or the VS Code "Live Server" extension.

## Controls

| Action            | Keys                         |
|-------------------|------------------------------|
| Accelerate        | `↑` / `W`                    |
| Reverse / brake   | `↓` / `S`                    |
| Steer             | `←` `→` / `A` `D`            |
| Handbrake         | `Space`                      |
| Change camera     | `C` (chase → hood → far)     |
| Reset to start    | `R`                          |
| Back to garage    | on-screen button             |

In the garage use `←` / `→` (or the arrows on screen) to switch cars, click a swatch to repaint, then **Drive →**.

## Landmarks (10)

Golden Gate Bridge · Bay Bridge · Transamerica Pyramid · Salesforce Tower · Coit Tower · Ferry Building · Lombard Street · Painted Ladies · Twin Peaks · Alcatraz Island.

Drive near one to "discover" it — the counter (top right) and the minimap dots (top left) track your progress. You can drive out across both bridges over the bay.

## Project layout

```
index.html        # markup, import map, UI overlays
css/style.css     # menu + HUD styling
js/main.js        # bootstrap, menu/garage wiring, main loop
js/cars.js        # car catalog (stats, colors, dimensions)
js/car.js         # parametric low-poly car builder
js/world.js       # San Francisco: roads, districts, bay, landmarks
js/game.js        # driving physics, chase camera, collision, minimap
js/ui.js          # garage preview renderer + HUD helpers
vendor/three.module.js  # Three.js r160 (vendored)
```

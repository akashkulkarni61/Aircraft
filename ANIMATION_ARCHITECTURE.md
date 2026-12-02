# AERONEX F-01 — Fighter One

A scroll-driven 3D fighter aircraft experience built with React, Vite, Three.js, React Three Fiber, drei and GSAP ScrollTrigger.

## Run locally

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

## Project structure

```text
AERONEX-F01/
├── public/
│   ├── models/                 # Reserved for a future segmented fighter GLB
│   └── favicon.svg
├── scripts/                    # Optional model-preparation utilities
├── src/
│   ├── App.jsx                 # Experience composition and pointer drag
│   ├── animations.js           # One master GSAP scroll timeline
│   ├── components.jsx          # HUD, controls, part picker and info panel
│   ├── main.jsx
│   ├── partsManifest.json      # 14 component descriptions and transforms
│   ├── scenes.js               # Scroll chapters and progress cuts
│   ├── store.js                # Shared animation state (no frame React renders)
│   ├── styles/global.css       # Bold charcoal / orange / red / gold theme
│   └── three/
│       ├── Aircraft.jsx        # Procedural fighter and component registry
│       └── Stage.jsx           # Persistent WebGL canvas, camera and lighting
├── index.html
├── package.json
└── vite.config.js
```

## Animation architecture

- `store.js` contains the mutable animation state read directly by Three.js.
- `animations.js` defines the single GSAP timeline scrubbed by ScrollTrigger.
- `Aircraft.jsx` registers all 14 aircraft components and applies staggered reversible offsets.
- `Stage.jsx` keeps one persistent WebGL canvas and smoothly moves the camera toward selected parts.
- `components.jsx` provides scroll chapter labels, manual explode/assemble controls, component selection and speciality information.

## Aircraft and accuracy note

The F-01 is an original stylized conceptual fighter assembled procedurally from Three.js geometry. It is not a real-world aircraft model, engineering drawing, or maintenance reference. The current geometry is independently selectable and animatable. For photorealistic fidelity, replace the procedural component geometry with a segmented fighter GLB and preserve the part keys in `partsManifest.json`.

## Visual direction

The interface intentionally avoids the headphone project's blue/cyan palette. It uses charcoal black, warm off-white, aviation orange, signal red and metallic gold.

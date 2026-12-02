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


## Loading screen fix

The aircraft is generated procedurally and does not require an external GLB download. The loader now exits when the Drei loader is idle at 0% (no external assets), instead of waiting forever for 100%.


## Photorealistic opening visual

`public/images/f01-hero.webp` is generated photorealistic concept art used as the opening hero visual. It fades away as the scroll reaches the interactive 3D sequence. It is not a photograph of an existing production aircraft and is not a 3D model.

## 3D review fixes

- Mounted the left and right engine nacelles at separate positions instead of overlapping them at the aircraft centre.
- Increased exploded-view spacing so separated parts are easier to read.
- Added a warm emissive highlight to the selected component.
- Prevented the scroll handler from repeatedly starting an override tween on every frame.
- The actual interactive aircraft remains procedural geometry; a segmented, high-detail fighter GLB is still needed for photo-realistic 3D part-by-part disassembly.


## Scroll-controlled F-01 film

The uploaded Gemini MP4 is included at `public/videos/f01-scroll-sequence.mp4`. The opening pinned story segment maps GSAP ScrollTrigger progress to the video's `currentTime`, so scrolling down scrubs forward and scrolling up rewinds. The video is muted and does not autoplay. A synchronized speciality card changes with the video timeline. After the film intro, the existing WebGL aircraft experience continues; the component list exposes all 14 procedural assemblies and their speciality/function details.

### Run locally

```bash
npm ci
npm run dev
```

The video source is 1280×720, 24 fps, approximately 10 seconds.


## Video-only build
The procedural 3D aircraft inspection stage, 3D HUD, component buttons, and explode/assemble controls have been removed from the rendered experience. The uploaded Gemini MP4 is now the sole aircraft visual. GSAP ScrollTrigger maps scroll progress to the MP4 currentTime, so scrolling down advances the clip and scrolling up rewinds it. The speciality panel follows the video time cues.


## Landing page video behavior
The aircraft MP4 is now a normal landing-page hero background: muted autoplay, looping playback, responsive cover sizing, and a poster fallback. It is NOT tied to scroll position. The page scrolls normally to the Systems and Explore sections. The speciality panel updates from the video's playback time. The previous long scroll-scrub spacer and reverse-on-scroll behavior have been removed.


## Scroll-driven parts inspection (current build)
The autoplay landing hero is retained unchanged. Below it, the Systems navigation opens a dedicated pinned 3D inspection chapter. The existing procedural aircraft model is split into 14 selectable assemblies from `partsManifest.json`. Scroll down progressively separates the aircraft and updates the active component name, category, description, speciality and function. Scroll upward reverses the disassembly. The final part of the scroll chapter reassembles the aircraft. The right-side component index lets visitors jump to a specific assembly; Previous/Next controls are also provided. This is an interactive procedural 3D scene, not a rendered video of a real aircraft. For photorealistic part geometry, replace the procedural geometry with a segmented GLB while preserving the `part-01` through `part-14` keys.


## Clean real-aircraft parts film update

The landing hero remains an autoplaying, looping video. The component breakdown now uses the supplied cinematic aircraft MP4 as a scroll-scrubbed film instead of rendering the procedural Three.js aircraft. The layout is a clean two-column editorial composition: video on one side and a single component information panel on the other. The previous 3D canvas, right-side component rail, oversized headings over the model, and manual controls are removed from the rendered parts experience.

The visual theme is now charcoal, graphite and neutral silver with muted contrast; orange accents have been removed from the main theme. The film scrubs through the supplied clip's hangar/exploded-view portion (approximately 4.15–7.95 seconds), and the component speciality panel advances through the 14 entries in `src/partsManifest.json`.

**Media limitation:** the supplied 10-second MP4 shows a cinematic aircraft sequence and a grouped/partial exploded reveal. It does not contain 14 distinct, individually animated detachments. The interface can describe all 14 parts while scrubbing the available footage, but a true one-by-one visual separation requires a new Gemini video containing those individual movements or a segmented high-detail aircraft GLB.

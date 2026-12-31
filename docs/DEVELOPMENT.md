# Building and testing OnePicLive

No package install or build step is needed to use the checked-in website. Open `index.html` with its sibling files in place, or copy **only** `dist/OnePicLive.html` to another machine. GitHub Pages serves `main` at the repository root.

## Build the standalone file

From a checkout with Node.js 20+ (built and tested with Node 24):

```sh
node tools/build.mjs
node --test tests/rig.test.cjs tests/reference.test.cjs tests/body.test.cjs
```

The build packages the original SVG and hand atlas in `src/demo.js`, embeds the room, player and interaction script in `src/theater.js`, and bundles scripts, CSS and license into the standalone HTML. It checks the portrait, hand and skeleton schemas against the three blank layouts. Commit the generated demo and offline build together with changes. The website's download action serves this same file. No external scripts, analytics or runtime packages are included.

### Optional end-to-end tests

Install Playwright separately in a development checkout:

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/browser.cjs index.html
node tests/browser.cjs dist/OnePicLive.html
node tests/browser.cjs https://lennyy1116-a11y.github.io/OnePicLive/
```

Use `BROWSER_PATH` for an existing Chromium executable, `ONEPIC_CPU=1` to force software rendering, and optionally `ONEPIC_TEST_OUTPUT` for a scratch directory **outside the repository**. The last command expects the public site to match the local build. The test checks local export, project reopen, corrupt-project rejection, a narrow viewport, ZIP references and PSD structure. It generates its own synthetic image and switches the browser offline after initial navigation. For a release, also open an exported model in a separately obtained Cubism 5-compatible runtime, play all exported motion groups and check the layered PSD in an independent reader.

## How a portrait is built

1. `src/portrait.js` pads the longest side into a 2048 square. A contrast/colour heuristic proposes a facial triangle; user corrections win. Two eye areas and a lip area share the eye line's local coordinates. The base is filled using nearby cheek colours. The second atlas contains the two eyes, alternate lids, lips, mouth, brows, and local occluding hair. `src/features.js` estimates masks on a level eye line. `src/featureedit.js` stores brush corrections as an RGB label map (hair, brow, eye) with its anchor frame. The web demo uses a prepared reference map, not an inference result.
2. `src/rig.js` defines the topology, parameter key values, mesh UV rectangles and opacity curves. It samples a portrait-specific lattice for each keyform. The root is in a 1024-unit canvas; children are local to their parent. A bilinear warp stack drives the preview. `src/render.js` draws the same triangles in WebGL or on CPU.
3. `src/moc.js` inserts the generated lattice coordinates into an authored, blank fixed-topology layout. It rejects a schema mismatch, unexpected vertex count or non-finite coordinate. No user or external MOC is opened or modified.
4. `src/motion.js` creates the parameter curves, expressions and runtime configuration. `src/export.js` writes PNG, ZIP and uncompressed RGB/8 PSD. `src/app.js` handles alignment, projects, controls and downloads.

### Additional authoring modes

- `hands.js`, `sheets.js`, and `cues.js` supply the independent meshes, replacement tiles and motion curves. The portable interactive file uses `letter-template.html` and `stage.js`; it does not include the project or contact a server. The separately authored fan-art example under `showcase/` is not its template.
- `skeleton.js` defines joint hierarchy, two-link IK, pose interpolation and project checks. `skin.js` assigns pixels with user corrections and builds an atlas. `bodyrig.js` maps the 16 bones plus digit controls to warp grids. `studio.js` is the full-figure editor. `bodymotion.js` writes Action at 30 fps.
- `reference.js` reads embedded GLB / VRM bone transforms locally, without following URIs. The first clip is sampled at 24 Hz for up to 20 s. Only the projected controls survive in the project. There is no mesh retargeting or 3D generator.
- `OnePicLive/3` JSON projects can include artwork, an optional cleaned plate, hand atlas, erase strokes, letter text and a body timeline. The optional `face` object stores the eye frame and its 1024 × 512 PNG guide. The reader also accepts v1 and v2. Do not publish personal projects.

### Rebuilding only the topology

Skip this unless you change mesh resolution, UVs, hierarchy, axes, parameter ranges, or opacity keys. Editing the warp functions or art does **not** require a new layout.

The development-only generator uses libraries from [PSD2Live source tag v3.9.1](https://github.com/tsunehimatoi/psd2live/tree/v3.9.1) (commit `a93a1705c361c725b0e0aa9940770028497c499e`). Use that upstream build with its own licenses, not an arbitrary newer version. The tested application directory contains `app/*.jar` and a Java runtime in `runtime/`. The Windows portable build can use its bundled JVM; other layouts require a compatible local JVM. None of these components are redistributed.

In a Python environment (tested with Python 3.12, NumPy 2.3.5 and JPype1 1.8.1), with Node on PATH:

```sh
python -m pip install numpy==2.3.5 JPype1==1.8.1
python tools/make_basis.py "/path/to/PSD2Live"
python tools/make_basis.py "/path/to/PSD2Live" --letter
python tools/make_basis.py "/path/to/PSD2Live" --free
node tools/build.mjs
node --test tests/rig.test.cjs tests/reference.test.cjs tests/body.test.cjs
```

The helper authors two new synthetic rigs and verifies that filling the slots with the second sample reproduces the second export byte for byte. Only the empty layout and slot table are stored. Do not check in any SDK, jars, model weights, credentials, build environment, user art or exported private project.

See [third-party notices](../THIRD_PARTY.md).

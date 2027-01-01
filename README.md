# Gameplay Proof · v0.0.5 alpha

A tiny local CLI for browser-game creators: describe a route of normal browser
inputs, capture the **real rendered viewport including the DOM HUD**, and
save a machine-readable report of observable checkpoints. It streams JPEG
frames directly to FFmpeg rather than keeping a folder full of screenshots.

An MIT-licensed early alpha. Not yet published on npm, and not a claim of
deterministic gameplay across arbitrary apps. No third-party game assets included.

**Trying Gameplay Proof on your own browser game?** Start with the [first-run guide](docs/first-run.md). Tell us where it helped or where you got stuck using the [feedback form](https://github.com/buildwahab/gameplay-proof/issues/new?template=first-run.yml). No star or follow required.

**[See actual reports before installing](docs/sample-evidence/README.md)**: CROSSWIND's 9 verified checkpoints and a real TYPECAST final checkpoint still.

## Requirements

Node 20+, FFmpeg / ffprobe on PATH, and Chromium. From this directory:

```sh
npm ci
npx playwright install chromium
npm test
npm run doctor
npm run demo
```

Set `CHROME_PATH` to an existing supported Chrome/Chromium executable if using a
system browser. Set `FFMPEG_PATH` or `FFPROBE_PATH` if needed.
`SOFTWARE_WEBGL=1` optionally selects software rendering for locally tested
games; it can be much slower than hardware. Windows PowerShell uses
`$env:CHROME_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'`.

## Install a local package (no npm publication)

You can also install the verified alpha directly from GitHub in a separate Node project (no npm registry release):

```sh
npm install --save-dev https://github.com/buildwahab/gameplay-proof/archive/fb3043a5af44eed83c7bc593979059729dda9407.tar.gz
npx playwright install chromium
npx gameplay-proof demo
```

The package still has no registry publication. This URL pins the tested v0.0.5 source commit.

From a checkout, run `npm pack` and install the resulting tarball in a separate
project using `npm install /path/to/gameplay-proof-0.0.5.tgz`. Then run:

```sh
npx gameplay-proof --help
npx gameplay-proof doctor
npx gameplay-proof demo
```

Install Chromium with `npx playwright install chromium` (or set `CHROME_PATH`)
and have FFmpeg/ffprobe available first. No paid API, login or hosted service is required.

## Run the self-contained fixture

Run a demonstration with one command, without a separate web server or Python:

```sh
npm run demo
# Or choose a fresh directory:
npm run demo -- results-fixture
```

The included fixture uses a temporary loopback server, shuts it down when the
run finishes, and prints the path to the report. Its rAF clock is controlled;
this is not a normal-speed recording benchmark. For your own already-served
game, validate a JSON spec before launching the browser:

```sh
npm run capture -- --validate my-game.json
npm run capture -- my-game.json results-my-game
```

Use `npm run capture -- --help` for usage and `npm run test:browser` for
the integration test.

A new output folder receives `gameplay.mp4` (silent H.264),
`report.json`, `report.html` (open in any browser), and checkpoint JPEGs.
The HTML report shows the actual and expected state, per-checkpoint stills,
and the video together. Set `"evidence": false` to skip stills. The tool
never writes a full frame dump. Existing folders cannot be overwritten. A failed checkpoint,
page error, or incorrect frame count yields a non-zero exit code.
The runner does not claim a game is complete merely because a clip exists.

## Specification

Required: `url` and `frames`. Default viewport 960×540, 12 fps.
Frames start at zero. Events are executed through normal mouse and keyboard
input before each frame; checkpoint assertions run after a step.
Supported input actions: `wait-visible` (selector with optional `timeoutMs`), `click` (CSS selector), `select` (selector/value),
`down`, `up`, `press` (key), and `move` (viewport x/y).
Checks support DOM visibility, hidden state, exact trimmed text, text substring
(`text-contains`) and exact attribute value. Names must be unique. A `region-change` checkpoint detects a potentially frozen
canvas by comparing the proportion of changed grayscale pixels in a selected
viewport region against an earlier frame. For example:

```json
{"frame": 56, "name": "track moved", "kind": "region-change",
 "compareFrame": 2, "region": {"x": 0, "y": 208, "width": 640, "height": 68},
 "minChanged": 0.01}
```

Region coordinates and sizes must be even. Pixels are downsampled to 64×64
and counted as changed when grayscale intensity differs by at least 18/255.
A changed region is only a motion smoke check: it does not establish a correct
scene, successful interaction, or visual fidelity. Choose an area excluding
animated UI or other unrelated motion. Pair with a DOM checkpoint.

Clock modes:
- `realtime`: wall-clock scheduling, records actual completion delay; if capture
  can't keep up, encoded video timing can differ from gameplay timing.
  Reports now include each screenshot completion timestamp, sampled span,
  timing drift and a prominent warning when the video is temporally distorted.
  Choose `"timingPolicy": "strict"` and `"maxTimingDriftMs": 250` if an
  approximately normal-speed take is required; violations fail the command
  while preserving the evidence. This cannot prove native game FPS, audio
  sync, or unedited real-time gameplay; controlled-clock clips are labeled.
- `raf`: opt-in fixed requestAnimationFrame timestamps for an app whose scene
  advances with rAF; other clocks or timers may still be real-time.
## Validation status

The local automated tests cover validation, real FFmpeg encoding, run orchestration
with a stubbed browser, failure handling and escaped HTML. The separate browser
integration test exercises the included fixture with real keyboard input and an
intentionally failing checkpoint. [GitHub Actions](../../actions) passed initial real Chromium integration.
The separate CHIMERA sample runs against an existing public game without
modifying its assets or state. It checks entry into flight, not a complete
level or frame-rate guarantee. [First CHIMERA run](https://github.com/buildwahab/gameplay-proof/actions/runs/53089601655):
5/5 checkpoints, 36 H.264 frames, zero page errors. At 928×560 and 4 fps,
software rendering required 188 seconds for a 9-second output; timing
was severely distorted. This is valid interaction evidence, not a
normal-speed gameplay recording. Use hardware rendering for speed-sensitive work.
This does not guarantee compatibility or performance for arbitrary games.


A second acceptance scenario (`examples/typecast-smoke.json`) exercises the public
TYPECAST press with normal inputs, light rendering and deliberately accelerated 2×
playback. It checks the fresh job, help dialog, running state, two impressions,
completed cycle and export button availability. It neither seeks to the end nor
claims that a print file was downloaded. It is a regression scenario, not a
normal-speed promotional recording. [TYPECAST run](https://github.com/buildwahab/gameplay-proof/actions/runs/53100702690): 8/8 interaction checkpoints, 29 encoded frames, zero page errors. The recording was timing-distorted, intentionally sampled at 1 fps, and the press ran at 2×; not normal-speed footage.

The [CROSSWIND flight smoke](https://github.com/buildwahab/gameplay-proof/actions/runs/53106803585) passed 9/9 interaction checks: actual flight start, climb, engine-loss diversion, camera-key viewport change, pause and resume, zero page errors. It encoded 10 frames at 640×360, 1 fps; software capture timing was distorted. This is a flight-phase smoke test, not proof of a full landing or normal-speed footage.

## Contributing

Reproducible bug reports and small fixtures are welcome. Include your OS,
browser and FFmpeg versions, spec, expected result, and a minimal reproduction.
Do not upload private sessions, secrets or copyrighted game assets.

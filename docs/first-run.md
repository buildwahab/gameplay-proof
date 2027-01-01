# First-run guide

Gameplay Proof is an early MIT-licensed local CLI for a browser-game developer who wants one reproducible sequence of normal inputs, a video with the actual HUD, and pass/fail evidence. It does not require an account or telemetry, and does not upload the results. Test only an application you own or are authorized to test.

[See actual reports before installing](sample-evidence/README.md), including CROSSWIND and a TYPECAST checkpoint still.

## 1. Check your setup

You need Node 20+, FFmpeg and ffprobe available on PATH, and Chromium (or a supported installed Chrome). From a terminal:

```sh
git clone https://github.com/buildwahab/gameplay-proof.git
cd gameplay-proof
npm ci
npx playwright install chromium
npm run doctor
npm run demo
```

Open the printed report.html path in your browser. The fixture exercises normal keyboard events, visible checks, and pixel-region motion. It uses a controlled clock, not a live performance benchmark.

If Chromium is already installed, you can set CHROME_PATH to its executable instead of downloading another browser. See the README for PowerShell syntax. If FFmpeg is missing, install it from your OS package manager or the official distribution. No paid service or account is needed to capture a local game.

### Optional: use the installed CLI rather than clone

In a separate Node project, install the verified source directly from GitHub:

```sh
npm install --save-dev https://github.com/buildwahab/gameplay-proof/archive/fb3043a5af44eed83c7bc593979059729dda9407.tar.gz
npx playwright install chromium
npx gameplay-proof doctor
npx gameplay-proof demo
```

Then use `npx gameplay-proof --validate my-game.json` and `npx gameplay-proof my-game.json results-my-game`. This installs a pinned public source revision, not a package from npm.

## 2. Try one real checkpoint in your game

Run your own game as you normally do. Pick a control and a result that a person can actually see. For example, start a level, hold a movement key, and confirm the objective changes. Save a spec in your own directory. Replace the URL, CSS selectors, text, and frames in this example with your own values:

```json
{
  "url": "http://localhost:5173",
  "ready": "#start",
  "width": 960,
  "height": 540,
  "fps": 4,
  "frames": 32,
  "clock": "realtime",
  "events": [
    {"frame": 1, "action": "click", "selector": "#start"},
    {"frame": 3, "action": "down", "key": "ArrowRight"},
    {"frame": 22, "action": "up", "key": "ArrowRight"}
  ],
  "checks": [
    {"frame": 2, "name": "level started", "kind": "hidden", "selector": "#start"},
    {"frame": 28, "name": "objective reached", "kind": "text-contains", "selector": "#status", "equals": "Checkpoint"}
  ]
}
```

From the Gameplay Proof checkout:

```sh
npm run capture -- --validate /path/to/my-game.json
npm run capture -- /path/to/my-game.json results-my-game
```

Choose a unique, new output directory on each run. The report includes checkpoint evidence, page errors, encoded frame count, and a timing warning where appropriate. An ambiguous selector is a failed checkpoint, not a silent pass. Use a uniquely identifying CSS selector, and use wait-visible if a control or state needs to finish loading. If the game has no DOM UI, add a small testable status element to your own game or use a region-change smoke check alongside an observable state check.

A failed checkpoint returns a non-zero exit status and keeps available evidence. A video alone does not prove the game was played correctly. Realtime capture can lag on slow graphics; inspect the capture timing warning before sharing the video. Do not use controlled-clock or distorted clips as evidence of unedited normal-speed gameplay.

## 3. Tell us what actually happened

[Report your first run](https://github.com/buildwahab/gameplay-proof/issues/new?template=first-run.yml) whether it succeeded or failed. It is equally useful to learn that it did not work. If you want to share, please include setup friction, the actual result, your OS/browser and a minimal sanitized spec. Remove secrets and private URLs, user data, and licensed media before posting. No survey, star, follow, or other action is required. A GitHub issue is public.

Existing reproducible examples:
- [TYPECAST](https://github.com/buildwahab/gameplay-proof/actions/runs/53100702690): 8/8 checks, actual two-color press completion, zero page errors. Accelerated playback and 1 fps regression evidence.
- [CHIMERA](https://github.com/buildwahab/gameplay-proof/actions/runs/53089601655): 5/5 interaction checks including entry into flight. Timing was heavily distorted on software rendering.
- [CROSSWIND](https://github.com/buildwahab/gameplay-proof/actions/runs/53106803585): 9/9 checks including actual climb, engine-failure diversion, camera input, pause and resume. Timing-distorted regression evidence, not a full landing.
- [Fresh package install](https://github.com/buildwahab/gameplay-proof/actions/runs/53101250460): 23 tests and an actual fixture recording from a clean installation.

These are maintainer-run tests, not external adoption. Report your own real results; do not count these examples as evidence of independent usage.

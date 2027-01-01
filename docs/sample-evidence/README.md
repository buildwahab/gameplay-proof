# See real Gameplay Proof results

These are actual test results on the author's own browser games, not example values or third-party adoption claims. No install is needed to read this page.

## CROSSWIND — live browser smoke test

[Original GitHub Actions run](https://github.com/buildwahab/gameplay-proof/actions/runs/53106803585) · [Exact report JSON](crosswind-report.json) · [Test specification](../../examples/crosswind-smoke.json)

**9/9 checkpoints passed.** Zero page errors. Normal browser input was used to start a flight, observe its climb and engine-failure phase, change view, pause and resume. This does **not** test a complete landing.

| Frame | Check | Expected | Observed | Result |
|---:|---|---|---|---|
| 0 | title screen ready | true | true | PASS |
| 0 | render surface present | true | true | PASS |
| 1 | flight HUD visible | true | true | PASS |
| 2 | climb phase observed | Climb · | Climb · CLIMB · Keep the wings level over the headland | PASS |
| 3 | engine failure diversion phase | Divert to Lorn | Divert to Lorn · TURN LEFT · Hold A to match the orange heading mark | PASS |
| 4 | viewport changed after camera key | ≥ 1.5% | 66.26% | PASS |
| 5 | pause dialog opened | true | true | PASS |
| 6 | pause dialog dismissed | true | true | PASS |
| 6 | flight HUD restored | true | true | PASS |

The runner produced a 640×360 H.264 MP4 with 10 frames at 1 FPS, nominally 10 seconds, over a 35.4-second run. Maximum timing drift was 22,451 ms (tolerance 2,000 ms). **Timing-distorted evidence, not normal-speed gameplay or an FPS benchmark.** The region-change check only measures changed pixels.

The original run's [evidence artifact](https://github.com/buildwahab/gameplay-proof/actions/runs/53106803585/artifacts/18387634193) contains video and checkpoint stills while GitHub retains it (sign-in required; expires January 15, 2027). The JSON and this table are preserved separately here; the filenames in JSON refer to that artifact, not files in this repository.

## TYPECAST — final checkpoint still

The following image is an actual screenshot taken during a **separate local run** of the author's public TYPECAST source (not a screenshot from the CROSSWIND run or GitHub Actions). The local run served the published HTML on a temporary loopback server, selected 2× playback and completed two print impressions. It also passed 8/8 checks and exposed the Save print button; file download itself was not tested.

![Real TYPECAST final checkpoint: print complete, Save print visible](typecast-checkpoint.jpg)

Local capture: 29 H.264 frames at 1 FPS, 79.4 seconds elapsed, no page errors; timing distorted. The screenshot above is a JPEG re-encode of the original checkpoint still. For the independent hosted run, see the [TYPECAST Actions result](https://github.com/buildwahab/gameplay-proof/actions/runs/53100702690).

## Try it on your own game

Start with the [first-run guide](../first-run.md), then run one observable checkpoint on an application you own or have permission to test. The CLI creates the HTML, video, JSON and screenshots locally; it does not upload them.

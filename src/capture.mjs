import { chromium } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, writeFile, rename, stat, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { reportHtml } from './report.mjs';
import { grayRegion, changedFraction } from './visual.mjs';
import { timingSummary } from './timing.mjs';

async function input(page, e) {
  if (e.action==='wait-visible') return page.locator(e.selector).waitFor({state:'visible',timeout:e.timeoutMs??12000});
  if (e.action === 'click') return page.locator(e.selector).click();
  if (e.action === 'select') return page.locator(e.selector).selectOption(e.value);
  if (e.action === 'move') return page.mouse.move(e.x,e.y);
  return page.keyboard[e.action](e.key);
}
async function checkpoint(page, c) {
  let actual, error;
  try {
    const locator = page.locator(c.selector);
    if (c.kind === 'visible') actual = await locator.isVisible();
    if (c.kind === 'hidden') actual = await locator.isHidden();
    if (c.kind === 'text' || c.kind === 'text-contains') actual = (await locator.innerText({timeout:3000})).trim();
    if (c.kind === 'attribute') actual = await locator.getAttribute(c.attribute,{timeout:3000});
  } catch (e) { error = e.message; }
  const expected = ['visible','hidden'].includes(c.kind) ? true : c.equals;
  return { ...c, expected, actual: actual ?? null, passed: !error && (c.kind === 'text-contains' ? typeof actual === 'string' && actual.includes(expected) : actual === expected), ...(error ? {error} : {}) };
}
export async function runCapture(spec, out, {launch = opts => chromium.launch(opts)} = {}) {
  // No overwrites: both a passed and a failed test leave the evidence intact.
  await mkdir(out);
  const started = performance.now(), tmp = join(out,'pending.mp4'), output = join(out,'gameplay.mp4');
  const report = { version:1, source:spec.url, viewport:[spec.width,spec.height], fps:spec.fps,
    requestedFrames:spec.frames, frames:0, clock:spec.clock, checkpoints:[], pageErrors:[], passed:false };
  let browser, encoder, encoderExit, streamError;
  try {
    browser = await launch({headless:true, executablePath:process.env.CHROME_PATH || undefined,
      args: process.env.SOFTWARE_WEBGL === '1' ? ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] : []});
    const page = await browser.newPage({viewport:{width:spec.width,height:spec.height},deviceScaleFactor:1});
    page.setDefaultTimeout(12000);
    page.on('pageerror', e => report.pageErrors.push(e.message));
    if (spec.clock === 'raf') {
      // Change only the timing of animation callbacks, never game coordinates or scores.
      await page.addInitScript(() => {
        const nativeRAF = requestAnimationFrame.bind(window);
        const callbacks = new Map();
        let id=0, stamp=null;
        window.requestAnimationFrame = cb => { callbacks.set(++id,cb); return id; };
        window.cancelAnimationFrame = n => callbacks.delete(n);
        window.__gameplayProofStep = async ms => {
          stamp = stamp === null ? performance.now() : stamp + ms;
          const batch = [...callbacks.values()]; callbacks.clear();
          for (const cb of batch) cb(stamp);
          await new Promise(r => nativeRAF(() => nativeRAF(r)));
        };
      });
    }
    const response = await page.goto(spec.url,{waitUntil:'load',timeout:90000});
    if (response && !response.ok()) throw Error('Page returned HTTP '+response.status());
    if (spec.clock === 'raf') await page.evaluate(ms => window.__gameplayProofStep(ms),1000/spec.fps);
    if (spec.ready) await page.locator(spec.ready).waitFor({state:'attached',timeout:90000});
    await page.evaluate(() => document.fonts.ready);
    const interval = 1000/spec.fps;
    const step = () => spec.clock === 'raf' ? page.evaluate(ms => window.__gameplayProofStep(ms),interval)
      : Promise.resolve();
    encoder = spawn(process.env.FFMPEG_PATH || 'ffmpeg', ['-hide_banner','-loglevel','error','-n','-f','image2pipe','-framerate',String(spec.fps),'-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-threads','2','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',tmp],{stdio:['pipe','ignore','inherit']});
    encoder.stdin.on('error', e => { streamError = e; });
    encoderExit = new Promise(resolve => {
      encoder.once('error', e => { streamError = e; resolve([null]); });
      encoder.once('close', code => resolve([code]));
    });
    const recordingStart = performance.now();
    const samples = [];
    const visualBaselines = new Map();
    const visualChecks=spec.checks.filter(c=>c.kind==='region-change');
    for (let frame=0; frame<spec.frames; frame++) {
      if (spec.clock === 'realtime') {
        const wait = recordingStart + frame*interval - performance.now();
        if (wait > 0) await new Promise(r=>setTimeout(r,wait));
      }
      for (const event of spec.events.filter(e=>e.frame===frame)) await input(page,event);
      await step();
      const frameChecks = [];
      for (const check of spec.checks.filter(c=>c.frame===frame && c.kind!=='region-change')) {
        const result = await checkpoint(page,check);
        report.checkpoints.push(result); frameChecks.push(result);
      }
      if (streamError) throw streamError;
      const jpeg = await page.screenshot({type:'jpeg',quality:85,timeout:30000});
      samples.push(performance.now()-recordingStart);
      for (const c of visualChecks.filter(c=>c.compareFrame===frame)) {
        visualBaselines.set(c.name,grayRegion(jpeg,c.region));
      }
      for (const c of visualChecks.filter(c=>c.frame===frame)) {
        let actual=null,error;
        try {actual=changedFraction(visualBaselines.get(c.name),grayRegion(jpeg,c.region));}
        catch(e){error=e.message;}
        visualBaselines.delete(c.name);
        const result={...c,expected:c.minChanged,actual,passed:!error && actual>=c.minChanged,...(error?{error}:{})};
        report.checkpoints.push(result); frameChecks.push(result);
      }
      if (frameChecks.length && spec.evidence !== false) {
        const name = 'checkpoint-' + String(frame).padStart(4,'0') + '.jpg';
        await writeFile(join(out,name),jpeg,{flag:'wx'});
        report.evidenceBytes=(report.evidenceBytes||0)+jpeg.length;
        for (const check of frameChecks) check.evidence=name;
      }
      report.jpegBytes = (report.jpegBytes || 0)+jpeg.length;
      if (!encoder.stdin.write(jpeg)) await Promise.race([once(encoder.stdin,'drain'), encoderExit.then(()=>{throw Error('Encoder exited early');})]);
      report.frames++;
    }
    report.timing = timingSummary(spec.clock,spec.fps,samples,spec.maxTimingDriftMs);
    report.timingPolicy=spec.timingPolicy;
    report.maximumFrameCompletionDelayMs=spec.clock==='realtime'?Math.round(Math.max(...samples.map((v,i)=>v-i*interval))):null;
    if (report.timing.fidelity==='timing-distorted') report.warning='Frame capture fell outside timing tolerance. MP4 is NOT a normal-speed recording; inspect timestamps. This does not establish a game frame rate.';
    encoder.stdin.end();
    const [code] = await encoderExit;
    if (code !== 0) throw Error('FFmpeg exited with '+code);
    await rename(tmp,output);
    report.video = JSON.parse(execFileSync(process.env.FFPROBE_PATH||'ffprobe',['-v','error','-select_streams','v:0','-count_frames','-show_entries','stream=codec_name,width,height,r_frame_rate,nb_read_frames:format=duration','-of','json',output],{encoding:'utf8'}));
    report.videoBytes = (await stat(output)).size;
    report.passed = report.frames===spec.frames && Number(report.video.streams[0].nb_read_frames)===spec.frames &&
      report.checkpoints.length===spec.checks.length && report.checkpoints.every(c=>c.passed) && report.pageErrors.length===0;
    report.checksPassed=report.passed;
    if (spec.timingPolicy==='strict' && report.timing.withinTolerance!==true) report.passed=false;
  } catch(e) {
    report.error=e.message;
    if (encoder && encoder.exitCode===null) {encoder.stdin.destroy();encoder.kill('SIGTERM');await encoderExit?.catch(()=>{});}
    await rm(tmp,{force:true}).catch(()=>{});
  } finally {
    await browser?.close().catch(()=>{});
    report.elapsedSeconds = Math.round((performance.now()-started)/100)/10;
    report.frameFilesOnDisk=0; // No full frame dump; only explicitly requested checkpoint stills.
    report.evidenceFiles=new Set(report.checkpoints.map(c=>c.evidence).filter(Boolean)).size;
    await writeFile(join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
    await writeFile(join(out,'report.html'),reportHtml(report),{flag:'wx'});
  }
  return report;
}

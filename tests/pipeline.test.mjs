import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,rm,readFile,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runCapture} from '../src/capture.mjs';
import {validate} from '../src/spec.mjs';
import {reportHtml} from '../src/report.mjs';

function stubBrowser(jpeg, observed) {
  // In-memory page adapter verifies the orchestration contract, NOT Chromium.
  let pushed=false;
  return async () => ({
    newPage: async () => ({
      setDefaultTimeout(){}, on(){}, goto:async()=>{},evaluate:async()=>{},
      locator: () => ({isVisible:async()=>pushed,innerText:async()=>pushed?'Flight mode active':'Idle'}),
      keyboard:{press:async key=>{observed.push(key);pushed=true}},
      screenshot:async()=>jpeg,
    }),
    close:async()=>{observed.push('closed')}
  });
}
test('capture orchestrates real encoder, checkpoints, JPEG evidence and HTML in a stubbed page',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'capture-pipeline-'));
  try {
    const jpeg=execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','color=c=red:s=160x90','-frames:v','1','-threads','1','-f','image2pipe','-vcodec','mjpeg','pipe:1']);
    const events=[];
    const spec=validate({url:'http://localhost:8000',frames:3,width:160,height:90,fps:30,
      events:[{frame:1,action:'press',key:'ArrowRight'}],
      checks:[{frame:0,name:'before',kind:'visible',selector:'#result'},{frame:1,name:'after',kind:'visible',selector:'#result'},{frame:2,name:'freeze smoke check',kind:'region-change',compareFrame:0,region:{x:0,y:0,width:160,height:90},minChanged:0.01}]});
    const out=join(dir,'failed');
    const r=await runCapture(spec,out,{launch:stubBrowser(jpeg,events)});
    assert.deepEqual(events,['ArrowRight','closed']);
    assert.equal(r.passed,false);assert.deepEqual(r.checkpoints.map(c=>c.passed),[false,true,false]);
    assert.equal(r.frames,3);assert.equal(r.evidenceFiles,3);assert.equal(r.evidenceBytes,jpeg.length*3);
    assert.deepEqual((await readdir(out)).sort(),['checkpoint-0000.jpg','checkpoint-0001.jpg','checkpoint-0002.jpg','gameplay.mp4','report.html','report.json']);
    assert.match(await readFile(join(out,'report.html'),'utf8'),/FAIL/);
    assert.equal(JSON.parse(await readFile(join(out,'report.json'),'utf8')).video.streams[0].nb_read_frames,'3');
    await assert.rejects(()=>runCapture(spec,out,{launch:stubBrowser(jpeg,[])}));
    const pass=await runCapture({...spec,evidence:false,checks:[spec.checks[1],{frame:2,name:'mode',kind:'text-contains',selector:'#result',equals:'Flight mode'}]},join(dir,'pass'),{launch:stubBrowser(jpeg,[])});
    assert.equal(pass.passed,true);assert.equal(pass.evidenceFiles,0);
  }finally{await rm(dir,{recursive:true,force:true})}
});
test('launch failure writes machine and human-readable reports without fabricated video',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'capture-fail-'));
  try {
    const out=join(dir,'run');
    const r=await runCapture(validate({url:'http://localhost:8000',frames:1}),out,{launch:async()=>{throw Error('missing browser')}});
    assert.equal(r.passed,false);assert.equal(r.frames,0);assert.equal(r.error,'missing browser');
    assert.deepEqual((await readdir(out)).sort(),['report.html','report.json']);
  }finally{await rm(dir,{recursive:true,force:true})}
});
test('report escapes untrusted page content',()=>{
  const html=reportHtml({passed:false,source:'<script>alert(1)</script>',viewport:[10,10],fps:1,frames:0,requestedFrames:1,checkpoints:[],pageErrors:['<img src=x onerror=alert(1)>']});
  assert.doesNotMatch(html,/<script>|<img src=x/);
  assert.match(html,/&lt;script&gt;/);
});

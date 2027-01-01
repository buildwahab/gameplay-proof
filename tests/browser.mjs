import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {validate} from '../src/spec.mjs';
import {runCapture} from '../src/capture.mjs';

const html=await readFile(new URL('../examples/fixture.html',import.meta.url));
const config=JSON.parse(await readFile(new URL('../examples/fixture.json',import.meta.url),'utf8'));
const server=createServer((req,res)=>{
  if(req.url!='/fixture.html'){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const dir=await mkdtemp(join(tmpdir(),'capture-browser-'));
try{
  const spec=validate({...config,url:`http://127.0.0.1:${server.address().port}/fixture.html`});
  const proof=await runCapture(spec,join(dir,'pass'));
  assert.equal(proof.passed,true,JSON.stringify(proof,null,2));
  const intentionallyWrong=validate({...spec,checks:[{frame:56,name:'intentional failure',kind:'hidden',selector:'#result'}]});
  const bad=await runCapture(intentionallyWrong,join(dir,'fail'));
  assert.equal(bad.error,undefined);assert.equal(bad.frames,spec.frames);assert.equal(bad.passed,false);assert.equal(bad.checkpoints[0].passed,false);
  const strict=validate({...spec,clock:'realtime',timingPolicy:'strict',maxTimingDriftMs:100,frames:3,fps:10,
    events:[{frame:1,action:'click',selector:'#start'},{frame:1,action:'wait-visible',selector:'#delayed',timeoutMs:2000}],
    checks:[{frame:2,name:'delayed state',kind:'visible',selector:'#delayed'}]});
  const slow=await runCapture(strict,join(dir,'strict'));
  assert.equal(slow.error,undefined,JSON.stringify(slow));
  assert.equal(slow.checksPassed,true);
  assert.equal(slow.passed,false);
  assert.equal(slow.timing.fidelity,'timing-distorted');
  assert.equal(Number(slow.video.streams[0].nb_read_frames),3);
  assert.equal(proof.timing.fidelity,'controlled-clock');
  console.log('Strict timing integration retained video while correctly rejecting the slowed recording.');
  console.log('Browser integration passed: real key input, both success and deliberate failure, H.264 video and checkpoint evidence.');
} finally {
  await new Promise(resolve=>server.close(resolve));
  if(process.env.KEEP_TEST_OUTPUT==='1') console.log('Evidence retained:',dir);else await rm(dir,{recursive:true,force:true});
}

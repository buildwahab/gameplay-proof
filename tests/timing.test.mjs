import test from 'node:test';
import assert from 'node:assert/strict';
import {timingSummary} from '../src/timing.mjs';
import {validate} from '../src/spec.mjs';
test('sample timing distinguishes near-real-time and compressed video',()=>{
  const good=timingSummary('realtime',4,[50,301,551,800],250);
  assert.equal(good.fidelity,'sampled-near-real-time');
  assert.equal(good.withinTolerance,true);
  assert.equal(good.approximateSpeedRatio,1);
  const slow=timingSummary('realtime',4,[5000,10000,15000,20000],250);
  assert.equal(slow.fidelity,'timing-distorted');
  assert.equal(slow.approximateSpeedRatio,15.25);
  assert.equal(slow.maxDriftMs,14250);
  assert.equal(slow.withinTolerance,false);
});
test('controlled clock and a single frame never claim normal speed',()=>{
  assert.equal(timingSummary('raf',4,[10,4500,9000],250).fidelity,'controlled-clock');
  assert.equal(timingSummary('realtime',4,[10],250).withinTolerance,null);
});
test('validates strict timing and explicit waits',()=>{
  const b={url:'http://localhost:8000',frames:4};
  assert.throws(()=>validate({...b,timingPolicy:'strict',clock:'raf'}));
  assert.throws(()=>validate({...b,maxTimingDriftMs:0}));
  assert.throws(()=>validate({...b,events:[{frame:0,action:'wait-visible',selector:'#play',timeoutMs:0}]}));
  assert.equal(validate({...b,events:[{frame:0,action:'wait-visible',selector:'#play',timeoutMs:500}]}).events.length,1);
});

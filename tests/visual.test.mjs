import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {grayRegion,changedFraction} from '../src/visual.mjs';
import {validate} from '../src/spec.mjs';
const image=color=>execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i',`color=c=${color}:s=160x90`,'-frames:v','1','-threads','1','-f','image2pipe','-vcodec','mjpeg','pipe:1']);
test('real JPEG regions identify a frozen frame and a changed frame',()=>{
  const region={x:10,y:10,width:100,height:60};
  const black=grayRegion(image('black'),region),white=grayRegion(image('white'),region);
  assert.equal(changedFraction(black,black),0);assert.equal(changedFraction(black,white),1);
});
test('visual check validates frame ordering and bounds',()=>{
  const b={url:'http://localhost:8000',frames:10,width:160,height:90};
  const c={kind:'region-change',name:'movement',frame:9,compareFrame:0,region:{x:0,y:0,width:160,height:90},minChanged:0.01};
  assert.equal(validate({...b,checks:[c]}).checks[0].name,'movement');
  assert.throws(()=>validate({...b,checks:[{...c,compareFrame:9}]}));
  assert.throws(()=>validate({...b,checks:[{...c,region:{...c.region,x:2}}]}));
});

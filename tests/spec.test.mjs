import test from 'node:test';
import assert from 'node:assert/strict';
import {validate} from '../src/spec.mjs';
const base={url:'http://localhost:8000',frames:12};
test('valid minimal spec and default settings',()=>assert.equal(validate(base).fps,12));
test('rejects odd viewport',()=>assert.throws(()=>validate({...base,width:301})));
test('rejects invalid action',()=>assert.throws(()=>validate({...base,events:[{frame:0,action:'eval'}]})));
test('rejects out of range frame',()=>assert.throws(()=>validate({...base,events:[{frame:12,action:'press',key:'a'}]})));
test('rejects duplicate checkpoint names',()=>assert.throws(()=>validate({...base,checks:Array(2).fill({name:'won',frame:0,kind:'visible',selector:'#won'})})));
test('rejects URL credentials',()=>assert.throws(()=>validate({...base,url:'https://a:b@example.com'})));
test('rejects null input event',()=>assert.throws(()=>validate({...base,events:[null]})));
test('rejects empty check selector',()=>assert.throws(()=>validate({...base,checks:[{frame:0,kind:'visible',name:'example',selector:' '}]})));
test('rejects invalid evidence option',()=>assert.throws(()=>validate({...base,evidence:'yes'})));

test('text-contains requires a string',()=>{const check={frame:1,name:'message',kind:'text-contains',selector:'#result'};assert.throws(()=>validate({...base,checks:[check]}));assert.equal(validate({...base,checks:[{...check,equals:'Checkpoint'}]}).checks.length,1);});

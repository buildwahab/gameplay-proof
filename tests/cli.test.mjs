import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const cli = fileURLToPath(new URL('../src/cli.mjs',import.meta.url));
const config = fileURLToPath(new URL('../examples/fixture.json',import.meta.url));
function run(...args){return spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});}
test('CLI help works without a browser launch',()=>{
  const r=run('--help');assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/--validate/);
});
test('validate resolves defaults without opening browser',()=>{
  const r=run('--validate',config);assert.equal(r.status,0,r.stderr);assert.equal(JSON.parse(r.stdout).valid,true);
});
test('invalid arguments are errors',()=>{
  assert.equal(run().status,1);assert.equal(run('--unknown',config).status,1);
  assert.equal(run('--validate','missing-file.json').status,1);
});

test('packaged demo help delegates without launching a browser',()=>{const r=run('demo','--help');assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/fixture/);});

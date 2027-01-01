#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { validate } from './spec.mjs';
const help = 'Usage: gameplay-proof SPEC.json NEW_OUTPUT_DIRECTORY\n       gameplay-proof --validate SPEC.json\n       gameplay-proof demo [NEW_OUTPUT_DIRECTORY]\n       gameplay-proof doctor\nReports and video remain in the new output directory, including on checkpoint failure.';
try {
  const args = process.argv.slice(2);
  if (args.length === 1 && ['--help','-h'].includes(args[0])) console.log(help);
  else if (args[0] === 'demo' || args[0] === 'doctor') {
    if(args[0]==='doctor' && args.length!==1) throw Error(help);
    const program=fileURLToPath(new URL(args[0]==='demo'?'./demo.mjs':'./doctor.mjs',import.meta.url));
    const child=spawnSync(process.execPath,[program,...args.slice(1)],{stdio:'inherit'});
    if (child.error) throw child.error;
    process.exitCode=child.status??1;
  } else if (args.length === 2 && args[0] === '--validate') {
    const spec = validate(JSON.parse(await readFile(resolve(args[1]), 'utf8')));
    console.log(JSON.stringify({valid:true, spec}, null, 2));
  } else {
    if (args.length !== 2 || args[0].startsWith('-')) throw Error(help);
    const [config,out] = args;
    const spec=validate(JSON.parse(await readFile(resolve(config),'utf8')));
    const {runCapture} = await import('./capture.mjs');
    const report=await runCapture(spec,resolve(out));
    console.log(JSON.stringify(report,null,2));
    if (!report.passed) process.exitCode=1;
  }
} catch(e) { console.error(e.message); process.exitCode=1; }

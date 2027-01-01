#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { validate } from './spec.mjs';
import { runCapture } from './capture.mjs';
try {
  const [config,out] = process.argv.slice(2);
  if (!config || !out) throw Error('Usage: node src/cli.mjs SPEC.json NEW_OUTPUT_DIRECTORY');
  const spec=validate(JSON.parse(await readFile(resolve(config),'utf8')));
  const report=await runCapture(spec,resolve(out));
  console.log(JSON.stringify(report,null,2));
  if (!report.passed) process.exitCode=1;
} catch(e) { console.error(e.message); process.exitCode=1; }

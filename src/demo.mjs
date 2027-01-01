#!/usr/bin/env node
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import { resolve, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { validate } from './spec.mjs';
import { runCapture } from './capture.mjs';

const args = process.argv.slice(2);
if (args.length === 1 && ['--help', '-h'].includes(args[0])) {
  console.log('Usage: npm run demo -- [NEW_OUTPUT_DIRECTORY]\nRuns the included fixture locally and saves video and reports.');
} else {
  let server;
  try {
    if (args.length > 1 || args[0]?.startsWith('-')) throw Error('Usage: npm run demo -- [NEW_OUTPUT_DIRECTORY]');
    const out = resolve(args[0] ?? 'results-demo-' + randomUUID().slice(0,8));
    const [html, json] = await Promise.all([
      readFile(new URL('../examples/fixture.html', import.meta.url)),
      readFile(new URL('../examples/fixture.json', import.meta.url), 'utf8')
    ]);
    server = createServer((req, res) => {
      if (req.method !== 'GET' || req.url !== '/fixture.html') { res.writeHead(404); res.end(); return; }
      res.writeHead(200, {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store'});
      res.end(html);
    });
    const listening = once(server, 'listening');
    server.listen(0, '127.0.0.1');
    await listening;
    const spec = validate({...JSON.parse(json), url: `http://127.0.0.1:${server.address().port}/fixture.html`});
    const report = await runCapture(spec, out);
    console.log(`${report.passed ? 'PASS' : 'FAIL'}: ${report.checkpoints.filter(c=>c.passed).length}/${spec.checks.length} checkpoints`);
    console.log('Report:', join(out, 'report.html'));
    if (report.error) console.error(report.error);
    if (!report.passed) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    if (server?.listening) await new Promise(resolve => server.close(resolve));
  }
}

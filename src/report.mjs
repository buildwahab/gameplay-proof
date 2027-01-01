const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function reportHtml(report) {
  const rows = report.checkpoints.map(c => `<tr><td>${escape(c.name)}</td><td>${c.frame}</td><td>${escape(c.kind)}</td><td><code>${escape(c.expected)}</code></td><td><code>${escape(c.actual)}</code>${c.error ? '<p>'+escape(c.error)+'</p>':''}</td><td class="${c.passed?'pass':'fail'}">${c.passed?'PASS':'FAIL'}</td><td>${c.evidence ? `<a href="${escape(c.evidence)}"><img src="${escape(c.evidence)}" alt="Checkpoint screenshot"></a>`:''}</td></tr>`).join('');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Gameplay capture report</title>
<style>body{margin:0;background:#101821;color:#e0ebf6;font:15px system-ui}main{max-width:1100px;margin:auto;padding:32px}h1{margin:0 0 12px}.pass{color:#72efb0}.fail{color:#ff8d89}p{overflow-wrap:anywhere}video{width:min(100%,820px);background:#000}table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:12px;border-bottom:1px solid #344451;vertical-align:top;overflow-wrap:anywhere}img{width:120px;max-width:100%}code{white-space:pre-wrap}a{color:#82d7ff}.scroll{overflow-x:auto}small{opacity:.8}</style>
<main><small>GAMEPLAY CAPTURE / RUN EVIDENCE</small><h1 class="${report.passed?'pass':'fail'}">${report.passed?'PASS':'FAIL'}</h1>
<p>${escape(report.source)} · ${report.viewport.join(' × ')} · ${report.fps} fps · ${report.frames}/${report.requestedFrames} frames · ${escape(report.elapsedSeconds)} s capture time</p>
${report.error?'<p class="fail">'+escape(report.error)+'</p>':''}
${report.videoBytes ? '<video controls preload="metadata" src="gameplay.mp4"></video>':''}
<h2>Observable checkpoints</h2><div class="scroll"><table><thead><tr><th>Name</th><th>Frame</th><th>Check</th><th>Expected</th><th>Actual</th><th>Result</th><th>Evidence</th></tr></thead><tbody>${rows || '<tr><td colspan="7">No checkpoints executed.</td></tr>'}</tbody></table></div>
<h2>Page errors</h2><ul>${report.pageErrors.map(e=>'<li>'+escape(e)+'</li>').join('')||'<li>None recorded.</li>'}</ul>
<p>Frame images streamed to encoder: ${escape(report.jpegBytes??0)} bytes. Final MP4: ${escape(report.videoBytes??0)} bytes. Checkpoint stills: ${escape(report.evidenceBytes??0)} bytes.</p><p><a href="report.json">Machine-readable report</a></p><small>Checks verify only specified observable conditions; they do not guarantee full game correctness.</small></main></html>`;
}

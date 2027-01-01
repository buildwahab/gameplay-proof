const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
export function validate(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Expected a JSON capture specification');
  const spec = { ...raw, width: raw.width ?? 960, height: raw.height ?? 540,
    fps: raw.fps ?? 12, clock: raw.clock ?? 'realtime', timingPolicy: raw.timingPolicy ?? 'warn', events: raw.events ?? [], checks: raw.checks ?? [] };
  if (typeof spec.url !== 'string') throw Error('Expected a URL string');
  const url = new URL(spec.url);
  if (spec.evidence !== undefined && typeof spec.evidence !== 'boolean') throw Error('evidence must be boolean');
  if (spec.ready !== undefined && (typeof spec.ready !== 'string' || !spec.ready.trim())) throw Error('ready must be a selector');
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw Error('Use an HTTP(S) URL without credentials');
  if (!integer(spec.width, 2, 3840) || spec.width % 2 || !integer(spec.height, 2, 2160) || spec.height % 2) throw Error('Use even viewport dimensions');
  if (!integer(spec.fps, 1, 60) || !integer(spec.frames, 1, 3600)) throw Error('Set fps 1–60 and frames 1–3600');
  if (!['realtime','raf'].includes(spec.clock)) throw Error('Unknown clock mode');
  if (!['warn','strict'].includes(spec.timingPolicy)) throw Error('timingPolicy must be warn or strict');
  if (spec.timingPolicy==='strict' && spec.clock!=='realtime') throw Error('Strict timing requires realtime clock');
  spec.maxTimingDriftMs=raw.maxTimingDriftMs ?? Math.max(250, Math.ceil(2000/spec.fps));
  if (!integer(spec.maxTimingDriftMs,1,60000)) throw Error('maxTimingDriftMs must be 1–60000');
  if (!Array.isArray(spec.events) || !Array.isArray(spec.checks)) throw Error('events and checks must be arrays');
  const validFrame = v => integer(v, 0, spec.frames - 1);
  for (const e of spec.events) {
    if (!e || typeof e !== 'object' || !validFrame(e.frame) || !['click','down','up','press','select','move','wait-visible'].includes(e.action)) throw Error('Invalid input event');
    if (['click','select','wait-visible'].includes(e.action)) {
      if (typeof e.selector !== 'string' || !e.selector) throw Error('Missing selector');
      if (e.action==='wait-visible' && e.timeoutMs!==undefined && !integer(e.timeoutMs,1,60000)) throw Error('wait-visible timeout must be 1–60000');
      if (e.action === 'select' && typeof e.value !== 'string') throw Error('Missing selection');
    } else if (e.action === 'move') {
      if (!Number.isFinite(e.x) || !Number.isFinite(e.y) || e.x < 0 || e.y < 0 || e.x >= spec.width || e.y >= spec.height) throw Error('Pointer outside viewport');
    } else if (typeof e.key !== 'string' || !e.key) throw Error('Missing key');
  }
  const names = new Set();
  for (const c of spec.checks) {
    if (!c || typeof c !== 'object' || !validFrame(c.frame) || typeof c.name !== 'string' || !c.name || names.has(c.name) || !['visible','hidden','text','text-contains','attribute','region-change'].includes(c.kind) || (c.kind !== 'region-change' && (typeof c.selector !== 'string' || !c.selector.trim()))) throw Error('Invalid or duplicate checkpoint');
    if (['text','text-contains','attribute'].includes(c.kind) && typeof c.equals !== 'string') throw Error('Checkpoint needs expected string');
    if (c.kind === 'attribute' && (typeof c.attribute !== 'string' || !c.attribute.trim())) throw Error('Attribute checkpoint needs attribute name');
    if (c.kind === 'region-change') {
      const r=c.region;
      if (!validFrame(c.compareFrame) || c.compareFrame>=c.frame) throw Error('Visual comparison requires an earlier frame');
      if (!r || !integer(r.x,0,spec.width-2) || !integer(r.y,0,spec.height-2) ||
          !integer(r.width,2,spec.width-r.x) || !integer(r.height,2,spec.height-r.y) ||
          [r.x,r.y,r.width,r.height].some(n=>n%2)) throw Error('Use even region coordinates/dimensions inside the viewport');
      if (!Number.isFinite(c.minChanged) || c.minChanged<=0 || c.minChanged>1) throw Error('minChanged must be in (0, 1]');
    }
    names.add(c.name);
  }
  return spec;
}

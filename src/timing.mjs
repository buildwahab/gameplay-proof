// Frame numbers describe capture samples, not a guarantee of wall-clock speed.
export function timingSummary(clock, fps, samples, limitMs) {
  const interval=1000/fps;
  const nominalSeconds=samples.length/fps;
  const spanMs=samples.length>1?samples.at(-1)-samples[0]:0;
  const firstMs=samples[0]??0;
  const drift=samples.map((value,i)=>value-firstMs-i*interval);
  const maxDriftMs=Math.round(Math.max(0,...drift));
  const minDriftMs=Math.round(Math.min(0,...drift));
  const observedSeconds=(spanMs+interval)/1000;
  const realtime=clock==='realtime';
  const withinTolerance=realtime && samples.length>1
    ? Math.max(Math.abs(minDriftMs),maxDriftMs)<=limitMs
    : null;
  return {
    clock, nominalSeconds, observedSampleSpanSeconds:spanMs/1000,
    approximateObservedSeconds:samples.length?observedSeconds:0,
    approximateSpeedRatio:realtime&&samples.length>1?observedSeconds/nominalSeconds:null,
    maxDriftMs:realtime?maxDriftMs:null,minDriftMs:realtime?minDriftMs:null,
    toleranceMs:realtime?limitMs:null,withinTolerance,
    fidelity:!realtime?'controlled-clock':withinTolerance===null?'not-assessed':withinTolerance?'sampled-near-real-time':'timing-distorted',
    sampleCompletionMs:samples.map(x=>Math.round(x))
  };
}

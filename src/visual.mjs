import {execFileSync} from 'node:child_process';

// Downsample a viewport region to a fixed grayscale grid. This is a motion
// smoke check, not perceptual equivalence or a pixel-perfect visual diff.
export function grayRegion(jpeg, {x,y,width,height}) {
  return execFileSync(process.env.FFMPEG_PATH||'ffmpeg',[
    '-hide_banner','-loglevel','error','-threads','1','-f','image2pipe','-vcodec','mjpeg','-i','pipe:0',
    '-vf',`crop=${width}:${height}:${x}:${y},scale=64:64,format=gray`,
    '-frames:v','1','-threads','1','-f','rawvideo','pipe:1'
  ],{input:jpeg,maxBuffer:16384,timeout:5000});
}
export function changedFraction(before, after, threshold=18) {
  if(before.length!==4096||after.length!==4096)throw Error('Invalid grayscale comparison grid');
  let count=0;
  for(let i=0;i<before.length;i++)if(Math.abs(before[i]-after[i])>=threshold)count++;
  return count/before.length;
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('FFmpeg accepts a stream of JPEG frames and produces exact silent MP4 frame count', async () => {
  const dir=await mkdtemp(join(tmpdir(),'gameplayProof-encoder-'));
  try {
    // Synthetic test pattern checks encoding only, not browser interaction.
    const jpeg=execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-f','lavfi','-i','color=c=blue:s=640x360','-frames:v','1','-threads','1','-f','image2pipe','-vcodec','mjpeg','pipe:1']);
    const file=join(dir,'check.mp4');
    const p=spawn('ffmpeg',['-hide_banner','-loglevel','error','-f','image2pipe','-framerate','8','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-threads','2','-pix_fmt','yuv420p',file],{stdio:['pipe','ignore','inherit']});
    const done=once(p,'close');
    for(let i=0;i<8;i++) if(!p.stdin.write(jpeg)) await once(p.stdin,'drain');
    p.stdin.end();assert.equal((await done)[0],0);
    const data=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_entries','stream=codec_type,codec_name,nb_read_frames,width,height','-of','json',file],{encoding:'utf8'}));
    assert.equal(data.streams.length,1);assert.equal(data.streams[0].codec_name,'h264');assert.equal(Number(data.streams[0].nb_read_frames),8);
  }finally{await rm(dir,{recursive:true,force:true});}
});

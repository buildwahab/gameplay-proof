import {chromium} from 'playwright';
import {access} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const checks=[];
function checkCommand(name, command, args) {
  try {const version=execFileSync(command,args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:5000}).split('\n')[0];checks.push({name,ok:true,version});}
  catch(e){checks.push({name,ok:false,error:e.message.split('\n')[0]});}
}
checks.push({name:'Node',ok:Number(process.versions.node.split('.')[0])>=20,version:process.versions.node});
checkCommand('FFmpeg',process.env.FFMPEG_PATH||'ffmpeg',['-version']);
checkCommand('ffprobe',process.env.FFPROBE_PATH||'ffprobe',['-version']);
let browser;
try {
  const executablePath=process.env.CHROME_PATH||undefined;
  if(executablePath)await access(executablePath);
  browser=await chromium.launch({headless:true,executablePath,timeout:15000,args:process.env.SOFTWARE_WEBGL==='1'?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]});
  const page=await browser.newPage();
  await page.setContent('<h1>Browser capability check</h1>');
  const capability=await page.evaluate(()=>({webgl2:!!document.createElement('canvas').getContext('webgl2'),dom:document.querySelector('h1').textContent}));
  checks.push({name:'Chromium',ok:capability.dom==='Browser capability check',version:browser.version(),webgl2:capability.webgl2});
} catch(e){checks.push({name:'Chromium',ok:false,error:e.message.split('\n')[0],hint:'Install the browser using Playwright or set CHROME_PATH to a compatible installed browser.'});}
finally{await browser?.close().catch(()=>{});}
console.log(JSON.stringify({passed:checks.every(c=>c.ok),checks},null,2));
if(!checks.every(c=>c.ok))process.exitCode=1;

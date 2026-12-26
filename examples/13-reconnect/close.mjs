/** Optional full browser integration check. Only for a disposable macOS/Linux lab. */
import { execFileSync, spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join,dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

if (!process.env.CHROMIUM_BIN || process.platform === 'win32') {
  throw Error('Set CHROMIUM_BIN to Chrome or Chromium on a macOS/Linux lab machine.');
}
const at = s => fileURLToPath(new URL(s,import.meta.url));
const dir = await mkdtemp('/tmp/roam-test-');
const data = join(dir,'pi');
const home = join(dir,'home');
const env = {HOME:home,TMPDIR:dir,PATH:dirname(process.execPath)+':/usr/bin:/bin',LANG:'en_US.UTF-8'};
const cli = at('../node_modules/@earendil-works/pi-roam/dist/pi-roam.js');
function command(name) {
  try {
    return execFileSync(process.execPath,[cli,name,'--dir',data],
      {encoding:'utf8',env,cwd:dir,timeout:60000,stdio:['ignore','pipe','pipe']});
  } catch { throw Error('Pi command failed: '+name); } // no owner links in error output
}
const report = label => {
  const status = command('status');
  const raw = status.match(/^\s*workers\s+(.+)$/m)?.[1] ?? '?';
  const workers = raw.trim()==='none'?[]:raw.trim().split(/\s+/);
  console.log(label,'workers',workers.length);
  return workers;
};
let active=false, echo, browser, log='';
try {
  await mkdir(home,{mode:0o700});
  await mkdir(data,{mode:0o700});
  echo = spawn(process.execPath,[at('./gate.mjs'),'0'],{env,cwd:dir,stdio:['ignore','pipe','pipe','ipc']});
  echo.stdout.setEncoding('utf8');
  echo.stdout.on('data',piece=>{log+=piece;});
  while(!log.includes('\n}\n')) await once(echo.stdout,'data');
  await writeFile(join(data,'models.json'),JSON.stringify(JSON.parse(log)),{mode:0o600});
  const start = () => {
    active=true;
    const out=command('start');
    return out.match(/http:\/\/127\.0\.0\.1:\d+\/[^\s]+/)[0];
  };
  const url=start();
  assert.equal(report('首次启动').length,0);
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,headless:true,env});
  const context=await browser.newContext({locale:'en-US',reducedMotion:'reduce'});
  await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    return u.hostname==='127.0.0.1' || u.protocol==='blob:' || u.protocol==='data:'?r.continue():r.abort();
  });
  const a=await context.newPage();
  a.setDefaultTimeout(18000);
  const press = name=>a.getByRole('button',{name,exact:true}).first().click();
  await a.goto(url);
  await press('Coding');
  const receipt=once(echo,'message',{signal:AbortSignal.timeout(30000)});
  await a.getByLabel('Message',{exact:true}).first().fill('北站断线实验 25 mm');
  await press('Send');
  assert.equal((await receipt)[0],'accepted');
  await a.waitForURL(u=>u.href!==url && u.pathname.length>1,{timeout:10000});
  const here=a.url();
  const workers=report('回声站已接收');
  assert.equal(workers.length,1);
  await a.close();
  console.log('A 已关闭，模型还没回答');
  const sent=once(echo,'message',{signal:AbortSignal.timeout(15000)});
  echo.send('continue');
  assert.equal((await sent)[0],'sent');
  console.log('回声站已完成响应，现在打开 B');
  const b=await context.newPage();
  await b.setViewportSize({width:390,height:844});
  await b.goto(here);
  await b.getByText('雨量站收到请求 #1。',{exact:false}).first().waitFor({timeout:18000});
  assert.deepEqual(report('B 看到回答'),workers);
  assert.equal(log.split('\n').filter(l=>l.startsWith('{"n":')).length,1);
  console.log('同一 Worker，1 份模型请求，B 读到 #1');
} catch (error) {
  console.error('Failed:', error.name, String(error.message).replace(/https?:\/\/\S+/g,'[hidden]').slice(0,160));
  process.exitCode=1;
} finally {
  if (browser) await browser.close().catch(()=>{});
  if (echo) echo.kill();
  if (active) {
    try { command('stop'); active=false; }
    catch { console.error('Check this disposable instance manually:',data);process.exitCode=1; }
  }
  if (!active) await rm(dir,{recursive:true,force:true});
}

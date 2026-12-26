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
  echo = spawn(process.execPath,[at('../03-station/station.mjs'),'0'],{env,cwd:dir});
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
  async function send(text,n) {
    await a.getByLabel('Message',{exact:true}).first().fill(text);
    await press('Send');
    await a.getByText('雨量站收到请求 #'+n+'。',{exact:false}).first().waitFor();
  }
  const first='雨量站连通测试 25 mm。';
  await a.goto(url);
  await press('Coding');
  await send(first,1);
  const before=report('第一场会话');
  assert.equal(before.length,1);
  const b=await context.newPage();
  const firstURL=a.url();
  await b.goto(firstURL);
  await b.getByText('雨量站收到请求 #1。',{exact:false}).first().waitFor({timeout:18000});
  assert.deepEqual(report('两页打开同一会话'),before);
  await press('New');
  await send('第二场 独立观察 10 mm。',2);
  assert.equal(report('两场会话').length,2);
  await b.close();
  await a.goto('about:blank');
  command('stop'); active=false;
  start();
  assert.equal(report('重启后尚未打开').length,0);
  await a.goto(firstURL);
  await a.getByText('雨量站收到请求 #1。',{exact:false}).first().waitFor();
  assert.equal(report('再次打开原会话').length,1);
  const sent=log.split('\n').filter(line=>line.startsWith('{"n":'));
  assert.equal(sent.length,2);
  console.log('原回答可读，回声请求总数',sent.length);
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

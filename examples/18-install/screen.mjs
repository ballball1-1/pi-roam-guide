/** Install the plugin in a disposable Pi. Use its actual English UI, not a mock page. */
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

if(!process.env.CHROMIUM_BIN||process.platform==='win32')throw Error('Use macOS/Linux with CHROMIUM_BIN set.');
const dir=await mkdtemp('/tmp/rain-screen-'),data=join(dir,'pi'),home=join(dir,'home');
const at=name=>fileURLToPath(new URL(name,import.meta.url));
const cli=at('../node_modules/@earendil-works/pi-roam/dist/pi-roam.js');
const plugin=at('../17-rain-plugin');
const env={HOME:home,TMPDIR:dir,PATH:dirname(process.execPath)+':/usr/bin:/bin',LANG:'en_US.UTF-8'};
const cmd=(...args)=>{
  try{
    return execFileSync(process.execPath,[cli,...args,'--dir',data],
      {cwd:dir,env,timeout:90000,encoding:'utf8',stdio:['ignore','pipe','pipe']});
  }catch{throw Error('Pi command failed: '+args[0])}
};
let live=false,browser,echo,log='';
const start=()=>{live=true;return cmd('start').match(/http:\/\/127\.0\.0\.1:\d+\/[^\s]+/)[0]};
const stop=()=>{cmd('stop');live=false};
try{
  await mkdir(home,{mode:0o700});await mkdir(data,{mode:0o700});
  echo=spawn(process.execPath,[at('../03-station/station.mjs'),'0'],{env,cwd:dir});
  echo.stdout.setEncoding('utf8');
  echo.stdout.on('data',part=>{log+=part});
  while(!log.includes('\n}\n'))await once(echo.stdout,'data');
  await writeFile(join(data,'models.json'),JSON.stringify(JSON.parse(log)),{mode:0o600});
  const url=start();
  cmd('plugin','install',plugin,'--yes');
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,env});
  const context=await browser.newContext({locale:'en-US',reducedMotion:'reduce',viewport:{width:1280,height:820}});
  context.setDefaultTimeout(20000);
  await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    return ['data:','blob:'].includes(u.protocol)||u.hostname==='127.0.0.1'?r.continue():r.abort();
  });
  const a=await context.newPage();
  const by=(role,name)=>a.getByRole(role,{name,exact:true}).first();
  const press=name=>by('button',name).click();
  const expectText=(page,value)=>page.getByText(value,{exact:true}).first().waitFor();
  const record=async(id,mm)=>{
    await by('textbox','Observation ID').fill(id);
    await by('textbox','Interval (mm)').fill(String(mm));
    await press('Record rain');
  };
  await a.goto(url);
  await press('Coding');
  await press('Settings');
  await press('New here');
  await a.getByRole('button',{name:/^Rain station\b/}).first().click();
  await press('Rename');
  await by('textbox','Rain station').fill('North');
  await by('textbox','Rain station').press('Enter');
  await by('link','North').click();
  await expectText(a,'0 / 100 · 0 mm');
  const original=new URL(a.url());
  const b=await context.newPage();
  await b.setViewportSize({width:390,height:844});
  await b.goto(original.href);
  await expectText(b,'0 / 100 · 0 mm');
  console.log('A、B 打开 North，最初均为空');
  await record('N-17',25);
  await expectText(b,'N-17 · 25 mm');
  await expectText(a,'1 / 100 · 25 mm');
  await record('N-17',25);
  await record('N-17',35);
  await expectText(a,'This ID has a different reading. Check the original.');
  await expectText(b,'1 / 100 · 25 mm');
  console.log('原样重送，再同号改值，出现冲突，B 仍是 1 / 100 · 25 mm');
  await record('N-18',10);
  for(const p of [a,b]){
    await expectText(p,'2 / 100 · 35 mm');
    await expectText(p,'N-18 · 10 mm');
  }
  console.log('加入 N-18，A、B 都显示 2 / 100 · 35 mm');
  await b.close();await a.goto('about:blank');
  stop();
  const restarted=start();
  await a.goto(restarted);
  await a.goto(new URL(original.pathname+original.search,new URL(restarted).origin).href);
  for(const text of ['2 / 100 · 35 mm','N-17 · 25 mm','N-18 · 10 mm'])await expectText(a,text);
  assert.equal(log.split('\n').filter(line=>line.startsWith('{"n":')).length,0);
  console.log('服务重启，原对象仍有两行，模型请求 0 次');
}catch(e){
  console.error(e.name,String(e.message).replace(/https?:\/\/\S+/g,'[local]').slice(0,300));process.exitCode=1;
}finally{
  if(browser)await browser.close().catch(()=>{});
  if(echo)echo.kill();
  if(live)stop();
  if(!live)await rm(dir,{recursive:true,force:true});
}

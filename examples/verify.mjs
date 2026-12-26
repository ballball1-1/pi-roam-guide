// Run from examples. Intentionally broken test and crash children are checked by their parents.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const root=fileURLToPath(new URL('./',import.meta.url));
const minimal=process.argv.includes('--basic'), browser=process.argv.includes('--pi');
const verbose=process.argv.includes('--verbose');
let count=0;
const check=(args,opts={})=>{
  const name=(opts.dir?opts.dir+' · ':'')+args.join(' ');
  const run=spawnSync(process.execPath,args,{cwd:join(root,opts.dir||''),encoding:'utf8',timeout:240000,
    env:{...process.env,NO_COLOR:'1'},maxBuffer:1024*1024*4});
  const output=String(run.stdout||'')+String(run.stderr||'');
  const broken=opts.red&&run.status===1&&/0\.25/.test(output)&&/2\.5/.test(output)&&/ERR_ASSERTION/.test(output);
  if(opts.red?!broken:run.status!==0){
    console.error(output.slice(-4500));
    throw run.error??new Error('Failed: '+name+' ('+run.status+')');
  }
  console.log('✓',++count,name,opts.red?'[expected assertion failure]':'');
  if(verbose)console.log(output.trim());
};
const example=(name,...options)=>check([name+'.mjs',...options]);
check(['--test','--test-reporter=tap','01-rain/before/rain.test.mjs'],{red:true});
check(['--test','01-rain/after/rain.test.mjs','01-rain/after/boundary.test.mjs']);
example('01-rain/compare');
check(['--test','02-loop/loop.test.mjs','03-station/station.test.mjs']);
for(const mode of ['ok','invalid','repeat','endless']) example('02-loop/demo',mode);
example('04-folders/run');
const cases=JSON.parse(readFileSync(join(root,'16-incident/cases.json'),'utf8'));
assert.equal(cases.length,6);
for(const c of cases)assert.ok(c.title&&c.options[c.answer]&&c.clues.length>1&&c.why);
if(!minimal){
  for(const name of [
    '05-admission/send','06-chord/window','06-chord/delta','07-roles/grant','07-roles/commit',
    '09-harness/tool','10-restart/crash','10-restart/ledger','11-dag/stations','11-dag/review',
    '12-context/history','14-window/window','14-window/pair','15-env/run','15-env/exits'
  ])example(name);
  example('11-dag/stations','--east');
  const plugin='17-rain-plugin';
  const opts={dir:plugin};
  check(['../node_modules/typescript/bin/tsc','-p','.'],opts);
  check(['../node_modules/@earendil-works/pi-roam/dist/pi-roam.js','plugin','check','.'],opts);
  for(const page of [false,true]){
    const register='@earendil-works/pi-roam/v1/testing/'+(page?'page':'register');
    check(['--import',register,'--test','--test-timeout=120000',
      ...(page?['--test-force-exit','test/page.test.tsx']:['test/server.test.ts','test/worker.test.ts','test/migrate.test.ts'])],opts);
  }
  example('19-peak/check');
  if(browser){
    assert.notEqual(process.platform,'win32','The --pi scenarios target macOS/Linux.');
    assert.ok(process.env.CHROMIUM_BIN,'Point CHROMIUM_BIN at a Chromium executable first.');
    example('08-process/session');
    example('09-harness/live');
    example('13-reconnect/close');
    example('18-install/install');
    example('18-install/screen');
  }
}
console.log('Passed',count,'commands + 6 incident records.',minimal?'Basic set.':browser?'Including isolated Pi instances.':'Optional --pi group skipped.');

import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

if(process.platform==='win32') throw Error('This isolated lab is for macOS/Linux.');
const dir=mkdtempSync('/tmp/rain-pi-'), data=join(dir,'pi'), home=join(dir,'home');
mkdirSync(home,{mode:0o700});mkdirSync(data,{mode:0o700});
const at=file=>fileURLToPath(new URL(file,import.meta.url));
const cli=at('../node_modules/@earendil-works/pi-roam/dist/pi-roam.js');
const plugin=at('../17-rain-plugin');
function cmd(...args){
  try {return execFileSync(process.execPath,[cli,...args,'--dir',data],{
    encoding:'utf8',cwd:dir,stdio:['ignore','pipe','pipe'],timeout:90000,
    env:{HOME:home,TMPDIR:dir,PATH:dirname(process.execPath)+':/usr/bin:/bin',LANG:'en_US.UTF-8'}
  });} catch(e) {
    if(args[0]==='plugin') console.error(String(e.stderr).replace(/https?:\/\/\S+/g,'[hidden]').slice(0,400));
    throw Error('CLI failed: '+args.slice(0,2).join(' '));
  }
}
function check(expected){
  const registered=cmd('plugin','list','--json').includes('"field.rain"');
  console.log('field.rain 已登记',registered);
  assert.equal(registered,expected);
}
try{
  cmd('start');check(false);
  cmd('plugin','install',plugin,'--yes');check(true);
  cmd('stop');cmd('start');check(true);
  cmd('plugin','remove',plugin);check(false);
} finally {
  cmd('stop');
  rmSync(dir,{recursive:true,force:true});
}

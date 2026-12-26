import { Connection, localDaemon, nodePlatform, RemoteExecutionEnv } from '@earendil-works/pi-env';
import { BACKGROUND_CONTEXT as ctx } from '@earendil-works/chord/context';
import { mkdtemp, cp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const dir=await mkdtemp(join(tmpdir(),'rain-env-'));
const link=new Connection({command:[localDaemon()]});
try {
  const platform=nodePlatform(await link.info());
  assert.equal(platform.platform,process.platform);
  console.log('执行端',platform.platform,platform.arch,'本机子进程');
  for(const version of ['before','after']){
    const cwd=join(dir,version);
    await cp(new URL('../01-rain/'+version+'/',import.meta.url),cwd,{recursive:true});
    const env=new RemoteExecutionEnv({connection:link,id:'pi-env:'+version,cwd});
    const call=async args=>{
      let output='';
      const r=await env.exec([process.execPath,...args],{timeout:15,
        onOutput:text=>{output+=text;}},ctx);
      if(!r.ok) throw new Error(JSON.stringify(r.error));
      return {code:r.value.exitCode,output};
    };
    const probe=await call(['-p','require("node:path").basename(process.cwd())']);
    assert.equal(probe.output.trim(),version);
    const test=await call(['--test','--test-reporter=tap','rain.test.mjs']);
    console.log('目录',probe.output.trim(),'退出码',test.code,test.output.match(/# fail \d+/)?.[0]);
    assert.equal(test.code,version==='before'?1:0);
    assert.match(test.output,version==='before'?/0\.25/:/# pass 1/);
    await env.cleanup(ctx);
  }
  const file=v=>readFile(join(dir,v,'rain.test.mjs'),'utf8');
  assert.equal(await file('before'),await file('after'));
  console.log('两边运行的测试文件逐字相同');
} finally {
  await link.close();
  await rm(dir,{recursive:true,force:true});
}

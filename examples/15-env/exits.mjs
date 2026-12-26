import { Connection, localDaemon, RemoteExecutionEnv } from '@earendil-works/pi-env';
import { BACKGROUND_CONTEXT as ctx } from '@earendil-works/chord/context';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const cwd=await mkdtemp(join(tmpdir(),'rain-exits-'));
const connection=new Connection({command:[localDaemon()]});
const env=new RemoteExecutionEnv({connection,id:'pi-env:case',cwd});
try {
  async function check(name,script,expected,timeout=10){
    const r=await env.exec([process.execPath,'-e',script],{timeout},ctx);
    const result=r.ok?r.value.exitCode:r.error.code;
    console.log(name,'ok',r.ok,'结果',result);
    assert.equal(result,expected);
  }
  await check('成功','process.exit(0)',0);
  await check('应用拒绝','process.exit(7)',7);
  await check('超时','setTimeout(()=>{},5000)','timeout',0.3);
  await check('超时后再用','process.exit(0)',0);
} finally {await env.cleanup(ctx);await connection.close();await rm(cwd,{recursive:true,force:true});}

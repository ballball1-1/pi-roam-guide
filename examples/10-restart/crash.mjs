import { mkdtempSync, rmSync, readFileSync, appendFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { BACKGROUND_CONTEXT as ctx } from '@earendil-works/chord/context';
import { createModels } from '@earendil-works/pi-ai/models';
import { fauxProvider, fauxAssistantMessage as reply, fauxToolCall } from '@earendil-works/pi-ai/providers/faux';
import { obj, str } from '@earendil-works/pi-schema';
import { Harness, defineTool, defineExtension, createRegistry } from '@earendil-works/pi-durable';
import { openNodeSqliteStorage } from '@earendil-works/pi-durable/storage/sqlite/node';

const [, ,stage,mode,point]=process.argv;
if(!stage) {
  for(const [policy,where,tries,rows] of [
    ['default','before',1,0],['default','after',1,1],
    ['blind','after',2,2],['keyed','after',2,1],
    ['downgrade','after',1,1],['upgrade','after',1,1]
  ]) {
    const dir=mkdtempSync(join(tmpdir(),'rain-crash-'));
    try {
      for(const step of ['first','recover']) {
        const child=spawnSync(process.execPath,[fileURLToPath(import.meta.url),step,policy,where],
          {cwd:dir,encoding:'utf8',timeout:15000});
        assert.equal(child.status,step==='first'?42:0,child.stderr||String(child.error));
        if(step==='recover') console.log(policy,where,child.stdout.trim());
      }
      assert.equal(lines(join(dir,'attempts')).length,tries);
      assert.equal(lines(join(dir,'external')).length,rows);
    } finally { rmSync(dir,{recursive:true,force:true}); }
  }
} else if(stage==='first'||stage==='recover') await run();

function lines(path) {
  return existsSync(path)?readFileSync(path,'utf8').trim().split('\n'):[];
}
async function run(){
  const first=stage==='first';
  const safe=mode==='keyed'||mode==='blind'||(mode==='upgrade'?!first:mode==='downgrade'&&first);
  const record=defineTool({
    name:'record',description:'Record one sample',parameters:obj({id:str()}),
    ...(safe?{replay:'safe'}:{}),
    execute:async ({id})=>{
      appendFileSync('attempts',id+'\n');
      if(first&&point==='before') process.exit(42);
      // Single writer teaching fixture. "blind" deliberately lies about replay safety.
      if(mode!=='keyed'||!lines('external').includes(id)) appendFileSync('external',id+'\n');
      if(first) process.exit(42);
      return {output:[{type:'text',text:'saved '+id}]};
    }
  });
  const registry=createRegistry(),models=createModels(),fake=fauxProvider();
  registry.install(defineExtension({name:'station',tools:[record]}));
  models.setProvider(fake.provider);
  let result;
  fake.setResponses(first?[reply(fauxToolCall('record',{id:'N-17'},{id:'t1'}),{stopReason:'toolUse'})]:
    [input=>{result=input.messages.at(-1);return reply('已核对回执');}]);
  const harness=await Harness.open(await openNodeSqliteStorage('session.sqlite'),{models,registry},ctx);
  try {
    const root=await harness.root(ctx,{agent:{model:{provider:'faux',modelId:'faux-1'}}});
    if(first) {
      const sub=await root.submit({type:'input',content:'记 N-17'},ctx);
      writeFileSync('ticket',JSON.stringify(sub.id));
      await sub.wait(ctx);
      throw Error('没有走到断点');
    }
    const sub=await harness.submission(JSON.parse(readFileSync('ticket','utf8')),ctx);
    assert.equal((await sub.wait(ctx)).status,'done');
    assert.equal(result.role,'toolResult');
    assert.equal(result.toolCallId,'t1');
    assert.equal(result.isError,!['blind','keyed'].includes(mode));
    if(result.isError) assert.match(result.content[0].text,/interrupted/);
    console.log(result.isError?'interrupted':'saved','进入',lines('attempts').length,'外部',lines('external').length);
  } finally {await harness.close(ctx);}
}

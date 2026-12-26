import assert from 'node:assert/strict';
import { BACKGROUND_CONTEXT as ctx } from '@earendil-works/chord/context';
import {createModels} from '@earendil-works/pi-ai/models';
import {fauxProvider,fauxAssistantMessage as reply} from '@earendil-works/pi-ai/providers/faux';
import {Harness,MemoryStorage,createRegistry,CompactionEntry} from '@earendil-works/pi-durable';
const models=createModels(),fake=fauxProvider();
models.setProvider(fake.provider);
const tag='cal-N17-031', original=tag+' 17 号的值是原始毫米，不要重复换算。';
let summaries=0;
function respond(input){
  const first=input.messages[0];
  if(first.role==='system'&&String(first.content).includes('summarization')){
    summaries++;
    assert.match(JSON.stringify(input.messages),new RegExp(tag));
    return reply('## Goal\n完成北站日报，已收集交班表。');
  }
  return reply('已经登记。'+'正常观测 '.repeat(140));
}
fake.setResponses(Array(14).fill(respond));
const h=await Harness.open(new MemoryStorage(),{models,registry:createRegistry(),
  settings:{compaction:{reserveTokens:2000,keepRecentTokens:300,backgroundTokens:0}}},ctx);
try {
  const root=await h.root(ctx,{agent:{model:{provider:'faux',modelId:'faux-1'}}});
  async function snapshot(label){
    const view=await root.context(ctx);
    const entries=(await root.entries({},1000,undefined,ctx)).items;
    const visible=JSON.stringify(view.messages).includes(tag);
    const found=entries.filter(e=>JSON.stringify(e.model??[]).includes(tag));
    console.log(label,'消息',view.messages.length,'条目',entries.length,'可见',visible,'原文条目',found.map(e=>e.id));
    return {view,entries,visible,found};
  }
  for(let i=0;i<6;i++){
    const s=await root.submit({type:'input',content:i===0?original:'值班记录 '+i},ctx);
    assert.equal((await s.wait(ctx)).status,'done');
  }
  const a=await snapshot('之前');
  const id=await root.compact('概述进展',ctx);
  const task=await h.waitForTask(id,ctx);
  assert.equal(task.state.outcome.status,'completed');
  const place=await h.submission(task.state.outcome.result.submissionId,ctx);
  await place.wait(ctx);
  const b=await snapshot('之后');
  assert.ok(CompactionEntry.is(b.view.head));
  assert.equal(summaries,1);
  assert.ok(a.visible&&!b.visible);
  assert.ok(b.entries.length>a.entries.length);
  assert.equal(b.found.length,1);
  assert.equal(b.found[0].id,a.found[0].id);
  const source=b.found[0].model.find(m=>m.role==='user');
  assert.ok(JSON.stringify(source).includes(original));
  console.log('找回',source.content);
} finally {await h.close(ctx);}

import assert from 'node:assert/strict';
import { BACKGROUND_CONTEXT as ctx } from '@earendil-works/chord/context';
import { createModels } from '@earendil-works/pi-ai/models';
import { fauxAssistantMessage as answer, fauxProvider, fauxToolCall } from '@earendil-works/pi-ai/providers/faux';
import { createRegistry, defineExtension, defineTool, section, Harness, MemoryStorage,
  SystemEntry } from '@earendil-works/pi-durable';
import { obj, int } from '@earendil-works/pi-schema';
import { toCentimeters } from '../01-rain/after/rain.mjs';

const models=createModels(), fake=fauxProvider();
models.setProvider(fake.provider);
let station='north', executions=0;
const convert=defineTool({
  name:'convert',description:'Convert whole mm to cm',
  parameters:obj({mm:int({minimum:0,maximum:1000})}),
  execute:async ({mm})=>{
    executions++;
    return {output:[{type:'text',text:toCentimeters(mm)+' cm'}]};
  }
});
const rain=defineExtension({
  name:'station',
  tools:[convert],
  sections:[section('location_sample',()=>'station='+station)],
});
const registry=createRegistry();
registry.install(rain);
const harness=await Harness.open(new MemoryStorage(),{models,registry},ctx);
const model={provider:'faux',modelId:'faux-1'};
const additions=input=>input.messages.flatMap(m=>m.toolsAdded??[]);
const show=(label,step)=>input=>{
  console.log(label,'消息',input.messages.map(m=>m.role).join('/'),'历史中曾声明',additions(input).map(t=>t.name).join(',')||'无');
  if(label==='发起') assert.ok(additions(input).some(t=>t.name==='convert'));
  return step(input);
};
const ask=(mm,id)=>show('发起',()=>answer(fauxToolCall('convert',{mm},{id}),{stopReason:'toolUse'}));
const read=show('回执',input=>{
  const last=input.messages.at(-1);
  assert.equal(last.role,'toolResult');
  console.log(last.toolCallId,last.isError?'rejected':last.content[0].text);
  assert.equal(last.isError,last.toolCallId==='c2');
  if(!last.isError) assert.equal(last.content[0].text,'2.5 cm');
  return answer(last.isError?'需重新给参数':last.content[0].text);
});
async function run(conv,content) {
  const done=await (await conv.submit({type:'input',content},ctx)).wait(ctx);
  assert.equal(done.status,'done');
  const entries=await conv.entries({},100,undefined,ctx);
  const system=entries.items.filter(row=>SystemEntry.is(row));
  console.log('系统记录',system.length,'累计执行',executions);
  return system;
}
try {
  const root=await harness.root(ctx,{agent:{model}});
  fake.setResponses([ask(25,'c1'),read,ask(-2,'c2'),read,show('换站',()=>answer('已切换')),
    show('另一对话',input=>{
      assert.ok(!additions(input).some(t=>t.name==='convert'));
      return answer('未开放换算');
    })]);
  const a=await run(root,'把 25 毫米换成厘米');
  const b=await run(root,'试试 -2 毫米');
  assert.equal(executions,1);
  assert.equal(a.length,b.length);
  station='south';
  const c=await run(root,'现在是哪个站？');
  assert.ok(c.length>b.length);
  assert.match(JSON.stringify(c[0].model),/station=south/);
  const other=await harness.createConversation({
    ownership:{kind:'ownerless'},agent:{model,extensions:{remove:[rain]}},
  },ctx);
  const d=await run(other,'能用换算吗？');
  assert.doesNotMatch(JSON.stringify(d),/station=north|station=south/);
} finally { await harness.close(ctx); }

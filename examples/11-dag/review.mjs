import assert from 'node:assert/strict';
import { BACKGROUND_CONTEXT as ctx } from '@earendil-works/chord/context';
import {createModels} from '@earendil-works/pi-ai/models';
import {fauxProvider,fauxToolCall,fauxAssistantMessage as reply} from '@earendil-works/pi-ai/providers/faux';
import {obj,str} from '@earendil-works/pi-schema';
import {AssistantEntry,createRegistry,defineExtension,defineTool,Harness,MemoryStorage,configure} from '@earendil-works/pi-durable';
let child;
const review=defineExtension({name:'review',tools:[defineTool({
  name:'review_tests',description:'Review one test specification',parameters:obj({brief:str()}),
  execute:async({brief},api,c)=>{
    const parent=await api.agent(c);
    child=await api.commit(async tx=>{
      const row=await tx.createConversation({ownership:{kind:'task',taskId:api.taskId}});
      await configure(tx,row.id,{extensions:parent.extensions.filter(x=>x.name!=='review')});
      return row.id;
    },c);
    const handle=await api.conversation(child,c);
    const result=await (await handle.submit({type:'input',content:brief},c)).wait(c);
    assert.equal(result.status,'done');
    const entry=await api.commit(tx=>tx.entry(AssistantEntry,result.answer),c);
    return {output:[{type:'text',text:entry.model[0].content[0].text}]};
  }
})]});
const fake=fauxProvider(),models=createModels(),registry=createRegistry();
models.setProvider(fake.provider); registry.install(review);
fake.setResponses([
  ()=>reply(fauxToolCall('review_tests',{brief:'只有 25 -> 2.5，用例够吗？'}),{stopReason:'toolUse'}),
  input=>{
    assert.doesNotMatch(JSON.stringify(input.messages),/review_tests|parent-only/);
    console.log('子对话',child,input.messages.at(-1).content);
    return reply('加 10 -> 1，排除固定返回 2.5');
  },
  input=>{
    const last=input.messages.at(-1);
    assert.equal(last.role,'toolResult');
    assert.match(last.content[0].text,/10 -> 1/);
    console.log('主对话收到',last.content[0].text);
    return reply('先补测 10');
  }
]);
const h=await Harness.open(new MemoryStorage(),{models,registry},ctx);
try {
  const root=await h.root(ctx,{agent:{model:{provider:'faux',modelId:'faux-1'}}});
  const sub=await root.submit({type:'input',content:'parent-only 请复核换算测试'},ctx);
  assert.equal((await sub.wait(ctx)).status,'done');
  assert.notEqual(child,root.id);
  console.log('主对话',root.id,'子对话',child);
} finally {await h.close(ctx);}

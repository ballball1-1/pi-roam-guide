import assert from 'node:assert/strict';
import { BACKGROUND_CONTEXT as ctx } from '@earendil-works/chord/context';
import { createModels } from '@earendil-works/pi-ai/models';
import { fauxAssistantMessage, fauxProvider } from '@earendil-works/pi-ai/providers/faux';
import { AssistantEntry, Harness, MemoryStorage, createRegistry } from '@earendil-works/pi-durable';

const fake = fauxProvider();
const models = createModels();
models.setProvider(fake.provider);
fake.setResponses(['第一份', '第二份', '第三份'].map(s => fauxAssistantMessage(s)));
const harness = await Harness.open(new MemoryStorage(), {models,registry:createRegistry()}, ctx);
try {
  const root = await harness.root(ctx,{agent:{model:{provider:'faux',modelId:'faux-1'}}});
  const send = async (person, id) => {
    const requestId = ['sessions',person,id].join(':');
    const sub = await root.submit({type:'input',content:'核对北站 25 mm',requestId},ctx);
    const settled = await sub.wait(ctx);
    assert.equal(settled.status,'done');
    assert.equal(settled.type,'input');
    const entry = await root.commit(tx=>tx.entry(AssistantEntry,settled.answer),ctx);
    const reply = entry.model[0].content[0].text;
    console.log(requestId,'提交',sub.id,'回答',settled.answer,reply);
    return {submission:sub.id, answer:settled.answer, reply};
  };
  const first = await send('A','r1');
  const retry = await send('A','r1');
  const next = await send('A','r2');
  const other = await send('B','r1');
  assert.deepEqual(first,retry);
  assert.deepEqual([first.reply,next.reply,other.reply],['第一份','第二份','第三份']);
  assert.equal(new Set([first.submission,next.submission,other.submission]).size,3);
} finally {
  await harness.close(ctx);
}

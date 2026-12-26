import assert from 'node:assert/strict';
import {it} from 'node:test';
import {fileURLToPath} from 'node:url';
import {BACKGROUND_CONTEXT as ctx,sessionOf} from '@earendil-works/pi-roam/v1';
import {makeThing,Things} from '@earendil-works/pi-roam/v1/server';
import {testServer,thingsStore,owner,testHarness,TEST_MODEL_PROVIDER} from '@earendil-works/pi-roam/v1/testing';
import {fauxAssistantMessage as reply,fauxToolCall} from '@earendil-works/pi-roam/v1/worker';
import {Station} from '../contract.ts';
const root=fileURLToPath(new URL('../',import.meta.url));

it('a real code-mode call gets only the count and total',async()=>{
  const t=await testServer({plugins:[TEST_MODEL_PROVIDER,root]},ctx);
  try {
    const person=await owner(t,ctx);
    const h=await testHarness(t,{plugins:[root]},ctx);
    try {
      const workspace=h.workspace;
      const {thing}=await t.host.root(async c=>makeThing(await c.get(Things,{}),Station,
        {workspace,name:'North',input:{},by:{kind:'person',person:person.person}},c),ctx);
      await t.host.root(async c=>{
        const ref=await c.get(Station.contract,{workspace,thing});
        await ref.record!({id:'N-17',mm:25,expected:0},c);
      },ctx,{principal:person});
      const code='return await tools.field__rain__station__summary({station:'+JSON.stringify(thing)+'})';
      h.respond([reply([fauxToolCall('codemode',{code})],{stopReason:'toolUse'}),reply('OK')]);
      assert.equal((await h.ask('check',ctx)).status,'done');
      const r=h.results().filter(v=>v.tool==='codemode').at(-1)!;
      assert.ok(r&&!r.isError,r?.text);
      assert.deepEqual(JSON.parse(r.text.slice(r.text.indexOf('{'))),{count:1,totalMm:25});
      const by={kind:'person' as const,person:person.person};
      const store=await thingsStore(t.host,ctx);
      await store.setRole({workspace,thing,party:{kind:'agent',session:sessionOf(workspace)},role:'none',source:by,by},ctx);
      h.respond([reply([fauxToolCall('codemode',{code})],{stopReason:'toolUse'}),reply('denied')]);
      assert.equal((await h.ask('again',ctx)).status,'done');
      const denied=h.results().filter(v=>v.tool==='codemode').at(-1)!;
      assert.equal(denied.isError,true);
      assert.doesNotMatch(denied.text,/totalMm|N-17/);
    } finally {await h.close(ctx);}
  } finally {await t.close(ctx);}
});

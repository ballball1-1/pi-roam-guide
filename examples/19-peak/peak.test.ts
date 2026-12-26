import assert from 'node:assert/strict';
import {it} from 'node:test';
import {fileURLToPath} from 'node:url';
import {BACKGROUND_CONTEXT as ctx,sessionOf} from '@earendil-works/pi-roam/v1';
import {makeThing,Things} from '@earendil-works/pi-roam/v1/server';
import {testServer,thingsStore,owner,testHarness,TEST_MODEL_PROVIDER} from '@earendil-works/pi-roam/v1/testing';
import {fauxAssistantMessage as reply,fauxToolCall} from '@earendil-works/pi-roam/v1/worker';
import {Station} from '../contract.ts';
import {peak,summary} from '../worker.ts';
const root=fileURLToPath(new URL('../',import.meta.url));

it('distinguishes empty, zero, a tie and the upper bound without mutating input',()=>{
  for(const [values,expected] of [
    [[],null],[[0],0],[[25,10],25],[[10,25],25],[[25,25],25],[[0,1000,1],1000]
  ] as const) {
    const rows=values.map((mm,i)=>({mm,id:'R-'+i}));
    const saved=structuredClone(rows);
    assert.deepEqual(peak(rows),{maxMm:expected});
    assert.deepEqual(rows,saved);
  }
  assert.deepEqual(summary([{id:'A',mm:25},{id:'B',mm:10}]),{count:2,totalMm:35});
});

it('same station through code mode: empty, zero, peak, total, revoked',async()=>{
  const t=await testServer({plugins:[TEST_MODEL_PROVIDER,root]},ctx);
  try {
    const person=await owner(t,ctx);
    const h=await testHarness(t,{plugins:[root]},ctx);
    try {
      const workspace=h.workspace;
      const by={kind:'person' as const,person:person.person};
      const {thing}=await t.host.root(async c=>makeThing(await c.get(Things,{}),Station,
        {workspace,name:'North',input:{},by},c),ctx);
      const add=(id:string,mm:number,expected:number)=>t.host.root(async c=>{
        const ref=await c.get(Station.contract,{workspace,thing});
        await ref.record!({id,mm,expected},c);
      },ctx,{principal:person});
      async function ask(name:'peak'|'summary',want:object|'denied'){
        const code='return await tools.field__rain__station__'+name+'({station:'+JSON.stringify(thing)+'})';
        const previous=h.results().filter(v=>v.tool==='codemode').length;
        h.respond([reply([fauxToolCall('codemode',{code})],{stopReason:'toolUse'}),reply('OK')]);
        assert.equal((await h.ask('read '+name,ctx)).status,'done');
        const results=h.results().filter(v=>v.tool==='codemode');
        assert.equal(results.length,previous+1);
        const r=results.at(-1)!;
        if(want==='denied'){
          assert.equal(r.isError,true);
          assert.doesNotMatch(r.text,/maxMm|totalMm|N-17|N-18/);
          return;
        }
        assert.ok(!r.isError,r.text);
        assert.deepEqual(JSON.parse(r.text.slice(r.text.indexOf('{'))),want);
      }
      await ask('peak',{maxMm:null});
      await add('N-16',0,0);
      await ask('peak',{maxMm:0});
      await add('N-17',25,1);
      await add('N-18',10,2);
      await ask('peak',{maxMm:25});
      await ask('summary',{count:3,totalMm:35});
      const store=await thingsStore(t.host,ctx);
      await store.setRole({workspace,thing,party:{kind:'agent',session:sessionOf(workspace)},role:'none',source:by,by},ctx);
      await ask('peak','denied');
    } finally {await h.close(ctx);}
  } finally {await t.close(ctx);}
});

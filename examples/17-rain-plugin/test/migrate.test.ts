import {it} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,copyFile,cp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {BACKGROUND_CONTEXT as ctx,until} from '@earendil-works/pi-roam/v1';
import {Things,makeThing} from '@earendil-works/pi-roam/v1/server';
import {testServer,owner,within,person,thingsStore,testHarness,TEST_MODEL_PROVIDER} from '@earendil-works/pi-roam/v1/testing';
import {fauxAssistantMessage as reply,fauxToolCall} from '@earendil-works/pi-roam/v1/worker';
import {Station} from '../contract.ts';

it('one station: v1 write, upgrade, reader and operator, restart, agent, restore and reconcile',async()=>{
  const src=fileURLToPath(new URL('../',import.meta.url));
  const old=await mkdtemp(join(tmpdir(),'field-rain-'));
  try {
    for(const file of ['plugin.ts','contract.ts','messages.ts','register.ts','plugin.json','package.json','README.md'])
      await copyFile(join(src,file),join(old,file));
    await copyFile(join(src,'legacy.ts'),join(old,'server.ts'));
    const one=await testServer({plugins:[old]},ctx);
    try {
      const p=await owner(one,ctx);
      const by={kind:'person' as const,person:p.person};
      const workspace=await one.host.root(async c=>(await c.get(Things,{})).pi({},c),ctx);
      const {thing}=await one.host.root(async c=>makeThing(await c.get(Things,{}),Station,
        {workspace,name:'North',input:{},by},c),ctx);
      const reader=await person(one,{name:'Ming',in:[workspace],role:'viewer'},ctx);
      const operator=await person(one,{name:'Lin',in:[workspace],role:'participant'},ctx);
      const first={id:'N-17',mm:25},second={id:'N-18',mm:10};
      await one.host.root(async c=>{
        const ref=await c.get(Station.contract,{workspace,thing});
        await ref.record!({...first,expected:0},c);
      },ctx,{principal:operator});
      await one.stop(ctx);
      const safeDir=await mkdtemp(join(tmpdir(),'rain-copy-'));
      const backup=join(safeDir,'old-data');
      try {
        await cp(one.dataDir,backup,{recursive:true});
        let two=await testServer({plugins:[src,TEST_MODEL_PROVIDER],dataDir:one.dataDir},ctx);
        try {
          await two.host.root(async c=>{
            const ref=await c.get(Station.contract,{workspace,thing});
            assert.deepEqual(ref.rows!.value,[first]);
            assert.equal(ref.record,undefined);
          },ctx,{principal:reader});
          await two.host.root(async c=>{
            const ref=await c.get(Station.contract,{workspace,thing});
            await ref.record!({...first,expected:0},c);
            assert.deepEqual(ref.rows!.value,[first]);
            await ref.record!({...second,expected:1},c);
            await until(ref.rows!,r=>r.length===2,within('updated',c));
          },ctx,{principal:operator});
          two=await two.restart(ctx);
          await two.host.root(async c=>{
            const ref=await c.get(Station.contract,{workspace,thing});
            assert.deepEqual(ref.rows!.value,[first,second]);
            assert.equal(ref.record,undefined);
          },ctx,{principal:reader});
          console.log('升级与重启后，查看者只读两行，参与者重送不累加');
          const h=await testHarness(two,{plugins:[src]},ctx);
          try {
            const store=await thingsStore(two.host,ctx);
            const party={kind:'agent' as const,session:h.session};
            await store.setRole({workspace,thing,party,role:'viewer',source:by,by},ctx);
            const code='return await tools.field__rain__station__summary({station:'+JSON.stringify(thing)+'})';
            for(const allowed of [true,false]){
              if(!allowed)await store.setRole({workspace,thing,party,role:'none',source:by,by},ctx);
              h.respond([reply([fauxToolCall('codemode',{code})],{stopReason:'toolUse'}),reply('OK')]);
              assert.equal((await h.ask('North',ctx)).status,'done');
              const calls=h.results().filter(v=>v.tool==='codemode');
              assert.equal(calls.length,allowed?1:2);
              const r=calls.at(-1)!;
              assert.equal(r.isError,!allowed,r.text);
              if(allowed)assert.deepEqual(JSON.parse(r.text.slice(r.text.indexOf('{'))),{count:2,totalMm:35});
              else assert.doesNotMatch(r.text,/totalMm|N-17|N-18/);
            }
            console.log('同一对象，Agent 读到 2 笔 35 mm，撤权后再查被拒绝');
          } finally {await h.close(ctx);}
        } finally {await two.close(ctx);}
        const practice=join(safeDir,'restore-drill');
        await cp(backup,practice,{recursive:true});
        let rollback=await testServer({plugins:[old],dataDir:practice},ctx);
        try {
          await rollback.host.root(async c=>{
            const ref=await c.get(Station.contract,{workspace,thing});
            assert.deepEqual(ref.rows!.value,[first]);
            assert.equal(ref.record,undefined);
          },ctx,{principal:reader});
          console.log('旧副本只含 N-17，差额 N-18 已在演练底稿中核实');
          await rollback.host.root(async c=>{
            const ref=await c.get(Station.contract,{workspace,thing});
            await ref.record!({...second,expected:1},c);
            await ref.record!({...second,expected:1},c);
            assert.deepEqual(ref.rows!.value,[first,second]);
          },ctx,{principal:operator});
          rollback=await rollback.restart(ctx);
          await rollback.host.root(async c=>{
            const ref=await c.get(Station.contract,{workspace,thing});
            assert.deepEqual(ref.rows!.value,[first,second]);
            assert.equal(ref.record,undefined);
          },ctx,{principal:reader});
          console.log('向独立演练副本补记并重送，重启后查看者仍读到两行');
        } finally {await rollback.close(ctx);}
      } finally {await rm(safeDir,{recursive:true,force:true});}
    } finally {await one.close(ctx);}
  } finally {await rm(old,{recursive:true,force:true});}
});

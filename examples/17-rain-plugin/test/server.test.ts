import assert from 'node:assert/strict';
import { afterEach,beforeEach,it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { BACKGROUND_CONTEXT as ctx, until } from '@earendil-works/pi-roam/v1';
import { ids, type KindServer,kindServer,within } from '@earendil-works/pi-roam/v1/testing';
import { Station } from '../contract.ts';
import { rain } from '../plugin.ts';
import server from '../server.ts';
import {summary} from '../worker.ts';
import {append,upgrade} from '../register.ts';

let k:KindServer<typeof Station>;
const root=fileURLToPath(new URL('../',import.meta.url));
beforeEach(async()=>{ k=await kindServer({name:rain.name,root,server},Station,ctx); });
afterEach(()=>k.close());

it('viewer reads, participant writes, fresh hold survives reload',async()=>{
  const ann=await k.person('Ann'), bob=await k.person('Bob');
  const station=await k.thingIn(k.pi);
  await k.role(k.pi,station,{kind:'person',person:ann.person},'participant');
  await k.role(k.pi,station,{kind:'person',person:bob.person},'viewer');
  await k.holding(ann,k.pi,station,async(ref,c)=>{
    const first={id:'N-17',mm:25,expected:0};
    await ref.record!(first,c);
    await ref.record!(first,c);
    await assert.rejects(ref.record!({...first,mm:35},c),/conflict/);
    await assert.rejects(ref.record!({...first,id:'N-18'},c),/stale/);
    await until(ref.rows!,v=>v.length===1,within('one',c));
  });
  await k.reload();
  await k.holding(bob,k.pi,station,async(ref,c)=>{
    assert.equal(ref.record,undefined);
    await until(ref.rows!,v=>v.length===1,within('reload',c));
    assert.deepEqual(summary(ref.rows!.value),{count:1,totalMm:25});
  });
});

it('two drafts at the same revision produce one row',async()=>{
  const ann=await k.person('Ann'), station=await k.thingIn(k.pi);
  await k.holding(ann,k.pi,station,async(ref,c)=>{
    const results=await Promise.allSettled(['A','B'].map(id=>ref.record!({id,mm:10,expected:0},c)));
    assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
    await until(ref.rows!,v=>v.length===1,within('winner',c));
  });
});

it('ordinary worker sees rows without record',async()=>{
  const session=ids.session('rain');
  const workspace=await k.workspace(session);
  const station=await k.thingIn(workspace);
  const rights=await k.granted({kind:'worker',session},workspace,station);
  assert.ok(rights.includes('rows'));
  assert.ok(!rights.includes('record'));
});

it('migration and boundaries',()=>{
  const rows=[{id:'N-17',mm:25},{id:'N-18',mm:0}];
  assert.deepEqual(upgrade(rows,1),{unit:'mm',rows});
  assert.throws(()=>upgrade(rows,3));
  assert.throws(()=>upgrade([rows[0],rows[0]],1));
  for(const mm of [-1,1001,0.5]) assert.throws(()=>append([],{id:'a',mm,expected:0}));
  const full=Array.from({length:100},(_,n)=>({id:String(n),mm:1000}));
  assert.throws(()=>append(full,{id:'B',mm:1,expected:100}),/full/);
  assert.equal(append(full,{id:'0',mm:1000,expected:0}).length,100);
  assert.deepEqual(summary([]),{count:0,totalMm:0});
  assert.deepEqual(upgrade([],1),{unit:'mm',rows:[]});
  assert.throws(()=>upgrade([{id:'N-17',mm:25},{id:'N-17',mm:26}],1));
  assert.throws(()=>upgrade([...full,{id:'B',mm:1}],1));
  for(const mm of [-1,1001,0.5]) assert.throws(()=>upgrade([{id:'N-17',mm}],1));
});

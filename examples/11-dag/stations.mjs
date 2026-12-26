import assert from 'node:assert/strict';
import { BACKGROUND_CONTEXT as ctx } from '@earendil-works/chord/context';
import {createModels} from '@earendil-works/pi-ai/models';
import {createRegistry,defineExtension,defineTask,Harness,MemoryStorage} from '@earendil-works/pi-durable';

const done=result=>({status:'terminal',outcome:{status:'completed',result}});
const fail=message=>({status:'terminal',outcome:{status:'failed',error:{message}}});
const abort=async (_,rt,c)=>rt.commit(()=>({status:'terminal',outcome:{status:'aborted'}}),c);
const totals={north:25,south:10,east:1};
const entered=Promise.withResolvers(), gate=Promise.withResolvers();
let runs={};
const Read=defineTask({
  name:'rain.read',version:1,initial:()=>({phase:'read'}),abort,
  phases:{read:async(task,rt,c)=>{
    const {station,bad}=task.input;
    runs[station]=(runs[station]??0)+1;
    entered.resolve();
    await gate.promise;
    await rt.commit(()=>bad?fail('missing '+station):done(totals[station]),c);
  }}
});

const Report=defineTask({
  name:'rain.report',version:1,initial:()=>({phase:'collect'}),abort,
  phases:{
    collect:async(task,rt,c)=>rt.commit(async tx=>{
      const jobs=[];
      for(const station of task.input.stations){
        const id=await tx.createTask(Read,{station,bad:station==='south'},
          {ownership:{kind:'task',taskId:task.id}});
        jobs.push({station,id});
      }
      return {status:'waiting',checkpoint:{phase:'inspect',jobs},
        on:jobs.map(j=>j.id),policy:'allSettled'};
    },c),
    inspect:async(task,rt,c)=>{
      const {jobs}=task.state.checkpoint;
      const outcomes=await rt.outcomes(jobs.map(j=>j.id),c);
      const kept={},missing=[];
      outcomes.forEach((o,i)=>{
        if(o.status==='completed') kept[jobs[i].station]=o.result;
        else missing.push(jobs[i].station);
      });
      console.log('保留',kept,'缺少',missing);
      await rt.commit(async tx=>{
        if(!missing.length) return done(kept);
        if(missing.length!==1||missing[0]!=='south') return fail('unexpected gap');
        // A new task reads the corrected south file, without running the others.
        const replacement=await tx.createTask(Read,{station:'south',bad:false},
          {ownership:{kind:'task',taskId:task.id}});
        return {status:'waiting',checkpoint:{phase:'finish',kept,replacement},
          on:[replacement],policy:'allSettled'};
      },c);
    },
    finish:async(task,rt,c)=>{
      const {kept,replacement}=task.state.checkpoint;
      const [o]=await rt.outcomes([replacement],c);
      await rt.commit(()=>o.status==='completed'?done({...kept,south:o.result}):fail('no report'),c);
    }
  }
});

const registry=createRegistry();
registry.install(defineExtension({name:'rain',tasks:[Read,Report]}));
const h=await Harness.open(new MemoryStorage(),{registry,models:createModels()},ctx);
try{
  const root=await h.root(ctx);
  const stations=process.argv.includes('--east')?['north','south','east']:['north','south'];
  const id=await root.commit(tx=>tx.createTask(Report,{stations},{ownership:{kind:'conversation'}}),ctx);
  h.resume();
  await entered.promise;
  const watch=await h.watchTaskGraph(ctx);
  const active=Object.values(watch.value.tasks);
  console.log('当前',active.map(t=>[t.kind,t.id,t.owner,t.state.status,t.state.on]));
  assert.equal(active.filter(t=>t.owner===id).length,stations.length);
  assert.equal(active.find(t=>t.id===id).state.on.length,stations.length);
  await watch.stop();
  gate.resolve();
  const result=(await h.waitForTask(id,ctx)).state.outcome;
  assert.equal(result.status,'completed');
  assert.deepEqual(result.result,Object.fromEntries(stations.map(s=>[s,totals[s]])));
  assert.deepEqual(runs,Object.fromEntries(stations.map(s=>[s,s==='south'?2:1])));
  const tail=await h.watchTaskGraph(ctx);
  assert.equal(Object.keys(tail.value.tasks).length,0);
  await tail.stop();
  console.log('报告',result.result,'调用',runs,'活跃 0');
} finally {gate.resolve();await h.close(ctx);}

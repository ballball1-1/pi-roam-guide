import assert from 'node:assert/strict';
import { BACKGROUND_CONTEXT as ctx } from '@earendil-works/chord/context';
import { createHost, defineFacet, defineTable, int, local, method, obj, openStore,
  sqliteBackend, str } from '@earendil-works/chord';
import { openNodeSqliteDatabase } from '@earendil-works/chord/sqlite/node';

const Meter = defineTable('meters',{
  version:1,columns:{id:str(),canWrite:int(),rev:int(),mm:int()},key:['id'],
});
const Control = local('rain.control',{
  version:1,params:{},
  members:{
    grant:method(int()), save:method(obj({expected:int(),mm:int()}),str()),
  },
});
let rows;
const key = {id:'north'};
const plugin=defineFacet(host=>host.serve(Control,(_,self)=>{
  const table=self.table(Meter);
  rows=self.cache(table,{indexes:{}});
  return {
    grant:async (canWrite,c)=>{
      await self.tx(async tx=>{
        if(rows.get(key)) tx.update(table,key,{canWrite});
        else tx.put(table,{...key,canWrite,rev:1,mm:25});
      },c);
      return null;
    },
    save:async ({expected,mm},c)=>{
      try {
        await self.tx(async tx=>{
          tx.check(read=>{
            const latest=read(rows).get(key);
            if(!latest?.canWrite) throw Error('no_permission');
            if(latest.rev!==expected) throw Error('old_revision');
          });
          tx.update(table,key,{rev:expected+1,mm});
        },c);
        return 'written';
      } catch(error) {
        if (['no_permission','old_revision'].includes(error.message)) return error.message;
        throw error;
      }
    },
  };
}));
const storage=await openStore(sqliteBackend(await openNodeSqliteDatabase(':memory:')),ctx);
const host=createHost({store:storage,onError:console.error});
try {
  await host.load([{name:'@book/control',facet:plugin}],ctx);
  const control=await host.get(Control,{},ctx);
  const check=async (expected,mm,reason,rev,value)=>{
    const result=await control.save({expected,mm},ctx);
    const row=rows.get(key);
    console.log(result,'rev',row.rev,'mm',row.mm);
    assert.deepEqual([result,row.rev,row.mm],[reason,rev,value]);
  };
  await control.grant(1,ctx);
  const seen=rows.get(key).rev;
  await control.grant(0,ctx);
  await check(seen,26,'no_permission',1,25);
  await control.grant(1,ctx);
  await check(seen,35,'written',2,35);
  await check(seen,26,'old_revision',2,35);
  await control.grant(0,ctx);
  await check(seen,26,'no_permission',2,35);
  control.release();
} finally { await host.close(ctx); }

import assert from 'node:assert/strict';
import { BACKGROUND_CONTEXT as ctx } from '@earendil-works/chord/context';
import { allow, createHost, defineFacet, deny, hostKind, int, local, memoryLinkPair,
  method, obj, oneOf, remote } from '@earendil-works/chord';

const Server = hostKind('server');
const Role = oneOf('reader','writer','none');
const Store = local('rain.store',{
  version:1,params:{},
  members:{
    mm:int(), role:Role, set:method(Role), add:method(int({min:0})),
  },
});
const Panel = remote('rain.panel',{
  version:1,params:{},hostAddress:()=>Server(),
  state:{mm:int()},methods:{add:method(obj({mm:int({min:0})}))},
  ticks:{write:{gives:['add']}},
});
const facet=defineFacet(host=>{
  host.serve(Store,(_,self)=>{
    const mm=self.writable(0), role=self.writable('reader');
    return {
      mm:self.derive([mm],([n])=>n), role:self.derive([role],([r])=>r),
      set:async r=>{role.set(r);return null;},
      add:async delta=>{mm.set(mm.value+delta);return null;},
    };
  });
  host.serve(Panel,(_,who,admission,self)=>{
    const store=self.get(Store,{});
    return {mm:store.mm, add:({mm},c)=>store.add(mm,c)};
  },{
    admit:(_,who,self)=>self.derive([self.get(Store,{}).role],([r])=>{
      if (who.id==='owner') return allow({granted:['write']});
      if (r==='none') return deny('no station access');
      return allow({granted:r==='writer'?['write']:[]});
    }),
  });
});

const server=createHost({address:Server(),principal:{kind:'server'},onError:console.error});
async function page(id){
  const p=createHost({onError:console.error});
  await p.load([],ctx);
  const [up,down]=memoryLinkPair();
  server.accept(up,{principal:{kind:'person',id}},ctx);
  p.connect(down,{principal:{kind:'server'}},ctx);
  return p;
}
async function expectSoon(test){
  for(let i=0; i<150; i++){
    if(test()) return;
    await new Promise(resolve=>setTimeout(resolve,10));
  }
  assert.fail('condition not met');
}
const pages=[];
try {
  await server.load([{name:'@book/roles',facet}],ctx);
  const store=await server.get(Store,{},ctx);
  const owner=await page('owner'); pages.push(owner);
  const reader=await page('guest'); pages.push(reader);
  const a=await owner.get(Panel,{},ctx);
  const b=await reader.get(Panel,{},ctx);
  await a.add({mm:25},ctx);
  await expectSoon(()=>b.mm.value===25);
  assert.equal(b.add,undefined);
  console.log('只读',b.mm.value,typeof b.add);
  await store.set('writer',ctx);
  await expectSoon(()=>typeof b.add==='function');
  const old=b.add;
  await b.add({mm:10},ctx);
  await expectSoon(()=>a.mm.value===35);
  console.log('授权',a.mm.value,b.granted.has('write'));
  await store.set('reader',ctx);
  await expectSoon(()=>b.add===undefined);
  await assert.rejects(()=>old({mm:1},ctx),err=>{
    console.log('收回后调用旧方法',err.code);return err.code==='forbidden';
  });
  assert.equal(store.mm.value,35);
  await store.set('none',ctx);
  await expectSoon(()=>b.state.value.kind==='failed');
  console.log('取消访问',b.state.value.kind,'存储仍是',store.mm.value);
  assert.equal(store.mm.value,35);
  a.release(); b.release(); store.release();
} finally {
  await Promise.all(pages.map(p=>p.close(ctx)));
  await server.close(ctx);
}

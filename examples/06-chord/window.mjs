import assert from 'node:assert/strict';
import { BACKGROUND_CONTEXT as ctx } from '@earendil-works/chord/context';
import { createHost, defineFacet, hostKind, int, memoryLinkPair, method,
  obj, remote, str } from '@earendil-works/chord';
import { until } from '@earendil-works/pi-roam/v1';

const Server = hostKind('server');
const Meter = remote('rain.meter', {
  version: 1,
  params: {station:str()},
  hostAddress: () => Server(),
  state: {mm:int()},
  methods: {add:method(obj({mm:int({min:0,max:500})}),int()), waitHere:method()},
});
const entered = Promise.withResolvers();
let starts = 0;
const facet = defineFacet(host => {
  host.serve(Meter, (_, principal, self) => {
    const mm = self.writable(0);
    return {
      mm: self.derive([mm],([v])=>v),
      add: async args => { mm.set(mm.value + args.mm); return mm.value; },
      waitHere: request => new Promise(resolve=>{
        starts++;
        request.abortSignal.addEventListener('abort',()=>resolve(null),{once:true});
        entered.resolve();
      }),
    };
  });
});

const server = createHost({address:Server(),principal:{kind:'server'},onError:console.error});
const a = createHost({onError:console.error}), b = createHost({onError:console.error});
function connect(page) {
  const [up,down] = memoryLinkPair();
  server.accept(up,{principal:{kind:'person',id:'reader'}},ctx);
  page.connect(down,{principal:{kind:'server'}},ctx);
  return up;
}
const live = state => state.kind === 'live';
try {
  await server.load([{name:'@book/meter',facet}],ctx);
  await a.load([],ctx);
  await b.load([],ctx);
  connect(a);
  const link = connect(b);
  const north = {station:'north'};
  const A = await a.get(Meter,north,ctx);
  const B = await b.get(Meter,north,ctx);
  const south = await a.get(Meter,{station:'south'},ctx);
  const report = label => console.log(label, A.mm.value, B.mm.value, B.state.value.kind, south.mm.value);
  report('开始');
  assert.equal(await A.add({mm:25},ctx),25);
  await until(B.mm,x=>x===25,ctx);
  report('A 加 25');
  const inFlight = B.waitHere(ctx).then(()=> 'unexpected', e=> e.code ?? e.message);
  await entered.promise;
  link.close();
  await until(B.state,x=>x.kind==='loading',ctx);
  console.log('等回执时断线',await inFlight);
  await A.add({mm:10},ctx);
  report('A 加 10');
  assert.equal(B.mm.value,25);
  const queued = B.add({mm:1},ctx);
  connect(b);
  assert.equal(await queued,36);
  await until(B.state,live,ctx);
  await until(A.mm,x=>x===36,ctx);
  await until(B.mm,x=>x===36,ctx);
  report('B 重连并加 1');
  assert.equal(starts,1);
  assert.equal(south.mm.value,0);
  B.release();
  assert.equal(B.state.value.kind,'ended');
  console.log('B 释放', B.state.value.kind);
  A.release();
  south.release();
} finally {
  await b.close(ctx); await a.close(ctx); await server.close(ctx);
}

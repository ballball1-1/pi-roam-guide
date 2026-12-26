import { httpChannel } from './fixture/remote-http.ts';
import { createServer } from 'node:http';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const server=createServer((req,res)=>{
  res.setHeader('Set-Cookie','sample=yes');
  res.setHeader('X-Radius-Admit','not-a-real-grant');
  res.setHeader('X-Station','north');
  res.end('ABCDEFGHIJ');
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const timer=setTimeout(()=>{throw Error('channel did not end')},5000);
const id=randomUUID(), pieces=[], control=[], ended=Promise.withResolvers();
const first=Promise.withResolvers();
const connection=httpChannel({
  id,head:{method:'GET',path:'/'},headers:[['Host','localhost']],
  target:{host:'127.0.0.1',port:server.address().port},window:4,pass:{kind:'page'}
},{
  control:m=>{control.push(m);return true;},
  data:(_,type,chunk)=>{
    pieces.push(type==='end'?'END':Buffer.from(chunk).toString());
    if(pieces.join('').length===4) first.resolve();
  },
  ended:()=>ended.resolve()
});
try {
  connection.data('end',Buffer.alloc(0));
  await first.promise;
  assert.equal(pieces.join(''),'ABCD');
  console.log('初始 4',pieces.join(' '));
  connection.credit(2);
  assert.equal(pieces.join(''),'ABCDEF');
  console.log('再给 2',pieces.join(' '));
  connection.credit(4);
  await ended.promise;
  assert.equal(pieces.join(''),'ABCDEFGHIJEND');
  console.log('再给 4',pieces.join(' '));
  const headers=control.find(m=>m.type==='response').headers.map(([k])=>k.toLowerCase());
  assert.ok(headers.includes('x-station'));
  assert.ok(!headers.includes('set-cookie')&&!headers.includes('x-radius-admit'));
  console.log('页面响应头：站名保留，两种身份头未透传');
} finally {clearTimeout(timer);connection.close();server.closeAllConnections();server.close();}

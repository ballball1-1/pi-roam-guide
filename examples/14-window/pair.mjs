// Two local WS endpoints standing in for a Pi and a relay. No Radius account or deployment.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { connect } from 'node:net';
import { randomUUID } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { BACKGROUND_CONTEXT as ctx } from '@earendil-works/pi-roam/v1';
import { socketChannel } from './fixture/remote-socket.ts';
import { CHANNEL_SUBPROTOCOL } from './fixture/remote-protocol.ts';

const host='127.0.0.1';
const timer=setTimeout(()=>{throw Error('lab channel timeout')},8000);
const open=async()=>{const s=new WebSocketServer({host,port:0});await once(s,'listening');return s};
const device=await open(),relay=await open();
const sessions=new Map();
const controls=[];
device.on('connection',(socket,request)=>{
  const name=request.url.slice(1);
  const item=sessions.get(name);
  item.trace.push('本地接受');
  item.device=socket;
  socket.send('hello '+name);
});
relay.on('connection',(socket,request)=>{
  const name=request.url.slice(1);
  const item=sessions.get(name);
  item.trace.push('中继接受');
  assert.equal(socket.protocol,CHANNEL_SUBPROTOCOL);
  item.relay=socket;
  socket.once('message',(data,binary)=>{
    assert.equal(binary,false);assert.equal(data.toString(),'hello '+name);
    item.ready.resolve();
  });
});
async function pair(name){
  const item={trace:[],ready:Promise.withResolvers(),ended:Promise.withResolvers()};
  sessions.set(name,item);
  const port=relay.address().port, id=randomUUID();
  item.channel=socketChannel({
    id,head:{method:'GET',path:'/'+name,headers:[]},headers:[],
    target:{host,port:device.address().port},url:new URL('ws://'+host+':'+port+'/'+name),
    ticket:'lab-placeholder',bearer:async()=>{throw Error('Unexpected in this local test')},
    connection:()=>{item.trace.push('主机拨出');return connect({host,port})}
  },{control:m=>{controls.push(m);return true},ended:key=>item.ended.resolve(key)},ctx);
  await item.ready.promise;
  assert.deepEqual(item.trace,['本地接受','主机拨出','中继接受']);
  console.log(name,item.trace.join(' → '),'→ 收到第一条文本');
  return {...item,id};
}
async function roundTrip(item,tag){
  const binaryData=Buffer.from([0,tag,255]);
  const seen=once(item.device,'message');
  item.relay.send(binaryData);
  const [body,binary]=await seen;
  assert.equal(binary,true);assert.deepEqual(body,binaryData);
  const seenBack=once(item.relay,'message');
  item.device.send('ack '+tag);
  const [ack,isBinary]=await seenBack;
  assert.equal(isBinary,false);assert.equal(ack.toString(),'ack '+tag);
  console.log('二进制到本地',body.toString('hex'),'文本返回',ack.toString());
}
try{
  const a=await pair('A'),b=await pair('B');
  await roundTrip(a,25);
  const closed=once(a.device,'close');
  a.relay.close(1000,'lab end');
  assert.equal(await a.ended.promise,a.id);
  assert.equal((await closed)[0],1000);
  console.log('A 已关闭，再测 B');
  await roundTrip(b,35);
  b.channel.close();
  assert.equal(await b.ended.promise,b.id);
  assert.deepEqual(controls,[]);
  console.log('两条通道均结束，配对前拒绝 0 次');
}finally{
  clearTimeout(timer);
  for(const s of [device,relay]){
    for(const socket of s.clients)socket.terminate();
    s.close();
  }
}

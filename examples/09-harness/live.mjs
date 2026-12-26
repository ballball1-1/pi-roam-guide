/** Real Pi UI → loopback chat endpoint → built-in bash → test files. The endpoint is a fixed script. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

if(!process.env.CHROMIUM_BIN||process.platform==='win32') throw Error('Use macOS/Linux with CHROMIUM_BIN set.');
const root=await mkdtemp('/tmp/roam-rain-');
const home=join(root,'home'),data=join(root,'pi');
const at=name=>fileURLToPath(new URL(name,import.meta.url));
const env={HOME:home,TMPDIR:root,PATH:dirname(process.execPath)+':/usr/bin:/bin',LANG:'en_US.UTF-8'};
function pi(name){
  try{
    return execFileSync(process.execPath,[at('../node_modules/@earendil-works/pi-roam/dist/pi-roam.js'),name,'--dir',data],
      {cwd:root,encoding:'utf8',timeout:90000,env,stdio:['ignore','pipe','pipe']});
  }catch{throw Error('Local Pi '+name+' failed')}
}
const question='请依次验证本次练习的旧版和修正版。';
const summary='实验证据齐全。旧版一条失败，修正版同一条通过。';
const model='rain-check';
let count=0,browser,live=false;
const terminal=Promise.withResolvers();
const inspect=async body=>{
  assert.equal(body.model,model);
  assert.equal(body.stream,true);
  const names=(body.tools??[]).map(t=>t.function?.name);
  const last=body.messages.at(-1);
  console.log('请求',++count,'末条角色',last.role,'bash 可用',names.includes('bash'));
  if(count===1){
    assert.ok(names.includes('bash'),'No direct bash in this conversation');
    assert.ok(JSON.stringify(last.content).includes(question),'Unexpected input');
  }else{
    assert.ok(count<=3);
    assert.equal(last.role,'tool');
    assert.equal(last.tool_call_id,'call_rain_'+(count-1));
    const report=JSON.stringify(last.content);
    const failed=count===2;
    assert.ok(report.includes('25 mm should be 2.5 cm'),'Test case name missing');
    assert.ok(report.includes(failed?'# fail 1':'# fail 0'),'Missing TAP summary');
    if(failed)assert.ok(report.includes('0.25')&&report.includes('2.5'));
    console.log('回执',last.tool_call_id,failed?'0.25 ≠ 2.5，失败':'同名测试通过');
  }
  if(count===3)return {text:summary};
  // Only two fixed commands. No prompt, path or argument from the HTTP request enters the command.
  const folder=count===1?'before':'after';
  const command=root+'/node --test --test-reporter=tap '+root+'/'+folder+'/rain.test.mjs';
  return {call:{index:0,id:'call_rain_'+count,type:'function',
    function:{name:'bash',arguments:JSON.stringify({command,timeout:15})}}};
};

const local=createServer(async(req,res)=>{
  if(req.method==='GET'&&req.url==='/v1/models'){
    res.writeHead(200,{'Content-Type':'application/json'});
    res.end(JSON.stringify({object:'list',data:[{id:model,object:'model'}]}));return;
  }
  if(req.method!=='POST'||req.url!=='/v1/chat/completions'){res.writeHead(404);res.end();return}
  try{
    const parts=[];let n=0;
    for await(const chunk of req){n+=chunk.length;if(n>4*1024*1024)throw Error('Too large');parts.push(chunk)}
    const result=await inspect(JSON.parse(Buffer.concat(parts).toString('utf8')));
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache'});
    const send=(delta,finish_reason=null)=>{
      const packet={id:'chatcmpl-rain-'+count,model,object:'chat.completion.chunk',
        created:Math.floor(Date.now()/1000),choices:[{index:0,delta,finish_reason}]};
      res.write('data: '+JSON.stringify(packet)+'\n\n');
    };
    send({role:'assistant',content:''});
    if(result.call){
      const args=result.call.function.arguments;
      const cut=args.indexOf('--test')+3; // stop inside the command string
      assert.ok(cut>3&&cut<args.length);
      send({tool_calls:[{...result.call,function:{name:'bash',arguments:args.slice(0,cut)}}]});
      send({tool_calls:[{index:0,function:{arguments:args.slice(cut)}}]});
    }else send({content:result.text});
    send({},result.call?'tool_calls':'stop');
    res.end('data: [DONE]\n\n');
  }catch(e){
    if(!res.headersSent)res.writeHead(400);res.end();
    terminal.resolve(e);
  }
});
try{
  assert.match(root,/^\/tmp\/roam-rain-[a-zA-Z0-9]+$/);
  await mkdir(home,{mode:0o700});await mkdir(data,{mode:0o700});
  await symlink(process.execPath,join(root,'node'));
  for(const name of ['before','after'])await cp(at('../01-rain/'+name),join(root,name),{recursive:true});
  const test=side=>readFile(join(root,side,'rain.test.mjs'),'utf8');
  assert.equal(await test('before'),await test('after'));
  local.listen(0,'127.0.0.1');await once(local,'listening');
  const provider={baseUrl:'http://127.0.0.1:'+local.address().port+'/v1',api:'openai-completions',
    apiKey:'lab-only',models:[{id:model}]};
  await writeFile(join(data,'models.json'),JSON.stringify({providers:{rainlab:provider}}),{mode:0o600});
  live=true;const url=pi('start').match(/http:\/\/127\.0\.0\.1:\d+\/[^\s]+/)[0];
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,env});
  const context=await browser.newContext({locale:'en-US',reducedMotion:'reduce'});
  await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    return u.hostname==='127.0.0.1'||['data:','blob:'].includes(u.protocol)?r.continue():r.abort();
  });
  const p=await context.newPage();
  p.setDefaultTimeout(25000);
  const click=name=>p.getByRole('button',{name,exact:true}).first().click();
  await p.goto(url);await click('Coding');
  await p.getByLabel('Message',{exact:true}).first().fill(question);
  await click('Send');
  const error=await Promise.race([terminal.promise,p.getByText(summary,{exact:false}).first().waitFor()]);
  if(error)throw error;
  assert.equal(count,3);
  console.log('页面收到回答，1 条用户输入，3 次模型请求，2 次工具回执');
}catch(e){
  console.error(e.name,String(e.message).replace(/https?:\/\/\S+/g,'[local]').slice(0,260));process.exitCode=1;
}finally{
  if(browser)await browser.close().catch(()=>{});
  if(live){pi('stop');live=false}
  local.close();local.closeAllConnections();
  if(!live)await rm(root,{recursive:true,force:true});
}

import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('echo endpoint: discovery, bad input, one reply, streamed reply, counts only', {timeout:10000}, async t => {
  const child = spawn(process.execPath,[fileURLToPath(new URL('./station.mjs',import.meta.url)), '0']);
  t.after(() => child.kill());
  let output='';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', b => { output += b; });
  while (!output.includes('\n}\n')) await once(child.stdout,'data');
  const {baseUrl,models:[{id:model}]}=JSON.parse(output).providers.rainlab;
  assert.match(baseUrl,/^http:\/\/127\.0\.0\.1:\d+\/v1$/);
  const list=await fetch(baseUrl + '/models');
  assert.equal((await list.json()).data[0].id,model);
  const post=body=>fetch(baseUrl + '/chat/completions',{method:'POST',body:JSON.stringify(body)});
  const msg={model, messages:[{role:'user',content:'EXAMPLE-NEVER-LOG'}]};
  assert.equal((await post({})).status,400);
  const ok=await post(msg);
  assert.match((await ok.json()).choices[0].message.content,/#1/);
  const stream=await post({...msg,stream:true,tools:[{}]});
  const text=await stream.text();
  assert.match(text,/#2/);
  assert.match(text,/data: \[DONE\]/);
  assert.doesNotMatch(output,/EXAMPLE-NEVER-LOG/);
});

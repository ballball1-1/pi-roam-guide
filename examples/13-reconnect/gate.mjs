/**
 * A deterministic fixture for an isolated Pi Roam. No model, tools, disk writes
 * or outbound calls. Log counts only. The process owns the port until Ctrl+C.
 */
import { createServer } from 'node:http';
import { once } from 'node:events';

const requested = Number(process.argv[2] ?? 19327);
if (!Number.isInteger(requested) || requested < 0 || requested > 65535) {
  throw new Error('Expected a port in [0, 65535]');
}

const model = 'station-echo';
let serial = 0;

function sendJson(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(value));
}

const server = createServer(async (request, response) => {
  if (request.method === 'GET' && request.url === '/v1/models') {
    return sendJson(response, 200, {object:'list', data:[{id:model, object:'model'}]});
  }
  if (request.method !== 'POST' || request.url !== '/v1/chat/completions') {
    return sendJson(response, 404, { error: { message: 'Use /v1/chat/completions' } });
  }
  try {
    const chunks = [];
    let total = 0;
    for await (const chunk of request) {
      total += chunk.length;
      if (total > 4 * 1024 * 1024) return sendJson(response, 413, {error:{ message:'Request too large' }});
      chunks.push(chunk);
    }
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!Array.isArray(body.messages) || body.model !== model) {
      return sendJson(response, 400, {error:{message:'Check model and messages'}});
    }
    const n = ++serial;
    const tools = (body.tools ?? []).length;
    console.log(JSON.stringify({n, model, messages: body.messages.length, tools, stream: !!body.stream}));
    if(process.send){
      response.once('finish',()=>process.send('sent'));
      process.send('accepted');
      await once(process,'message');
    }
    const text = '雨量站收到请求 #' + n + '。这里只是本机回声，没有执行工具。';
    const base = {id:'chatcmpl-lab-' + n, model, created:Math.floor(Date.now()/1000)};
    if (!body.stream) {
      return sendJson(response, 200, { ...base, object:'chat.completion',
        choices:[{index:0, message:{role:'assistant',content:text},finish_reason:'stop'}] });
    }
    response.writeHead(200, {'Content-Type':'text/event-stream','Cache-Control':'no-cache'});
    function send(delta, finish_reason = null) {
      const event = {...base, object:'chat.completion.chunk', choices:[{index:0,delta,finish_reason}]};
      response.write('data: ' + JSON.stringify(event) + '\n\n');
    }
    send({role:'assistant',content:''});
    send({content:text});
    send({},'stop');
    response.end('data: [DONE]\n\n');
  } catch {
    if (!response.headersSent) sendJson(response, 400, {error:{message:'Invalid request'}});
    else response.end();
  }
});

server.listen(requested, '127.0.0.1');
await once(server, 'listening');
const baseUrl = 'http://127.0.0.1:' + server.address().port + '/v1';
const provider = {baseUrl, api:'openai-completions', apiKey:'lab-only', models:[{id:model}]};
console.log(JSON.stringify({providers:{rainlab: provider}}, null, 2));

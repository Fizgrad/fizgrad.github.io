import assert from 'node:assert/strict';
import { Script } from 'node:vm';
import { readFileSync, existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, join, extname, sep } from 'node:path';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
for (const [, source] of readFileSync(join(root, 'chat.html'), 'utf8').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) new Script(source);
console.log('PASS chat JavaScript syntax');
if (!process.argv.includes('--browser')) process.exit(0);
const output = mkdtempSync('/tmp/chat-check-');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.md': 'text/plain', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.py': 'text/plain', '.cpp': 'text/plain', '.qs': 'text/plain', '.qasm': 'text/plain', '.txt': 'text/plain' };
const server = createServer((request, response) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
  catch { response.writeHead(400); response.end(); return; }
  if (pathname.endsWith('/')) pathname += 'index.html';
  const path = resolve(root, '.' + pathname);
  if (!path.startsWith(root.endsWith(sep) ? root : root + sep) || pathname.split('/').some(part => part.startsWith('.')) || !mime[extname(path)]) {
    response.writeHead(404); response.end(); return;
  }
  try {
    const body = readFileSync(path);
    response.writeHead(200, { 'Content-Type': mime[extname(path)] + '; charset=utf-8', 'Cache-Control': 'no-store' });
    response.end(body);
  } catch { response.writeHead(404); response.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const chrome = spawn(process.env.CHROME_BIN || 'google-chrome', [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--remote-debugging-pipe',
  `--user-data-dir=${mkdtempSync('/tmp/chat-check-chrome-')}`
], { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
let nextId = 0;
let buffer = Buffer.alloc(0);
const pending = new Map();
const exceptions = [];
let chromeLog = '';
chrome.stderr.on('data', chunk => { chromeLog = (chromeLog + chunk).slice(-2000); });
chrome.stdio[4].on('data', chunk => {
  buffer = Buffer.concat([buffer, chunk]);
  let end;
  while ((end = buffer.indexOf(0)) >= 0) {
    const packet = JSON.parse(buffer.subarray(0, end).toString());
    buffer = buffer.subarray(end + 1);
    if (packet.id && pending.has(packet.id)) {
      const { resolve, reject, timer } = pending.get(packet.id);
      clearTimeout(timer); pending.delete(packet.id);
      if (packet.error) reject(new Error(JSON.stringify(packet.error)));
      else resolve(packet.result);
    }
    if (packet.method === 'Runtime.exceptionThrown') exceptions.push(packet.params.exceptionDetails);
  }
});
const cdp = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const id = ++nextId;
  const timer = setTimeout(() => { pending.delete(id); reject(new Error(`${method} timed out\n${chromeLog}`)); }, 30000);
  pending.set(id, { resolve, reject, timer });
  chrome.stdio[3].write(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }) + '\0');
});
let session;
const evaluate = async expression => {
  const result = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, session);
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
};
const waitFor = async expression => {
  const deadline = Date.now() + 30000;
  do {
    if (await evaluate(expression)) return;
    await new Promise(resolve => setTimeout(resolve, 100));
  } while (Date.now() < deadline);
  throw new Error(`Condition timed out: ${expression}`);
};
const navigate = async (path, ready) => {
  await cdp('Page.navigate', { url: origin + path }, session);
  await waitFor(ready);
};
const width = async value => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: value, height: 950, deviceScaleFactor: 1, mobile: value < 500 }, session);
};
const checkWidth = async slug => assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth + 2'), false, `${slug}: page horizontal overflow`);
const screenshot = async name => {
  const { data } = await cdp('Page.captureScreenshot', { format: 'png' }, session);
  writeFileSync(join(output, name + '.png'), Buffer.from(data, 'base64'));
};



function initMocks() {
  localStorage.setItem('lang', 'zh');
  window.__calls = [];
  window.__plans = [];
  window.__alerts = [];
  window.alert = function (message) { window.__alerts.push(message); };
  var nativeFetch = window.fetch.bind(window);
  function payload(plan) {
    return {
      choices: [{message: {content: plan.content === undefined ? 'fixture answer' : plan.content},
        text: plan.content === undefined ? 'fixture answer' : plan.content, finish_reason: plan.finish || 'stop'}],
      usage: {prompt_tokens: 4, completion_tokens: 6, total_tokens: 10}
    };
  }
  window.fetch = function (url, options) {
    options = options || {};
    if ((options.method || 'GET').toUpperCase() !== 'POST') return nativeFetch(url, options);
    var plan = window.__plans.shift() || {};
    var call = {url: String(url), body: JSON.parse(options.body), signal: options.signal};
    window.__calls.push(call);
    if (plan.kind === 'headersHold') {
      return new Promise(function (resolve) {
        call.release = function () { resolve(new Response(JSON.stringify(payload(plan)), {status: 200})); };
      });
    }
    if (plan.kind === 'abortableHeaders') {
      return new Promise(function (resolve, reject) {
        options.signal.addEventListener('abort', function () {
          call.abortObserved = true;
          reject(new DOMException('Aborted', 'AbortError'));
        }, {once: true});
        call.release = function () { resolve(new Response(JSON.stringify(payload(plan)))); };
      });
    }
    if (plan.kind === 'jsonHold') {
      return Promise.resolve({ok: true, json: function () {
        call.waitingForBody = true;
        return new Promise(function (resolve) { call.release = function () { resolve(payload(plan)); }; });
      }});
    }
    if (plan.kind === 'errorBodyHold') {
      return Promise.resolve({ok: false, status: 503, text: function () {
        call.waitingForBody = true;
        return new Promise(function (resolve) { call.release = function () { resolve('OLD_SERVER_ERROR'); }; });
      }});
    }
    if (plan.kind === 'readerHold') {
      // Ignores abort/cancel deliberately, to exercise stale callback isolation.
      var reader = {
        read: function () {
          call.waitingForRead = true;
          return new Promise(function (resolve) {
            call.deliver = function (text) {
              call.waitingForRead = false;
              resolve({done: false, value: new TextEncoder().encode(text)});
            };
          });
        },
        cancel: function () { call.readerCancelled = true; return Promise.resolve(); }
      };
      return Promise.resolve({ok: true, body: {getReader: function () { return reader; }}});
    }
    if (plan.kind === 'stream') {
      return Promise.resolve(new Response(new ReadableStream({
        start: function (controller) {
          call.write = function (value) { controller.enqueue(new TextEncoder().encode('data: ' + JSON.stringify(value) + '\n\n')); };
          call.done = function () {
            call.write({choices: [], usage: {prompt_tokens: 4, completion_tokens: 6, total_tokens: 10}});
            controller.enqueue(new TextEncoder().encode('data: [DONE]\n\n'));
            controller.close();
          };
          call.fail = function () { controller.error(new Error('fixture stream failure')); };
        },
        cancel: function () { call.readerCancelled = true; }
      }), {headers: {'Content-Type': 'text/event-stream'}}));
    }
    if (plan.kind === 'networkError') return Promise.reject(new Error('fixture network error'));
    if (plan.kind === 'httpError') return Promise.resolve(new Response('fixture HTTP error', {status: 503}));
    if (plan.kind === 'badJson') return Promise.resolve(new Response('{ invalid'));
    return Promise.resolve(new Response(JSON.stringify(payload(plan)), {headers: {'Content-Type': 'application/json'}}));
  };
}
const ready = 'typeof MermaidViewer!=="undefined" && typeof marked!=="undefined" && typeof mermaid!=="undefined" && !!document.getElementById("chat-send")';
const field = (id, value) => evaluate('document.getElementById(' + JSON.stringify(id) + ').value=' + JSON.stringify(value) + ';document.getElementById(' + JSON.stringify(id) + ').dispatchEvent(new Event("change",{bubbles:true}));');
const checkbox = (id, value) => evaluate('document.getElementById(' + JSON.stringify(id) + ').checked=' + JSON.stringify(value) + ';document.getElementById(' + JSON.stringify(id) + ').dispatchEvent(new Event("change",{bubbles:true}));');
const click = id => evaluate('document.getElementById(' + JSON.stringify(id) + ').click()');
const pause = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
const idle = () => waitFor('!document.getElementById("chat-send").disabled');
const plan = value => evaluate('window.__plans.push(' + JSON.stringify(value) + ')');
const count = () => evaluate('window.__calls.length');
const usage = () => evaluate('document.getElementById("usage-cumulative").textContent');
const assistantText = () => evaluate('document.querySelector(".chat-msg-assistant:last-child .chat-bubble")?.textContent || ""');
const send = async text => {
  const before = await count();
  await field('chat-input', text);
  await click('chat-send');
  await waitFor('window.__calls.length === ' + (before + 1));
  return before;
};
const configure = async (stream = false, mode = 'chat') => {
  await field('cfg-apikey', 'sk-local-browser-test');
  await field('cfg-mode', mode);
  await field('cfg-maxtokens', '4096');
  await checkbox('cfg-stream', stream);
  await checkbox('cfg-stream-usage', true);
  await evaluate('document.getElementById("chat-settings").classList.remove("open")');
};
const fresh = async (lang = 'zh') => {
  await navigate('/chat.html', ready);
  if (lang === 'en') await click('lang-toggle');
  await evaluate('document.fonts.ready');
  await configure();
};
const checkComposer = async label => {
  const result = await evaluate('(() => { const rect=s=>{ const r=document.querySelector(s).getBoundingClientRect(); return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,height:r.height}; }; const messages=document.querySelector(".chat-messages"); return {width:innerWidth,height:innerHeight,rootWidth:document.documentElement.scrollWidth,main:rect(".chat-main"),send:rect("#chat-send"),input:rect("#chat-input"),messagesHeight:messages.clientHeight,messagesScrollHeight:messages.scrollHeight}; })()');
  assert.ok(result.send.top >= 0 && result.send.bottom <= result.height + 1, label + ': send button clipped');
  assert.ok(result.input.bottom <= result.height + 1, label + ': input clipped');
  assert.ok(result.send.right <= result.width + 1 && result.input.left >= -1, label + ': composer horizontally clipped');
  assert.ok(result.rootWidth <= result.width + 1, label + ': horizontal page overflow');
  return result;
};
const longText = '## Longer reply\n\n' + Array(24).fill('这是一段普通说明。This paragraph keeps the conversation long enough to require vertical scrolling.').join('\n\n');
const fence = String.fromCharCode(96).repeat(3);
const richText = '# Renderer fixture\n\n' + fence + 'cpp\nstd::string name = "' + 'x'.repeat(180) + '";\n' + fence + '\n\n| ' + Array(8).fill('Long column').join(' | ') + ' |\n| ' + Array(8).fill('---').join(' | ') + ' |\n| ' + Array(8).fill('table entry').join(' | ') + ' |\n\n$$\\sum_{i=1}^N x_i = ' + Array(25).fill('x_i').join('+') + '$$\n\n' + fence + 'mermaid\nflowchart LR\nA[Start] --> B[Compile] --> C[Optimize] --> D[Execute]\n' + fence + '\n\n' + longText;
async function checkCancellation(kind) {
  await fresh();
  const streamed = kind === 'readerHold';
  await configure(streamed);
  await plan({kind, content: 'OLD_REPLY'});
  await send('OLD_USER_' + kind);
  if (streamed) {
    await waitFor('!!window.__calls[0].deliver');
    await evaluate('window.__calls[0].deliver("data: " + JSON.stringify({choices:[{delta:{content:"OLD_PARTIAL"}}]}) + "\\n\\n")');
    await waitFor('window.__calls[0].waitingForRead');
  } else if (kind !== 'headersHold' && kind !== 'abortableHeaders') {
    await waitFor('window.__calls[0].waitingForBody');
  }
  await click('cfg-clear');
  assert.equal(await evaluate('window.__calls[0].signal.aborted'), true, kind + ': fetch signal not aborted');
  if (streamed) assert.equal(await evaluate('window.__calls[0].readerCancelled'), true, 'SSE reader not cancelled');
  if (kind === 'abortableHeaders') assert.equal(await evaluate('window.__calls[0].abortObserved'), true);
  assert.equal(await evaluate('document.getElementById("chat-send").disabled'), false, kind + ': clear kept send disabled');
  assert.equal(await usage(), '0');
  assert.equal(await evaluate('document.querySelectorAll(".chat-msg").length'), 0);
  await configure(false);
  await plan({kind: 'jsonHold', content: 'NEW_REPLY'});
  await send('NEW_USER');
  await waitFor('window.__calls[1].waitingForBody');
  if (streamed) {
    await evaluate('window.__calls[0].deliver("data: " + JSON.stringify({choices:[{delta:{content:"OLD_REPLY"}}],usage:{prompt_tokens:999,completion_tokens:999,total_tokens:1998}}) + "\\n\\ndata: [DONE]\\n\\n")');
  } else {
    await evaluate('window.__calls[0].release()');
  }
  await pause(130);
  assert.equal(await evaluate('document.getElementById("chat-send").disabled'), true, kind + ': stale completion unlocked the new request');
  assert.equal(await usage(), '0', kind + ': stale usage was accumulated');
  assert.equal(await evaluate('document.getElementById("chat-messages").textContent.includes("OLD_")'), false, kind + ': stale content rendered');
  assert.equal(await evaluate('document.querySelectorAll(".chat-msg").length'), 2);
  await evaluate('window.__calls[1].release()');
  await idle();
  assert.ok((await assistantText()).includes('NEW_REPLY'));
  assert.equal(await usage(), '10');
  await plan({content: 'FOLLOWUP_REPLY'});
  await send('FOLLOWUP_USER');
  await idle();
  const history = await evaluate('window.__calls[2].body.messages.filter(m=>m.role!=="system")');
  assert.deepEqual(history.map(message => message.content), ['NEW_USER', 'NEW_REPLY', 'FOLLOWUP_USER'], kind + ': cleared history leaked into a new request');
  console.log('PASS clear isolates ' + kind + ': abort, busy state, old response/errors/timers, usage and new history');
}

try {
  const {targetId} = await cdp('Target.createTarget', {url: 'about:blank'});
  ({sessionId: session} = await cdp('Target.attachToTarget', {targetId, flatten: true}));
  await cdp('Page.enable', {}, session);
  await cdp('Runtime.enable', {}, session);
  await cdp('Page.addScriptToEvaluateOnNewDocument', {source: '(' + initMocks.toString() + ')()'}, session);
  for (const [w, h] of [[320, 844], [390, 844], [768, 1024], [769, 1024], [1440, 950], [844, 390]]) {
    await cdp('Emulation.setDeviceMetricsOverride', {width: w, height: h, deviceScaleFactor: 1, mobile: w < 500}, session);
    await cdp('Emulation.setTouchEmulationEnabled', {enabled: w < 500}, session);
    for (const lang of ['zh', 'en']) {
      await fresh(lang);
      await checkComposer(lang + ' ' + w + ' initial');
      await plan({content: longText});
      await send('long reply');
      await idle();
      let metrics = await checkComposer(lang + ' ' + w + ' long reply');
      assert.ok(metrics.messagesScrollHeight > metrics.messagesHeight, 'Long response should scroll inside message area');
      await click('cfg-clear');
      await plan({content: richText});
      await send('rich reply');
      await idle();
      await waitFor('document.querySelector(".chat-bubble .mermaid svg") && document.querySelector(".chat-bubble mjx-container")');
      await checkComposer(lang + ' ' + w + ' rich reply');
      assert.equal(await evaluate('document.querySelectorAll("mjx-merror,.mermaid .error-icon").length'), 0);
      if (w === 390 || w === 1440) await screenshot('chat-' + lang + '-' + w);
      console.log('PASS ' + lang + ' ' + w + 'x' + h + ': long paragraphs, code, table, formula, Mermaid and visible composer');
    }
  }
  await cdp('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: true}, session);
  for (const kind of ['headersHold', 'abortableHeaders', 'jsonHold', 'errorBodyHold', 'readerHold']) await checkCancellation(kind);

  await fresh('en');
  await configure(true);
  await plan({kind: 'stream'});
  await send('cancel real SSE');
  await waitFor('!!window.__calls[0].write');
  await evaluate('window.__calls[0].write({choices:[{delta:{content:"discarded stream"}}]})');
  await click('cfg-clear');
  assert.equal(await evaluate('window.__calls[0].readerCancelled && window.__calls[0].signal.aborted'), true);
  await pause(130);
  assert.equal(await usage(), '0');
  assert.equal(await evaluate('document.getElementById("chat-messages").textContent.includes("discarded stream")'), false);

  await fresh();
  for (const kind of ['networkError', 'httpError', 'badJson']) {
    await plan({kind});
    await send(kind);
    await idle();
    await waitFor('!!document.querySelector(".chat-error")');
    await click('cfg-clear');
  }
  await configure(true);
  await plan({kind: 'stream'});
  await send('normal SSE');
  await waitFor('!!window.__calls[3].write');
  await evaluate('window.__calls[3].write({choices:[{delta:{content:"streamed answer"}}]});window.__calls[3].done()');
  await idle();
  assert.ok((await assistantText()).includes('streamed answer'));
  assert.equal(await usage(), '10');
  await click('cfg-clear');
  await plan({kind: 'stream'});
  await send('interrupted SSE');
  await waitFor('!!window.__calls[4].write');
  await evaluate('window.__calls[4].write({choices:[{delta:{content:"partial answer"}}]});window.__calls[4].fail()');
  await idle();
  assert.ok((await assistantText()).includes('partial answer'));
  assert.equal(await evaluate('document.querySelectorAll(".chat-retry-btn").length'), 1);
  console.log('PASS stream cancellation/completion/interruption and network/HTTP/JSON errors');

  for (const mode of ['chat', 'prefix', 'fim']) {
    for (const stream of [false, true]) {
      await fresh('en');
      await configure(stream, mode);
      if (mode === 'prefix') await field('cfg-prefix', 'prefix ');
      if (mode === 'fim') await field('cfg-fim-suffix', 'suffix');
      await plan({kind: stream ? 'stream' : 'json', content: 'completion'});
      await send('mode fixture');
      if (stream) {
        await waitFor('!!window.__calls[0].write');
        const chunk = mode === 'fim' ? {choices: [{text: 'completion'}]} : {choices: [{delta: {content: 'completion'}}]};
        await evaluate('window.__calls[0].write(' + JSON.stringify(chunk) + ');window.__calls[0].done()');
      }
      await idle();
      assert.ok((await assistantText()).includes(mode === 'prefix' ? 'prefix completion' : 'completion'));
      const request = await evaluate('({url:window.__calls[0].url,body:window.__calls[0].body})');
      assert.equal(request.body.stream, stream);
      if (mode === 'fim') {
        assert.equal(request.body.prompt, 'mode fixture');
        assert.equal(request.body.suffix, 'suffix');
        assert.equal(request.body.messages, undefined);
        assert.ok(request.url.endsWith('/beta/completions'));
      } else if (mode === 'prefix') {
        assert.equal(request.body.messages.at(-1).prefix, true);
        assert.ok(request.url.endsWith('/beta/chat/completions'));
      } else {
        assert.ok(request.url.endsWith('/chat/completions'));
      }
    }
  }
  await fresh();
  await field('cfg-respformat', 'json_object');
  await plan({content: '{"ok":true}'});
  await send('return json');
  await idle();
  assert.ok((await assistantText()).includes('{"ok":true}'));
  await click('cfg-clear');
  await plan({content: ''});
  await send('return json');
  await idle();
  assert.equal(await evaluate('document.querySelectorAll(".chat-retry-btn").length'), 1);
  await click('cfg-clear');
  await field('cfg-mode', 'fim');
  await field('cfg-maxtokens', '4097');
  await field('chat-input', 'invalid token input');
  const callsBefore = await count();
  await click('chat-send');
  assert.equal(await count(), callsBefore, 'Invalid token count reached the API');
  assert.equal(await evaluate('document.getElementById("cfg-maxtokens").getAttribute("aria-invalid")'), 'true');
  console.log('PASS chat/prefix/FIM streaming/nonstreaming, JSON output/retry and token limits');

  assert.equal(exceptions.length, 0, JSON.stringify(exceptions));
  assert.equal(await evaluate('window.__alerts.length'), 0);
  console.log('PASS no uncaught browser errors; all POST requests used local fixtures. Screenshots: ' + output);
} catch (error) {
  console.error('Chat fixture diagnostics:', await evaluate('({url:location.href,calls:window.__calls?.length,plans:window.__plans?.length,busy:document.getElementById("chat-send")?.disabled,alerts:window.__alerts,body:document.getElementById("chat-messages")?.innerHTML.slice(-6000)})').catch(() => null));
  await screenshot('chat-failure').catch(() => {});
  console.error('Screenshots: ' + output);
  throw error;
} finally {
  chrome.kill();
  server.close();
}

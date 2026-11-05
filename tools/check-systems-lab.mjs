import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { resolve, join, extname } from 'node:path';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

const root = fileURLToPath(new URL('../', import.meta.url)).replace(/\/$/, '');
new Script(readFileSync(join(root, 'assets/js/systems-lab.js'), 'utf8'));
console.log('PASS Systems Lab JavaScript syntax');
if (!process.argv.includes('--browser')) process.exit(0);
const output = mkdtempSync('/tmp/systems-lab-check-');
const mime = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.json':'application/json','.md':'text/plain','.cpp':'text/plain','.sh':'text/plain'};
const server = createServer((request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const path = resolve(root, '.' + pathname);
    if (!path.startsWith(root + '/') || pathname.split('/').some(p => p.startsWith('.')) || !mime[extname(path)]) throw Error('404');
    response.writeHead(200, {'Content-Type':mime[extname(path)] + '; charset=utf-8','Cache-Control':'no-store'});
    response.end(readFileSync(path));
  } catch { response.writeHead(404);response.end(); }
});
await new Promise(r => server.listen(0,'127.0.0.1',r));
const origin = `http://127.0.0.1:${server.address().port}`;
const chrome = spawn('google-chrome',['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-pipe',`--user-data-dir=${mkdtempSync('/tmp/systems-lab-chrome-')}`],{stdio:['ignore','ignore','pipe','pipe','pipe']});
chrome.stderr.resume();
let nextId=0,buffer=Buffer.alloc(0),session;
const pending=new Map(), exceptions=[];
chrome.stdio[4].on('data',chunk=>{
  buffer=Buffer.concat([buffer,chunk]);let end;
  while((end=buffer.indexOf(0))>=0){
    const packet=JSON.parse(buffer.subarray(0,end));buffer=buffer.subarray(end+1);
    if(pending.has(packet.id)){const {resolve,reject,timer}=pending.get(packet.id);clearTimeout(timer);pending.delete(packet.id);packet.error?reject(Error(JSON.stringify(packet.error))):resolve(packet.result);}
    if(packet.method==='Runtime.exceptionThrown')exceptions.push(packet.params.exceptionDetails);
  }
});
const cdp=(method,params={},sessionId=session)=>new Promise((resolve,reject)=>{const id=++nextId;const timer=setTimeout(()=>{pending.delete(id);reject(Error('Timeout '+method));},25000);pending.set(id,{resolve,reject,timer});chrome.stdio[3].write(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})})+'\0');});
const evaluate=async expression=>{const result=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails));return result.result.value;};
const waitFor=async expression=>{const deadline=Date.now()+20000;do{if(await evaluate(expression))return;await new Promise(r=>setTimeout(r,80));}while(Date.now()<deadline);throw Error('Condition timed out: '+expression);};
const frames=()=>evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
const screenshot=async name=>{const {data}=await cdp('Page.captureScreenshot',{format:'png'});writeFileSync(join(output,name+'.png'),Buffer.from(data,'base64'));};
let requestedWidth = 1280;
const viewport=async(width,height=950)=>{requestedWidth=width;await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<900});await cdp('Emulation.setTouchEmulationEnabled',{enabled:width<900,maxTouchPoints:5});};
const navigate=async lang=>{await cdp('Page.navigate',{url:origin+'/systems-lab.html'});await waitFor(`document.getElementById('lab-shell')?.hidden === false && !document.getElementById('solution-code').disabled && document.getElementById('solution-code').value.length > 0`);if(await evaluate('document.documentElement.lang')!==(lang==='zh'?'zh-CN':'en'))await evaluate(`document.getElementById('lang-toggle').click()`);await frames();};
const inventory=()=>evaluate(`(() => {
  const nav = [...document.querySelectorAll('.nav a, .nav button')].map(e=>({text:e.textContent.trim(),rect:e.getBoundingClientRect().toJSON()}));
  const bad=[];
  for(const e of document.querySelectorAll('#lab-main *, .nav a, .nav button')){
    const s=getComputedStyle(e), r=e.getBoundingClientRect();
    if(!r.width||!r.height||s.visibility==='hidden'||s.display==='none')continue;
    if(r.left>=-1&&r.right<=innerWidth+1)continue;
    let scrollParent=null;
    for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){const ps=getComputedStyle(p);if(/auto|scroll/.test(ps.overflowX)&&p.scrollWidth>p.clientWidth+1){scrollParent=p.className||p.id;break;}}
    if(!scrollParent)bad.push({tag:e.tagName,id:e.id,cls:e.className,text:e.textContent.slice(0,75),left:r.left,right:r.right,width:r.width});
  }
  const cancel=document.getElementById('judge-cancel');
  return {viewport:innerWidth,rootWidth:document.documentElement.scrollWidth,nav,bad:bad.slice(0,20),shell:getComputedStyle(document.getElementById('lab-shell')).gridTemplateColumns,cancelHidden:cancel.hidden,cancelDisplay:getComputedStyle(cancel).display};
})()`);
const select = async id => {
  await evaluate(`document.querySelector('[data-problem-id="${id}"]').click()`);
  await waitFor(`!document.getElementById('solution-code').disabled`);
};
const fixture = summary => ({
  schema_version: 1, verdict: 'needs_work', score: 75, confidence: 'high', summary,
  dimensions: ['correctness','blocking_concurrency','resource_lifetime','error_protocol','api_contract'].map(id => ({
    id, label: id, applicable: true, score: 75, status: 'warning', evidence: [summary]
  })),
  findings: [{severity:'major',line:12,title:summary,explanation:summary,suggestion:summary}],
  missing_runtime_checks: [summary], positive_points: [summary], suggested_tests: [{name:summary,purpose:summary}]
});
const beginReview = async () => {
  const count = await evaluate('__reviews.length');
  await evaluate(`document.getElementById('api-key').value='sk-local-review-test';document.getElementById('judge-submit').click()`);
  await waitFor(`__reviews.length === ${count + 1}`);
  assert.equal(await evaluate(`document.getElementById('judge-submit').disabled`), true);
  return count;
};
const releaseReview = async (index, content, status=200) => {
  await evaluate(`__reviews[${index}].resolve(new Response(${JSON.stringify(JSON.stringify({choices:[{message:{content: typeof content === 'string' ? content : JSON.stringify(content)},finish_reason:'stop'}],usage:{prompt_tokens:100,completion_tokens:200,total_tokens:300}}))},{status:${status},headers:{'Content-Type':'application/json'}}))`);
  await frames();
};
const cancelHidden = async () => {
  assert.equal(await evaluate(`document.getElementById('judge-cancel').hidden && getComputedStyle(document.getElementById('judge-cancel')).display === 'none'`), true, 'Idle cancel button remains visible');
};
const assertFits = async () => {
  const result = await inventory();
  assert.ok(result.viewport <= requestedWidth + 1, 'Mobile layout viewport expanded beyond the requested width: ' + JSON.stringify(result));
  assert.ok(result.rootWidth <= result.viewport + 1, JSON.stringify(result));
  assert.deepEqual(result.bad, [], JSON.stringify(result.bad));
};
try {
  const {targetId}=await cdp('Target.createTarget',{url:'about:blank'},undefined);
  ({sessionId:session}=await cdp('Target.attachToTarget',{targetId,flatten:true},undefined));
  await cdp('Page.enable');await cdp('Runtime.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`
    localStorage.setItem('lang','zh');
    const nativeFetch=fetch.bind(window), nativeTimeout=setTimeout.bind(window);
    window.__reviews=[];window.__reviewTimers=[];window.__delayStarter=false;
    window.setTimeout=(callback,delay,...args)=>{if(delay===180000)__reviewTimers.push(callback);return nativeTimeout(callback,delay,...args);};
    window.fetch=(input,init)=>{
      const url=String(input);
      if(init && init.method==='POST') {
        if(url!=='https://api.deepseek.com/chat/completions') throw Error('Unexpected POST destination');
        // Deliberately ignore abort so stale responses exercise identity checks too.
        return new Promise((resolve,reject)=>__reviews.push({resolve,reject,signal:init.signal,body:JSON.parse(init.body)}));
      }
      if(__delayStarter && url.includes('challenges/poll-events/starter.cpp')){
        return new Promise((resolve,reject)=>{window.__starterRelease=()=>resolve(new Response('// POLL STARTER\\nstd::vector<PollResult> wait_poll_events();',{status:200}));window.__starterReject=()=>reject(Error('Starter fixture failed'));});
      }
      return nativeFetch(input,init);
    };
  `});

  // Basic mobile/desktop layout and language states.
  for (const width of [320,390,768,801,1101,1440]) {
    await viewport(width);
    for (const lang of ['zh','en']) {
      await navigate(lang);
      await assertFits();await cancelHidden();
    }
  }
  console.log('PASS bilingual layout and idle cancel visibility at 320–1440px');

  // Cached/draft paths invalidate a pending starter just like a fresh request.
  await viewport(390);await navigate('en');
  await evaluate(`document.getElementById('solution-code').value='// SELECT USER DRAFT';document.getElementById('solution-code').dispatchEvent(new Event('input'));window.__delayStarter=true;document.querySelector('[data-problem-id="poll-events"]').click()`);
  await waitFor(`typeof __starterRelease==='function'`);
  assert.equal(await evaluate(`document.getElementById('solution-code').value`),'');
  assert.equal(await evaluate(`document.getElementById('judge-submit').disabled`),true);
  await select('select-ready');
  assert.equal(await evaluate(`document.getElementById('solution-code').value`),'// SELECT USER DRAFT');
  await evaluate('__starterRelease()');await frames();
  assert.equal(await evaluate(`document.getElementById('solution-code').value`),'// SELECT USER DRAFT');
  await select('poll-events');
  assert.ok(await evaluate(`document.getElementById('solution-code').value.includes('wait_poll_events')`));
  await select('select-ready');
  assert.equal(await evaluate(`document.getElementById('solution-code').value`),'// SELECT USER DRAFT');

  // A failed stale request stays silent; an active failure still permits custom code.
  await navigate('en');
  await evaluate(`__delayStarter=true;document.querySelector('[data-problem-id="poll-events"]').click()`);
  await waitFor(`typeof __starterReject==='function'`);await select('select-ready');
  await evaluate('__starterReject()');await frames();
  assert.equal(await evaluate(`document.getElementById('judge-error').hidden`),true);
  await evaluate(`document.querySelector('[data-problem-id="poll-events"]').click()`);
  await waitFor(`document.getElementById('solution-code').disabled`);
  await evaluate('__starterReject()');
  await waitFor(`!document.getElementById('solution-code').disabled`);
  assert.equal(await evaluate(`document.getElementById('judge-error').hidden`),false);
  await evaluate(`document.getElementById('solution-code').value='// MANUAL POLL IMPLEMENTATION';document.getElementById('solution-code').dispatchEvent(new Event('input'))`);
  assert.equal(await evaluate(`document.getElementById('judge-submit').disabled`),false);
  const manual = await beginReview();
  await releaseReview(manual,fixture('Manual solution accepted'));
  await waitFor(`!document.getElementById('review-result').hidden`);
  console.log('PASS starter ownership, rapid switches, cached drafts, stale errors and manual recovery');

  // Switching tasks aborts old work. Its success/error/finally must not touch new work.
  await navigate('en');
  const old = await beginReview();
  await select('poll-events');
  assert.equal(await evaluate(`__reviews[${old}].signal.aborted`),true);
  await cancelHidden();
  const current = await beginReview();
  await releaseReview(old,''); // A stale empty response must not retry or change status.
  assert.equal(await evaluate('__reviews.length'),2);
  assert.equal(await evaluate(`document.getElementById('judge-submit').disabled`),true);
  assert.equal(await evaluate(`document.getElementById('review-result').hidden`),true);
  assert.equal(await evaluate(`document.getElementById('judge-error').hidden`),true);
  await releaseReview(current,fixture('CURRENT POLL RESULT'));
  await waitFor(`!document.getElementById('judge-submit').disabled`);
  assert.ok(await evaluate(`document.getElementById('review-result').textContent.includes('CURRENT POLL RESULT')`));
  const oldFailure = await beginReview();
  await select('select-ready');const next = await beginReview();
  await evaluate(`__reviews[${oldFailure}].reject(Error('STALE NETWORK ERROR'))`);await frames();
  assert.equal(await evaluate(`document.getElementById('judge-error').hidden`),true);
  assert.equal(await evaluate(`document.getElementById('judge-submit').disabled`),true);
  await releaseReview(next,fixture('CURRENT SELECT RESULT'));
  await waitFor(`!document.getElementById('judge-submit').disabled`);
  console.log('PASS review task identity; stale success, retry, failure and finally are isolated');

  // Cancel and timeout release the UI immediately, even if a transport ignores abort.
  const cancelled = await beginReview();
  await evaluate(`document.getElementById('lang-toggle').click()`);
  assert.equal(await evaluate(`document.getElementById('review-result').hidden`),true,'Language switch resurrected a previous review during a new request');
  await evaluate(`document.getElementById('judge-cancel').click()`);await cancelHidden();
  assert.equal(await evaluate(`document.getElementById('judge-submit').disabled`),false);
  const afterCancel = await beginReview();
  await releaseReview(cancelled,fixture('CANCELLED RESULT'));
  assert.equal(await evaluate(`document.getElementById('judge-submit').disabled`),true);
  await releaseReview(afterCancel,fixture('AFTER CANCEL RESULT'));
  await waitFor(`!document.getElementById('judge-submit').disabled`);
  const timedOut = await beginReview();
  await evaluate(`__reviewTimers.at(-1)()`);await cancelHidden();
  assert.equal(await evaluate(`__reviews[${timedOut}].signal.aborted && !document.getElementById('judge-submit').disabled`),true);
  const afterTimeout = await beginReview();
  await releaseReview(timedOut,fixture('TIMED OUT RESULT'));
  assert.equal(await evaluate(`document.getElementById('judge-submit').disabled`),true);
  await releaseReview(afterTimeout,fixture('AFTER TIMEOUT RESULT'));
  await waitFor(`!document.getElementById('judge-submit').disabled`);

  const empty = await beginReview();
  await releaseReview(empty,'');
  await waitFor(`__reviews.length === ${empty + 2}`);
  await releaseReview(empty + 1,fixture('RETRIED RESULT'));
  await waitFor(`!document.getElementById('judge-submit').disabled`);
  assert.ok(await evaluate(`document.getElementById('review-result').textContent.includes('RETRIED RESULT')`));
  console.log('PASS cancel, timeout, fresh submissions and one empty-response retry');

  const long = 'std::atomic<std::shared_ptr<ConnectionState>>::compare_exchange_weak';
  for (const width of [320,390,1440]) {
    await viewport(width);
    for (const lang of ['zh','en']) {
      await navigate(lang);
      const id = await beginReview();await releaseReview(id,fixture(long));
      await waitFor(`!document.getElementById('review-result').hidden`);
      await new Promise(resolve=>setTimeout(resolve,650));await frames();
      await assertFits();await cancelHidden();
      assert.equal(await evaluate(`document.getElementById('review-result').getBoundingClientRect().top >= document.querySelector('.nav').getBoundingClientRect().bottom`),true,'Result heading is hidden behind navigation');
      assert.equal(await evaluate(`(() => {for(const e of document.querySelectorAll('.lab-result-summary,.lab-dimension,.lab-finding'))if(e.scrollWidth>e.clientWidth+1)return false;return true;})()`),true,'Long result text overflows its card');
      await screenshot('long-result-'+width+'-'+lang);
    }
  }
  const download=await evaluate(`(async()=>{const a=document.querySelector('a[download="systems-lab-linux.sh"]');const r=await fetch(a.href);return {status:r.status,shell:(await r.text()).startsWith('#!/bin/sh')};})()`);
  assert.deepEqual(download,{status:200,shell:true});
  assert.deepEqual(exceptions,[]);
  console.log('PASS long result wrapping, heading scroll offset and runner download; screenshots: '+output);
} finally { chrome.kill();server.close(); }

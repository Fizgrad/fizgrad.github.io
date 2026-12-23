import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, join, extname, sep } from 'node:path';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
const posts = JSON.parse(readFileSync(join(root, 'blog/posts.json'), 'utf8'));
const series = posts.filter(post => post.category === 'quantum');
const slugs = new Set(posts.map(post => post.slug));
assert.equal(series.length, 16);
assert.equal(series[0].slug, 'quantum_architecture');
const documents = new Map();
for (const post of series) {
  assert.ok(post.titleEn && post.description && post.descriptionEn, `${post.slug}: missing metadata`);
  const source = readFileSync(join(root, 'blog', post.slug + '.md'), 'utf8');
  assert.ok(!source.includes('面试'), `${post.slug}: unwanted framing`);
  assert.ok(!source.includes('/home/david/'), `${post.slug}: local-only path`);
  assert.ok(source.startsWith('# ' + post.title + '\n'), `${post.slug}: title differs from metadata`);
  let fence = false;
  let chapter = 0;
  let subsection = 0;
  for (const line of source.split('\n')) {
    if (line.startsWith('```')) { fence = !fence; continue; }
    if (fence) continue;
    const heading = /^(#+) (\d+)(?:\.(\d+))?\.?(?:\s|$)/.exec(line);
    if (!heading) continue;
    const [, hashes, first, second] = heading;
    if (!second) {
      assert.equal(hashes.length, 1, `${post.slug}: chapter level ${line}`);
      assert.equal(Number(first), ++chapter, `${post.slug}: chapter sequence ${line}`);
      subsection = 0;
    } else {
      assert.equal(hashes.length, 2, `${post.slug}: subsection level ${line}`);
      assert.equal(Number(first), chapter, `${post.slug}: subsection parent ${line}`);
      assert.equal(Number(second), ++subsection, `${post.slug}: subsection sequence ${line}`);
    }
  }
  assert.equal(fence, false, `${post.slug}: unterminated code fence`);
  for (const [, href] of source.matchAll(/\]\(([^)]+)\)/g)) {
    if (href.startsWith('https://') || href.startsWith('#')) continue;
    const url = new URL(href, 'https://example.test/blog/');
    if (url.pathname === '/blog/post.html') {
      assert.ok(slugs.has(url.searchParams.get('slug')), `${post.slug}: missing article ${href}`);
    } else {
      const target = resolve(root, '.' + decodeURIComponent(url.pathname));
      assert.ok(target.startsWith(root) && existsSync(target), `${post.slug}: missing file ${href}`);
    }
  }
  documents.set(post.slug, {
    diagrams: [...source.matchAll(/^```mermaid$/gm)].length,
    formulas: [...source.matchAll(/^\$\$$/gm)].length / 2
  });
}
const overview = readFileSync(join(root, 'blog/quantum_architecture.md'), 'utf8');
for (const post of series.slice(1)) assert.ok(overview.includes('post.html?slug=' + post.slug), `Missing series index: ${post.slug}`);
const architectureSvg = readFileSync(join(root, 'assets/img/quantum-architecture.svg'), 'utf8');
assert.ok(overview.includes('](../assets/img/quantum-architecture.svg)'), 'Missing original architecture image');
assert.ok(!overview.includes('[!['), 'Architecture image should open in the viewer rather than a navigation link');
assert.match(architectureSvg, /viewBox="50 162 1700 1910"/);
for (const id of ['eyebrow', 'title', 'subtitle', 'date', 'foot1', 'foot2', 'foot3']) {
  assert.ok(!architectureSvg.includes(`id="${id}"`), `Architecture image still has header/footer: ${id}`);
}
for (const id of ['column_left', 'column_right', 'application_bg', 'programming_bg', 'compiler_bg', 'runtime_bg', 'control_bg', 'hardware_bg', 'network_bg', 'network_runtime_link']) {
  assert.ok(architectureSvg.includes(`id="${id}"`), `Architecture image missing content: ${id}`);
}
assert.ok(!/<script\b|<foreignObject\b|\son\w+\s*=/i.test(architectureSvg), 'Architecture SVG contains active content');
assert.ok(/<rect\b[^>]*fill="#08080c"[^>]*id="rect1"/.test(architectureSvg), 'Architecture canvas should match the site dark background');
assert.ok(!/(?:fill|stroke)="(?:white|#ffffff)"/i.test(architectureSvg), 'Architecture image still uses a light background');
const luminance = hex => {
  const rgb = hex.slice(1).match(/../g).map(channel => {
    const value = parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
};
for (const background of ['#08080c', '#12131c', '#191b27', '#261d15', '#111c32', '#21172f', '#2b2017', '#102629']) {
  for (const foreground of ['#e9e9f2', '#b2b8ca', '#f5b76b', '#8fb8ff', '#cda6ff', '#8adab0', '#79d9e1']) {
    const contrast = (luminance(foreground) + 0.05) / (luminance(background) + 0.05);
    assert.ok(contrast >= 4.5, `Architecture text contrast too low: ${foreground} on ${background}`);
  }
}
console.log('PASS 16 quantum articles: metadata, headings, code fences, local links, complete overview index');
if (!process.argv.includes('--browser')) process.exit(0);

const output = mkdtempSync('/tmp/quantum-blog-check-');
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
  `--user-data-dir=${mkdtempSync('/tmp/quantum-blog-chrome-')}`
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
const frames = () => evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
const pressKey = async key => {
  const code = key === ' ' ? 'Space' : key;
  const virtualKey = { Enter: 13, Escape: 27, ' ': 32 }[key];
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: virtualKey }, session);
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: virtualKey }, session);
};
const imageSnapshot = () => evaluate(`(() => {
  const wrapper = document.querySelector('.image-wrapper');
  const image = wrapper.querySelector('.diagram-image img');
  const scroll = wrapper.querySelector('.mermaid-scroll');
  return {
    width: image.getBoundingClientRect().width,
    height: image.getBoundingClientRect().height,
    scrollLeft: scroll.scrollLeft,
    scrollTop: scroll.scrollTop,
    pageY: scrollY,
    url: location.href,
    history: history.length
  };
})()`);
const checkImageRestore = async before => {
  await waitFor(`!document.querySelector('.image-wrapper.is-mermaid-page-fullscreen')`);
  await frames();
  const after = await imageSnapshot();
  for (const field of ['width', 'height', 'scrollLeft', 'scrollTop', 'pageY']) {
    assert.ok(Math.abs(after[field] - before[field]) <= 1, `Image viewer did not restore ${field}: ${before[field]} → ${after[field]}`);
  }
  assert.equal(after.url, before.url, 'Image viewer navigated away from the article');
  assert.equal(after.history, before.history, 'Image viewer changed browser history');
  assert.equal(await evaluate(`document.body.classList.contains('mermaid-page-fullscreen-open')`), false);
  assert.equal(await evaluate(`document.querySelector('#post-content .image-wrapper .diagram-image img') === window.__quantumViewerImage`), true, 'Image viewer did not return the original element to the article');
  assert.equal(await evaluate(`document.activeElement === window.__quantumViewerImage`), true, 'Image viewer did not restore focus to the triggering image');
};
const checkImageViewer = async mobile => {
  const selector = '.image-wrapper';
  await evaluate(`document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('${selector}').scrollIntoView({block:'center'});`);
  await frames();
  await evaluate(`document.querySelector('${selector} .mermaid-zoom-btn[data-zoom="in"]').click()`);
  await frames();
  await evaluate(`{
    const wrapper = document.querySelector('${selector}');
    const scroll = wrapper.querySelector('.mermaid-scroll');
    scroll.scrollLeft = 37;
    scroll.scrollTop = 41;
    window.__quantumViewerImage = wrapper.querySelector('.diagram-image img');
    window.__quantumViewerImage.focus({preventScroll:true});
  }`);
  const before = await imageSnapshot();
  await evaluate('window.__quantumViewerImage.click()');
  await waitFor(`document.querySelector('${selector}.is-mermaid-page-fullscreen') !== null`);
  await frames();
  assert.equal(await evaluate('document.fullscreenElement === null'), true, 'Image viewer requested browser fullscreen');
  assert.equal(await evaluate(`document.querySelector('${selector}.is-mermaid-page-fullscreen').contains(document.activeElement)`), true, 'Focus stayed behind the image viewer');
  assert.equal(await evaluate(`(() => { const rect = document.querySelector('${selector}').getBoundingClientRect(); return Math.abs(rect.left) < 1 && Math.abs(rect.top) < 1 && Math.abs(rect.width - innerWidth) < 1 && Math.abs(rect.height - innerHeight) < 1; })()`), true, 'Image viewer does not fill the page viewport');
  assert.equal(await evaluate('location.href'), before.url, 'Clicking the image navigated');
  assert.equal(await evaluate('history.length'), before.history, 'Clicking the image changed history');
  const fitted = await imageSnapshot();
  await evaluate(`document.querySelector('${selector} .mermaid-zoom-btn[data-zoom="in"]').click()`);
  await frames();
  const enlarged = await imageSnapshot();
  assert.ok(enlarged.width > fitted.width + 1, 'Image zoom-in did not enlarge the image');
  await evaluate(`document.querySelector('${selector} .mermaid-zoom-btn[data-zoom="out"]').click()`);
  await frames();
  const zoomedBack = await imageSnapshot();
  assert.ok(zoomedBack.width < enlarged.width - 1, 'Image zoom-out did not shrink the image');
  assert.ok(Math.abs(zoomedBack.width - fitted.width) <= 1, 'Image +/- did not restore the original fitted width');
  await screenshot(mobile ? 'quantum-image-viewer-mobile' : 'quantum-image-viewer-desktop');
  await evaluate(`document.querySelector('${selector} .mermaid-fullscreen-btn').click()`);
  await checkImageRestore(before);

  // A second opening closes via Escape and restores the same zoom and scroll state.
  const beforeEscape = await imageSnapshot();
  await evaluate('window.__quantumViewerImage.click()');
  await waitFor(`document.querySelector('${selector}.is-mermaid-page-fullscreen') !== null`);
  await frames();
  await pressKey('Escape');
  await checkImageRestore(beforeEscape);
  if (!mobile) {
    for (const key of ['Enter', ' ']) {
      await evaluate('window.__quantumViewerImage.focus({preventScroll:true})');
      const beforeKey = await imageSnapshot();
      await pressKey(key);
      await waitFor(`document.querySelector('${selector}.is-mermaid-page-fullscreen') !== null`);
      await frames();
      await pressKey('Escape');
      await checkImageRestore(beforeKey);
    }
  }
  console.log(`PASS image viewer ${mobile ? '390px mobile' : 'desktop'}: in-page opening, zoom, return/Escape, scroll/scale/focus restoration${mobile ? '' : ', Enter/Space'}`);
};
const checkImageLoading = async () => {
  assert.equal(await evaluate(`(() => {
    const fixture = document.createElement('div');
    fixture.id = 'quantum-image-fixture';
    const image = new Image();
    image.alt = 'Delayed image';
    window.__quantumDelayedImage = image;
    window.__quantumDelayedWrapper = MermaidViewer.createImage(image);
    fixture.appendChild(window.__quantumDelayedWrapper);
    document.getElementById('post-content').appendChild(fixture);
    return Array.from(fixture.querySelectorAll('button')).every(button => button.disabled);
  })()`), true, 'Image controls should wait for intrinsic dimensions');
  await evaluate(`window.__quantumDelayedImage.src = '/assets/img/avatar.png?quantum-viewer-delayed=1'`);
  await waitFor(`window.__quantumDelayedImage.complete && window.__quantumDelayedImage.naturalWidth > 0 && !window.__quantumDelayedWrapper.querySelector('.mermaid-fullscreen-btn').disabled`);
  await frames();
  assert.equal(await evaluate(`(() => {
    const wrapper = window.__quantumDelayedWrapper;
    const image = window.__quantumDelayedImage;
    const viewport = wrapper.querySelector('.mermaid-scroll');
    const rect = image.getBoundingClientRect();
    return rect.width > 0 && rect.width <= viewport.clientWidth && Math.abs(rect.width / rect.height - image.naturalWidth / image.naturalHeight) < 0.01;
  })()`), true, 'Delayed image did not fit its inline viewport');
  assert.equal(await evaluate(`document.querySelectorAll('.image-wrapper .mermaid').length`), 0, 'Images were marked as Mermaid source');
  await evaluate('MermaidViewer.render()');
  await evaluate('window.__quantumDelayedImage.click()');
  await waitFor(`window.__quantumDelayedWrapper.classList.contains('is-mermaid-page-fullscreen')`);
  await frames();
  await pressKey('Escape');
  await waitFor(`document.getElementById('quantum-image-fixture').contains(window.__quantumDelayedWrapper)`);
  await frames();

  assert.equal(await evaluate(`(() => {
    const image = new Image();
    image.alt = 'Unavailable image';
    window.__quantumBrokenImage = image;
    window.__quantumBrokenWrapper = MermaidViewer.createImage(image);
    document.getElementById('quantum-image-fixture').appendChild(window.__quantumBrokenWrapper);
    image.addEventListener('error', () => { window.__quantumImageLoadFailed = true; });
    image.src = '/assets/img/quantum-viewer-missing-fixture.png';
    return Array.from(window.__quantumBrokenWrapper.querySelectorAll('button')).every(button => button.disabled);
  })()`), true, 'Unloaded image controls should be disabled');
  await waitFor('window.__quantumImageLoadFailed === true');
  assert.equal(await evaluate(`Array.from(window.__quantumBrokenWrapper.querySelectorAll('button')).every(button => button.disabled)`), true, 'Broken image controls became interactive');
  await evaluate('window.__quantumBrokenImage.click()');
  assert.equal(await evaluate(`document.querySelector('.is-mermaid-page-fullscreen') === null`), true, 'Broken image opened an empty viewer');
  assert.equal(await evaluate(`(() => {
    const fixture = document.getElementById('quantum-image-fixture');
    const link = document.createElement('a');
    link.href = '/assets/img/avatar.png';
    link.appendChild(document.createTextNode('查看 '));
    const image = new Image();
    image.alt = 'Image with linked caption';
    image.src = '/assets/img/avatar.png';
    link.appendChild(image);
    const caption = document.createElement('em');
    caption.textContent = '图片说明';
    link.appendChild(caption);
    fixture.appendChild(link);
    MermaidViewer.attachImages(fixture);
    return fixture.textContent.includes('查看 ') && fixture.textContent.includes('图片说明')
      && image.closest('a') === null && fixture.querySelectorAll('a .mermaid-control-btn').length === 0;
  })()`), true, 'Mixed image link lost its caption or retained interactive controls inside an anchor');
  await evaluate(`document.getElementById('quantum-image-fixture').remove()`);
  console.log('PASS delayed/broken images and linked captions: readiness, inline fit, load handling, no Mermaid parsing or link navigation');
};
const checkChatMermaid = async () => {
  await width(1280);
  await navigate('/chat.html', `document.getElementById('chat-messages') && typeof window.MermaidViewer?.createDiagram === 'function' && typeof window.mermaid?.initialize === 'function'`);
  await evaluate(`(() => {
    const message = document.createElement('div');
    message.className = 'chat-msg chat-msg-assistant';
    message.id = 'quantum-chat-mermaid-fixture';
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble';
    const labels = { zoomIn: '放大图表', zoomOut: '缩小图表', fullscreen: '网页全屏查看图表', exitFullscreen: '返回正文', diagramControls: '图表控制' };
    bubble.appendChild(MermaidViewer.createDiagram('flowchart LR\\n A["Input"] --> B["Output"]', {label: key => labels[key] || key}));
    message.appendChild(bubble);
    document.getElementById('chat-messages').appendChild(message);
    mermaid.initialize(MermaidViewer.config());
    return MermaidViewer.render().then(() => MermaidViewer.refresh(bubble));
  })()`);
  await waitFor(`document.querySelector('#quantum-chat-mermaid-fixture .mermaid svg') !== null`);
  await frames();
  const initialWidth = await evaluate(`document.querySelector('#quantum-chat-mermaid-fixture .mermaid svg').getBoundingClientRect().width`);
  await evaluate(`document.querySelector('#quantum-chat-mermaid-fixture [data-zoom="in"]').click()`);
  await frames();
  assert.ok(await evaluate(`document.querySelector('#quantum-chat-mermaid-fixture .mermaid svg').getBoundingClientRect().width > ${initialWidth}`), 'Chat Mermaid zoom-in regressed');
  await evaluate(`document.querySelector('#quantum-chat-mermaid-fixture [data-zoom="out"]').click()`);
  await frames();
  assert.ok(Math.abs(await evaluate(`document.querySelector('#quantum-chat-mermaid-fixture .mermaid svg').getBoundingClientRect().width`) - initialWidth) < 1, 'Chat Mermaid zoom-out did not restore its width');
  await evaluate(`document.querySelector('#quantum-chat-mermaid-fixture .mermaid-fullscreen-btn').click()`);
  await waitFor(`document.querySelector('.is-mermaid-page-fullscreen .mermaid svg') !== null`);
  await frames();
  assert.equal(await evaluate('document.fullscreenElement === null'), true, 'Chat Mermaid requested browser fullscreen');
  await evaluate(`MermaidViewer.updateLabels(document.getElementById('chat-messages'), key => ({ zoomIn: 'Zoom in', zoomOut: 'Zoom out', fullscreen: 'Expand diagram to fill page', exitFullscreen: 'Back to document', diagramControls: 'Diagram controls' })[key] || key)`);
  assert.match(await evaluate(`document.querySelector('.is-mermaid-page-fullscreen .mermaid-fullscreen-btn').textContent`), /Back to document/);
  assert.equal(await evaluate(`document.querySelector('.is-mermaid-page-fullscreen [data-zoom="in"]').title`), 'Zoom in');
  await screenshot('quantum-chat-mermaid-expanded');
  await evaluate(`document.querySelector('.is-mermaid-page-fullscreen .mermaid-fullscreen-btn').click()`);
  await waitFor(`document.querySelector('#quantum-chat-mermaid-fixture .mermaid svg') !== null && !document.querySelector('.is-mermaid-page-fullscreen')`);
  await frames();
  assert.ok(Math.abs(await evaluate(`document.querySelector('#quantum-chat-mermaid-fixture .mermaid svg').getBoundingClientRect().width`) - initialWidth) < 1, 'Chat Mermaid did not restore its inline scale');
  assert.equal(await evaluate(`document.querySelector('#quantum-chat-mermaid-fixture .mermaid-fullscreen-btn').title`), 'Expand diagram to fill page');
  await checkWidth('Chat Mermaid');
  await evaluate(`document.getElementById('quantum-chat-mermaid-fixture').remove()`);
  console.log('PASS Chat Mermaid: rendering, zoom, page fullscreen/return, and active-viewer language labels without API calls');
};
const listReady = `document.querySelector('#blog-list')?.getAttribute('aria-busy') === 'false'`;
try {
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
  ({ sessionId: session } = await cdp('Target.attachToTarget', { targetId, flatten: true }));
  await cdp('Page.enable', {}, session);
  await cdp('Runtime.enable', {}, session);
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "localStorage.setItem('lang', 'zh');" }, session);
  await width(1280);
  await navigate('/#blog', `document.querySelector('.blog-folder[href*="category=quantum"]') !== null`);
  assert.match(await evaluate(`document.querySelector('.blog-folder[href*="category=quantum"]').textContent`), /16/);
  await evaluate(`document.querySelector('.blog-folder[href*="category=quantum"]').click()`);
  await waitFor(listReady);
  assert.equal(await evaluate(`document.querySelectorAll('.blog-article').length`), 9);
  assert.match(await evaluate(`document.querySelector('.blog-article-link').href`), /slug=quantum_architecture/);
  await evaluate(`document.getElementById('lang-toggle').click()`);
  assert.equal(await evaluate(`document.getElementById('blog-category-title').textContent`), 'Quantum Computing & Compilation');
  await evaluate(`document.getElementById('lang-toggle').click(); document.getElementById('blog-next').click()`);
  assert.equal(await evaluate(`document.querySelectorAll('.blog-article').length`), 7);
  assert.equal(await evaluate(`new URL(location.href).searchParams.get('category')`), 'quantum');
  console.log('PASS quantum folder → paginated list; bilingual category labels');

  for (const post of series) {
    const expected = documents.get(post.slug);
    await width(1280);
    await navigate('/blog/post.html?slug=' + post.slug, `document.querySelector('#post-content h1') !== null`);
    await evaluate('document.fonts.ready');
    await waitFor(`document.querySelectorAll('#post-content .mermaid svg').length === ${expected.diagrams}`);
    if (expected.formulas) await waitFor(`document.querySelectorAll('#post-content mjx-container[display="true"]').length === ${expected.formulas}`);
    assert.equal(await evaluate(`document.querySelectorAll('#post-content mjx-merror, #post-content [data-mjx-error], #post-content .mermaid .error-icon').length`), 0, `${post.slug}: math or Mermaid error`);
    assert.equal(await evaluate(`Array.from(document.querySelectorAll('#post-content .mermaid svg')).some(svg => /Syntax error in text/.test(svg.textContent))`), false);
    assert.equal(await evaluate(`new URL(document.getElementById('post-category-link').href).searchParams.get('category')`), 'quantum');
    await checkWidth(post.slug);
    if (post.slug === 'quantum_architecture') {
      await waitFor(`document.querySelector('#post-content .image-wrapper .diagram-image img')?.complete && document.querySelector('#post-content .image-wrapper .diagram-image img')?.naturalWidth > 0`);
      assert.equal(await evaluate(`document.querySelector('#post-content img').naturalWidth`), 1700);
      assert.equal(await evaluate(`document.querySelector('#post-content img').naturalHeight`), 1910);
      assert.equal(await evaluate(`document.querySelector('#post-content img').closest('a')`), null, 'Image still has a navigation link');
      await evaluate(`{
        window.__quantumAttachedImage = document.querySelector('#post-content img');
        window.__quantumAttachedWrapper = document.querySelector('#post-content .image-wrapper');
        MermaidViewer.attachImages(document.getElementById('post-content'));
        MermaidViewer.attachImages(document.getElementById('post-content'));
      }`);
      assert.equal(await evaluate(`document.querySelectorAll('#post-content .image-wrapper').length`), 1, 'Repeated image attachment duplicated the viewer');
      assert.equal(await evaluate(`document.querySelector('#post-content .image-wrapper') === window.__quantumAttachedWrapper && document.querySelector('#post-content img') === window.__quantumAttachedImage`), true, 'Repeated image attachment replaced existing elements');
      assert.equal(await evaluate(`document.querySelectorAll('#post-content .image-wrapper .mermaid-controls').length`), 1, 'Repeated image attachment duplicated controls');
      await screenshot('quantum-original-diagram-desktop');
      await checkImageViewer(false);
    }
    if (['quantum_architecture', 'quantum_ir', 'quantum_fault_tolerance'].includes(post.slug)) await screenshot(post.slug);
    if (post.slug === 'quantum_architecture') {
      await evaluate(`document.querySelector('.mermaid-wrapper:not(.image-wrapper) .mermaid-fullscreen-btn').click()`);
      await waitFor(`document.querySelector('.mermaid-wrapper:not(.image-wrapper).is-mermaid-page-fullscreen .mermaid svg') !== null`);
      assert.equal(await evaluate(`document.fullscreenElement === null`), true);
      await screenshot('quantum-overview-expanded');
      await evaluate(`document.querySelector('.is-mermaid-page-fullscreen .mermaid-fullscreen-btn').click()`);
      assert.equal(await evaluate(`document.querySelectorAll('#post-content .mermaid-wrapper').length`), expected.diagrams + 1);
    }
    for (const size of [390, 320]) {
      await width(size);
      await new Promise(resolve => setTimeout(resolve, 200));
      await checkWidth(post.slug + '@' + size);
      if (post.slug === 'quantum_architecture') {
        assert.equal(await evaluate(`{ const wrapper = document.querySelector('#post-content .image-wrapper'); const rect = wrapper.querySelector('img').getBoundingClientRect(); wrapper.getBoundingClientRect().right <= innerWidth + 1 && Math.abs(rect.width / rect.height - 1700 / 1910) < 0.01; }`), true, 'Original image is distorted or its viewer overflows on mobile');
        if (size === 390) await checkImageViewer(true);
      }
    }
    if (post.slug === 'quantum_architecture') {
      await screenshot('quantum-overview-mobile');
      await checkImageLoading();
    }
    console.log(`PASS ${post.slug}: ${expected.diagrams} diagrams, ${expected.formulas} formulas, desktop/mobile`);
  }
  await checkChatMermaid();
  // Inspect the vector asset at full size as well as its article thumbnail.
  await width(1700);
  await navigate('/assets/img/quantum-architecture.svg', `document.documentElement.tagName.toLowerCase() === 'svg'`);
  assert.equal(await evaluate(`getComputedStyle(document.getElementById('rect1')).fill`), 'rgb(8, 8, 12)');
  assert.equal(await evaluate(`getComputedStyle(document.getElementById('compiler_title')).fill`), 'rgb(205, 166, 255)');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1700, height: 1910, deviceScaleFactor: 1, mobile: false }, session);
  await screenshot('quantum-original-diagram-dark-full');
  assert.equal(exceptions.length, 0, JSON.stringify(exceptions));
  console.log('PASS no uncaught browser errors. Screenshots: ' + output);
} finally {
  chrome.kill();
  server.close();
}

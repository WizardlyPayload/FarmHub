#!/usr/bin/env node
/** Headless, read-only screen walk against UI extracted from the exact private R5 installer. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promises as fs } from 'node:fs';

const root = resolve(fileURLToPath(new URL('../../..', import.meta.url)));
const appDir = resolve(process.argv[2] || '');
const output = resolve(process.argv[3] || '');
assert.ok(isAbsolute(appDir) && isAbsolute(output), 'usage: node script.mjs <extracted-app-dir> <output-json>');
const pkg = createRequire(join(appDir, 'package.json'));
const { decodeEnvelope } = pkg('./exportEnvelope.js');
const { WebSocketServer } = pkg('ws');
const exportRoot = 'C:/Users/Graham/.codex/private-backups/farmhub-demo-20261127/exports';
const gameRoot = 'C:/Users/Graham/Documents/My Games/FarmingSimulator2025/modSettings/FS25_FarmDashboard';
const sources = [
  ['Montana PF', join(exportRoot, 'savegame18'), 'fd-5dd70e6d817d44d7-79', 'slot-b.xml'],
  ['Montana RF', join(exportRoot, 'savegame19'), 'fd-5dd70e6d817d44d7-29', 'slot-b.xml'],
  ['Riverbend PF', join(exportRoot, 'savegame3'), 'fd-5dd70e6d817d44d7-61', 'slot-b.xml'],
  ['Riverbend Base', join(exportRoot, 'savegame4'), 'fd-17e8547e5d3d0e67-3', 'slot-a.xml'],
  ['Catuaí', join(gameRoot, 'savegame17'), 'fd-5dd70e6d817d44d7-462', 'slot-a.xml'],
];
const hash = (buffer) => createHash('sha256').update(buffer).digest('hex').toUpperCase();
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const withTimeout = async (fn, label, ms = 20000) => {
  const until = Date.now() + ms;
  let last;
  while (Date.now() < until) {
    try { last = await fn(); if (last) return last; } catch (error) { last = String(error); }
    await sleep(100);
  }
  throw new Error(`${label} timed out: ${JSON.stringify(last).slice(0, 500)}`);
};
const readInputs = async () => Promise.all(sources.map(async ([name, dir, career, slot]) => {
  const activePath = join(dir, 'active.xml');
  const slotPath = join(dir, career, slot);
  const active = await fs.readFile(activePath);
  const wire = await fs.readFile(slotPath);
  const decoded = decodeEnvelope(wire, { careerId: career });
  assert.equal(decoded.status, 'valid', `${name}: ${decoded.reason}`);
  const payload = JSON.parse(decoded.payload.toString('utf8'));
  const record = decoded.record;
  assert.equal(payload.exportGeneration, record.exportGeneration, `${name}: generation mismatch`);
  const mapTitle = payload.serverInfo?.mapName || payload.serverInfo?.mapTitle || name;
  const binding = {
    bindingId: `held-${career}`, stateRevision: 1, stateStatus: 'held',
    publishedAt: new Date().toISOString(),
    exportIdentity: { careerId: record.careerId, sessionId: record.sessionId,
      publicationSequence: record.publicationSequence, exportGeneration: record.exportGeneration },
  };
  return { name, dir, activePath, activeSha256: hash(active), slotPath, slotSha256: hash(wire),
    generation: record.exportGeneration, mapTitle, payload, binding };
}));

function cdpSocket(url) {
  const socket = new WebSocket(url);
  const pending = new Map(); let id = 0;
  const listeners = [];
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(String(event.data));
    if (!message.id) { for (const listener of listeners) listener(message); return; }
    const item = pending.get(message.id);
    if (!item) return;
    pending.delete(message.id);
    if (message.error) item.reject(new Error(message.error.message));
    else item.resolve(message.result || {});
  });
  socket.addEventListener('close', () => {
    for (const item of pending.values()) item.reject(new Error('CDP closed'));
    pending.clear();
  });
  return {
    opened: new Promise((yes, no) => { socket.addEventListener('open', yes, { once: true }); socket.addEventListener('error', no, { once: true }); }),
    send(method, params = {}) { return new Promise((yes, no) => { const callId = ++id; pending.set(callId, { resolve: yes, reject: no }); socket.send(JSON.stringify({ id: callId, method, params })); }); },
    onEvent(listener) { listeners.push(listener); },
    close() { socket.close(); },
  };
}
async function evalJs(cdp, expression) {
  const result = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
  return result.result?.value;
}
async function startBrowser() {
  const profile = await fs.mkdtemp(join(tmpdir(), 'farmhub-v540-held-qa-'));
  const binary = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
  const found = (await Promise.all(binary.map(async (path) => { try { await fs.access(path); return path; } catch { return null; } }))).find(Boolean);
  assert.ok(found, 'no headless Edge/Chrome binary');
  const child = spawn(found, ['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
    '--disable-extensions','--disable-background-networking','--disable-sync','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],
    { stdio: 'ignore', windowsHide: true });
  try {
    const port = await withTimeout(async () => {
      const text = await fs.readFile(join(profile, 'DevToolsActivePort'), 'utf8');
      return Number(text.split(/\r?\n/)[0]) || null;
    }, 'headless browser port');
    const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json());
    const page = targets.find((x) => x.type === 'page' && x.webSocketDebuggerUrl);
    assert.ok(page, 'no headless browser page');
    const cdp = cdpSocket(page.webSocketDebuggerUrl);
    await cdp.opened;
    await cdp.send('Page.enable'); await cdp.send('Runtime.enable');
    await cdp.send('Network.enable'); await cdp.send('Network.setBlockedURLs', { urls: ['https://*'] });
    return { cdp, async close() {
      try { await cdp.send('Browser.close'); } catch { /* closed */ }
      cdp.close(); if (child.exitCode === null) child.kill();
      if (basename(profile).startsWith('farmhub-v540-held-qa-') && relative(tmpdir(), profile).split(/[\\/]/).length === 1) {
        try { await fs.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* released later */ }
      }
    } };
  } catch (error) { if (child.exitCode === null) child.kill(); throw error; }
}
async function startSite(inputs) {
  let selected = inputs[0]; const requests = [];
  const sockets = new WebSocketServer({ noServer: true });
  const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.png':'image/png', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.webp':'image/webp' };
  const uiDir = join(appDir, 'ui-v2');
  const server = createServer((request, response) => { void (async () => {
    const url = new URL(request.url || '/', 'http://127.0.0.1'); requests.push(url.pathname);
    const json = (value) => { response.writeHead(200, {'Content-Type':'application/json','Cache-Control':'no-store'}); response.end(JSON.stringify(value)); };
    if (url.pathname === '/api/servers') return json(inputs.map((x, i) => ({ id:String(i),name:x.name,mode:'local',mapTitle:x.mapTitle,sourceBinding:x.binding })));
    if (url.pathname === '/api/data') {
      const row = inputs[Number(url.searchParams.get('serverId'))] || selected;
      return json({ ...row.payload, sourceBinding:row.binding, luaAvailable:true, dataSource:'lua_only', xmlAvailable:false,
        mapTitle:row.mapTitle, savegameName:row.name, timestamp:new Date().toISOString(),
        dataTimestamps:{ ...(row.payload.dataTimestamps || {}), isStale:true, heldFromSnapshotAt:new Date().toISOString() } });
    }
    if (url.pathname === '/api/lan-ws-token') return json({ token:'mock-loopback-only' });
    if (url.pathname.startsWith('/api/')) return json({});
    const pathname = decodeURIComponent(url.pathname);
    const file = resolve(uiDir, `.${pathname === '/' ? '/index.html' : pathname}`);
    const rel = relative(uiDir, file);
    if (!rel || rel.startsWith('..') || isAbsolute(rel)) { response.writeHead(403); response.end(); return; }
    let content; try { content = await fs.readFile(file); } catch { response.writeHead(404); response.end(); return; }
    response.writeHead(200, {'Content-Type':mime[extname(file)] || 'application/octet-stream','Cache-Control':'no-store',
      'Content-Security-Policy':"default-src 'self' data:; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ws:; font-src 'self' data:" });
    response.end(content);
  })().catch((error) => { response.writeHead(500); response.end(String(error)); }); });
  server.on('upgrade', (request, socket, head) => {
    if (request.url !== '/') { socket.destroy(); return; }
    sockets.handleUpgrade(request, socket, head, (client) => sockets.emit('connection', client, request));
  });
  await new Promise((yes, no) => { server.once('error', no); server.listen(0,'127.0.0.1',yes); });
  return { url:`http://127.0.0.1:${server.address().port}/`, requests, select(x) { selected=x; },
    async close() { for (const c of sockets.clients) c.terminate(); await new Promise((yes) => sockets.close(yes)); await new Promise((yes) => server.close(yes)); } };
}

async function main() {
  const inputs = await readInputs();
  const entry = await fs.readFile(join(appDir,'ui-v2','index.html'));
  const entryJs = entry.toString().match(/src="(\/assets\/[^" ]+\.js)"/)?.[1];
  assert.ok(entryJs, 'missing packaged UI entry');
  const entrySha256 = hash(await fs.readFile(join(appDir,'ui-v2',`.${entryJs}`)));
  const site = await startSite(inputs); let browser;
  const all = [];
  try {
    browser = await startBrowser(); const cdp = browser.cdp;
    const browserErrors = [];
    cdp.onEvent((message) => {
      if (message.method === 'Runtime.exceptionThrown') browserErrors.push(`exception: ${message.params?.exceptionDetails?.text || 'unknown'}`);
      if (message.method === 'Runtime.consoleAPICalled' && message.params?.type === 'error')
        browserErrors.push(`console: ${(message.params?.args || []).map((arg) => arg.value ?? arg.description ?? '').join(' ').slice(0, 300)}`);
      if (message.method === 'Log.entryAdded' && message.params?.entry?.level === 'error')
        browserErrors.push(`log: ${message.params.entry.text}`);
    });
    for (let i=0; i<inputs.length; i++) {
      const input=inputs[i]; site.select(input);
      const errorsBefore = browserErrors.length;
      await cdp.send('Page.navigate',{url:'about:blank'});
      const seed = `localStorage.clear(); localStorage.setItem('farmdash_locale','en'); localStorage.setItem('farmdash_active_server_v1',${JSON.stringify(String(i))});`;
      const { identifier } = await cdp.send('Page.addScriptToEvaluateOnNewDocument',{source:seed});
      cdp.send('Page.navigate',{url:`${site.url}?qa=${i}`}).catch(() => {});
      try {
        await withTimeout(async () => evalJs(cdp, `(() => { const s=document.querySelector('.fd-topbar__save-select'); return s?.value === ${JSON.stringify(String(i))} && document.querySelectorAll('.fd-sidebar__item').length > 0; })()`), `${input.name} load`,30000);
        await sleep(800);
        const sidebar = await evalJs(cdp, `Array.from(document.querySelectorAll('.fd-sidebar__item'), (b) => ({label:b.querySelector('.fd-sidebar__label')?.textContent.trim()||b.textContent.trim(),title:b.title}))`);
        const pages=[];
        for (let n=0; n<sidebar.length; n++) {
          await evalJs(cdp, `document.querySelectorAll('.fd-sidebar__item')[${n}]?.click()`);
          await sleep(180);
          const view = await evalJs(cdp, `(() => { const main=document.querySelector('.fd-main'); const body=main?.innerText||''; return {section:main?.getAttribute('data-section'),text:body.slice(0,1800),chars:body.length,crash:/Something went wrong|Cannot read properties of|undefined is not an object/i.test(body),nan:/\\bNaN\\b|\\bundefined\\b/.test(body)}; })()`);
          pages.push({label:sidebar[n].label,...view});
        }
        const page = (section) => pages.find((row) => row.section === section)?.text || '';
        const farmMoney = Number(input.payload.farmInfo?.find((farm) => Number(farm.id ?? farm.farmId) === 1)?.money);
        const expectedMoney = Math.floor(farmMoney).toLocaleString('en-GB');
        const ownedFields = (input.payload.fields || []).filter((field) => field.isOwned === true || Number(field.ownerFarmId ?? field.farmId) === 1).length;
        const ownedChains = (input.payload.production?.chains || []).filter((chain) => Number(chain.ownerFarmId ?? chain.farmId) === 1).length;
        const valueChecks = {
          money: Number.isFinite(farmMoney) && page('economy').includes(`Current Money\n${input.name === 'Montana PF' ? '£' : ''}${expectedMoney}`),
          fields: page('fields').includes(`Total Fields\n\n${ownedFields}`),
          productions: ownedChains > 0 ? page('productions').includes(`${ownedChains} chains · Farm 1`)
            : page('productions').includes('No production chains reported'),
          orchardRows: input.name === 'Catuaí' ? page('orchards').includes('Bananas\nYour farm\nRows\n17')
            && page('orchards').includes('Coffee cherries\nYour farm\nRows\n208') : true,
          absentOptional: !sidebar.some((row) => /Production Control|Everything Constructable/.test(row.label)),
        };
        let header = null;
        if (input.name === 'Catuaí') {
          const target = async (kind) => evalJs(cdp, `(() => {
            const button = ${kind === 'bell' ? "document.querySelector('button.fd-bell')" : "Array.from(document.querySelectorAll('.fd-topbar__right button')).find(b => /Settings/i.test(b.textContent||''))"};
            if (!button) return {found:false};
            const r=button.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2;
            const hit=document.elementFromPoint(x,y);
            return {found:true,x,y,width:r.width,height:r.height,hitTag:hit?.tagName,hitClass:hit?.className?.baseVal||hit?.className||'',hitOwnButton:hit?.closest('button')===button,pointerEvents:getComputedStyle(button).pointerEvents};
          })()`);
          const click = async (position) => {
            if (!position.found) return;
            await cdp.send('Input.dispatchMouseEvent',{type:'mouseMoved',x:position.x,y:position.y});
            await cdp.send('Input.dispatchMouseEvent',{type:'mousePressed',x:position.x,y:position.y,button:'left',clickCount:1});
            await cdp.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:position.x,y:position.y,button:'left',clickCount:1});
            await sleep(250);
          };
          const dismiss = async () => {
            await cdp.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
            await cdp.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
            await sleep(180);
          };
          const settings=await target('settings'); await click(settings);
          settings.opened=await evalJs(cdp, `!!document.querySelector('.fd-settings-modal[role="dialog"]')`);
          await dismiss();
          const bell=await target('bell'); await click(bell);
          bell.opened=await evalJs(cdp, `!!document.querySelector('.fd-notification-dialog[role="dialog"]')`);
          await dismiss();
          header={settings,bell};
        }
        all.push({name:input.name,activePath:input.activePath,activeSha256:input.activeSha256,
          slotPath:input.slotPath,slotSha256:input.slotSha256,generation:input.generation,
          mapTitle:input.mapTitle,payloadCounts:{fields:input.payload.fields?.length||0,vehicles:input.payload.vehicles?.length||0,animals:input.payload.animals?.length||0,companionPages:Object.keys(input.payload.companionPages?.pages||{}).length},
          expectedValues:{farmMoney,ownedFields,ownedChains},valueChecks,
          sidebar, pages, header, consoleErrors:browserErrors.slice(errorsBefore) });
      } finally { await cdp.send('Page.removeScriptToEvaluateOnNewDocument',{identifier}); }
    }
  } finally { await browser?.close(); await site.close(); }
  const result={package:{appDir,appAsarSha256:hash(await fs.readFile(join(appDir,'..','app.asar'))),indexSha256:hash(entry),entryJs,entrySha256},
    testedAt:new Date().toISOString(),sources:all,requests:site.requests.length};
  await fs.mkdir(resolve(output,'..'),{recursive:true}); await fs.writeFile(output,JSON.stringify(result,null,2));
  console.log(JSON.stringify({output,entrySha256,sources:all.map((s)=>({name:s.name,generation:s.generation,pages:s.pages.length,
    valueChecks:s.valueChecks,consoleErrors:s.consoleErrors.length,
    fail:s.pages.filter((p)=>p.crash||p.nan||!p.chars).map((p)=>p.label)}))},null,2));
}
main().catch((error) => { console.error(error.stack||String(error)); process.exitCode=1; });

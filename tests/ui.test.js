// Test de l'interface dans le Chrome installé sur la machine, piloté par le protocole DevTools.
// Aucune dépendance : node:http sert site/, le WebSocket et fetch intégrés à Node (22+) parlent à Chrome.
// Sans Chrome, le test est sauté en local et échoue en CI. CHROME_PATH force le binaire.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { spawn, execFileSync } = require('node:child_process');

const site = path.join(__dirname, '..', 'site');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  for (const c of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
    try { return execFileSync('which', [c], { encoding: 'utf8' }).trim(); } catch {}
  }
  return null;
}

function serve() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.join(site, rel);
    if (!file.startsWith(site + path.sep) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}

async function launch(bin) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vl-chrome-'));
  const args = ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=0', `--user-data-dir=${dir}`, 'about:blank'];
  if (process.getuid && process.getuid() === 0) args.unshift('--no-sandbox');
  const proc = spawn(bin, args, { stdio: 'ignore' });
  const portFile = path.join(dir, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !fs.existsSync(portFile); i++) await new Promise(r => setTimeout(r, 100));
  const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
  const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const ws = new WebSocket(pages.find(p => p.type === 'page').webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pending = new Map(), listeners = [];
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.j(new Error(m.error.message)) : p.r(m.result); }
    else listeners.forEach(f => f(m));
  };
  const send = (method, params = {}) => new Promise((r, j) => { pending.set(++id, { r, j }); ws.send(JSON.stringify({ id, method, params })); });
  const close = () => { try { ws.close(); } catch {} proc.kill(); fs.rmSync(dir, { recursive: true, force: true }); };
  return { send, on: f => listeners.push(f), close };
}

// Exécuté dans la page ; renvoie la liste des échecs.
const scenario = async () => {
  const f = [], $ = s => document.querySelector(s), sleep = ms => new Promise(r => setTimeout(r, ms));
  const until = async (p, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (p()) return true; await sleep(50); } return false; };
  const text = () => $('#tw').textContent.trim();
  if (!await until(() => text().length > 0)) f.push('aucune phrase au chargement');
  if (!$('#ipa').textContent.includes('/')) f.push('ligne API absente');
  if ($('#ver').textContent !== window.VL.VERSION) f.push('version non affichée');
  let before = text(); $('#go').click();
  if (!await until(() => text() !== before)) f.push('Générer sans effet');
  $('#var-qc').click(); $('#all').click();
  for (const [id, v] of [['props', 3], ['orn', 4], ['den', 8]]) {
    const e = $('#' + id); e.value = v;
    e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true }));
  }
  before = text(); $('#go').click();
  if (!await until(() => text() !== before && text().length > 100)) f.push('pas de phrase longue en mode Québec');
  if (!/\d+ mots/.test($('#meta').textContent)) f.push('compte de mots absent : ' + $('#meta').textContent);
  const plus = document.querySelector('.num button[data-f="props"][data-d="1"]');
  for (let i = 0; i < 20; i++) plus.click();
  if (+$('#props').value < 23) f.push('plafond sur les propositions : ' + $('#props').value);
  return f;
};

test('interface dans Chrome', { timeout: 120000 }, async t => {
  const bin = findChrome();
  if (!bin) {
    if (process.env.CI) assert.fail('Chrome introuvable en CI');
    return t.skip('Chrome introuvable (CHROME_PATH pour le préciser)');
  }
  const server = await serve();
  const chrome = await launch(bin);
  try {
    const errors = [];
    chrome.on(m => {
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
      // Chrome demande /favicon.ico de lui-même ; la page n'en a pas, ce 404 n'est pas une erreur de la page.
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/\/favicon\.ico$/.test(m.params.entry.url || ''))
        errors.push(`${m.params.entry.text}${m.params.entry.url ? ' : ' + m.params.entry.url : ''}`);
    });
    await chrome.send('Runtime.enable'); await chrome.send('Log.enable'); await chrome.send('Page.enable');
    const loaded = new Promise(r => chrome.on(m => m.method === 'Page.loadEventFired' && r()));
    await chrome.send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/` });
    await loaded;
    const res = await chrome.send('Runtime.evaluate', { expression: `(${scenario})()`, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) assert.fail(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    assert.deepEqual(res.result.value, []);
    assert.deepEqual(errors, []);
  } finally {
    chrome.close(); server.close();
  }
});

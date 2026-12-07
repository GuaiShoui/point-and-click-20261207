// Headless end-to-end test for The Keeper's Light via Chrome DevTools
// Protocol (Node 22+ has a global WebSocket client; no extra packages).
// Drives the real UI: clicks Begin, uses the key on the logbook, reads all
// three clues, oils the lamp, enters 4-2-7 on the dial and lights it — then
// replays a wrong code on a fresh page and checks the lamp dims.
// Usage: node test-e2e.mjs  (expects the game served on http://localhost:8091
// and a chrome instance with --remote-debugging-port=9222)
const CDP = 'http://127.0.0.1:9222';

async function newTab(url) {
  const res = await fetch(`${CDP}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  if (!res.ok) throw new Error(`new tab failed: ${res.status}`);
  return res.json();
}

async function run() {
  const errors = [];
  const tab = await newTab('http://localhost:8091/');
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      errors.push(JSON.stringify(msg.params.exceptionDetails).slice(0, 500));
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300));
    }
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    const mid = ++id;
    pending.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  const evalJs = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(`JS error: ${JSON.stringify(r.result.exceptionDetails).slice(0, 400)}`);
    return r.result?.result?.value;
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  await send('Runtime.enable');
  await send('Page.enable');
  await sleep(2500); // let the game boot and paint

  const assert = (name, cond) => {
    console.log(`${cond ? 'ok  ' : 'FAIL'} - ${name}`);
    if (!cond) process.exitCode = 1;
  };

  // --- Full perfect playthrough through the real buttons.
  assert('boots with title visible', await evalJs(`!document.getElementById('title-screen').classList.contains('hidden')`));
  await evalJs(`document.getElementById('begin-btn').click()`);
  await sleep(300);
  assert('dialogue opens on start', await evalJs(`!document.getElementById('dialogue').classList.contains('hidden')`));
  await evalJs(`document.querySelector('#dialogue-choices .choice').click()`); // ask about the code
  await sleep(200);
  assert('dialogue choice moves conversation', await evalJs(`document.getElementById('dialogue-text').textContent.includes('Three places')`));
  await evalJs(`[...document.querySelectorAll('#dialogue-choices .choice')].find(b => b.textContent.includes('look around')).click()`);
  await sleep(200);

  // Locked logbook first.
  await evalJs(`[...document.querySelectorAll('#hotspots .hotspot')][0].click()`);
  await sleep(200);
  assert('logbook locked without key', await evalJs(`window.__game.state.logbookLocked === true`));
  // Select the key, use it on the logbook.
  await evalJs(`[...document.querySelectorAll('#inventory-items .item')][0].click()`);
  assert('key selected', await evalJs(`window.__game.state.selectedItem === 'key'`));
  await evalJs(`[...document.querySelectorAll('#hotspots .hotspot')][0].click()`);
  await sleep(200);
  assert('logbook unlocked', await evalJs(`window.__game.state.logbookLocked === false`));
  assert('unlock dialogue shows', await evalJs(`document.getElementById('dialogue-text').textContent.includes('logbook')`));
  await evalJs(`[...document.querySelectorAll('#dialogue-choices .choice')][0].click()`);
  await sleep(200);
  // The drawer is open now; click the book again to read it.
  await evalJs(`[...document.querySelectorAll('#hotspots .hotspot')][0].click()`);
  await sleep(200);
  assert('clue panel shows logbook', await evalJs(`document.getElementById('clue-title').textContent.includes('Logbook')`));
  assert('clue 1 recorded', await evalJs(`window.__game.state.cluesFound.logbook === true`));
  await evalJs(`document.getElementById('clue-close').click()`);
  await sleep(200);
  // Tide and lens.
  await evalJs(`[...document.querySelectorAll('#hotspots .hotspot')][1].click()`);
  await sleep(150);
  assert('tide clue recorded', await evalJs(`window.__game.state.cluesFound.tide === true`));
  await evalJs(`document.getElementById('clue-close').click()`);
  await evalJs(`[...document.querySelectorAll('#hotspots .hotspot')][2].click()`);
  await sleep(150);
  assert('lens clue recorded', await evalJs(`window.__game.state.cluesFound.lens === true`));
  await evalJs(`document.getElementById('clue-close').click()`);
  // Dry lamp refuses the dial.
  await evalJs(`[...document.querySelectorAll('#hotspots .hotspot')][3].click()`);
  await sleep(150);
  assert('dry lamp refuses dial', await evalJs(`window.__game.state.screen === 'playing' && window.__game.state.lampOiled === false`));
  // Oil it.
  await evalJs(`[...document.querySelectorAll('#inventory-items .item')][1].click()`);
  await evalJs(`[...document.querySelectorAll('#hotspots .hotspot')][3].click()`);
  await sleep(200);
  assert('lamp oiled', await evalJs(`window.__game.state.lampOiled === true`));
  // Dial opens; enter 4-2-7 with the wheel buttons.
  await evalJs(`[...document.querySelectorAll('#hotspots .hotspot')][3].click()`);
  await sleep(200);
  assert('dial screen open', await evalJs(`window.__game.state.screen === 'dial'`));
  for (let w = 0; w < 3; w += 1) {
    const target = [4, 2, 7][w];
    for (let i = 0; i < target; i += 1) {
      await evalJs(`document.querySelectorAll('.wheel')[${w}].querySelector('[data-d="1"]').click()`);
    }
  }
  await sleep(200);
  assert('dial reads 427', await evalJs(`window.__game.state.dial.join('') === '427'`));
  await evalJs(`document.getElementById('light-btn').click()`);
  await sleep(300);
  assert('perfect ending reached', await evalJs(`window.__game.state.ending === 'perfect'`));
  assert('ending screen visible', await evalJs(`!document.getElementById('ending').classList.contains('hidden')`));
  assert('ending grade shown', await evalJs(`document.getElementById('ending-grade').textContent === 'The Perfect Beam'`));

  // --- Wrong code on a fresh page dims the lamp.
  const tab2 = await newTab('http://localhost:8091/');
  const ws2 = new WebSocket(tab2.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws2.onopen = resolve; ws2.onerror = reject; });
  let id2 = 0;
  const pending2 = new Map();
  ws2.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending2.has(msg.id)) { pending2.get(msg.id)(msg); pending2.delete(msg.id); }
    else if (msg.method === 'Runtime.exceptionThrown') errors.push('page2: ' + JSON.stringify(msg.params.exceptionDetails).slice(0, 300));
  };
  const send2 = (m, p = {}) => new Promise((resolve) => { const mid = ++id2; pending2.set(mid, resolve); ws2.send(JSON.stringify({ id: mid, method: m, params: p })); });
  const eval2 = async (expr) => {
    const r = await send2('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(`page2 JS error: ${JSON.stringify(r.result.exceptionDetails).slice(0, 300)}`);
    return r.result?.result?.value;
  };
  await send2('Runtime.enable');
  await sleep(2500);
  await eval2(`document.getElementById('begin-btn').click()`);
  await eval2(`[...document.querySelectorAll('#inventory-items .item')][1].click()`);
  await eval2(`[...document.querySelectorAll('#hotspots .hotspot')][3].click()`);
  await sleep(200);
  await eval2(`[...document.querySelectorAll('#hotspots .hotspot')][3].click()`);
  await sleep(200);
  await eval2(`document.querySelectorAll('.wheel')[0].querySelector('[data-d="1"]').click()`);
  await eval2(`document.getElementById('light-btn').click()`);
  await sleep(300);
  assert('wrong code dims lamp to 2 notches', await eval2(`window.__game.state.lampNotches === 2 && window.__game.state.screen === 'playing'`));
  assert('wrong-code dialogue shows', await eval2(`!document.getElementById('dialogue').classList.contains('hidden')`));

  console.log(errors.length === 0 ? 'no console errors or exceptions in either page' : `CONSOLE ERRORS:\n${errors.join('\n')}`);
  if (errors.length > 0) process.exitCode = 1;
  ws.close();
  ws2.close();
  process.exit(process.exitCode ?? 0);
}

run().catch((e) => { console.error('E2E FAILED:', e.message); process.exit(1); });

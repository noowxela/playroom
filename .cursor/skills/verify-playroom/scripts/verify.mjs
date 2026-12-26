#!/usr/bin/env node
// Verification helper for playroom (Vite + React Three Fiber arcade).
//
//   node .cursor/skills/verify-playroom/scripts/verify.mjs launch
//   node .cursor/skills/verify-playroom/scripts/verify.mjs doctor
//   node .cursor/skills/verify-playroom/scripts/verify.mjs drive <desk|snake|pause-restart|back|checks>
//   node .cursor/skills/verify-playroom/scripts/verify.mjs cleanup
//
// Builds, serves dist/ with `vite preview` on 127.0.0.1:4400, drives it in headless Chrome (Playwright).
// Env: PORT (default 4400), PLAYWRIGHT (path to playwright index.mjs).
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../../..');
const RUN = '/tmp/verify-playroom-run';
const EV = '/tmp/verify-playroom-evidence';
const PORT = Number(process.env.PORT || 4400);
const URL_ = `http://127.0.0.1:${PORT}/`;
const [cmd, arg] = process.argv.slice(2);
const log = (...a) => console.log(...a);
const fail = (m) => { console.error('FAIL:', m); process.exitCode = 1; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const portOpen = (port) => new Promise((res) => { const s = net.connect(port, '127.0.0.1'); s.on('connect', () => { s.destroy(); res(true); }); s.on('error', () => res(false)); });

async function loadChromium() {
  const tries = [process.env.PLAYWRIGHT, 'playwright', '/workspace/verify-tools/node_modules/playwright/index.mjs'].filter(Boolean);
  for (const t of tries) {
    try {
      let spec = t;
      if (!t.startsWith('/') && !t.startsWith('file:')) { try { spec = createRequire(path.join(ROOT, 'package.json')).resolve(t); } catch {} }
      const m = await import(spec.startsWith('/') ? pathToFileURL(spec).href : spec);
      const c = m.chromium || m.default?.chromium;
      if (c) return c;
    } catch {}
  }
  throw new Error('Playwright not found; set PLAYWRIGHT=/path/to/playwright/index.mjs');
}

async function launch() {
  fs.mkdirSync(RUN, { recursive: true });
  fs.mkdirSync(EV, { recursive: true });
  const b = spawnSync('npm', ['run', 'build'], { cwd: ROOT, encoding: 'utf8' });
  fs.writeFileSync(path.join(RUN, 'build.log'), b.stdout + b.stderr);
  if (b.status !== 0) throw new Error('npm run build failed; see ' + path.join(RUN, 'build.log'));
  log('build OK (tsc --noEmit && vite build)');
  if (await portOpen(PORT)) throw new Error(`port ${PORT} busy; run cleanup or set PORT`);
  const p = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
    cwd: ROOT, detached: true, stdio: ['ignore', fs.openSync(path.join(RUN, 'preview.log'), 'w'), 'ignore'],
  });
  p.unref();
  fs.writeFileSync(path.join(RUN, 'preview.pid'), String(p.pid));
  for (let i = 0; i < 40 && !(await portOpen(PORT)); i++) await sleep(250);
  log(`vite preview pid ${p.pid} on ${URL_}`);
}

async function withPage(fn) {
  const chromium = await loadChromium();
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const rec = { consoleErrors: [], failed: [] };
  page.on('console', (m) => { if (m.type() === 'error') rec.consoleErrors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => rec.consoleErrors.push('pageerror: ' + e.message.slice(0, 200)));
  page.on('response', (r) => { if (r.status() >= 400) rec.failed.push(`${r.status()} ${r.url()}`); });
  try { return await fn(page, rec); } finally { await browser.close(); }
}
const shot = (page, name) => page.screenshot({ path: path.join(EV, `${name}.png`) });
const save = (name, data) => fs.writeFileSync(path.join(EV, `${name}.json`), JSON.stringify(data, null, 2));
const text = async (loc) => (await loc.count()) ? (await loc.first().innerText()).replace(/\s+/g, ' ').trim() : null;
async function openDesk(page) {
  await page.goto(URL_);
  await page.getByRole('button', { name: 'POWER ON' }).waitFor({ timeout: 20000 });
  await page.waitForTimeout(2500);
}
async function cartState(page) {
  return page.locator('.cart-btn').allInnerTexts().then((a) => a.map((t) => t.replace(/\s+/g, ' ').trim()));
}
async function startGame(page, title) {
  await openDesk(page);
  const cart = page.locator('.cart-btn', { hasText: title });
  if (!(await cart.innerText()).includes('Unplug')) await cart.click();
  await page.getByRole('button', { name: 'POWER ON' }).click();
  await page.locator(`section[aria-label="${title} game"]`).waitFor({ timeout: 20000 });
  await page.waitForTimeout(800);
}
const score = (page) => text(page.locator('.score-chip').first());

async function doctor() {
  if (!(await portOpen(PORT))) return fail(`nothing on ${PORT}; run launch`);
  const r = await fetch(URL_);
  log(`GET / -> ${r.status}`);
  await withPage(async (page, rec) => {
    await openDesk(page);
    const carts = await cartState(page);
    const canvas = await page.locator('canvas').count();
    log(`carts: ${JSON.stringify(carts)}; canvas: ${canvas}; slot: ${await text(page.locator('.callout').nth(1))}`);
    if (carts.length !== 3) fail('expected 3 cart buttons');
    if (rec.failed.length) log('failed requests:', rec.failed.join('; '));
    if (rec.consoleErrors.length) log('console errors:', rec.consoleErrors.join(' | '));
    await shot(page, 'doctor-desk');
  });
  if (!process.exitCode) log('doctor OK');
}

const drives = {
  async desk(page, rec) {
    await openDesk(page);
    const s0 = { carts: await cartState(page), slot: await text(page.locator('.callout').nth(1)), powerDisabled: await page.locator('.power-on').isDisabled() };
    await shot(page, 'desk-initial');
    await page.locator('.cart-btn', { hasText: 'SNAKE' }).click(); // snake is seated by default -> unplug
    await page.waitForTimeout(600);
    const s1 = { carts: await cartState(page), slot: await text(page.locator('.callout').nth(1)), powerDisabled: await page.locator('.power-on').isDisabled() };
    await page.locator('.cart-btn', { hasText: 'BREAKOUT' }).click();
    await page.waitForTimeout(600);
    const s2 = { carts: await cartState(page), slot: await text(page.locator('.callout').nth(1)), powerDisabled: await page.locator('.power-on').isDisabled() };
    await shot(page, 'desk-breakout-seated');
    const out = { initial: s0, afterUnplugSnake: s1, afterPlugBreakout: s2, consoleErrors: rec.consoleErrors };
    save('desk', out); log(JSON.stringify(out));
    if (!s1.powerDisabled) fail('POWER ON should be disabled with no cart');
    if (!/breakout/i.test(s2.slot || '')) fail('Breakout not seated');
  },
  async snake(page, rec) {
    await startGame(page, 'SNAKE');
    const before = await score(page);
    await shot(page, 'snake-start');
    await page.keyboard.press('ArrowUp');
    await page.waitForTimeout(1500);
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(2500);
    const after = await score(page);
    await shot(page, 'snake-after-moves');
    const out = { title: await text(page.locator('.game-bar-copy h2')), howTo: await text(page.locator('.game-bar-copy p').nth(1)), scoreBefore: before, scoreAfter: after, consoleErrors: rec.consoleErrors };
    save('snake', out); log(JSON.stringify(out));
  },
  async 'pause-restart'(page, rec) {
    await startGame(page, 'BLOCKS');
    const btn = page.locator('.game-actions button').first();
    const b0 = await text(btn);
    await btn.click();
    await page.waitForTimeout(300);
    const b1 = await text(btn);
    await shot(page, 'blocks-paused');
    await page.mouse.click(20, 780); // the P shortcut is ignored while a button has focus
    await page.keyboard.press('p');
    await page.waitForTimeout(300);
    const b2 = await text(btn);
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(800);
    const s1 = await score(page);
    await page.getByRole('button', { name: 'Restart' }).click();
    await page.waitForTimeout(300);
    const s2 = await score(page);
    const out = { initial: b0, afterPauseClick: b1, afterPKey: b2, scoreBeforeRestart: s1, scoreAfterRestart: s2, buttonAfterRestart: await text(btn), consoleErrors: rec.consoleErrors };
    save('pause-restart', out); log(JSON.stringify(out));
    if (!/^pause$/i.test(b0) || !/^resume$/i.test(b1) || !/^pause$/i.test(b2)) fail('pause toggle did not behave as expected');
    if (!/^score 0$/i.test(s2)) fail('restart did not reset score');
  },
  async back(page, rec) {
    await startGame(page, 'BREAKOUT');
    await page.locator('.desk-back').click();
    await page.getByRole('button', { name: 'POWER ON' }).waitFor({ timeout: 15000 });
    await page.waitForTimeout(1500);
    const desk1 = await page.locator('.desk-bar').isVisible();
    await shot(page, 'back-desk');
    await startGame(page, 'BREAKOUT');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    await page.keyboard.press('Escape'); // second Escape skips the exit animation
    await page.getByRole('button', { name: 'POWER ON' }).waitFor({ timeout: 15000 });
    const desk2 = await page.locator('.desk-bar').isVisible();
    const out = { deskAfterBackButton: desk1, deskAfterEscape: desk2, consoleErrors: rec.consoleErrors };
    save('back', out); log(JSON.stringify(out));
    if (!desk1 || !desk2) fail('did not return to the desk');
  },
  async checks() {
    const out = {};
    for (const [name, c] of [['npm test', ['npm', ['test']]], ['npm run build', ['npm', ['run', 'build']]]]) {
      const r = spawnSync(c[0], c[1], { cwd: ROOT, encoding: 'utf8' });
      out[name] = { exit: r.status, tail: (r.stdout + r.stderr).trim().split('\n').slice(-5) };
      log(`${name}: exit ${r.status}`);
      if (r.status !== 0) fail(`${name} failed`);
    }
    save('checks', out);
  },
};

async function cleanup() {
  const f = path.join(RUN, 'preview.pid');
  if (fs.existsSync(f)) { const pid = Number(fs.readFileSync(f, 'utf8')); try { process.kill(-pid, 'SIGTERM'); } catch { try { process.kill(pid, 'SIGTERM'); } catch {} } }
  await sleep(800);
  fs.rmSync(RUN, { recursive: true, force: true });
  log(`cleanup: port ${PORT} open=${await portOpen(PORT)}; evidence kept: ${fs.existsSync(EV) ? fs.readdirSync(EV).join(', ') : '(none)'}`);
}

try {
  if (cmd === 'launch') await launch();
  else if (cmd === 'doctor') await doctor();
  else if (cmd === 'cleanup') await cleanup();
  else if (cmd === 'drive' && drives[arg]) {
    if (arg === 'checks') await drives.checks();
    else await withPage((p, rec) => drives[arg](p, rec));
    if (!process.exitCode) log(`drive ${arg} OK`);
  } else { console.error('usage: verify.mjs launch | doctor | drive <desk|snake|pause-restart|back|checks> | cleanup'); process.exitCode = 2; }
} catch (e) { fail(e.stack || e.message); }

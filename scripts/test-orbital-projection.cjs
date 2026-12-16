/* SsET 13 Orbital Projection — browser acceptance and visual QA.
 *
 * Start the production server first (npm run build && npm run start -- --port 3100), then:
 *   node scripts/test-orbital-projection.cjs
 * Env: OP_BASE_URL (default http://127.0.0.1:3100), OP_QA_DIR (full screenshot set, default
 * /private/tmp/orbital-projection-qa), OP_EVIDENCE_DIR (results JSON and contact sheets committed with the
 * docs, default docs/orbital-projection/evidence), OP_QA_VIEWPORTS (comma list: desktop,laptop,phone; the tablet check always runs).
 *
 * Every number written to the results file is measured in this run; nothing is filled in by hand.
 */
const BASE = process.env.OP_BASE_URL || 'http://127.0.0.1:3100';
const ROUTE = '/space/human-spaceflight/projects/orbital-projection-screen';
const GA = /googletagmanager\.com|google-analytics\.com/;

async function main() {
  const [{ default: assert }, fs, { default: path }, { chromium }, { spawn }, { readFileSync }] = await Promise.all([
    import('node:assert/strict'), import('node:fs/promises'), import('node:path'), import('playwright'), import('node:child_process'), import('node:fs'),
  ]);
  const ROOT = path.resolve(__dirname, '..');
  const OUT = process.env.OP_QA_DIR || '/private/tmp/orbital-projection-qa';
  const EVIDENCE = process.env.OP_EVIDENCE_DIR || path.join(ROOT, 'docs/orbital-projection/evidence');
  await fs.mkdir(OUT, { recursive: true });
  await fs.mkdir(EVIDENCE, { recursive: true });

  // Scene titles from the source, so the check follows the content.
  const src = readFileSync(path.join(ROOT, 'src/components/orbital-projection/experience/scenes.ts'), 'utf8');
  const SCENES = [...src.matchAll(/id: "([a-z0-9-]+)", act: \d+, chapter: \d+, title: "([^"]+)"/g)].map((m) => ({ id: m[1], title: m[2] }));
  assert.equal(SCENES.length, 30, 'scenes.ts should define 30 scenes');

  const VIEWPORTS = {
    desktop: { size: { width: 1440, height: 900 }, dpr: 2, mobile: false },
    laptop: { size: { width: 1280, height: 800 }, dpr: 2, mobile: false },
    phone: { size: { width: 390, height: 844 }, dpr: 3, mobile: true },
    tablet: { size: { width: 768, height: 1024 }, dpr: 2, mobile: true },
  };
  const wanted = (process.env.OP_QA_VIEWPORTS || 'desktop,laptop,phone').split(',').filter((v) => VIEWPORTS[v]); // scene sweeps; the tablet gets its own check below

  const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const results = { startedUtc: new Date().toISOString(), base: BASE, tests: [], audits: [], scenes: {}, perf: {}, sync: {}, environment: {} };
  const errors = [];
  const shots = {};

  const test = async (name, fn) => {
    const t0 = Date.now();
    try {
      await fn();
      results.tests.push({ name, status: 'pass', ms: Date.now() - t0 });
      console.log(`PASS ${name}`);
    } catch (e) {
      results.tests.push({ name, status: 'fail', ms: Date.now() - t0, error: String(e && e.message || e).slice(0, 600) });
      console.log(`FAIL ${name}\n  ${String(e && e.message || e).split('\n').slice(0, 6).join('\n  ')}`);
    }
  };

  const newContext = (vp, extra = {}) => browser.newContext({ viewport: vp.size, deviceScaleFactor: vp.dpr, isMobile: vp.mobile, hasTouch: vp.mobile, acceptDownloads: true, ...extra });
  const newPage = async (ctx, tag) => {
    const page = await ctx.newPage();
    await page.route(GA, (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    page.on('pageerror', (e) => errors.push({ tag, kind: 'pageerror', text: e.message.slice(0, 300) }));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push({ tag, kind: 'console', text: m.text().slice(0, 300) });
    });
    return page;
  };
  const ready = async (page) => {
    await page.waitForFunction(() => globalThis.__orbitalProjection?.renderer?.stats.fps > 0, null, { timeout: 45000 });
    await page.waitForFunction(() => (globalThis.__orbitalProjection?.textures?.dayWidth ?? 1) > 1, null, { timeout: 45000 }).catch(() => {});
  };
  const stats = (page) => page.evaluate(() => {
    const s = globalThis.__orbitalProjection.renderer.stats;
    return { fps: s.fps, frameMs: +s.frameMs.toFixed(2), calls: s.calls, triangles: s.triangles, views: s.views, pixels: s.pixels };
  });

  // In-page layout audit: clipped text, controls past the screen edge, overlapping floating panels,
  // horizontal page overflow.
  const audit = (page, where) => page.evaluate((where) => {
    const vis = (el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
    };
    const root = document.querySelector('[class*="__frame"]') || document.body;
    const clipped = [];
    for (const el of root.querySelectorAll('h1,h2,h3,h4,p,span,strong,button,dt,dd,td,th,label,li,a')) {
      if (!vis(el) || el.children.length > 3) continue;
      const s = getComputedStyle(el);
      const text = (el.textContent || '').trim();
      if (!text) continue;
      const hiddenX = s.overflowX === 'hidden' || s.overflowX === 'clip';
      if (hiddenX && s.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 2) clipped.push(text.slice(0, 60));
    }
    // Controls pushed partly past the left or right edge of the screen (not inside a sideways scroller).
    const inScroller = (el) => {
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
        const o = getComputedStyle(a).overflowX;
        if ((o === 'auto' || o === 'scroll') && a.scrollWidth > a.clientWidth + 1) return true;
      }
      return false;
    };
    for (const el of root.querySelectorAll('button,a,input,select,[role="tab"]')) {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      if (r.width < 2 || r.height < 2 || s.display === 'none' || s.visibility === 'hidden' || r.bottom <= 0 || r.top >= innerHeight) continue;
      if ((r.left < -1 || r.right > innerWidth + 1) && !inScroller(el)) clipped.push(`off-screen control: ${(el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 40)}`);
    }
    // CSS-module class names are "<file>__<hash>__<name>"; the panel's name is the part after the last "__".
    const NAMES = ['xpRail', 'xpCard', 'xpInstr', 'xpBar', 'demo', 'top', 'bnav', 'engTabs', 'engSide', 'engInspector', 'opCol', 'wallWrap'];
    const nameOf = (el) => [...el.classList].map((c) => c.split('__').pop()).find((n) => NAMES.includes(n));
    const panels = [...root.querySelectorAll('[class]')]
      .filter((el) => nameOf(el) && vis(el) && !el.parentElement.closest('[class*="__demo"],[class*="__xpCard"],[class*="__xpRail"]'))
      .map((el) => ({ name: nameOf(el), r: el.getBoundingClientRect() }));
    const overlaps = [];
    for (let i = 0; i < panels.length; i++)
      for (let j = i + 1; j < panels.length; j++) {
        const a = panels[i].r, b = panels[j].r;
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (w > 4 && h > 4 && panels[i].name !== panels[j].name) overlaps.push(`${panels[i].name} × ${panels[j].name} (${Math.round(w)}×${Math.round(h)})`);
      }
    const overflowX = document.documentElement.scrollWidth > innerWidth + 1;
    return { where, panels: panels.map((p) => p.name), clipped: [...new Set(clipped)].slice(0, 12), overlaps, overflowX };
  }, where);

  const record = async (page, file, where) => {
    const a = await audit(page, where);
    results.audits.push(a);
    await page.screenshot({ path: path.join(OUT, file), type: 'jpeg', quality: 78 });
    return a;
  };

  // ───────────────────────── 30 scenes at each viewport
  for (const name of wanted) {
    const vp = VIEWPORTS[name];
    await test(`Experience: 30 scenes render and audit clean at ${name} ${vp.size.width}×${vp.size.height}`, async () => {
      const ctx = await newContext(vp);
      const page = await newPage(ctx, `scenes-${name}`);
      const res = await page.goto(`${BASE}${ROUTE}#experience/scene-01`);
      assert.equal(res.status(), 200);
      await ready(page);
      await page.getByRole('button', { name: 'Free', exact: true }).click();
      shots[name] = [];
      results.scenes[name] = [];
      const bad = [];
      for (let i = 0; i < SCENES.length; i++) {
        if (i > 0) await page.getByRole('button', { name: 'Next scene' }).click();
        await page.waitForTimeout(2800);
        const title = (await page.locator('#xp-title').innerText()).trim();
        if (title !== SCENES[i].title) bad.push(`scene ${i + 1}: title "${title}"`);
        const file = `${name}-scene-${String(i + 1).padStart(2, '0')}.jpg`;
        const a = await record(page, file, `${name} scene ${i + 1}`);
        if (a.clipped.length || a.overlaps.length || a.overflowX) bad.push(`scene ${i + 1}: ${JSON.stringify({ clipped: a.clipped, overlaps: a.overlaps, overflowX: a.overflowX })}`);
        shots[name].push(file);
        results.scenes[name].push({ scene: i + 1, id: SCENES[i].id, ...(await stats(page)) });
      }
      if (name === 'desktop') {
        results.environment = await page.evaluate(() => {
          const gl = document.createElement('canvas').getContext('webgl2');
          const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
          return { userAgent: navigator.userAgent, gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown', dpr: devicePixelRatio, viewport: [innerWidth, innerHeight] };
        });
      }
      await ctx.close();
      assert.deepEqual(bad, []);
    });
  }

  // ───────────────────────── engineering
  const desktop = VIEWPORTS.desktop;
  await test('Engineering: eight sections, hardware tools and the 11-tab inspector', async () => {
    const ctx = await newContext(desktop);
    const page = await newPage(ctx, 'engineering');
    await page.goto(`${BASE}${ROUTE}#engineering/hardware/PJ`);
    await ready(page);
    await page.waitForTimeout(1500);
    const tabs = ['Hardware', 'Facility', 'Connectivity', 'Optics lab', 'Experiments', 'EoI traceability', 'Verification', 'References'];
    const bad = [];
    for (const t of tabs) {
      await page.getByRole('tab', { name: t, exact: true }).click();
      await page.waitForTimeout(t === 'Facility' ? 3000 : 1400);
      const a = await record(page, `desktop-eng-${t.toLowerCase().replace(/\W+/g, '-')}.jpg`, `engineering ${t}`);
      if (a.clipped.length || a.overlaps.length || a.overflowX) bad.push(`${t}: ${JSON.stringify(a)}`);
    }
    await page.getByRole('tab', { name: 'Hardware', exact: true }).click();
    await page.waitForTimeout(1200);
    const inspectorTabs = ['Overview', 'Construction', 'Function', 'Specifications', 'Interfaces', 'Physics', 'Mathematics', 'Behaviour', 'Failure Modes', 'Verification', 'References'];
    for (const t of inspectorTabs) {
      const b = page.locator('[class*="__engInspector"]').getByRole('tab', { name: t, exact: true });
      await b.click();
      assert.equal(await b.getAttribute('aria-selected'), 'true', `inspector tab ${t}`);
    }
    for (const tool of ['X-ray', 'Cutaway', 'Measure']) {
      await page.getByRole('button', { name: tool, exact: true }).click();
      await page.waitForTimeout(500);
    }
    await record(page, 'desktop-eng-hardware-tools.jpg', 'hardware tools');
    await ctx.close();
    assert.deepEqual(bad, []);
  });

  // ───────────────────────── operate: faults, recording, replay, display clients, relay
  await test('Operate: fault injection drives clients STALE/LOST and recovery resynchronises', async () => {
    const ctx = await newContext(desktop);
    const page = await newPage(ctx, 'operate');
    await page.goto(`${BASE}${ROUTE}#operate`);
    await ready(page);
    await page.waitForTimeout(2500);
    for (const l of ['Single', 'Dual', 'EVA focus', 'Overview', 'Quad']) {
      await page.getByRole('group', { name: 'Wall layout' }).getByRole('button', { name: l, exact: true }).click();
      await page.waitForTimeout(700);
      if (l === 'EVA focus' || l === 'Quad') await record(page, `desktop-operate-${l.toLowerCase().replace(/\W+/g, '-')}.jpg`, `operate ${l}`);
    }
    const links = () => page.evaluate(() => {
      const rt = globalThis.__orbitalProjection;
      return Object.fromEntries([...rt.tiles.values()].map((t) => [t.client.profile, t.client.link()]));
    });
    const t0 = Date.now();
    await page.getByRole('button', { name: 'Unplug RN-3 network' }).click();
    let stale = null, lost = null;
    while (Date.now() - t0 < 9000) {
      const l = await links();
      if (stale === null && l.forward === 'stale') stale = Date.now() - t0;
      if (lost === null && l.forward === 'lost') { lost = Date.now() - t0; break; }
      await page.waitForTimeout(100);
    }
    assert(lost !== null, 'forward client should reach LOST');
    const during = await links();
    assert.equal(during.nadir, 'ok', 'nadir is on another render node and stays live');
    await record(page, 'desktop-operate-fault-net-rn3.jpg', 'operate fault');
    const t1 = Date.now();
    await page.getByRole('button', { name: 'Restore all' }).click();
    let back = null;
    while (Date.now() - t1 < 6000) {
      const l = await links();
      if (l.forward === 'ok' && l.aft === 'ok') { back = Date.now() - t1; break; }
      await page.waitForTimeout(50);
    }
    assert(back !== null, 'forward and aft should resynchronise');
    results.sync.faultNetRn3 = { msToStale: stale, msToLost: lost, msToRecover: back, unaffected: during.nadir };
    await ctx.close();
  });

  await test('Operate: recording, JSON and CSV export, replay', async () => {
    const ctx = await newContext(desktop);
    const page = await newPage(ctx, 'recording');
    await page.goto(`${BASE}${ROUTE}#operate`);
    await ready(page);
    await page.getByRole('button', { name: 'Record', exact: true }).click();
    await page.getByRole('button', { name: '10×', exact: true }).click();
    await page.waitForTimeout(3200);
    await page.getByRole('button', { name: 'Stop', exact: true }).click();
    const [dj] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'JSON', exact: true }).click()]);
    const rec = JSON.parse(await fs.readFile(await dj.path(), 'utf8'));
    assert.equal(rec.schema, 'sset13-recording');
    assert(rec.samples.length >= 5, 'samples recorded');
    assert(rec.durationS > 2.5);
    const [dc] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'CSV', exact: true }).click()]);
    const csv = await fs.readFile(await dc.path(), 'utf8');
    // Samples table, a blank line, then the event log.
    const [sampleTable, eventTable = ''] = csv.split('\n\n');
    const lines = sampleTable.trim().split('\n');
    assert(lines[0].includes('met'), 'CSV header');
    assert.equal(lines.length - 1, rec.samples.length);
    assert(eventTable.startsWith('event_t,met,kind,text'), 'CSV event log');
    assert.equal(eventTable.trim().split('\n').length - 1, rec.events.length);
    await page.getByRole('button', { name: 'Replay', exact: true }).click();
    await page.getByRole('status').filter({ hasText: 'REPLAY' }).waitFor();
    await page.waitForTimeout(1200);
    await record(page, 'desktop-operate-replay.jpg', 'operate replay');
    await page.getByRole('button', { name: 'Exit replay' }).click();
    results.sync.recording = { durationS: +rec.durationS.toFixed(2), samples: rec.samples.length, events: rec.events.length, csvRows: lines.length - 1 };
    await ctx.close();
  });

  await test('Display client in its own window joins over BroadcastChannel and follows the mission clock', async () => {
    const ctx = await newContext(desktop);
    const page = await newPage(ctx, 'console');
    await page.goto(`${BASE}${ROUTE}#operate`);
    await ready(page);
    const disp = await newPage(ctx, 'display');
    const t0 = Date.now();
    await disp.goto(`${BASE}${ROUTE}?client=display&profile=zenith`);
    await disp.waitForFunction(() => globalThis.__orbitalDisplay?.client.link() === 'ok', null, { timeout: 20000 });
    const joinMs = Date.now() - t0;
    await page.waitForTimeout(3000);
    const id = await disp.evaluate(() => globalThis.__orbitalDisplay.client.id);
    const samples = [];
    for (let i = 0; i < 10; i++) {
      samples.push(await page.evaluate((id) => {
        const rt = globalThis.__orbitalProjection;
        const c = rt.host.clients.get(id);
        return c ? { link: rt.host.link(c, rt.engine.now()), transport: c.transport, alignMs: rt.host.alignmentMs(c), offsetMs: c.status?.offsetMs, rttMs: c.status?.rttMs, ageMs: c.status?.stateAgeMs, hz: c.status?.updateHz, fps: c.status?.fps } : null;
      }, id));
      await page.waitForTimeout(500);
    }
    assert(samples.every((s) => s && s.transport === 'broadcast' && s.link === 'connected'));
    await disp.screenshot({ path: path.join(OUT, 'desktop-display-client-zenith.jpg'), type: 'jpeg', quality: 78 });
    // Emulated 300 ms delay, then a link-down, then recovery.
    await page.evaluate((id) => globalThis.__orbitalProjection.setImpairment(id, { delayMs: 300, jitterMs: 0, drop: 0, down: false }), id);
    await page.waitForTimeout(2500);
    const delayed = await disp.evaluate(() => globalThis.__orbitalDisplay.client.status().stateAgeMs);
    await page.evaluate((id) => globalThis.__orbitalProjection.setImpairment(id, { delayMs: 0, jitterMs: 0, drop: 0, down: true }), id);
    await disp.waitForFunction(() => globalThis.__orbitalDisplay.client.link() === 'lost', null, { timeout: 8000 });
    await disp.screenshot({ path: path.join(OUT, 'desktop-display-client-lost.jpg'), type: 'jpeg', quality: 78 });
    const t1 = Date.now();
    await page.evaluate((id) => globalThis.__orbitalProjection.setImpairment(id, { delayMs: 0, jitterMs: 0, drop: 0, down: false }), id);
    await disp.waitForFunction(() => globalThis.__orbitalDisplay.client.link() === 'ok', null, { timeout: 8000 });
    const recoverMs = Date.now() - t1;
    const notes = await disp.evaluate(() => globalThis.__orbitalDisplay.client.events.map((e) => e.text));
    // Close as a person does (unload events run), not as a crash.
    await disp.close({ runBeforeUnload: true });
    await page.waitForTimeout(800);
    const closed = await page.evaluate((id) => globalThis.__orbitalProjection.host.clients.get(id)?.closed ?? null, id);
    const al = samples.map((s) => s.alignMs).filter((x) => x !== null && x !== undefined);
    results.sync.broadcastClient = {
      joinMs, recoverAfterLinkDownMs: recoverMs, stateAgeWithEmulated300msDelayMs: delayed, closedOnWindowClose: closed,
      alignmentMs: al.length ? { min: +Math.min(...al).toFixed(2), max: +Math.max(...al).toFixed(2), samples: al.length } : null,
      offsetMs: samples.map((s) => s.offsetMs), rttMs: samples.map((s) => s.rttMs), updateHz: samples.map((s) => s.hz), clientFps: samples.map((s) => s.fps), clientNotes: notes,
    };
    assert(delayed >= 250, `state age with a 300 ms emulated delay: ${delayed}`);
    assert.equal(closed, true);
    await ctx.close();
  });

  await test('Display client on a separate browser context joins through the local WebSocket relay', async () => {
    const port = 8791;
    const relay = spawn(process.execPath, [path.join(ROOT, 'scripts/orbital-projection-sync-relay.mjs'), '--port', String(port), '--host', '127.0.0.1'], { stdio: ['ignore', 'pipe', 'pipe'] });
    try {
      await new Promise((r) => relay.stdout.once('data', r));
      const ctx = await newContext(desktop);
      const page = await newPage(ctx, 'relay-console');
      await page.goto(`${BASE}${ROUTE}#operate`);
      await ready(page);
      await page.getByRole('textbox', { name: 'Local relay address' }).fill(`ws://127.0.0.1:${port}`);
      await page.getByRole('button', { name: 'Connect', exact: true }).click();
      await page.getByText('Connected', { exact: true }).waitFor({ timeout: 8000 });
      // A separate context shares no BroadcastChannel with the console: only the relay connects them.
      const ctx2 = await newContext(desktop);
      const disp = await newPage(ctx2, 'relay-display');
      const t0 = Date.now();
      await disp.goto(`${BASE}${ROUTE}?client=display&profile=forward&relay=${encodeURIComponent(`ws://127.0.0.1:${port}`)}`);
      await disp.waitForFunction(() => globalThis.__orbitalDisplay?.client.link() === 'ok', null, { timeout: 20000 });
      const joinMs = Date.now() - t0;
      await page.waitForTimeout(3000);
      // Steady state, from the display's own status: six samples 0.5 s apart after a 3 s settle.
      const steady = [];
      for (let k = 0; k < 6; k++) {
        steady.push(await disp.evaluate(() => { const s = globalThis.__orbitalDisplay.client.status(); return { hz: s.updateHz, rttMs: s.rttMs, offsetMs: s.offsetMs, stateAgeMs: s.stateAgeMs, fps: s.fps, link: s.link }; }));
        await page.waitForTimeout(500);
      }
      const id = await disp.evaluate(() => globalThis.__orbitalDisplay.client.id);
      const rec = await page.evaluate((id) => {
        const rt = globalThis.__orbitalProjection;
        const c = rt.host.clients.get(id);
        return c ? { transport: c.transport, link: rt.host.link(c, rt.engine.now()), alignMs: rt.host.alignmentMs(c), offsetMs: c.status?.offsetMs, rttMs: c.status?.rttMs, hz: c.status?.updateHz } : null;
      }, id);
      assert(rec && rec.transport === 'socket' && rec.link === 'connected', JSON.stringify(rec));
      const health = await (await fetch(`http://127.0.0.1:${port}/health`)).json();
      await disp.screenshot({ path: path.join(OUT, 'desktop-display-client-relay-forward.jpg'), type: 'jpeg', quality: 78 });
      results.sync.relayClient = { joinMs, ...rec, steady, relay: health, note: 'Both clients on one machine (loopback); LAN timing not measured here.' };
      assert(steady.every((x) => x.link === 'ok'), `relay display link: ${JSON.stringify(steady)}`);
      await ctx2.close();
      await ctx.close();
    } finally {
      relay.kill('SIGINT');
    }
  });

  // ───────────────────────── executive demo
  await test('Executive demo: ten live steps without covering the workspace', async () => {
    const ctx = await newContext(desktop);
    const page = await newPage(ctx, 'demo');
    await page.goto(`${BASE}${ROUTE}#demo`);
    await ready(page);
    const bad = [];
    for (let i = 0; i < 10; i++) {
      await page.waitForTimeout(i === 4 || i === 5 ? 3500 : 2600);
      const a = await record(page, `desktop-demo-${String(i + 1).padStart(2, '0')}.jpg`, `demo step ${i + 1}`);
      if (a.clipped.length || a.overlaps.length) bad.push(`step ${i + 1}: ${JSON.stringify(a)}`);
      if (i < 9) await page.getByRole('button', { name: 'Next step' }).click();
    }
    await ctx.close();
    assert.deepEqual(bad, []);
  });

  // ───────────────────────── opening, theme, phone modes
  await test('Opening and light theme', async () => {
    const ctx = await newContext(desktop);
    const page = await newPage(ctx, 'hero');
    await page.goto(`${BASE}${ROUTE}`);
    await ready(page);
    await page.waitForTimeout(2500);
    assert.equal(await page.locator('h1').count(), 2, 'site h1 (sr-only) and the opening title');
    await record(page, 'desktop-opening.jpg', 'opening');
    await page.getByRole('button', { name: 'Enter Experience' }).click();
    await page.getByRole('button', { name: 'Display settings' }).click();
    await page.getByRole('button', { name: 'Light', exact: true }).click();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(2500);
    await record(page, 'desktop-light-experience.jpg', 'light experience');
    await page.getByRole('button', { name: 'Engineering' }).first().click();
    await page.waitForTimeout(2000);
    await record(page, 'desktop-light-engineering.jpg', 'light engineering');
    await ctx.close();
  });

  if (wanted.includes('phone')) {
    await test('Phone: opening, engineering and operate fit the screen', async () => {
      const ctx = await newContext(VIEWPORTS.phone);
      const page = await newPage(ctx, 'phone');
      const bad = [];
      for (const [hash, file] of [['', 'phone-opening.jpg'], ['#engineering/hardware/PJ', 'phone-engineering.jpg'], ['#engineering/requirements', 'phone-requirements.jpg'], ['#operate', 'phone-operate.jpg']]) {
        await page.goto(`${BASE}${ROUTE}${hash}`);
        await ready(page);
        await page.waitForTimeout(2500);
        const a = await record(page, file, `phone ${hash || 'opening'}`);
        if (a.overflowX || a.clipped.length) bad.push(`${file}: ${JSON.stringify(a)}`);
      }
      await ctx.close();
      assert.deepEqual(bad, []);
    });
  }

  await test('Tablet 768×1024: opening, a scene, engineering and operate fit the screen', async () => {
    const ctx = await newContext(VIEWPORTS.tablet);
    const page = await newPage(ctx, 'tablet');
    const bad = [];
    for (const [hash, file] of [['', 'tablet-opening.jpg'], ['#experience/scene-12', 'tablet-scene-12.jpg'], ['#engineering/hardware/PJ', 'tablet-engineering.jpg'], ['#engineering/requirements', 'tablet-requirements.jpg'], ['#operate', 'tablet-operate.jpg']]) {
      await page.goto(`${BASE}${ROUTE}${hash}`);
      await ready(page);
      await page.waitForTimeout(2500);
      const a = await record(page, file, `tablet ${hash || 'opening'}`);
      if (a.overflowX || a.clipped.length || a.overlaps.length) bad.push(`${file}: ${JSON.stringify(a)}`);
    }
    await ctx.close();
    assert.deepEqual(bad, []);
  });

  // ───────────────────────── contact sheets of the real screenshots
  const sheetCtx = await browser.newContext({ viewport: { width: 1800, height: 1200 }, deviceScaleFactor: 1 });
  const sheet = await sheetCtx.newPage();
  for (const [name, files] of Object.entries(shots)) {
    if (!files.length) continue;
    const imgs = await Promise.all(files.map(async (f) => `data:image/jpeg;base64,${(await fs.readFile(path.join(OUT, f))).toString('base64')}`));
    const cols = name === 'phone' ? 10 : 6;
    const html = `<body style="margin:0;background:#05080f;color:#91a3b8;font:12px system-ui"><div style="padding:14px 16px;font-size:15px;color:#f1f5f9">SsET 13 Orbital Projection — 30 scenes at ${name} (${VIEWPORTS[name].size.width}×${VIEWPORTS[name].size.height}), captured ${new Date().toISOString().slice(0, 16)}Z by scripts/test-orbital-projection.cjs</div><div style="display:grid;grid-template-columns:repeat(${cols},1fr);gap:8px;padding:0 16px 16px">${imgs.map((src, i) => `<figure style="margin:0"><img src="${src}" style="width:100%;display:block;border-radius:4px"><figcaption style="padding:3px 0">${String(i + 1).padStart(2, '0')} · ${SCENES[i].title}</figcaption></figure>`).join('')}</div></body>`;
    await sheet.setContent(html, { waitUntil: 'load' });
    await sheet.screenshot({ path: path.join(EVIDENCE, `visual-qa-scenes-${name}.jpg`), type: 'jpeg', quality: 80, fullPage: true });
  }
  await sheetCtx.close();

  // Key full-size screenshots kept with the docs.
  const KEEP = ['desktop-opening.jpg', 'desktop-scene-03.jpg', 'desktop-scene-05.jpg', 'desktop-scene-14.jpg', 'desktop-scene-21.jpg', 'desktop-eng-hardware-tools.jpg', 'desktop-eng-connectivity.jpg', 'desktop-eng-optics-lab.jpg', 'desktop-operate-quad.jpg', 'desktop-operate-fault-net-rn3.jpg', 'desktop-display-client-zenith.jpg', 'desktop-demo-01.jpg', 'phone-opening.jpg', 'phone-operate.jpg', 'tablet-opening.jpg', 'tablet-scene-12.jpg', 'tablet-engineering.jpg', 'tablet-operate.jpg'];
  await fs.mkdir(path.join(EVIDENCE, 'screens'), { recursive: true });
  for (const f of KEEP) await fs.copyFile(path.join(OUT, f), path.join(EVIDENCE, 'screens', f)).catch(() => {});

  results.finishedUtc = new Date().toISOString();
  results.errors = errors;
  results.summary = { pass: results.tests.filter((t) => t.status === 'pass').length, fail: results.tests.filter((t) => t.status === 'fail').length, pageErrors: errors.length };
  await fs.writeFile(path.join(EVIDENCE, 'e2e-results.json'), JSON.stringify(results, null, 2));
  await browser.close();
  console.log(JSON.stringify(results.summary));
  if (errors.length) console.log('Errors:', JSON.stringify(errors.slice(0, 10), null, 1));
  if (results.summary.fail) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

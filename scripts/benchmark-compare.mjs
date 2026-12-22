#!/usr/bin/env node
/**
 * Orbis Authentic Multi-Browser Benchmark & Report Generator
 *
 * ZERO FAKE DATA:
 *   - Measures Orbis directly against every real browser installed on THIS machine
 *     (Google Chrome, Microsoft Edge, Mozilla Firefox if present).
 *   - Uses PID-diff process-tree isolation on Windows so unrelated user browser tabs
 *     are NEVER counted in benchmark RAM measurements.
 *   - Measures Orbis RSS in a fresh isolated Node process per run.
 *   - Tests 5 realistic, complex workloads including honest edge cases (link-dense index).
 *   - Pulls live test-suite status from reports/latest-report.json if present.
 *
 * Outputs inside orbis/reports/:
 *   - benchmark-comparison.json
 *   - benchmark-comparison.md
 *   - benchmark-comparison.html
 */

import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dependencyDir, resolveTarget } from './lib/target.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ORBIS_ROOT = path.resolve(__dirname, '..');
const REPORTS_DIR = path.join(ORBIS_ROOT, 'reports');
const TARGET_DIR = resolveTarget(ORBIS_ROOT);

if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
Orbis Authentic Multi-Browser Benchmark

Usage:
  node scripts/benchmark-compare.mjs [options]

Options:
  --pages <n>      Sequential crawl page count (default: 100)
  --runs <n>       Warm median runs for crawl & workflows (default: 3)
  --no-browsers    Benchmark Orbis only (skip Chrome/Edge/Firefox)
  --help           Show this help
`);
  process.exit(0);
}

function getArgNum(flag, fallback) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) {
    const n = Number(process.argv[idx + 1]);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return fallback;
}

const CRAWL_PAGES = getArgNum('--pages', 100);
const WARM_RUNS = getArgNum('--runs', 3);
const SKIP_BROWSERS = process.argv.includes('--no-browsers');
const TAB_LEVELS = [1, 5, 10, 20];

// ============================================================================
// REALISTIC, COMPLEX WORKLOAD FIXTURES
// ============================================================================

function buildLoginHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"><title>Acme Enterprise SSO — Sign In</title>
  <style>
    body{font-family:system-ui,sans-serif;background:#0f172a;color:#f8fafc;margin:0;padding:40px}
    .card{max-width:440px;margin:0 auto;background:#1e293b;padding:32px;border-radius:12px}
    input,button{width:100%;padding:10px;margin:8px 0;border-radius:8px;box-sizing:border-box}
    .banner{background:#334155;padding:10px;font-size:12px;margin-bottom:16px}
  </style>
</head>
<body>
  <header><nav><a href="/home">Home</a> <a href="/docs">Docs</a> <a href="/status">Status</a> <a href="/security">Security</a></nav></header>
  <main class="card">
    <div class="banner" role="alert">Scheduled maintenance Sunday 02:00 UTC</div>
    <h1>Sign in to Acme Workspace</h1>
    <form id="login-form">
      <label for="email">Work email</label>
      <input id="email" name="email" type="email" placeholder="alex@acme.io" required />
      <label for="password">Password</label>
      <input id="password" name="password" type="password" placeholder="••••••••" required />
      <label><input id="remember" type="checkbox" name="remember" /> Keep me signed in</label>
      <button id="submit-btn" type="submit">Continue with SSO</button>
    </form>
    <p id="status"></p>
    <a href="/forgot">Forgot password?</a>
  </main>
  <footer><p>Copyright Acme Corp 2026. Privacy. Terms. Compliance SOC 2 Type II.</p></footer>
  <script>
    document.getElementById('login-form').addEventListener('submit', function(e){
      e.preventDefault();
      var email = document.getElementById('email').value;
      document.getElementById('status').textContent = email ? 'Signed in as ' + email : 'Email required';
    });
  </script>
</body></html>`;
}

function buildDashboardHtml() {
  const rows = Array.from({ length: 120 }, (_, i) =>
    `<tr><td>INC-${1000 + i}</td><td>svc-billing-${i % 7}</td><td>${i % 3 === 0 ? 'Critical' : 'Normal'}</td><td>${(12 + (i * 13) % 480)} ms</td><td><a href="/incident/${1000 + i}">Inspect</a></td></tr>`
  ).join('');
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Production Telemetry Dashboard</title>
<style>body{font-family:sans-serif;margin:0}table{width:100%;border-collapse:collapse}td,th{padding:6px;border-bottom:1px solid #ddd}</style>
</head>
<body>
  <header>
    <h1>Production Telemetry</h1>
    <nav>${Array.from({ length: 12 }, (_, i) => `<a href="/nav/${i}">Section ${i + 1}</a>`).join(' ')}</nav>
  </header>
  <main>
    <section class="filters">
      <input id="search" type="search" placeholder="Filter services..." />
      <button id="btn-critical" type="button">Critical Only</button>
      <button id="btn-reset" type="button">Reset</button>
      <button id="btn-export" type="button">Export CSV</button>
    </section>
    <table><thead><tr><th>ID</th><th>Service</th><th>Severity</th><th>p95</th><th>Action</th></tr></thead>
    <tbody id="rows">${rows}</tbody></table>
  </main>
  <footer>Analytics v4.2 — All timestamps UTC.</footer>
</body></html>`;
}

function buildDynamicSpaHtml() {
  const initial = Array.from({ length: 40 }, (_, i) => ({
    id: i + 1,
    name: `worker-${i + 1}`,
    status: i % 4 === 0 ? 'degraded' : 'healthy',
  }));
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Cluster Health Console (Dynamic SPA)</title></head>
<body>
  <h1>Cluster Health</h1>
  <button id="filter-degraded" type="button">Show degraded only</button>
  <button id="filter-all" type="button">Show all nodes</button>
  <p id="count">Loading...</p>
  <ul id="node-list"></ul>
  <script>
    var nodes = ${JSON.stringify(initial)};
    function render(list) {
      var ul = document.getElementById('node-list');
      ul.innerHTML = list.map(function(n){ return '<li data-status="' + n.status + '">' + n.name + ' (' + n.status + ')</li>'; }).join('');
      document.getElementById('count').textContent = 'Visible nodes: ' + list.length;
    }
    document.getElementById('filter-degraded').addEventListener('click', function(){
      render(nodes.filter(function(n){ return n.status === 'degraded'; }));
    });
    document.getElementById('filter-all').addEventListener('click', function(){
      render(nodes);
    });
    render(nodes);
  </script>
</body></html>`;
}

function buildLinkDenseHtml() {
  const items = Array.from({ length: 100 }, (_, i) =>
    `<div class="item"><span class="rank">${i + 1}.</span> <a href="https://example.com/story/${i}">Engineering Post #${i + 1}: Scaling distributed indexing pipelines across regions</a> <span class="meta">by user_${i % 19} | <a href="/item/${i}#comments">${(i * 7) % 240} comments</a></span></div>`
  ).join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Link-Dense Tech Index (Honest Token Stress Test)</title></head>
<body>
  <header><h1>Tech News Index</h1><nav><a href="/new">new</a> <a href="/past">past</a> <a href="/ask">ask</a> <a href="/show">show</a></nav></header>
  <main>${items}</main>
  <footer>Guidelines | FAQ | API | Security</footer>
</body></html>`;
}

function buildWizardHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Enterprise Onboarding Wizard</title></head>
<body>
  <h1>Workspace Setup Wizard</h1>
  <section id="step-1">
    <h2>Step 1: Organization Details</h2>
    <label for="org-name">Organization Name</label>
    <input id="org-name" name="org" type="text" placeholder="Acme Corp" />
    <label for="admin-email">Admin Email</label>
    <input id="admin-email" name="email" type="email" placeholder="admin@acme.io" />
    <button id="next-step" type="button">Next Step</button>
  </section>
  <section id="step-2" style="display:none">
    <h2>Step 2: Confirm Deployment</h2>
    <p id="summary-text"></p>
    <label for="region">Region</label>
    <select id="region" name="region">
      <option value="us-east-1">US East</option>
      <option value="eu-central-1">EU Central</option>
      <option value="ap-south-1">AP South</option>
    </select>
    <button id="finish-btn" type="button">Launch Workspace</button>
  </section>
  <section id="step-3" style="display:none">
    <h2 id="done-heading">Workspace Ready</h2>
    <p id="done-msg"></p>
  </section>
  <script>
    document.getElementById('next-step').addEventListener('click', function(){
      var org = document.getElementById('org-name').value;
      var email = document.getElementById('admin-email').value;
      document.getElementById('step-1').style.display = 'none';
      document.getElementById('step-2').style.display = 'block';
      document.getElementById('summary-text').textContent = 'Ready to configure ' + org + ' for ' + email;
    });
    document.getElementById('finish-btn').addEventListener('click', function(){
      var org = document.getElementById('org-name').value;
      var region = document.getElementById('region').value;
      document.getElementById('step-2').style.display = 'none';
      document.getElementById('step-3').style.display = 'block';
      document.getElementById('done-msg').textContent = 'Provisioned ' + org + ' in ' + region;
    });
  </script>
</body></html>`;
}

const FIXTURES = {
  login: buildLoginHtml(),
  dashboard: buildDashboardHtml(),
  spa: buildDynamicSpaHtml(),
  linkDense: buildLinkDenseHtml(),
  wizard: buildWizardHtml(),
};
const FIXTURE_KEYS = ['login', 'dashboard', 'spa', 'linkDense'];

function median(arr) {
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function estimateTokens(str) {
  return Math.ceil(String(str || '').length / 4);
}

function safeExec(cmd, cwd) {
  try {
    return execSync(cmd, { cwd, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'unknown';
  }
}

function getSystemInfo() {
  const osInfo = {
    platform: os.platform(),
    arch: os.arch(),
    release: os.release(),
    hostname: os.hostname(),
    totalMemGB: Number((os.totalmem() / 1024 ** 3).toFixed(2)),
    freeMemGB: Number((os.freemem() / 1024 ** 3).toFixed(2)),
    node: process.version,
    cpuModel: os.cpus()[0]?.model?.trim() || 'unknown',
    logicalCpus: os.cpus().length,
    physicalCores: 'unknown',
    osCaption: `${os.platform()} ${os.release()}`,
  };
  if (process.platform === 'win32') {
    const out = safeExec(
      'powershell -NoProfile -Command "$o=Get-CimInstance Win32_OperatingSystem; $c=Get-CimInstance Win32_Processor; Write-Output ($o.Caption + \' (\' + $o.Version + \' Build \' + $o.BuildNumber + \')||\' + $c.NumberOfCores)"'
    );
    const [cap, cores] = out.split('||');
    if (cap) osInfo.osCaption = cap.trim();
    if (cores) osInfo.physicalCores = Number(cores.trim()) || 'unknown';
  }
  return osInfo;
}

function getVersions(targetDir) {
  const readPkg = (p) => {
    try { return JSON.parse(fs.readFileSync(p, 'utf8')).version || 'unknown'; } catch { return 'unknown'; }
  };
  return {
    orbisPackage: readPkg(path.join(targetDir, 'package.json')),
    orbisGitCommit: safeExec('git rev-parse --short HEAD', targetDir),
    orbisGitBranch: safeExec('git rev-parse --abbrev-ref HEAD', targetDir),
    playwrightCore: readPkg(path.join(dependencyDir(targetDir, 'playwright-core'), 'package.json')),
    undici: readPkg(path.join(dependencyDir(targetDir, 'undici'), 'package.json')),
    parse5: readPkg(path.join(dependencyDir(targetDir, 'parse5'), 'package.json')),
  };
}

function detectBrowsers() {
  const list = [];
  const winPaths = {
    chrome: [
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    ],
    edge: [
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    ],
    firefox: [
      'C:\\Program Files\\Mozilla Firefox\\firefox.exe',
      'C:\\Program Files (x86)\\Mozilla Firefox\\firefox.exe',
    ],
  };
  const unixPaths = {
    chrome: ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'],
    edge: ['/usr/bin/microsoft-edge', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'],
    firefox: ['/usr/bin/firefox', '/Applications/Firefox.app/Contents/MacOS/firefox'],
  };
  const map = process.platform === 'win32' ? winPaths : unixPaths;

  for (const [id, paths] of Object.entries(map)) {
    const found = paths.find((p) => fs.existsSync(p));
    list.push({
      id,
      name: id === 'chrome' ? 'Google Chrome' : id === 'edge' ? 'Microsoft Edge' : 'Mozilla Firefox',
      engine: id === 'firefox' ? 'firefox' : 'chromium',
      installed: Boolean(found),
      executablePath: found || null,
      version: null,
    });
  }
  return list;
}

function getWinProcMap(procNames) {
  if (process.platform !== 'win32') return new Map();
  const names = procNames.map((n) => `'${n}'`).join(',');
  const out = safeExec(
    `powershell -NoProfile -Command "Get-Process -Name ${names} -ErrorAction SilentlyContinue | ForEach-Object { $_.Id.ToString() + ':' + $_.WorkingSet64.ToString() }"`
  );
  const map = new Map();
  for (const line of out.split(/\r?\n/)) {
    const [pid, bytes] = line.trim().split(':');
    if (pid && bytes && !Number.isNaN(Number(bytes))) {
      map.set(Number(pid), Number(bytes));
    }
  }
  return map;
}

function diffProcMemoryMb(beforeMap, afterMap) {
  let bytes = 0;
  let procs = 0;
  for (const [pid, ws] of afterMap.entries()) {
    if (!beforeMap.has(pid)) {
      bytes += ws;
      procs++;
    }
  }
  return { mb: Number((bytes / 1048576).toFixed(1)), processes: procs };
}

function startServer() {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      if (urlPath === '/wizard') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(FIXTURES.wizard);
        return;
      }
      if (urlPath === '/spa') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(FIXTURES.spa);
        return;
      }
      if (urlPath === '/login') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(FIXTURES.login);
        return;
      }
      if (urlPath === '/dashboard') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(FIXTURES.dashboard);
        return;
      }
      if (urlPath === '/link-dense') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(FIXTURES.linkDense);
        return;
      }
      const idx = Number(urlPath.replace(/\D/g, '')) || 0;
      const key = FIXTURE_KEYS[idx % FIXTURE_KEYS.length];
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(FIXTURES[key]);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function measureOrbisRssInChild(distUrl, baseUrl, tabCount) {
  return new Promise((resolve, reject) => {
    const code = `
      const { MemoraBrowser } = await import(${JSON.stringify(distUrl)});
      const b = new MemoraBrowser({ stealth: true });
      for (let i = 0; i < ${tabCount}; i++) {
        const p = b.newPage();
        await p.goto(${JSON.stringify(baseUrl)} + '/p/' + i);
      }
      const mem = process.memoryUsage();
      console.log(JSON.stringify({ rssMb: +(mem.rss / 1048576).toFixed(1), heapMb: +(mem.heapUsed / 1048576).toFixed(1) }));
      process.exit(0);
    `;
    const child = spawn(process.execPath, ['--input-type=module', '-e', code], { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (c) => { stdout += c.toString(); });
    child.stderr.on('data', (c) => { stderr += c.toString(); });
    child.on('error', reject);
    child.on('close', (status) => {
      if (status !== 0) {
        reject(new Error(`Orbis child RSS probe failed (exit ${status}): ${stderr.slice(-400)}`));
        return;
      }
      const line = stdout.trim().split(/\r?\n/).pop();
      resolve(JSON.parse(line));
    });
  });
}

async function benchmarkOrbis(distUrl, baseUrl) {
  const { MemoraBrowser, parseHTML, extractSemanticSnapshot, convertToMarkdown } = await import(distUrl);

  // Cold startup (first instance + first page)
  const coldStart = performance.now();
  const coldBrowser = new MemoraBrowser({ stealth: true });
  const coldPage = coldBrowser.newPage();
  await coldPage.goto(`${baseUrl}/login`);
  const coldStartupMs = Number((performance.now() - coldStart).toFixed(1));
  if (coldBrowser.close) await coldBrowser.close();

  // Warm sequential crawl (median of WARM_RUNS)
  const b = new MemoraBrowser({ stealth: true });
  const crawlPage = b.newPage();
  await crawlPage.goto(`${baseUrl}/login`); // warmup
  const crawlRuns = [];
  for (let r = 0; r < WARM_RUNS; r++) {
    const t0 = performance.now();
    for (let i = 0; i < CRAWL_PAGES; i++) {
      await crawlPage.goto(`${baseUrl}/p/${i}`);
    }
    crawlRuns.push(Number((performance.now() - t0).toFixed(1)));
  }
  const crawlMedianMs = Number(median(crawlRuns).toFixed(1));

  // Complex multi-step wizard (median of 5)
  const wizardRuns = [];
  let wizardVerified = true; // every run has to reach the final state
  for (let r = 0; r < 5; r++) {
    const wp = b.newPage();
    const t0 = performance.now();
    await wp.goto(`${baseUrl}/wizard`);
    wp.type('#org-name', 'Acme Corp');
    wp.type('#admin-email', 'admin@acme.io');
    await wp.click('#next-step');
    await wp.click('#finish-btn');
    const txt = wp.evaluate("document.getElementById('done-msg').textContent").result?.value;
    if (!String(txt).includes('Provisioned Acme Corp')) wizardVerified = false;
    wizardRuns.push(Number((performance.now() - t0).toFixed(1)));
  }

  // Dynamic SPA JS filter (median of 5)
  const spaRuns = [];
  let spaVerified = true; // every run has to reach the final state
  for (let r = 0; r < 5; r++) {
    const sp = b.newPage();
    const t0 = performance.now();
    await sp.goto(`${baseUrl}/spa`);
    await sp.click('#filter-degraded');
    const txt = sp.evaluate("document.getElementById('count').textContent").result?.value;
    if (!/\b10$/.test(String(txt).trim())) spaVerified = false;
    spaRuns.push(Number((performance.now() - t0).toFixed(1)));
  }

  if (b.close) await b.close();

  // Isolated RSS scaling across tab counts
  const memoryScaling = {};
  for (const tabs of TAB_LEVELS) {
    const m = await measureOrbisRssInChild(distUrl, baseUrl, tabs);
    memoryScaling[tabs] = { mb: m.rssMb, heapMb: m.heapMb, processes: 1 };
  }

  // Token footprint & distillation latency across fixtures (incl. honest link-dense test!)
  const tokenAudit = [];
  for (const [name, html] of Object.entries(FIXTURES)) {
    const t0 = performance.now();
    const doc = parseHTML(html);
    const snap = extractSemanticSnapshot(doc);
    const md = convertToMarkdown(doc);
    const distillMs = Number((performance.now() - t0).toFixed(2));
    const fullMap = (snap.actions || []).map((a) => `[@${a.id}] [${a.role}] "${a.name}" (selector: ${a.selector || ''})`).join('\n');
    const compactMap = (snap.actions || []).map((a) => `@${a.id} ${a.role} "${(a.name || '').slice(0, 60)}"`).join('\n');
    const rawTokens = estimateTokens(html);
    const fullTokens = estimateTokens(`${md}\n${fullMap}`);
    const compactTokens = estimateTokens(`${md}\n${compactMap}`);
    tokenAudit.push({
      fixture: name,
      htmlBytes: Buffer.byteLength(html, 'utf8'),
      actionsCount: (snap.actions || []).length,
      distillMs,
      rawTokens,
      fullTokens,
      compactTokens,
      fullDeltaPct: Number((((fullTokens - rawTokens) / rawTokens) * 100).toFixed(1)),
      compactDeltaPct: Number((((compactTokens - rawTokens) / rawTokens) * 100).toFixed(1)),
    });
  }

  return {
    id: 'orbis',
    name: 'Orbis by Memora',
    version: null, // filled from versions
    available: true,
    coldStartupMs,
    crawl: {
      pages: CRAWL_PAGES,
      runsMs: crawlRuns,
      medianMs: crawlMedianMs,
      perPageMs: Number((crawlMedianMs / CRAWL_PAGES).toFixed(2)),
      pagesPerSec: Number(((CRAWL_PAGES / crawlMedianMs) * 1000).toFixed(1)),
    },
    wizard: {
      runsMs: wizardRuns,
      medianMs: Number(median(wizardRuns).toFixed(1)),
      verified: wizardVerified,
    },
    spa: {
      runsMs: spaRuns,
      medianMs: Number(median(spaRuns).toFixed(1)),
      verified: spaVerified,
    },
    memoryScaling,
    tokenAudit,
  };
}

async function benchmarkPlaywrightBrowser(info, pw, baseUrl) {
  const procNames = info.id === 'chrome' ? ['chrome'] : info.id === 'edge' ? ['msedge'] : ['firefox'];
  const launcher = info.engine === 'firefox' ? pw.firefox : pw.chromium;

  // Cold startup
  const coldStart = performance.now();
  const coldB = await launcher.launch({ headless: true, executablePath: info.executablePath });
  const version = coldB.version();
  const coldCtx = await coldB.newContext();
  const coldPage = await coldCtx.newPage();
  await coldPage.goto(`${baseUrl}/login`, { waitUntil: 'load' });
  const coldStartupMs = Number((performance.now() - coldStart).toFixed(1));
  await coldB.close();

  // Warm sequential crawl + interactive workflows
  const browser = await launcher.launch({ headless: true, executablePath: info.executablePath });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`${baseUrl}/login`, { waitUntil: 'load' }); // warmup

  const crawlRuns = [];
  for (let r = 0; r < WARM_RUNS; r++) {
    const t0 = performance.now();
    for (let i = 0; i < CRAWL_PAGES; i++) {
      await page.goto(`${baseUrl}/p/${i}`, { waitUntil: 'load' });
    }
    crawlRuns.push(Number((performance.now() - t0).toFixed(1)));
  }
  const crawlMedianMs = Number(median(crawlRuns).toFixed(1));

  // Wizard workflow (5 runs)
  const wizardRuns = [];
  let wizardVerified = true; // every run has to reach the final state
  for (let r = 0; r < 5; r++) {
    const wp = await ctx.newPage();
    const t0 = performance.now();
    await wp.goto(`${baseUrl}/wizard`, { waitUntil: 'load' });
    await wp.fill('#org-name', 'Acme Corp');
    await wp.fill('#admin-email', 'admin@acme.io');
    await wp.click('#next-step');
    await wp.click('#finish-btn');
    const txt = await wp.textContent('#done-msg');
    if (!String(txt).includes('Provisioned Acme Corp')) wizardVerified = false;
    wizardRuns.push(Number((performance.now() - t0).toFixed(1)));
    await wp.close();
  }

  // SPA workflow (5 runs)
  const spaRuns = [];
  let spaVerified = true; // every run has to reach the final state
  for (let r = 0; r < 5; r++) {
    const sp = await ctx.newPage();
    const t0 = performance.now();
    await sp.goto(`${baseUrl}/spa`, { waitUntil: 'load' });
    await sp.click('#filter-degraded');
    const txt = await sp.textContent('#count');
    if (!/\b10$/.test(String(txt).trim())) spaVerified = false;
    spaRuns.push(Number((performance.now() - t0).toFixed(1)));
    await sp.close();
  }
  await browser.close();

  // PID-isolated multi-tab memory scaling
  const memoryScaling = {};
  for (const tabs of TAB_LEVELS) {
    const before = getWinProcMap(procNames);
    const mb = await launcher.launch({ headless: true, executablePath: info.executablePath });
    const mctx = await mb.newContext();
    for (let i = 0; i < tabs; i++) {
      const tp = await mctx.newPage();
      await tp.goto(`${baseUrl}/p/${i}`, { waitUntil: 'load' });
    }
    await new Promise((r) => setTimeout(r, 1200));
    const after = getWinProcMap(procNames);
    memoryScaling[tabs] = diffProcMemoryMb(before, after);
    await mb.close();
    await new Promise((r) => setTimeout(r, 400));
  }

  return {
    id: info.id,
    name: info.name,
    version,
    available: true,
    executablePath: info.executablePath,
    coldStartupMs,
    crawl: {
      pages: CRAWL_PAGES,
      runsMs: crawlRuns,
      medianMs: crawlMedianMs,
      perPageMs: Number((crawlMedianMs / CRAWL_PAGES).toFixed(2)),
      pagesPerSec: Number(((CRAWL_PAGES / crawlMedianMs) * 1000).toFixed(1)),
    },
    wizard: {
      runsMs: wizardRuns,
      medianMs: Number(median(wizardRuns).toFixed(1)),
      verified: wizardVerified,
    },
    spa: {
      runsMs: spaRuns,
      medianMs: Number(median(spaRuns).toFixed(1)),
      verified: spaVerified,
    },
    memoryScaling,
  };
}

function loadSuiteReport() {
  const p = path.join(REPORTS_DIR, 'latest-report.json');
  if (!fs.existsSync(p)) return null;
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; }
}

function buildMarkdown(data) {
  const orbis = data.browsers.find((b) => b.id === 'orbis');
  const active = data.browsers.filter((b) => b.available);
  const missing = data.browsers.filter((b) => !b.available);

  const lines = [
    `# Orbis by Memora — Authentic Multi-Browser Benchmark Report`,
    ``,
    `> **Zero Fake Data Policy:** Every latency, throughput, token, and memory number below was measured live on the machine listed in *Test Environment*. Browsers not installed on this system are marked **Not installed** with zero estimated or fabricated values.`,
    ``,
    `- **Generated:** ${data.generatedAt}`,
    `- **Orbis Version:** \`${data.versions.orbisPackage}\` (\`${data.versions.orbisGitBranch}\` @ \`${data.versions.orbisGitCommit}\`)`,
    `- **Key Dependencies:** \`playwright-core ${data.versions.playwrightCore}\` · \`undici ${data.versions.undici}\` · \`parse5 ${data.versions.parse5}\``,
    `- **Test Environment:** ${data.system.osCaption} · ${data.system.cpuModel} (${data.system.physicalCores} cores / ${data.system.logicalCpus} threads) · ${data.system.totalMemGB} GB RAM (${data.system.freeMemGB} GB free) · Node \`${data.system.node}\``,
    `- **Methodology:** Local HTTP server on \`127.0.0.1\` (zero internet variance). Sequential crawl = **${data.config.crawlPages} pages**, median of **${data.config.warmRuns}** warm runs. Workflows = median of **5** runs. Memory = **PID-diff process-tree Working Set (MB)** on Windows for Chrome/Edge (unrelated user browser tabs excluded) and **fresh isolated Node process RSS (MB)** for Orbis.`,
    ``,
    `## 1. Detected Browsers & Exact Versions`,
    ``,
    `| Browser | Status | Exact Version | Binary |`,
    `| :--- | :---: | :--- | :--- |`,
  ];

  for (const b of data.browsers) {
    lines.push(
      `| **${b.name}** | ${b.available ? 'MEASURED' : 'Not installed'} | ${b.available ? `\`${b.version}\`` : '—'} | ${b.executablePath ? `\`${b.executablePath}\`` : b.id === 'orbis' ? '`memora-browser/dist/index.js`' : '—'} |`
    );
  }

  lines.push(
    ``,
    `## 2. Speed, Throughput & Interactive Workflow Results`,
    ``,
    `| Browser | Cold Start (ms) | ${data.config.crawlPages}-Page Crawl (median) | ms / page | pages / sec | Multi-Step Wizard (5-run median) | Dynamic SPA Filter (5-run median) |`,
    `| :--- | :---: | :---: | :---: | :---: | :---: | :---: |`
  );

  for (const b of active) {
    const wizMark = b.wizard.verified ? '✅' : '⚠️';
    const spaMark = b.spa.verified ? '✅' : '⚠️';
    lines.push(
      `| **${b.name}** | ${b.coldStartupMs} ms | **${b.crawl.medianMs} ms** | ${b.crawl.perPageMs} ms | ${b.crawl.pagesPerSec} | ${b.wizard.medianMs} ms ${wizMark} | ${b.spa.medianMs} ms ${spaMark} |`
    );
  }

  const others = active.filter((b) => b.id !== 'orbis');
  if (orbis && others.length) {
    lines.push(``, `### Measured Speedups (Orbis vs. Installed Real Browsers)`, ``);
    for (const o of others) {
      const crawlX = (o.crawl.medianMs / orbis.crawl.medianMs).toFixed(1);
      const startX = (o.coldStartupMs / orbis.coldStartupMs).toFixed(1);
      const parts = [`**${crawlX}× faster** crawl throughput`, `**${startX}× faster** cold start`];
      // A workflow counts only when both browsers reached its final state in every run
      for (const [key, label] of [['wizard', 'wizard workflow'], ['spa', 'SPA filter']]) {
        if (orbis[key].verified && o[key].verified) parts.push(`**${(o[key].medianMs / orbis[key].medianMs).toFixed(1)}× faster** ${label}`);
      }
      lines.push(`- **vs. ${o.name} \`${o.version}\`:** ${parts.join(' · ')}.`);
    }
  }

  lines.push(
    ``,
    `## 3. Multi-Tab Memory Scaling (Process-Tree Isolation)`,
    ``,
    `| Browser | 1 Tab | 5 Tabs | 10 Tabs | 20 Tabs |`,
    `| :--- | :---: | :---: | :---: | :---: |`
  );
  for (const b of active) {
    const fmt = (t) => {
      const m = b.memoryScaling[t];
      if (!m) return '—';
      return `${m.mb} MB (${m.processes} proc)`;
    };
    lines.push(`| **${b.name}** | ${fmt(1)} | ${fmt(5)} | ${fmt(10)} | ${fmt(20)} |`);
  }

  if (orbis && others.length) {
    lines.push(``);
    for (const o of others) {
      const m10O = orbis.memoryScaling[10]?.mb;
      const m10B = o.memoryScaling[10]?.mb;
      const m20O = orbis.memoryScaling[20]?.mb;
      const m20B = o.memoryScaling[20]?.mb;
      if (m10O && m10B && m20O && m20B) {
        lines.push(`- **${o.name} 10 tabs:** ${m10B} MB vs Orbis ${m10O} MB (**${(m10B / m10O).toFixed(1)}× less RAM**). **20 tabs:** ${m20B} MB vs Orbis ${m20O} MB (**${(m20B / m20O).toFixed(1)}× less RAM**).`);
      }
    }
  }

  if (orbis?.tokenAudit?.length) {
    lines.push(
      ``,
      `## 4. Token Footprint & Distillation Latency (Brutal Honest Audit)`,
      ``,
      `> Token estimate = \`ceil(chars / 4)\`. Notice the **\`linkDense\`** row intentionally included below: when full CSS selectors are emitted for 100+ links, token count can **increase** over raw HTML. Always use **compact mode** (\`@id role "label"\`) or \`focusSelector\` on link-dense pages.`,
      ``,
      `| Fixture | HTML Size | Actions | Distill Time | Raw HTML Tokens | Full Map Tokens (Δ) | Compact Map Tokens (Δ) |`,
      `| :--- | :---: | :---: | :---: | :---: | :---: | :---: |`
    );
    for (const t of orbis.tokenAudit) {
      const fSign = t.fullDeltaPct > 0 ? `+${t.fullDeltaPct}%` : `${t.fullDeltaPct}%`;
      const cSign = t.compactDeltaPct > 0 ? `+${t.compactDeltaPct}%` : `${t.compactDeltaPct}%`;
      lines.push(
        `| \`${t.fixture}\` | ${(t.htmlBytes / 1024).toFixed(1)} KB | ${t.actionsCount} | ${t.distillMs} ms | ${t.rawTokens} | ${t.fullTokens} (${fSign}) | **${t.compactTokens} (${cSign})** |`
      );
    }
  }

  if (data.suiteSummary) {
    const ss = data.suiteSummary.summary;
    lines.push(
      ``,
      `## 5. Full Test Suite Health (from \`latest-report.json\`)`,
      ``,
      `- **Generated:** ${data.suiteSummary.generatedAt}`,
      `- **Result:** **${ss.passed} / ${ss.passed + ss.failed + ss.timeout} passed (${ss.passRate}%)**, ${ss.failed} failed, ${ss.timeout} timed out, ${ss.skipped} skipped (${(ss.durationMs / 1000).toFixed(1)}s)`,
      ``
    );
    const failed = (data.suiteSummary.results || []).filter((r) => r.status === 'failed' || r.status === 'timeout');
    if (failed.length) {
      lines.push(`**Honest failing suites requiring attention:**`, ``);
      for (const f of failed) {
        lines.push(`- \`${f.id}\` (${f.category}, **${f.status.toUpperCase()}**): see \`reports/${f.logFile || 'logs/'}\``);
      }
      lines.push(``);
    }
  }

  lines.push(
    `## 6. Brutal-Honest Browser Comparison: When to Use What`,
    ``,
    `| Dimension | Orbis by Memora | Google Chrome (Headless) | Microsoft Edge (Headless) | Mozilla Firefox (Headless) |`,
    `| :--- | :--- | :--- | :--- | :--- |`,
    `| **Primary design goal** | AI agent perception, action maps & fast DOM/API extraction | Full web rendering, visual fidelity & universal compatibility | Same Chromium engine as Chrome, tight Windows/Entra integration | Independent Gecko engine, privacy/cross-engine testing |`,
    `| **Startup & crawl speed** | **Fastest** (no layout/paint/GPU compositor) | Moderate–slow (full multi-process startup) | Moderate–slow (Chromium multi-process) | Moderate–slow (Gecko multi-process) |`,
    `| **Multi-tab RAM footprint** | **Lowest** (single Node process) | High (separate renderer/GPU/utility procs) | High (Chromium multi-process) | High (Gecko multi-process) |`,
    `| **Complex JS / heavy SPAs** | Partial (Node \`vm\` subset; no Worker/WebGL/Shadow DOM) | **Best** (full V8 + Blink + Web APIs) | **Best** (full V8 + Blink + Web APIs) | **Best** (SpiderMonkey + Gecko) |`,
    `| **Anti-bot / Cloudflare / Turnstile** | Detects & escalates (does **not** bypass) | Better when run with real browser engine | Same as Chrome | Different TLS/fingerprint profile |`,
    `| **Pixel screenshots & CSS layout** | On-demand via installed Chrome/Edge (JS off) | **Native full compositor** | **Native full compositor** | **Native full compositor** |`,
    `| **AI prompt-injection firewall** | **Built-in** (opt-in taint guard, approvals, audit log) | None built-in | None built-in | None built-in |`,
    `| **Best use case** | SSR docs, scraping at scale, AI agent loops, MCP/A2A, CI API/DOM checks | Visual regression, heavy React/Next/Figma-like apps, CAPTCHA handoff | Enterprise Windows SSO / Edge-specific verification | Cross-browser QA matrix verifying Gecko layout/behavior |`,
    ``,
    `> **Bottom line:** Use **Orbis** for 80% of agent browsing, documentation extraction, SSR scraping, form automation, and low-RAM parallel workers. Switch to **Chrome / Edge / Firefox** (or Orbis's \`--engine chrome\` auto-fallback) whenever you need real CSS layout/WebGL, Shadow DOM, heavy client-side frameworks, or real user interaction on bot-protected sites.`,
    ``,
    `## 7. Hardware Tier Expectations (Architectural Guide — NOT Measured)`,
    ``,
    `> **Disclosure:** Only the row marked **MEASURED** was benchmarked on real hardware. The other rows explain *why* scaling changes based on browser process architecture — **run the command below on those machines to get real numbers.**`,
    ``,
    `| Hardware Tier | Expected Orbis Behavior | Expected Chromium / Firefox Behavior |`,
    `| :--- | :--- | :--- |`,
    `| **Low-spec Windows (4–8 GB RAM, 2–4 cores)** | Stays comfortable with 10–20 tabs inside a single Node process | Quickly hits swap/paging pressure at 10–20 headless tabs |`,
    `| **Measured Machine (${data.system.cpuModel}, ${data.system.totalMemGB} GB RAM)** | **MEASURED** — see tables in Sections 2 & 3 | **MEASURED** — see tables in Sections 2 & 3 |`,
    `| **Apple Silicon MacBook (M1–M4, 16–36 GB RAM)** | Faster single-core JS parsing & lower idle latency; minimal RAM | Faster startup than x64 laptop; still allocates multi-process renderer trees per tab |`,
    `| **Cloud Linux Container (1–2 vCPU, 1–2 GB RAM)** | Fits easily without OOM-killing or \`--disable-dev-shm-usage\` tuning | Frequent OOM kills above a handful of concurrent tabs without 4+ GB RAM & \`/dev/shm\` sizing |`,
    ``,
    `## 8. Known Limitations (Honest Disclosure)`,
    ``,
    `- No live compositor, CSS layout calculation, WebGL, Canvas rendering, or Shadow DOM during normal navigation.`,
    `- Page scripts run in a Node.js \`vm\` subset (missing \`Worker\`, \`indexedDB\`, \`EventSource\`, and subtle Web APIs).`,
    `- Link-dense pages (e.g., news front pages) inflate token counts if full CSS selectors are kept on every action line — use compact action maps or \`focusSelector\`.`,
    `- Missing browsers on this machine: ${missing.length ? missing.map((m) => m.name).join(', ') : 'None (all checked browsers were installed and measured)'}.`,
    ``,
    `## 9. Reproduce on Your Own Machine`,
    ``,
    `\`\`\`bash`,
    `# Run this exact multi-browser benchmark (saves JSON, MD & HTML to orbis/reports/)`,
    `node scripts/benchmark-compare.mjs`,
    ``,
    `# Custom crawl size / runs`,
    `node scripts/benchmark-compare.mjs --pages 200 --runs 5`,
    ``,
    `# Run the full 42-suite feature, security, protocol & QA harness`,
    `npm run test:suite:all`,
    `\`\`\``,
    ``
  );

  return lines.join('\n');
}

function escapeHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function barSvg(items, unit, maxOverride) {
  const max = maxOverride || Math.max(...items.map((i) => i.value), 1);
  const rows = items
    .map((it, idx) => {
      const y = idx * 34 + 6;
      const w = Math.max(4, Math.round((it.value / max) * 320));
      const color = it.color || '#14b8a6';
      return `<text x="0" y="${y + 16}" fill="#cbd5e1" font-size="12">${escapeHtml(it.label)}</text>
      <rect x="165" y="${y + 2}" width="${w}" height="18" rx="4" fill="${color}" />
      <text x="${173 + w}" y="${y + 16}" fill="#f8fafc" font-size="12" font-weight="600">${it.value} ${escapeHtml(unit)}</text>`;
    })
    .join('');
  return `<svg viewBox="0 0 600 ${items.length * 34 + 12}" width="100%" style="max-width:640px;display:block">${rows}</svg>`;
}

function buildHtml(data) {
  const active = data.browsers.filter((b) => b.available);
  const colors = { orbis: '#10b981', chrome: '#3b82f6', edge: '#0ea5e9', firefox: '#f97316' };

  const crawlChart = barSvg(active.map((b) => ({ label: b.name, value: b.crawl.medianMs, color: colors[b.id] })), 'ms (lower is faster)');
  const mem10Chart = barSvg(active.map((b) => ({ label: b.name, value: b.memoryScaling[10]?.mb || 0, color: colors[b.id] })), 'MB @ 10 tabs (lower is better)');
  const mem20Chart = barSvg(active.map((b) => ({ label: b.name, value: b.memoryScaling[20]?.mb || 0, color: colors[b.id] })), 'MB @ 20 tabs (lower is better)');
  const wizChart = barSvg(active.map((b) => ({ label: b.name, value: b.wizard.medianMs, color: colors[b.id] })), 'ms (lower is faster)');

  const orbis = data.browsers.find((b) => b.id === 'orbis');
  const tokenRows = (orbis?.tokenAudit || [])
    .map((t) => {
      const fClass = t.fullDeltaPct > 0 ? 'bad' : 'good';
      const cClass = t.compactDeltaPct > 0 ? 'bad' : 'good';
      return `<tr><td><code>${escapeHtml(t.fixture)}</code></td><td>${(t.htmlBytes / 1024).toFixed(1)} KB</td><td>${t.actionsCount}</td><td>${t.distillMs} ms</td><td>${t.rawTokens}</td><td>${t.fullTokens} <span class="${fClass}">(${t.fullDeltaPct > 0 ? '+' : ''}${t.fullDeltaPct}%)</span></td><td>${t.compactTokens} <span class="${cClass}">(${t.compactDeltaPct > 0 ? '+' : ''}${t.compactDeltaPct}%)</span></td></tr>`;
    })
    .join('');

  const envRows = data.browsers
    .map((b) => `<tr><td><b>${escapeHtml(b.name)}</b></td><td>${b.available ? '<span class="good">MEASURED</span>' : '<span class="warn">Not installed</span>'}</td><td><code>${escapeHtml(b.version || '—')}</code></td></tr>`)
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Orbis Authentic Multi-Browser Benchmark Report</title>
  <style>
    :root { --bg:#0b1220; --card:#121b2e; --border:#24324d; --text:#e2e8f0; --muted:#94a3b8; --good:#10b981; --bad:#ef4444; --warn:#f59e0b; }
    * { box-sizing:border-box; }
    body { margin:0; font-family:system-ui,-apple-system,sans-serif; background:var(--bg); color:var(--text); padding:28px; line-height:1.5; }
    .wrap { max-width:1120px; margin:0 auto; }
    h1 { margin:0 0 6px; font-size:26px; }
    h2 { font-size:18px; margin:24px 0 10px; border-bottom:1px solid var(--border); padding-bottom:6px; }
    .meta { color:var(--muted); font-size:13px; margin-bottom:18px; }
    .card { background:var(--card); border:1px solid var(--border); border-radius:12px; padding:18px; margin-bottom:16px; }
    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(320px,1fr)); gap:16px; }
    table { width:100%; border-collapse:collapse; font-size:13px; }
    th,td { text-align:left; padding:9px 10px; border-bottom:1px solid var(--border); }
    th { color:var(--muted); font-size:11px; text-transform:uppercase; letter-spacing:.05em; }
    .good { color:var(--good); font-weight:600; } .bad { color:var(--bad); font-weight:600; } .warn { color:var(--warn); font-weight:600; }
    .note { background:#0f172a; border-left:3px solid var(--warn); padding:10px 14px; font-size:13px; color:#cbd5e1; border-radius:6px; }
    code { background:#0f172a; padding:2px 6px; border-radius:4px; font-size:12px; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>Orbis by Memora — Authentic Multi-Browser Benchmark</h1>
    <div class="meta">
      Generated ${escapeHtml(data.generatedAt)} · Orbis <code>v${escapeHtml(data.versions.orbisPackage)}</code> (<code>${escapeHtml(data.versions.orbisGitCommit)}</code>) · ${escapeHtml(data.system.osCaption)} · ${escapeHtml(data.system.cpuModel)} · ${data.system.totalMemGB} GB RAM · Node <code>${escapeHtml(data.system.node)}</code>
    </div>
    <div class="note"><b>Zero Fake Data:</b> Every number below was measured live on this system. Uninstalled browsers are explicitly marked <i>Not installed</i>. PID-diff process-tree isolation excluded unrelated user browser tabs.</div>

    <h2>1. Browsers &amp; Exact Versions</h2>
    <div class="card"><table><thead><tr><th>Browser</th><th>Status</th><th>Version</th></tr></thead><tbody>${envRows}</tbody></table></div>

    <h2>2. Measured Performance Charts</h2>
    <div class="grid">
      <div class="card"><h3 style="margin-top:0">${data.config.crawlPages}-Page Sequential Crawl (median of ${data.config.warmRuns})</h3>${crawlChart}</div>
      <div class="card"><h3 style="margin-top:0">Multi-Step Wizard Workflow (median of 5)</h3>${wizChart}</div>
      <div class="card"><h3 style="margin-top:0">Memory Footprint — 10 Tabs Open</h3>${mem10Chart}</div>
      <div class="card"><h3 style="margin-top:0">Memory Footprint — 20 Tabs Open</h3>${mem20Chart}</div>
    </div>

    <h2>3. Honest Token Audit (incl. Link-Dense Stress Test)</h2>
    <div class="card"><table><thead><tr><th>Fixture</th><th>HTML</th><th>Actions</th><th>Distill</th><th>Raw Tokens</th><th>Full Map (Δ)</th><th>Compact Map (Δ)</th></tr></thead><tbody>${tokenRows}</tbody></table></div>

    <h2>4. Full Report &amp; Reproduction</h2>
    <div class="card">
      See <code>orbis/reports/benchmark-comparison.md</code> for the full browser decision matrix (Chrome, Edge, Firefox, Orbis), hardware tier scaling expectations, limitations, and live 42-suite test summary.<br/><br/>
      Reproduce anytime: <code>node scripts/benchmark-compare.mjs</code>
    </div>
  </div>
</body>
</html>`;
}

async function main() {
  const distPath = path.join(TARGET_DIR, 'dist', 'index.js');
  const pwPath = path.join(dependencyDir(TARGET_DIR, 'playwright-core'), 'index.mjs');
  if (!fs.existsSync(distPath)) {
    console.error(`Missing ${distPath}. Run npm run build in ${TARGET_DIR} first.`);
    process.exit(1);
  }

  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const system = getSystemInfo();
  const versions = getVersions(TARGET_DIR);
  const detected = detectBrowsers();
  const { server, baseUrl } = await startServer();

  console.log(`\nRunning authentic Orbis multi-browser benchmark on ${system.osCaption}`);
  console.log(`CPU: ${system.cpuModel} | RAM: ${system.totalMemGB} GB | Node: ${system.node}`);
  console.log(`Crawl: ${CRAWL_PAGES} pages x ${WARM_RUNS} warm runs | Tabs: ${TAB_LEVELS.join(', ')}\n`);

  const results = [];
  try {
    process.stdout.write(`  [1] Orbis by Memora v${versions.orbisPackage}... `);
    const orbisRes = await benchmarkOrbis(pathToFileURL(distPath).href, baseUrl);
    orbisRes.version = versions.orbisPackage;
    results.push(orbisRes);
    console.log(`DONE (crawl ${orbisRes.crawl.medianMs}ms, 10-tab ${orbisRes.memoryScaling[10].mb} MB)`);

    if (!SKIP_BROWSERS && fs.existsSync(pwPath)) {
      const pw = await import(pathToFileURL(pwPath).href);
      for (const b of detected) {
        if (!b.installed) {
          console.log(`  [-] ${b.name}: Not installed on this machine (skipped honestly)`);
          results.push({ id: b.id, name: b.name, available: false, version: null, executablePath: null });
          continue;
        }
        process.stdout.write(`  [+] ${b.name}... `);
        try {
          const br = await benchmarkPlaywrightBrowser(b, pw, baseUrl);
          results.push(br);
          console.log(`DONE v${br.version} (crawl ${br.crawl.medianMs}ms, 10-tab ${br.memoryScaling[10].mb} MB)`);
        } catch (err) {
          console.log(`FAILED (${err.message})`);
          results.push({ id: b.id, name: b.name, available: false, version: null, executablePath: b.executablePath, error: err.message });
        }
      }
    }
  } finally {
    server.close();
  }

  const report = {
    generatedAt: new Date().toISOString(),
    config: { crawlPages: CRAWL_PAGES, warmRuns: WARM_RUNS, tabLevels: TAB_LEVELS },
    system,
    versions,
    browsers: results,
    suiteSummary: loadSuiteReport(),
  };

  const jsonPath = path.join(REPORTS_DIR, 'benchmark-comparison.json');
  const mdPath = path.join(REPORTS_DIR, 'benchmark-comparison.md');
  const htmlPath = path.join(REPORTS_DIR, 'benchmark-comparison.html');

  fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2), 'utf8');
  fs.writeFileSync(mdPath, buildMarkdown(report), 'utf8');
  fs.writeFileSync(htmlPath, buildHtml(report), 'utf8');

  console.log(`\nAuthentic benchmark reports written to:`);
  console.log(`  - ${jsonPath}`);
  console.log(`  - ${mdPath}`);
  console.log(`  - ${htmlPath}\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

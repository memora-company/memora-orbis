#!/usr/bin/env node
/**
 * Orbis Real-World Live Website Benchmark (Brutal Honest Audit)
 *
 * Tests Orbis against installed real browsers (Google Chrome, Microsoft Edge, Firefox if present)
 * on REAL public websites representing real enterprise agent use cases:
 *   1. Technical Docs       (MDN HTTP Overview)
 *   2. Encyclopedia / Wiki  (Wikipedia — Model Context Protocol)
 *   3. Link-Dense News      (Hacker News front page — token & anti-bot stress test)
 *   4. Heavy Web App        (GitHub — microsoft/playwright)
 *   5. Minimal Baseline     (example.com)
 *   6. Enterprise SaaS/Docs (memora.company/orbis)
 *
 * Zero fake data: records real HTTP status, challenge signals, load times, HTML sizes,
 * extracted text/markdown tokens, action counts, and any real failures honestly.
 *
 * Outputs inside orbis/reports/:
 *   - real-world-benchmark.json
 *   - real-world-benchmark.md
 *   - real-world-benchmark.html
 */

import { execSync } from 'node:child_process';
import fs from 'node:fs';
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
Orbis Real-World Live Website Benchmark

Usage:
  node scripts/real-world-benchmark.mjs [--timeout <ms>] [--runs <n>] [--no-browsers]

Outputs:
  reports/real-world-benchmark.{json,md,html}
`);
  process.exit(0);
}

const TIMEOUT_MS = (() => {
  const i = process.argv.indexOf('--timeout');
  return i !== -1 && Number(process.argv[i + 1]) ? Number(process.argv[i + 1]) : 25_000;
})();
// Every engine loads every site this many times, each time in a fresh context; the median run is reported
const RUNS = (() => {
  const i = process.argv.indexOf('--runs');
  return i !== -1 && Number(process.argv[i + 1]) >= 1 ? Math.floor(Number(process.argv[i + 1])) : 3;
})();
const SKIP_BROWSERS = process.argv.includes('--no-browsers');

const TARGET_SITES = [
  { id: 'example', label: 'Baseline Reference', category: 'Minimal SSR', url: 'https://example.com/' },
  { id: 'mdn', label: 'MDN Web Docs (HTTP Overview)', category: 'Technical Docs', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview' },
  { id: 'wikipedia', label: 'Wikipedia (Model Context Protocol)', category: 'Long-Form Knowledge', url: 'https://en.wikipedia.org/wiki/Model_Context_Protocol' },
  { id: 'hn', label: 'Hacker News Front Page', category: 'Link-Dense Stress Test', url: 'https://news.ycombinator.com/' },
  { id: 'github', label: 'GitHub (microsoft/playwright)', category: 'Heavy Code Platform', url: 'https://github.com/microsoft/playwright' },
  { id: 'orbis-site', label: 'Memora Orbis Product Page', category: 'SaaS Marketing / Docs', url: 'https://memora.company/orbis' },
];

function safeExec(cmd, cwd) {
  try {
    return execSync(cmd, { cwd, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'unknown';
  }
}

function estimateTokens(s) {
  return Math.ceil(String(s || '').length / 4);
}

function detectBrowsers() {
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
  return Object.entries(map).map(([id, paths]) => {
    const exe = paths.find((p) => fs.existsSync(p)) || null;
    return {
      id,
      name: id === 'chrome' ? 'Google Chrome' : id === 'edge' ? 'Microsoft Edge' : 'Mozilla Firefox',
      engine: id === 'firefox' ? 'firefox' : 'chromium',
      installed: Boolean(exe),
      executablePath: exe,
    };
  });
}

function getSystemInfo() {
  let osCaption = `${os.platform()} ${os.release()}`;
  let physicalCores = 'unknown';
  if (process.platform === 'win32') {
    const out = safeExec(
      'powershell -NoProfile -Command "$o=Get-CimInstance Win32_OperatingSystem; $c=Get-CimInstance Win32_Processor; Write-Output ($o.Caption + \' (\' + $o.Version + \' Build \' + $o.BuildNumber + \')||\' + $c.NumberOfCores)"'
    );
    const [cap, cores] = out.split('||');
    if (cap) osCaption = cap.trim();
    if (cores) physicalCores = Number(cores.trim()) || 'unknown';
  }
  return {
    osCaption,
    cpuModel: os.cpus()[0]?.model?.trim() || 'unknown',
    physicalCores,
    logicalCpus: os.cpus().length,
    totalMemGB: Number((os.totalmem() / 1024 ** 3).toFixed(2)),
    node: process.version,
  };
}

async function runOrbisSite(browser, site, extractSemanticSnapshot, convertToMarkdown, detectChallenge, opts = {}) {
  const page = browser.newPage();
  const t0 = performance.now();
  try {
    const resp = await page.goto(site.url, { timeoutMs: TIMEOUT_MS, ...(opts.gotoOpts || {}) });
    const loadMs = Math.round(performance.now() - t0);
    // Default goto() also waits for the requests the page's scripts started; browsers' load event does not
    if (opts.settle) await page.waitForIdle();
    const settledMs = opts.settle ? Math.round(performance.now() - t0) : null;
    const scriptErrors = page.getLogs().filter((l) => l.type === 'error').map((l) => l.text.split('\n').slice(0, 3).map((x) => x.trim()).join(' ').slice(0, 400));
    const status = resp?.status ?? 200;
    const html = page.content ? page.content() : '';
    const title = page.title ? page.title() : '';
    const snap = page.getSemanticSnapshot ? page.getSemanticSnapshot() : extractSemanticSnapshot(page.document);
    const md = page.getMarkdown ? page.getMarkdown() : convertToMarkdown(page.document);
    const challenge = detectChallenge
      ? detectChallenge({ status, url: site.url, html, title })
      : null;

    const actions = snap.actions || [];
    const fullMap = actions.map((a) => `[@${a.id}] [${a.role}] "${a.name}" (selector: ${a.selector || ''})`).join('\n');
    const compactMap = actions.map((a) => `@${a.id} ${a.role} "${(a.name || '').slice(0, 60)}"`).join('\n');

    return {
      ok: true,
      status,
      title: String(title).slice(0, 90),
      loadMs,
      settledMs,
      scriptErrors,
      htmlKB: Number((Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)),
      textChars: md.length,
      actionsCount: actions.length,
      rawTokens: estimateTokens(html),
      fullTokens: estimateTokens(`${md}\n${fullMap}`),
      compactTokens: estimateTokens(`${md}\n${compactMap}`),
      challenge: challenge?.detected ? `${challenge.vendor || challenge.kind}` : null,
      error: null,
    };
  } catch (err) {
    return {
      ok: false,
      status: null,
      title: '',
      loadMs: Math.round(performance.now() - t0),
      htmlKB: 0,
      textChars: 0,
      actionsCount: 0,
      rawTokens: 0,
      fullTokens: 0,
      compactTokens: 0,
      challenge: null,
      error: err.message,
    };
  }
}

async function runPlaywrightSite(ctx, site) {
  const page = await ctx.newPage();
  const scriptErrors = [];
  page.on('pageerror', (e) => scriptErrors.push(String(e.message).split('\n')[0].slice(0, 200)));
  const t0 = performance.now();
  try {
    let dclMs = null;
    page.once('domcontentloaded', () => { dclMs = Math.round(performance.now() - t0); });
    const resp = await page.goto(site.url, { waitUntil: 'load', timeout: TIMEOUT_MS });
    const loadMs = Math.round(performance.now() - t0);
    if (dclMs === null) dclMs = loadMs;
    const status = resp?.status() ?? null;
    const title = await page.title();
    const html = await page.content();
    const bodyTextLen = await page.evaluate(() => (document.body?.innerText || '').length);
    await page.close();
    return {
      ok: true,
      status,
      title: String(title).slice(0, 90),
      dclMs,
      loadMs,
      scriptErrors,
      htmlKB: Number((Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)),
      textChars: bodyTextLen,
      rawTokens: estimateTokens(html),
      error: null,
    };
  } catch (err) {
    await page.close().catch(() => {});
    return {
      ok: false,
      status: null,
      title: '',
      dclMs: null,
      loadMs: Math.round(performance.now() - t0),
      htmlKB: 0,
      textChars: 0,
      rawTokens: 0,
      error: err.message,
    };
  }
}

// The run with the median load time; a failed run is only reported when most runs failed
function medianRun(runs) {
  const ok = runs.filter((r) => r.ok).sort((a, b) => a.loadMs - b.loadMs);
  const pick = ok.length * 2 > runs.length ? ok[Math.floor((ok.length - 1) / 2)] : runs.find((r) => !r.ok);
  return { ...pick, runs: runs.map((r) => (r.ok ? r.loadMs : null)) };
}

function buildMarkdown(report) {
  const lines = [
    `# Orbis Real-World Live Website Benchmark`,
    ``,
    `> **Zero Fake Data / Brutal Honest Live Audit:** Executed against live public URLs over this machine's network. Any HTTP block, rate limit, anti-bot challenge, or token bloat is reported verbatim.`,
    ``,
    `- **Generated:** ${report.generatedAt}`,
    `- **Orbis Version:** \`${report.versions.orbisPackage}\` (\`${report.versions.orbisGitBranch}\` @ \`${report.versions.orbisGitCommit}\`)`,
    `- **System:** ${report.system.osCaption} · ${report.system.cpuModel} (${report.system.physicalCores} cores / ${report.system.logicalCpus} threads) · ${report.system.totalMemGB} GB RAM · Node \`${report.system.node}\``,
    `- **Browser Versions Measured:** ${report.browsers.map((b) => (b.available ? `**${b.name}** \`${b.version}\`` : `${b.name} *(not installed)*`)).join(' · ')}`,
    `- **Method:** median of ${report.runs} runs per site, a fresh browser context each time, engines interleaved`,
    ``,
    `## 1. Live Load Latency & Status Comparison`,
    ``,
  ];

  const activeBrowsers = report.browsers.filter((b) => b.available);
  lines.push(`| Website (Use Case) | ${activeBrowsers.map((b) => `${b.name}`).join(' | ')} | Fastest full load |`);
  lines.push(`| :--- | ${activeBrowsers.map(() => ':---:').join(' | ')} | :---: |`);

  let fastWins = 0;
  let fullWins = 0;
  const realBrowsers = activeBrowsers.filter((b) => b.id !== 'orbis' && b.id !== 'orbis-fast');

  for (const site of report.sites) {
    const validTimes = activeBrowsers
      .map((b) => ({ b, r: b.results[site.id] }))
      // HTML-only runs no scripts, so it does not compete with full loads
      .filter(({ b, r }) => b.id !== 'orbis-fast' && r?.ok && typeof r.loadMs === 'number');
    const fastestMs = validTimes.length ? Math.min(...validTimes.map((x) => x.r.loadMs)) : null;
    const winner = validTimes.find((x) => x.r.loadMs === fastestMs)?.b?.name || '—';

    const realLoads = realBrowsers
      .map((b) => b.results[site.id]?.loadMs)
      .filter((v) => typeof v === 'number');
    const fastestRealLoad = realLoads.length ? Math.min(...realLoads) : null;

    const fastR = activeBrowsers.find((b) => b.id === 'orbis-fast')?.results[site.id];
    const fullR = activeBrowsers.find((b) => b.id === 'orbis')?.results[site.id];
    if (fastR?.ok && fastestRealLoad !== null && fastR.loadMs <= fastestRealLoad) fastWins++;
    if (fullR?.ok && fastestRealLoad !== null && fullR.loadMs <= fastestRealLoad) fullWins++;

    const cells = activeBrowsers.map((b) => {
      const r = b.results[site.id];
      if (!r) return '—';
      if (!r.ok) return `🔴 ERR (${r.loadMs} ms)`;
      const ch = r.challenge ? ` [${r.challenge}]` : '';
      let badge = '';
      if (fastestRealLoad !== null && (b.id === 'orbis-fast' || b.id === 'orbis')) {
        if (r.loadMs <= fastestRealLoad) badge = '🟢 ';
        else if (r.loadMs <= fastestRealLoad * 1.4) badge = '🟡 ';
        else badge = '🔴 ';
      } else if (r.loadMs === fastestMs) {
        badge = '🟢 ';
      }
      if (typeof r.dclMs === 'number') {
        return `${badge}${r.status ?? '?'} / DCL **${r.dclMs} ms** · Load **${r.loadMs} ms**`;
      }
      const settled = typeof r.settledMs === 'number' ? ` · settled ${r.settledMs} ms` : '';
      const errors = b.id === 'orbis' ? ` · script errors ${r.scriptErrors.length}` : '';
      return `${badge}${r.status ?? '?'} / Load **${r.loadMs} ms**${settled}${errors}${ch}`;
    });
    lines.push(`| **${site.label}** (${site.category})<br/>\`${site.url}\` | ${cells.join(' | ')} | **${winner}** |`);
  }

  lines.push(
    ``,
    `**Legend:** 🟢 At or below the fastest real browser's Load · 🟡 Within 1.4× · 🔴 Slower than that`,
    ``,
    `### How to read this table`,
    ``,
    `- **Orbis Full** runs the page's scripts and ES modules. Load faster than every measured browser: **${fullWins} / ${report.sites.length}** sites. No download is cut short to get there: scripts are bounded by the navigation timeout only, and uncaught script errors are counted in the table.`,
    `- **Orbis HTML only** (\`waitUntil: 'commit'\`) parses the server's HTML and runs no scripts. It is below the browsers' Load on **${fastWins} / ${report.sites.length}** sites, but it does less work: use it for server-rendered pages, not as a like-for-like comparison.`,
    `- **Load** in Chrome/Edge also includes stylesheets, images, fonts, layout and painting, which Orbis does not do.`,
    `- **settled** is when Orbis's default \`goto()\` returns: after the requests the page's scripts started have finished too. Browsers' Load does not wait for those.`,
    `- For visual checks, or pages that need APIs Orbis lacks, use Chrome / Edge (or Orbis \`--engine chrome\`).`,
    ``
  );

  const orbis = report.browsers.find((b) => b.id === 'orbis');
  if (orbis) {
    lines.push(
      ``,
      `## 2. Orbis Real-Site Token Footprint & Extraction Audit`,
      ``,
      `> Token estimate = \`ceil(chars / 4)\`. The full map prints every action with its CSS selector (\`compactSelectors: false\`), which can exceed raw HTML tokens on link-dense sites (see \`hn\` / \`github\`). The compact map leaves selectors out, as Orbis does by default.`,
      ``,
      `| Site | HTTP | HTML KB | Actions | Extracted Chars | Raw HTML Tokens | Full Map Tokens (Δ) | Compact Map Tokens (Δ) | Challenge |`,
      `| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |`
    );
    for (const site of report.sites) {
      const r = orbis.results[site.id];
      if (!r?.ok) {
        lines.push(`| \`${site.id}\` | ERR | — | — | — | — | — | — | ${r?.error || 'Failed'} |`);
        continue;
      }
      const fPct = r.rawTokens ? (((r.fullTokens - r.rawTokens) / r.rawTokens) * 100).toFixed(1) : '0.0';
      const cPct = r.rawTokens ? (((r.compactTokens - r.rawTokens) / r.rawTokens) * 100).toFixed(1) : '0.0';
      lines.push(
        `| **${site.id}** | ${r.status} | ${r.htmlKB} KB | ${r.actionsCount} | ${r.textChars} | ${r.rawTokens} | ${r.fullTokens} (${Number(fPct) > 0 ? '+' : ''}${fPct}%) | **${r.compactTokens} (${Number(cPct) > 0 ? '+' : ''}${cPct}%)** | ${r.challenge || 'None'} |`
      );
    }
  }

  lines.push(
    ``,
    `## 3. Honest Takeaways & Reproduce`,
    ``,
    `- Live network timing varies by ISP, CDN edge, and server caching — treat **live URL timings** as directional real-world observations, and use [benchmark-comparison.md](./benchmark-comparison.md) (local HTTP, median of warm runs) for repeatable engine-vs-engine speed & RAM comparisons.`,
    `- Note on **link-dense sites** (\`hn\`, \`github\`, \`mdn\`): prefer **compact action maps**, \`focusSelector\`, or \`excludeSelectors\` so LLMs stay lean and accurate.`,
    `- Reproduce on your machine:`,
    ``,
    `\`\`\`bash`,
    `npm run benchmark:real`,
    `\`\`\``,
    ``
  );

  return lines.join('\n');
}

function escapeHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function buildHtml(report) {
  const active = report.browsers.filter((b) => b.available);
  const realBrowsers = active.filter((b) => b.id !== 'orbis' && b.id !== 'orbis-fast');
  const headCols = active.map((b) => `<th>${escapeHtml(b.name)}<div style="font-weight:400;opacity:.7">${escapeHtml(b.version)}</div></th>`).join('');
  let fastWins = 0;
  let fullWins = 0;
  const rows = report.sites
    .map((site) => {
      const realLoads = realBrowsers.map((b) => b.results[site.id]?.loadMs).filter((v) => typeof v === 'number');
      const fastestReal = realLoads.length ? Math.min(...realLoads) : null;
      const fastR = active.find((b) => b.id === 'orbis-fast')?.results[site.id];
      const fullR = active.find((b) => b.id === 'orbis')?.results[site.id];
      if (fastR?.ok && fastestReal !== null && fastR.loadMs <= fastestReal) fastWins++;
      if (fullR?.ok && fastestReal !== null && fullR.loadMs <= fastestReal) fullWins++;
      const cells = active
        .map((b) => {
          const r = b.results[site.id];
          if (!r?.ok) return `<td class="bad">ERR (${escapeHtml(r?.error || 'failed')})</td>`;
          let pill = '';
          if (fastestReal !== null && (b.id === 'orbis-fast' || b.id === 'orbis')) {
            if (r.loadMs <= fastestReal) pill = '<span class="pill pill-good">FAST</span> ';
            else if (r.loadMs <= fastestReal * 1.4) pill = '<span class="pill pill-warn">CLOSE</span> ';
            else pill = '<span class="pill pill-bad">SLOW</span> ';
          }
          const timing = typeof r.dclMs === 'number' ? `DCL <b>${r.dclMs} ms</b> · Load <b>${r.loadMs} ms</b>` : `Load <b>${r.loadMs} ms</b>${typeof r.settledMs === 'number' ? ` · settled ${r.settledMs} ms` : ''}${b.id === 'orbis' ? ` · script errors ${r.scriptErrors.length}` : ''}`;
          return `<td>${pill}<span class="good">${escapeHtml(r.status)}</span> · ${timing}${r.challenge ? ` <span class="warn">[${escapeHtml(r.challenge)}]</span>` : ''}</td>`;
        })
        .join('');
      return `<tr><td><b>${escapeHtml(site.label)}</b><div class="sub">${escapeHtml(site.category)} · <code>${escapeHtml(site.url)}</code></div></td>${cells}</tr>`;
    })
    .join('');

  const orbis = report.browsers.find((b) => b.id === 'orbis');
  const tokenRows = report.sites
    .map((site) => {
      const r = orbis?.results[site.id];
      if (!r?.ok) return `<tr><td><code>${escapeHtml(site.id)}</code></td><td colspan="6" class="bad">${escapeHtml(r?.error || 'failed')}</td></tr>`;
      const fPct = r.rawTokens ? Number((((r.fullTokens - r.rawTokens) / r.rawTokens) * 100).toFixed(1)) : 0;
      const cPct = r.rawTokens ? Number((((r.compactTokens - r.rawTokens) / r.rawTokens) * 100).toFixed(1)) : 0;
      return `<tr><td><code>${escapeHtml(site.id)}</code></td><td>${r.status}</td><td>${r.htmlKB} KB</td><td>${r.actionsCount}</td><td>${r.rawTokens}</td><td class="${fPct > 0 ? 'bad' : 'good'}">${r.fullTokens} (${fPct > 0 ? '+' : ''}${fPct}%)</td><td class="${cPct > 0 ? 'bad' : 'good'}">${r.compactTokens} (${cPct > 0 ? '+' : ''}${cPct}%)</td></tr>`;
    })
    .join('');

  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /><title>Orbis Real-World Website Benchmark</title>
<style>
  :root{--bg:#0b1220;--card:#121b2e;--border:#24324d;--text:#e2e8f0;--muted:#94a3b8;--good:#10b981;--bad:#ef4444;--warn:#f59e0b}
  body{margin:0;font-family:system-ui,-apple-system,sans-serif;background:var(--bg);color:var(--text);padding:28px;line-height:1.5}
  .wrap{max-width:1240px;margin:0 auto} h1{margin:0 0 6px} .meta{color:var(--muted);font-size:13px;margin-bottom:18px}
  .card{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:18px;margin-bottom:16px}
  table{width:100%;border-collapse:collapse;font-size:13px} th,td{padding:10px;border-bottom:1px solid var(--border);text-align:left;vertical-align:top}
  th{color:var(--muted);font-size:11px;text-transform:uppercase} .sub{font-size:12px;color:var(--muted);margin-top:3px}
  .good{color:var(--good);font-weight:600} .bad{color:var(--bad);font-weight:600} .warn{color:var(--warn);font-weight:600}
  .pill{display:inline-block;padding:1px 6px;border-radius:999px;font-size:10px;font-weight:700;letter-spacing:.03em}
  .pill-good{background:rgba(16,185,129,.18);color:#34d399}
  .pill-warn{background:rgba(245,158,11,.18);color:#fbbf24}
  .pill-bad{background:rgba(239,68,68,.2);color:#f87171}
  .explain{margin-top:14px;background:#0f172a;border-left:3px solid #ef4444;border-radius:6px;padding:12px 16px;font-size:13px;color:#cbd5e1}
  code{background:#0f172a;padding:2px 5px;border-radius:4px;font-size:11px}
</style></head>
<body><div class="wrap">
  <h1>Orbis Real-World Live Website Benchmark</h1>
  <div class="meta">Generated ${escapeHtml(report.generatedAt)} · ${escapeHtml(report.system.osCaption)} · ${escapeHtml(report.system.cpuModel)} · Node <code>${escapeHtml(report.system.node)}</code></div>
  <div class="card">
    <h2 style="margin-top:0">1. Live Load Latency &amp; Status</h2>
    <table><thead><tr><th>Website</th>${headCols}</tr></thead><tbody>${rows}</tbody></table>
    <div class="explain">
      <b>How to read this:</b> median of ${report.runs} runs. Orbis Full (runs scripts and ES modules) loads faster than every measured browser on <b>${fullWins}/${report.sites.length}</b> sites.
      Orbis HTML only runs no scripts, so it is not a like-for-like comparison (<b>${fastWins}/${report.sites.length}</b>). Browser Load also includes stylesheets, images, layout and painting.
    </div>
  </div>
  <div class="card"><h2 style="margin-top:0">2. Orbis Token Footprint Audit</h2><table><thead><tr><th>Site</th><th>Status</th><th>HTML</th><th>Actions</th><th>Raw Tokens</th><th>Full Map</th><th>Compact Map</th></tr></thead><tbody>${tokenRows}</tbody></table></div>
</div></body></html>`;
}

async function main() {
  if (process.argv.includes('--rerender')) {
    const jsonPath = path.join(REPORTS_DIR, 'real-world-benchmark.json');
    const report = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    fs.writeFileSync(path.join(REPORTS_DIR, 'real-world-benchmark.md'), buildMarkdown(report), 'utf8');
    fs.writeFileSync(path.join(REPORTS_DIR, 'real-world-benchmark.html'), buildHtml(report), 'utf8');
    console.log('Re-rendered real-world-benchmark.{md,html} from existing real measurements.');
    return;
  }
  const distPath = path.join(TARGET_DIR, 'dist', 'index.js');
  const pwPath = path.join(dependencyDir(TARGET_DIR, 'playwright-core'), 'index.mjs');
  const { MemoraBrowser, extractSemanticSnapshot, convertToMarkdown, detectChallenge } = await import(pathToFileURL(distPath).href);
  const pkg = JSON.parse(fs.readFileSync(path.join(TARGET_DIR, 'package.json'), 'utf8'));

  const system = getSystemInfo();
  const versions = {
    orbisPackage: pkg.version,
    orbisGitCommit: safeExec('git rev-parse --short HEAD', TARGET_DIR),
    orbisGitBranch: safeExec('git rev-parse --abbrev-ref HEAD', TARGET_DIR),
  };

  console.log(`\nRunning FAIR REAL-WORLD live website benchmark (${TARGET_SITES.length} public URLs)...\n`);

  const orbisRun = (gotoOpts, settle) => async (site) => {
    const b = new MemoraBrowser({ stealth: true });
    try {
      return await runOrbisSite(b, site, extractSemanticSnapshot, convertToMarkdown, detectChallenge, { gotoOpts, settle });
    } finally {
      await b.close();
    }
  };
  const engines = [
    { id: 'orbis-fast', name: "Orbis HTML only (`waitUntil: 'commit'`)", version: versions.orbisPackage, available: true, run: orbisRun({ waitUntil: 'commit' }, false) },
    { id: 'orbis', name: 'Orbis Full (JS + ES modules)', version: versions.orbisPackage, available: true, run: orbisRun({ settleTimeoutMs: 0 }, true) },
  ];
  const launched = [];
  if (!SKIP_BROWSERS && fs.existsSync(pwPath)) {
    const pw = await import(pathToFileURL(pwPath).href);
    for (const info of detectBrowsers()) {
      if (!info.installed) {
        engines.push({ id: info.id, name: info.name, version: null, available: false });
        continue;
      }
      const br = await (info.engine === 'firefox' ? pw.firefox : pw.chromium).launch({ headless: true, executablePath: info.executablePath });
      launched.push(br);
      engines.push({
        id: info.id, name: info.name, version: br.version(), available: true,
        run: async (site) => {
          const ctx = await br.newContext();
          try { return await runPlaywrightSite(ctx, site); } finally { await ctx.close(); }
        },
      });
    }
  }

  const active = engines.filter((e) => e.available);
  const samples = new Map(active.map((e) => [e.id, Object.fromEntries(TARGET_SITES.map((s) => [s.id, []]))]));
  for (let round = 0; round < RUNS; round++) {
    for (const s of TARGET_SITES) {
      // Rotate who goes first, so no engine always gets the cold DNS / CDN cache
      for (let i = 0; i < active.length; i++) {
        const e = active[(i + round) % active.length];
        const r = await e.run(s);
        samples.get(e.id)[s.id].push(r);
        console.log(`  [${round + 1}/${RUNS}] ${s.id} · ${e.name}: ${r.ok ? `${r.status} ${r.loadMs}ms, ${r.scriptErrors.length} script errors` : `ERR ${r.error}`}`);
      }
    }
  }
  await Promise.all(launched.map((b) => b.close()));
  const browsersOut = engines.map(({ run, ...e }) => ({
    ...e,
    results: e.available ? Object.fromEntries(TARGET_SITES.map((s) => [s.id, medianRun(samples.get(e.id)[s.id])])) : {},
  }));

  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const report = { generatedAt: new Date().toISOString(), runs: RUNS, system, versions, sites: TARGET_SITES, browsers: browsersOut };
  fs.writeFileSync(path.join(REPORTS_DIR, 'real-world-benchmark.json'), JSON.stringify(report, null, 2), 'utf8');
  fs.writeFileSync(path.join(REPORTS_DIR, 'real-world-benchmark.md'), buildMarkdown(report), 'utf8');
  fs.writeFileSync(path.join(REPORTS_DIR, 'real-world-benchmark.html'), buildHtml(report), 'utf8');

  console.log(`\nReal-world reports written to orbis/reports/real-world-benchmark.{json,md,html}\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

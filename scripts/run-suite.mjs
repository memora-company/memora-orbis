#!/usr/bin/env node
/**
 * Orbis Comprehensive Test & Performance Runner
 *
 * Runs memora-browser test suites by category (perf, core, security, protocols, qa, phases, all)
 * and writes structured reports directly into orbis/reports/:
 *   - reports/latest-report.json
 *   - reports/latest-report.md
 *   - reports/latest-report.html
 *   - reports/history/<timestamp>.json
 *   - reports/logs/<suite>.log
 */

import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ORBIS_ROOT = path.resolve(__dirname, '..');
const REPORTS_DIR = path.join(ORBIS_ROOT, 'reports');
const HISTORY_DIR = path.join(REPORTS_DIR, 'history');
const LOGS_DIR = path.join(REPORTS_DIR, 'logs');

const SUITES = [
  // Performance & Benchmarks
  { id: 'benchmark', category: 'perf', file: 'tests/benchmark.ts', description: 'Core distillation, latency, token compression & RSS benchmark' },
  { id: 'concurrency', category: 'perf', file: 'tests/test-concurrency.ts', description: 'Multi-tab & isolated context concurrency load test' },
  { id: 'ram-levels', category: 'perf', file: 'tests/test-ram-levels.ts', description: 'Memory scaling across tab/page counts' },

  // Core Engine & Features
  { id: 'scripts', category: 'core', file: 'tests/test-scripts.ts', description: 'V8 sandbox JS execution & DOM mutation' },
  { id: 'page-loading', category: 'core', file: 'tests/test-page-loading.ts', description: 'HTTP/2 scheduling, ES module graph, DOM members & page error isolation' },
  { id: 'page-isolation', category: 'core', file: 'tests/test-page-isolation.ts', description: 'Per-page prototypes: pages, engine and host do not see each other\'s patches' },
  { id: 'agents', category: 'core', file: 'tests/test-agent-features.ts', description: 'Agent action maps, locators, state diffs & forks' },
  { id: 'declutter', category: 'core', file: 'tests/test-declutter.ts', description: 'Consent banner & overlay declutter shield' },
  { id: 'documents', category: 'core', file: 'tests/test-document-extractor.ts', description: 'PDF/DOCX/XLSX/CSV/JSON document extraction' },
  { id: 'known-issues', category: 'core', file: 'tests/test-known-issues.ts', description: 'Regression suite for known engine edge cases' },
  { id: 'review-fixes', category: 'core', file: 'tests/test-review-fixes.ts', description: 'Regression suite for review fixes' },
  { id: 'open-engine', category: 'core', file: 'tests/test-open-engine.ts', description: 'Open engine regression suite' },

  // Security & Network Controls
  { id: 'firewall', category: 'security', file: 'tests/test-firewall.ts', description: 'Prompt-injection firewall policy enforcement' },
  { id: 'submit-guard', category: 'security', file: 'tests/test-submit-guard.ts', description: 'Form submission & write-action guardrails' },
  { id: 'dataflow', category: 'security', file: 'tests/test-dataflow.ts', description: 'Cross-site taint & data-flow guard' },
  { id: 'challenge', category: 'security', file: 'tests/test-challenge.ts', description: 'CAPTCHA/WAF/429 challenge detection' },
  { id: 'robots', category: 'security', file: 'tests/test-robots.ts', description: 'RFC 9309 robots.txt compliance' },
  { id: 'proxy', category: 'security', file: 'tests/test-proxy.ts', description: 'HTTP/HTTPS/SOCKS5 proxy routing' },

  // Protocols & Integrations
  { id: 'open-cdp', category: 'protocols', file: 'tests/test-open-cdp.ts', description: 'Chrome DevTools Protocol compliance' },
  { id: 'open-webdriver', category: 'protocols', file: 'tests/test-open-webdriver.ts', description: 'W3C WebDriver protocol compliance' },
  { id: 'selenium', category: 'protocols', file: 'tests/test-selenium.ts', description: 'Selenium WebDriver end-to-end checks' },
  { id: 'open-mcp', category: 'protocols', file: 'tests/test-open-mcp.ts', description: 'MCP tool discovery & invocation checks' },
  { id: 'daemon', category: 'protocols', file: 'tests/test-daemon.ts', description: 'Persistent shell session daemon' },
  { id: 'a2a', category: 'protocols', file: 'tests/test-a2a.ts', description: 'A2A 1.0 agent server protocol' },

  // QA, Screenshots & Storage
  { id: 'qa', category: 'qa', file: 'tests/test-qa.ts', description: 'Accessibility audit, Web Vitals & visual regression' },
  { id: 'screenshots', category: 'qa', file: 'tests/test-screenshots-all.ts', description: 'On-demand screenshot rendering across surfaces' },
  { id: 'uploads', category: 'qa', file: 'tests/test-file-upload.ts', description: 'File upload via SDK/CDP/Selenium/FormData' },
  { id: 'failure-snapshot', category: 'qa', file: 'tests/test-failure-snapshot.ts', description: 'Script-free HTML+CSS failure snapshot artifacts' },
  { id: 'cookie-ws', category: 'qa', file: 'tests/test-cookie-websocket.ts', description: 'document.cookie & WebSocket support' },

  // Phase 1-3 End-to-End Suites
  { id: 'phase1-mcp', category: 'phases', file: 'tests/test-phase1-mcp.ts', description: 'Phase 1 MCP tests' },
  { id: 'phase1-native', category: 'phases', file: 'tests/test-phase1-native.ts', description: 'Phase 1 native engine tests' },
  { id: 'phase1-chrome', category: 'phases', file: 'tests/test-phase1-chrome.ts', description: 'Phase 1 Chrome engine tests' },
  { id: 'phase1-e2e', category: 'phases', file: 'tests/test-phase1-e2e.ts', timeoutMs: 240_000, description: 'Phase 1 E2E tests' },
  { id: 'phase2-units', category: 'phases', file: 'tests/test-phase2-units.ts', description: 'Phase 2 unit tests' },
  { id: 'phase2-mcp-native', category: 'phases', file: 'tests/test-phase2-mcp.ts', args: ['native'], description: 'Phase 2 MCP native tests' },
  { id: 'phase2-mcp-chrome', category: 'phases', file: 'tests/test-phase2-mcp.ts', args: ['chrome'], description: 'Phase 2 MCP chrome tests' },
  { id: 'phase2-fallback', category: 'phases', file: 'tests/test-phase2-fallback.ts', description: 'Phase 2 engine fallback tests' },
  { id: 'phase3-webbotauth', category: 'phases', file: 'tests/test-phase3-webbotauth.ts', description: 'Phase 3 Web Bot Auth tests' },
  { id: 'phase3-webmcp', category: 'phases', file: 'tests/test-phase3-webmcp.ts', description: 'Phase 3 WebMCP tests' },
  { id: 'phase3-login', category: 'phases', file: 'tests/test-phase3-login.ts', description: 'Phase 3 login flow tests' },
  { id: 'phase3-live', category: 'phases', file: 'tests/test-phase3-live.ts', description: 'Phase 3 live view tests' },
  { id: 'phase3-payments', category: 'phases', file: 'tests/test-phase3-payments.ts', description: 'Phase 3 payments guard tests' },
  { id: 'phase3-mcp', category: 'phases', file: 'tests/test-phase3-mcp.ts', description: 'Phase 3 MCP tests' },
  { id: 'phase3-e2e', category: 'phases', file: 'tests/test-phase3-e2e.ts', description: 'Phase 3 E2E tests' },
];

const CATEGORIES = ['perf', 'core', 'security', 'protocols', 'qa', 'phases'];
const DEFAULT_CATEGORIES = ['perf', 'core', 'security', 'protocols', 'qa'];

function parseArgs(argv) {
  const opts = {
    categories: [],
    only: [],
    list: false,
    build: false,
    timeoutMs: 120_000,
    jobs: 1,
    target: process.env.ORBIS_TARGET || path.resolve(ORBIS_ROOT, '..', 'memora-browser'),
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--list') opts.list = true;
    else if (a === '--render') opts.render = true;
    else if (a === '--build') opts.build = true;
    else if (a === '--category' || a === '-c') {
      const val = argv[++i] || '';
      opts.categories.push(...val.split(',').map((s) => s.trim()).filter(Boolean));
    } else if (a === '--only' || a === '-o') {
      const val = argv[++i] || '';
      opts.only.push(...val.split(',').map((s) => s.trim()).filter(Boolean));
    } else if (a === '--timeout' || a === '-t') {
      opts.timeoutMs = Number(argv[++i]) || 120_000;
    } else if (a === '--jobs' || a === '-j') {
      opts.jobs = Math.max(1, Number(argv[++i]) || 1);
    } else if (a === '--target') {
      opts.target = path.resolve(argv[++i] || opts.target);
    } else if (a === '--help' || a === '-h') {
      printHelp();
      process.exit(0);
    }
  }
  return opts;
}

function printHelp() {
  console.log(`
Orbis Test & Performance Runner

Usage:
  node scripts/run-suite.mjs [options]

Options:
  -c, --category <list>  Comma-separated: perf,core,security,protocols,qa,phases,all
  -o, --only <list>      Run specific suite id(s), comma-separated
      --target <path>    Path to memora-browser repo (default: ../memora-browser)
      --build            Run npm run build in memora-browser before tests
  -t, --timeout <ms>     Per-suite timeout in ms (default: 120000)
  -j, --jobs <n>         Suites to run at the same time (default 1; performance suites always run alone)
      --render           Rebuild the report from the last run's JSON and logs, without running tests
      --list             List all available suites and exit
  -h, --help             Show this help message
`);
}

function getGitInfo(repoPath) {
  const safe = (cmd) => {
    try {
      return execSync(cmd, { cwd: repoPath, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    } catch {
      return 'unknown';
    }
  };
  return {
    commit: safe('git rev-parse --short HEAD'),
    branch: safe('git rev-parse --abbrev-ref HEAD'),
    dirty: safe('git status --porcelain') !== '',
  };
}

function extractMetrics(output) {
  const metrics = [];
  const patterns = [
    { label: 'RSS Memory', re: /RSS[^:\n]*:\s*([0-9.]+\s*MB)/i },
    { label: 'Heap Used', re: /Heap[^:\n]*:\s*([0-9.]+\s*MB)/i },
    { label: 'Token Reduction', re: /([0-9.]+%\s*(?:fewer|reduction|savings|compressed))/i },
    { label: 'Pass Summary', re: /(\d+\s*\/\s*\d+\s*(?:passed|tests|checks))/i },
    { label: 'Duration/Latency', re: /(?:avg|median|average)[^:\n]*:\s*([0-9.]+\s*ms)/i },
  ];
  for (const p of patterns) {
    const m = output.match(p.re);
    if (m) metrics.push({ label: p.label, value: m[1].trim() });
  }
  return metrics;
}

// Names of the checks a suite printed: "✓ name", "ok name" or "PASS name", without the duration
function extractCases(output) {
  const cases = [];
  for (const line of output.split(/\r?\n/)) {
    const m = /^\s*(?:(✓|✔|✅|ok|PASS)|(✗|✘|❌|not ok|FAIL))(?:\s*[:|-])?\s+(\S.*)$/.exec(line);
    if (!m) continue;
    const name = m[3].replace(/\s*\(\d+(?:\.\d+)?\s*m?s\)\s*$/, '').trim();
    // "25 passed, 0 failed" is a suite's own total, not a case
    if (name && !/\b\d+ passed, \d+ failed\b/.test(name)) cases.push({ name, passed: !!m[1] });
  }
  return cases;
}

function runSuite(suite, targetDir, tsxCli, timeoutMs) {
  return new Promise((resolve) => {
    const fullPath = path.join(targetDir, suite.file);
    if (!fs.existsSync(fullPath)) {
      resolve({
        id: suite.id,
        category: suite.category,
        file: suite.file,
        description: suite.description,
        status: 'skipped',
        exitCode: null,
        durationMs: 0,
        metrics: [],
        cases: [],
        errorSummary: `File not found: ${suite.file}`,
        logFile: null,
      });
      return;
    }

    const args = [tsxCli, suite.file, ...(suite.args || [])];
    const start = Date.now();
    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const child = spawn(process.execPath, args, {
      cwd: targetDir,
      env: { ...process.env, FORCE_COLOR: '0' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGTERM');
      setTimeout(() => {
        if (!child.killed) child.kill('SIGKILL');
      }, 3000);
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      const durationMs = Date.now() - start;
      const combined = `${stdout}\n${stderr}`.trim();
      const logFileName = `${suite.id}.log`;
      const logPath = path.join(LOGS_DIR, logFileName);
      fs.writeFileSync(logPath, combined, 'utf8');

      const status = timedOut ? 'timeout' : code === 0 ? 'passed' : 'failed';
      const lines = combined.split(/\r?\n/).filter(Boolean);
      const errorSummary =
        status === 'passed'
          ? ''
          : timedOut
            ? `Timed out after ${timeoutMs}ms`
            : lines.slice(-12).join('\n');

      resolve({
        id: suite.id,
        category: suite.category,
        file: suite.file,
        description: suite.description,
        status,
        exitCode: code,
        durationMs,
        metrics: extractMetrics(combined),
        cases: extractCases(combined),
        errorSummary,
        logFile: `logs/${logFileName}`,
      });
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({
        id: suite.id,
        category: suite.category,
        file: suite.file,
        description: suite.description,
        status: 'failed',
        exitCode: -1,
        durationMs: Date.now() - start,
        metrics: [],
        cases: [],
        errorSummary: err.message,
        logFile: null,
      });
    });
  });
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildMarkdown(report) {
  const s = report.summary;
  const lines = [
    `# Orbis Test & Performance Report`,
    ``,
    `- **Generated:** ${report.generatedAt}`,
    `- **Orbis version:** \`${report.version}\` (${report.git.branch} @ \`${report.git.commit}\`${report.git.dirty ? ' plus uncommitted changes' : ''})`,
    `- **Runtime:** Node ${report.system.node} · ${report.system.platform} ${report.system.arch} · ${report.system.cpus} CPUs`,
    `- **Total Duration:** ${(s.durationMs / 1000).toFixed(2)}s`,
    ``,
    `## Summary`,
    ``,
    `| Suites | Passed | Failed | Timeout | Skipped | Pass Rate | Test cases passed |`,
    `| :---: | :---: | :---: | :---: | :---: | :---: | :---: |`,
    `| ${s.total} | ${s.passed} | ${s.failed} | ${s.timeout} | ${s.skipped} | ${s.passRate}% | ${s.casesPassed} / ${s.cases} |`,
    ``,
    `## Category Breakdown`,
    ``,
    `| Category | Passed | Failed | Skipped | Duration |`,
    `| :--- | :---: | :---: | :---: | :---: |`,
  ];

  for (const [cat, c] of Object.entries(report.byCategory)) {
    lines.push(`| ${cat} | ${c.passed} | ${c.failed + c.timeout} | ${c.skipped} | ${(c.durationMs / 1000).toFixed(2)}s |`);
  }

  lines.push(``, `## Suite Results`, ``);
  lines.push(`| Suite | What it checks | Status | Test cases | Duration |`);
  lines.push(`| :--- | :--- | :---: | :---: | :---: |`);

  for (const r of report.results) {
    const icon = r.status === 'passed' ? 'PASS' : r.status === 'skipped' ? 'SKIP' : r.status.toUpperCase();
    lines.push(`| \`${r.id}\` | ${r.description.replace(/\|/g, '\\|')} | **${icon}** | ${r.cases.filter((c) => c.passed).length} / ${r.cases.length} | ${(r.durationMs / 1000).toFixed(2)}s |`);
  }

  const failures = report.results.filter((r) => r.status === 'failed' || r.status === 'timeout');
  if (failures.length) {
    lines.push(``, `## Failures`, ``);
    for (const f of failures) {
      lines.push(`### \`${f.id}\` (${f.file})`, ``, '```text', f.errorSummary || 'No output captured', '```', ``);
    }
  }

  lines.push(``, `## Test cases`, ``, `Every check the suites printed in this run.`, ``);
  for (const r of report.results) {
    if (!r.cases.length) continue;
    lines.push(`<details>`, `<summary><b>${escapeHtml(r.id)}</b> (${r.cases.length}): ${escapeHtml(r.description)}</summary>`, ``);
    for (const c of r.cases) lines.push(`- ${c.passed ? '✅' : '❌'} ${escapeHtml(c.name).replace(/([*_`|[\]])/g, '\\$1')}`);
    lines.push(``, `</details>`, ``);
  }

  return lines.join('\n') + '\n';
}

function buildHtml(report) {
  const s = report.summary;
  const rows = report.results
    .map((r) => {
      const badgeClass =
        r.status === 'passed' ? 'pass' : r.status === 'skipped' ? 'skip' : 'fail';
      const metricsHtml = r.metrics.length
        ? r.metrics.map((m) => `<span class="chip">${escapeHtml(m.label)}: <b>${escapeHtml(m.value)}</b></span>`).join(' ')
        : '<span class="muted">—</span>';
      const detailsHtml = r.errorSummary
        ? `<details><summary>Error details</summary><pre>${escapeHtml(r.errorSummary)}</pre></details>`
        : '';
      const casesHtml = r.cases.length
        ? `<details><summary>${r.cases.length} test cases</summary><ul>${r.cases.map((c) => `<li>${c.passed ? '✅' : '❌'} ${escapeHtml(c.name)}</li>`).join('')}</ul></details>`
        : '';
      return `<tr data-cat="${escapeHtml(r.category)}" data-status="${escapeHtml(r.status)}">
        <td><code>${escapeHtml(r.id)}</code><div class="sub">${escapeHtml(r.description)}</div>${casesHtml}${detailsHtml}</td>
        <td><span class="cat">${escapeHtml(r.category)}</span></td>
        <td><span class="badge ${badgeClass}">${escapeHtml(r.status.toUpperCase())}</span></td>
        <td>${(r.durationMs / 1000).toFixed(2)}s</td>
        <td>${metricsHtml}</td>
      </tr>`;
    })
    .join('\n');

  const catOptions = Object.keys(report.byCategory)
    .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Orbis Test & Performance Report</title>
  <style>
    :root { --bg:#0b1220; --card:#121b2e; --border:#24324d; --text:#e2e8f0; --muted:#94a3b8; --pass:#10b981; --fail:#ef4444; --skip:#f59e0b; --accent:#14b8a6; }
    * { box-sizing: border-box; }
    body { margin:0; font-family: system-ui, -apple-system, sans-serif; background:var(--bg); color:var(--text); padding:28px; }
    .wrap { max-width: 1180px; margin: 0 auto; }
    h1 { margin:0 0 6px; font-size:24px; }
    .meta { color:var(--muted); font-size:13px; margin-bottom:20px; }
    .cards { display:grid; grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); gap:12px; margin-bottom:20px; }
    .card { background:var(--card); border:1px solid var(--border); border-radius:10px; padding:14px 16px; }
    .card .k { color:var(--muted); font-size:12px; text-transform:uppercase; letter-spacing:.04em; }
    .card .v { font-size:26px; font-weight:700; margin-top:4px; }
    .pass-text { color:var(--pass); } .fail-text { color:var(--fail); } .skip-text { color:var(--skip); }
    .controls { display:flex; gap:10px; flex-wrap:wrap; margin-bottom:14px; }
    input, select { background:var(--card); color:var(--text); border:1px solid var(--border); border-radius:8px; padding:8px 12px; font-size:13px; }
    table { width:100%; border-collapse:collapse; background:var(--card); border:1px solid var(--border); border-radius:10px; overflow:hidden; }
    th, td { text-align:left; padding:12px 14px; border-bottom:1px solid var(--border); font-size:13px; vertical-align:top; }
    th { color:var(--muted); font-size:11px; text-transform:uppercase; letter-spacing:.05em; background:#0f172a; }
    .sub { color:var(--muted); font-size:12px; margin-top:3px; }
    .badge { display:inline-block; padding:3px 8px; border-radius:999px; font-size:11px; font-weight:700; }
    .badge.pass { background:rgba(16,185,129,.15); color:var(--pass); }
    .badge.fail { background:rgba(239,68,68,.15); color:var(--fail); }
    .badge.skip { background:rgba(245,158,11,.15); color:var(--skip); }
    .cat { background:#1e293b; padding:3px 8px; border-radius:6px; font-size:12px; color:#cbd5e1; }
    .chip { display:inline-block; background:#0f172a; border:1px solid var(--border); border-radius:6px; padding:2px 7px; font-size:11px; margin:2px 2px 0 0; }
    details { margin-top:8px; }
    summary { cursor:pointer; color:var(--accent); font-size:12px; }
    pre { background:#090e1a; border:1px solid var(--border); border-radius:6px; padding:10px; overflow:auto; font-size:11px; max-height:220px; }
    details ul { margin:8px 0 0; padding-left:4px; list-style:none; font-size:12px; line-height:1.6; }
    .muted { color:var(--muted); }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>Orbis Test &amp; Performance Report</h1>
    <div class="meta">
      Orbis ${escapeHtml(report.version)} &middot; Generated ${escapeHtml(report.generatedAt)} &middot; Branch <code>${escapeHtml(report.git.branch)}</code> @ <code>${escapeHtml(report.git.commit)}</code> &middot; Node ${escapeHtml(report.system.node)} (${escapeHtml(report.system.platform)} ${escapeHtml(report.system.arch)})
    </div>
    <div class="cards">
      <div class="card"><div class="k">Total Suites</div><div class="v">${s.total}</div></div>
      <div class="card"><div class="k">Passed</div><div class="v pass-text">${s.passed}</div></div>
      <div class="card"><div class="k">Failed / Timeout</div><div class="v fail-text">${s.failed + s.timeout}</div></div>
      <div class="card"><div class="k">Skipped</div><div class="v skip-text">${s.skipped}</div></div>
      <div class="card"><div class="k">Test Cases Passed</div><div class="v">${s.casesPassed} / ${s.cases}</div></div>
      <div class="card"><div class="k">Pass Rate</div><div class="v">${s.passRate}%</div></div>
      <div class="card"><div class="k">Total Time</div><div class="v">${(s.durationMs / 1000).toFixed(1)}s</div></div>
    </div>
    <div class="controls">
      <input id="q" type="search" placeholder="Filter suites..." />
      <select id="cat"><option value="">All categories</option>${catOptions}</select>
      <select id="st"><option value="">All statuses</option><option value="passed">Passed</option><option value="failed">Failed</option><option value="timeout">Timeout</option><option value="skipped">Skipped</option></select>
    </div>
    <table>
      <thead><tr><th>Suite</th><th>Category</th><th>Status</th><th>Duration</th><th>Metrics</th></tr></thead>
      <tbody id="rows">${rows}</tbody>
    </table>
  </div>
  <script>
    const q = document.getElementById('q'), cat = document.getElementById('cat'), st = document.getElementById('st');
    const apply = () => {
      const text = q.value.toLowerCase();
      document.querySelectorAll('#rows tr').forEach((tr) => {
        const okText = !text || tr.textContent.toLowerCase().includes(text);
        const okCat = !cat.value || tr.dataset.cat === cat.value;
        const okSt = !st.value || tr.dataset.status === st.value;
        tr.style.display = okText && okCat && okSt ? '' : 'none';
      });
    };
    [q, cat, st].forEach((el) => el.addEventListener('input', apply));
  </script>
</body>
</html>`;
}

function writeReport(report) {
  report.summary.cases = report.results.reduce((n, r) => n + r.cases.length, 0);
  report.summary.casesPassed = report.results.reduce((n, r) => n + r.cases.filter((c) => c.passed).length, 0);
  const [jsonPath, mdPath, htmlPath] = ['json', 'md', 'html'].map((ext) => path.join(REPORTS_DIR, `latest-report.${ext}`));
  fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2), 'utf8');
  fs.writeFileSync(mdPath, buildMarkdown(report), 'utf8');
  fs.writeFileSync(htmlPath, buildHtml(report), 'utf8');
  return { jsonPath, mdPath, htmlPath };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  if (opts.render) {
    const report = JSON.parse(fs.readFileSync(path.join(REPORTS_DIR, 'latest-report.json'), 'utf8'));
    for (const r of report.results) {
      const log = r.logFile && path.join(REPORTS_DIR, r.logFile);
      if (log && fs.existsSync(log)) r.cases = extractCases(fs.readFileSync(log, 'utf8'));
    }
    writeReport(report);
    console.log(`Rebuilt latest-report.{json,md,html}: ${report.summary.casesPassed} / ${report.summary.cases} test cases passed`);
    return;
  }

  if (opts.list) {
    console.log(`\nAvailable Orbis / memora-browser test suites (${SUITES.length}):\n`);
    for (const cat of CATEGORIES) {
      const items = SUITES.filter((s) => s.category === cat);
      console.log(`[${cat}] (${items.length})`);
      for (const s of items) {
        console.log(`  - ${s.id.padEnd(20)} ${s.description}`);
      }
    }
    return;
  }

  if (!fs.existsSync(opts.target)) {
    console.error(`Target repo not found: ${opts.target}`);
    process.exit(1);
  }

  const tsxCli = path.join(opts.target, 'node_modules', 'tsx', 'dist', 'cli.mjs');
  if (!fs.existsSync(tsxCli)) {
    console.error(`tsx CLI not found at ${tsxCli}. Run npm install in ${opts.target} first.`);
    process.exit(1);
  }

  let selected;
  if (opts.only.length) {
    const wanted = new Set(opts.only);
    selected = SUITES.filter((s) => wanted.has(s.id));
    if (!selected.length) {
      console.error(`No suites matched --only ${opts.only.join(',')}`);
      process.exit(1);
    }
  } else {
    const cats = opts.categories.length
      ? opts.categories.includes('all')
        ? CATEGORIES
        : opts.categories
      : DEFAULT_CATEGORIES;
    const catSet = new Set(cats);
    selected = SUITES.filter((s) => catSet.has(s.category));
  }

  if (opts.build) {
    console.log(`Building ${opts.target}...`);
    execSync('npm run build', { cwd: opts.target, stdio: 'inherit' });
  }

  fs.mkdirSync(HISTORY_DIR, { recursive: true });
  fs.mkdirSync(LOGS_DIR, { recursive: true });

  console.log(`\nRunning ${selected.length} suite(s) from ${opts.target}...\n`);
  const overallStart = Date.now();
  const results = [];

  const run = async (suite) => {
    const res = await runSuite(suite, opts.target, tsxCli, suite.timeoutMs || opts.timeoutMs);
    results[selected.indexOf(suite)] = res;
    const label = res.status === 'passed' ? 'PASS' : res.status.toUpperCase();
    console.log(`  [${suite.category}] ${suite.id}... ${label} (${(res.durationMs / 1000).toFixed(2)}s)`);
  };
  // Performance suites measure time and memory, so each of them runs alone, before the parallel ones
  for (const suite of selected.filter((s) => s.category === 'perf')) await run(suite);
  const queue = selected.filter((s) => s.category !== 'perf').sort((x, y) => (y.timeoutMs || 0) - (x.timeoutMs || 0));
  await Promise.all(Array.from({ length: opts.jobs }, async () => {
    while (queue.length) await run(queue.shift());
  }));

  const durationMs = Date.now() - overallStart;
  const passed = results.filter((r) => r.status === 'passed').length;
  const failed = results.filter((r) => r.status === 'failed').length;
  const timeout = results.filter((r) => r.status === 'timeout').length;
  const skipped = results.filter((r) => r.status === 'skipped').length;
  const executed = passed + failed + timeout;
  const passRate = executed ? ((passed / executed) * 100).toFixed(1) : '0.0';

  const byCategory = {};
  for (const r of results) {
    if (!byCategory[r.category]) {
      byCategory[r.category] = { passed: 0, failed: 0, timeout: 0, skipped: 0, durationMs: 0 };
    }
    byCategory[r.category][r.status]++;
    byCategory[r.category].durationMs += r.durationMs;
  }

  const report = {
    generatedAt: new Date().toISOString(),
    version: JSON.parse(fs.readFileSync(path.join(opts.target, 'package.json'), 'utf8')).version,
    git: getGitInfo(opts.target),
    system: {
      node: process.version,
      platform: os.platform(),
      arch: os.arch(),
      cpus: os.cpus().length,
      totalMemGB: Number((os.totalmem() / 1024 ** 3).toFixed(1)),
    },
    summary: {
      total: results.length,
      passed,
      failed,
      timeout,
      skipped,
      passRate: Number(passRate),
      durationMs,
    },
    byCategory,
    results,
  };

  const stamp = report.generatedAt.replace(/[:.]/g, '-');
  const { jsonPath, mdPath, htmlPath } = writeReport(report);
  const histPath = path.join(HISTORY_DIR, `${stamp}.json`);
  fs.copyFileSync(jsonPath, histPath);

  console.log(`\nSummary: ${passed}/${executed} passed (${passRate}%), ${failed} failed, ${timeout} timed out, ${skipped} skipped in ${(durationMs / 1000).toFixed(2)}s`);
  console.log(`Reports written to:`);
  console.log(`  - ${jsonPath}`);
  console.log(`  - ${mdPath}`);
  console.log(`  - ${htmlPath}`);
  console.log(`  - ${histPath}\n`);

  process.exit(failed + timeout > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

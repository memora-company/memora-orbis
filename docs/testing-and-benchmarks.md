# Orbis Enterprise Testing, Benchmarks & QA Capabilities

This guide documents every test category, complex real-world website scenario, QA artifact, and reproducible benchmark shipped with **Orbis by Memora**.

> **Live Generated Reports (Real Runs — Zero Fake Data):**
> - **Multi-Browser Benchmark (Chrome / Edge / Firefox vs. Orbis):** [Markdown Report](../reports/benchmark-comparison.md) · [Interactive HTML Dashboard](../reports/benchmark-comparison.html) · [Raw JSON](../reports/benchmark-comparison.json)
> - **Real-World Live Website Benchmark (public URLs):** [Markdown Report](../reports/real-world-benchmark.md) · [Interactive HTML Dashboard](../reports/real-world-benchmark.html) · [Raw JSON](../reports/real-world-benchmark.json)
> - **LLM Token ROI, 500-Page Soak (p50/p95/p99) & Security Scorecard:** [Markdown Report](../reports/value-and-roi-report.md) · [Interactive HTML Dashboard](../reports/value-and-roi-report.html) · [Raw JSON](../reports/value-and-roi-report.json)
> - **Full 44-Suite Test Execution Report:** [Markdown Report](../reports/latest-report.md) · [Interactive HTML Dashboard](../reports/latest-report.html) · [Raw JSON](../reports/latest-report.json)
> - **Runners:** [run-suite.mjs](../scripts/run-suite.mjs) · [benchmark-compare.mjs](../scripts/benchmark-compare.mjs) · [real-world-benchmark.mjs](../scripts/real-world-benchmark.mjs) · [value-and-roi-report.mjs](../scripts/value-and-roi-report.mjs)

---

## 1. What QA Teams & SDETs Get From Orbis

| Capability | What Orbis Produces | Primary Use Case | How It Looks / Format |
| :--- | :--- | :--- | :--- |
| **Semantic Action Maps** | Numbered interactive controls (`@1`, `@2`, labels, roles, selectors) | Resilient automation & LLM agents | Structured text + JSON array |
| **State Diffs (`diff()`)** | Added, removed, and changed DOM elements, URL & title transitions | Regression verification after clicks/submits | Compact delta report |
| **Script-Free Failure Snapshots** | Self-contained HTML + CSS snapshot captured on failure | Debugging broken flows without heavy video files | `.html` artifact (JS stripped) |
| **On-Demand Screenshots** | Rendered PNG via installed Chrome/Edge (`only-on-failure`) | Visual sign-off & CI failure triage | PNG buffer / file (zero cost when tests pass) |
| **Accessibility Audits** | Landmark, label, contrast & semantic role checks | Automated a11y gates in CI | Structured JSON + pass/fail list |
| **Web Vitals & Performance Telemetry** | Parse latency, distillation ms, RSS/heap MB, token footprint | Performance regression budgeting | JSON metrics + SVG bar charts |
| **HAR & Network Logs** | Captured HTTP requests, status codes, headers & redirect chains | API contract & auth debugging | HAR JSON / structured log |
| **Prompt-Injection Firewall Audit** | Signed decision log of blocked writes, tainted cross-site data & approvals | AI agent security & SOC 2 evidence | Append-only signed JSON log |
| **Visual Suite & Benchmark Dashboards** | Filterable suite table, expandable error traces, inline SVG charts | Executive review & release gates | `latest-report.{md,html,json}` |

---

## 2. Complex Real-World Website Scenarios Tested

### A. Multi-Step Enterprise Onboarding & Checkout Wizards (`wizard`)
- **Complexity:** Stateful DOM transitions (`step-1 → step-2 → step-3`), hidden/revealed sections, form validation, `<select>` dropdowns, final confirmation assertions.
- **Verified across:** Orbis, Google Chrome, Microsoft Edge (and Firefox when installed).
- **Suites:** `agents`, `benchmark`, `phase1-e2e`.

### B. Dynamic Client-Side SPAs & State Mutations (`spa`, `scripts`)
- **Complexity:** Initial JS hydration of 40+ dynamic list items, event-listener filtering (`degraded` vs `all`), live DOM re-rendering, counter updates inside Node `vm` sandbox.
- **Suites:** `scripts`, `review-fixes`, `known-issues`.

### C. High-Density Data Tables & Dashboards (`dashboard`)
- **Complexity:** 120-row telemetry tables, 12 navigation links, search/filter/export controls, verifying parser latency and token compression without losing structured rows.
- **Suites:** `benchmark`, `documents`.

### D. Link-Dense News/Index Stress Test (`linkDense` — Honest Token Audit)
- **Complexity:** 100+ outbound links with nested metadata spans (mirrors Hacker News / GitHub Explore front pages).
- **Why included:** Intentionally exposes where **full CSS selector maps** inflate token counts above raw HTML so teams know to switch to **compact action maps** or `focusSelector` / `excludeSelectors`.

### E. Auth, Sessions, Cookies, File Uploads & WebSockets
- **Complexity:** `HttpOnly`/`Secure`/`Path` `document.cookie` enforcement, session save/restore JSON, `<input type="file">` uploads across SDK/Playwright/CDP/Selenium/`FormData`, proxy-aware WebSocket connections.
- **Suites:** `uploads`, `cookie-ws`, `phase3-login`.

### F. Consent Banners, Overlays & Blocking Modals
- **Complexity:** Auto-detecting and hiding GDPR cookie walls, newsletter overlays, and backdrop blockers before action-map extraction.
- **Suites:** `declutter`.

### G. Anti-Bot, CAPTCHA, WAF & Rate-Limit Detection (No Bypass)
- **Complexity:** Detecting Cloudflare Turnstile, reCAPTCHA v2/v3, AWS WAF, and HTTP `429` / `419` challenges cleanly with typed signals, cooldown guards, and human handoff / ChromeEngine escalation.
- **Suites:** `challenge`, `robots`, `proxy`.

### H. Security: Prompt-Injection Firewall & Cross-Site Taint Isolation
- **Complexity:** Blocking unauthorized mutating tool calls after untrusted web text enters context, cross-site data-flow taint checks, submit guards, and signed audit logs.
- **Suites:** `firewall`, `submit-guard`, `dataflow`, `phase3-payments`.

### I. Multi-Protocol Enterprise Compatibility
- **Complexity:** Verifying parity across Chrome DevTools Protocol (CDP), W3C WebDriver (Selenium), MCP stdio (`47` tools), persistent shell session daemon, and A2A 1.0 server.
- **Suites:** `open-cdp`, `open-webdriver`, `selenium`, `open-mcp`, `daemon`, `a2a`.

### J. Concurrency, Scaling & Document Extraction
- **Complexity:** Parallel multi-tab workers, isolated browser contexts with separate cookie jars, memory scaling across 1 / 5 / 10 / 20 tabs, plus PDF/DOCX/PPTX/XLSX/CSV/JSON/XML/ZIP extraction into Markdown.
- **Suites:** `concurrency`, `ram-levels`, `documents`.

---

## 3. Complete 44-Suite Category Index

| Category | Suites Included | Command |
| :--- | :--- | :--- |
| **`perf`** (3) | `benchmark`, `concurrency`, `ram-levels` | `npm run test:suite:perf` |
| **`core`** (9) | `scripts`, `page-loading`, `page-isolation`, `agents`, `declutter`, `documents`, `known-issues`, `review-fixes`, `open-engine` | `npm run test:suite:core` |
| **`security`** (6) | `firewall`, `submit-guard`, `dataflow`, `challenge`, `robots`, `proxy` | `npm run test:suite:security` |
| **`protocols`** (6) | `open-cdp`, `open-webdriver`, `selenium`, `open-mcp`, `daemon`, `a2a` | `npm run test:suite:protocols` |
| **`qa`** (5) | `qa`, `screenshots`, `uploads`, `failure-snapshot`, `cookie-ws` | `npm run test:suite:qa` |
| **`phases`** (15) | `phase1-*` (4), `phase2-*` (4), `phase3-*` (7) | `npm run test:suite:phases` |

---

## 4. Reproduce & Verify on Any Machine

```bash
# Benchmarks on your machine: needs Node.js 20+, and Chrome or Edge for the comparison
git clone https://github.com/memora-company/memora-orbis.git && cd memora-orbis
npm install                 # installs the published Orbis package
npm run benchmark:real      # live websites
npm run benchmark:compare   # local pages, workflows and memory

# The test suites below need the engine source (../memora-browser, or --target <path>)
# 1. List all 44 test suites
npm run test:suite:list

# 2. Run targeted categories or a single suite
npm run test:suite:perf
npm run test:suite:security
node scripts/run-suite.mjs --only firewall,agents,qa

# 3. Run all 44 suites with custom per-suite timeout
node scripts/run-suite.mjs --category all --timeout 180000

# 4. A larger comparison run
node scripts/benchmark-compare.mjs --pages 200 --runs 5
```

Every run writes fresh, timestamped outputs directly into `orbis/reports/`:
- `reports/latest-report.md` · `reports/latest-report.html` · `reports/latest-report.json`
- `reports/benchmark-comparison.md` · `reports/benchmark-comparison.html` · `reports/benchmark-comparison.json`
- `reports/logs/<suite-id>.log` · `reports/history/<timestamp>.json`

---

## 5. Honest Architectural Trade-Offs

- **Where Orbis excels:** High-throughput SSR crawling, low-RAM parallel workers, AI agent action loops, structured document extraction, MCP/A2A integration, and built-in prompt-injection firewalling.
- **Where real browsers (Chrome / Edge / Firefox) win:** Pixel-accurate CSS layout/visual regression, WebGL/Canvas rendering, Shadow DOM, heavy client-side frameworks (full browser Web APIs), and interactive anti-bot challenges requiring a real browser engine.
- **Recommended production pattern:** Use **Orbis** as the default fast/low-RAM engine and fall back to **ChromeEngine / Playwright** automatically when a site requires full rendering, Web APIs outside the `vm` subset, or human challenge resolution.

<div align="center">

<img src="https://orbis.memora.company/orbis-logo.svg" alt="Orbis Logo" width="120" height="120" />

# Orbis by Memora

### A lightweight headless browser built for AI agents

**Pages become a numbered action map plus clean Markdown. Drive them from TypeScript, Python, REST, Playwright, Puppeteer, Selenium or MCP.**

[![npm version](https://img.shields.io/npm/v/@memoracompany/memora-orbis.svg?style=flat-square&color=blue)](https://www.npmjs.com/package/@memoracompany/memora-orbis)
[![PyPI](https://img.shields.io/pypi/v/memora-orbis.svg?style=flat-square&color=brightgreen)](https://pypi.org/project/memora-orbis/)
[![Changelog](https://img.shields.io/badge/Changelog-v0.5.2-blue.svg?style=flat-square)](./CHANGELOG.md)
[![License: Evaluation & Commercial](https://img.shields.io/badge/License-Community%20Evaluation-orange.svg?style=flat-square)](./LICENSE.md)
[![CDP](https://img.shields.io/badge/CDP-Supported-blueviolet.svg?style=flat-square)](./docs/playwright-puppeteer.md)
[![WebDriver](https://img.shields.io/badge/WebDriver-Supported-orange.svg?style=flat-square)](./docs/selenium-webdriver.md)
[![MCP](https://img.shields.io/badge/MCP-47%20tools-teal.svg?style=flat-square)](./docs/mcp.md)

<br/>

<a href="./docs/README.md"><b>Documentation</b></a> •
<a href="./docs/getting-started.md"><b>Getting started</b></a> •
<a href="./CHANGELOG.md"><b>Changelog</b></a> •
<a href="./docs/use-cases.md"><b>Use cases</b></a> •
<a href="./docs/production-deployment.md"><b>Production</b></a> •
<a href="./examples/"><b>Examples</b></a> •
<a href="https://orbis.memora.company"><b>Website</b></a>

</div>

---

**Version 0.5.2** loads real pages faster (HTTP/2, one ES module graph per page) and gives every page its own prototypes, so pages cannot affect each other. Changes are listed in the [changelog](./CHANGELOG.md). Read the [upgrade guide](./docs/upgrading.md) before you move from an older version.

## Benchmarks

| | Orbis | Chrome | Edge |
| :--- | ---: | ---: | ---: |
| Load: MDN article | **232 ms** | 250 ms | 252 ms |
| Load: Wikipedia article | **616 ms** | 794 ms | 892 ms |
| Load: Hacker News | **1,125 ms** | 1,373 ms | 1,272 ms |
| Load: GitHub repository | 831 ms | **640 ms** | 718 ms |
| Load: memora.company/orbis | **307 ms** | 412 ms | 404 ms |
| Load: example.com | **80 ms** | 97 ms | 89 ms |
| 100 local pages, one tab | **353 ms** | 2,472 ms | 3,051 ms |
| Memory, 10 tabs open | **144 MB** | 1,069 MB | 1,030 MB |

Orbis 0.5.2 was faster on 5 of the 6 live sites. JavaScript was on and every page finished with 0 script errors. Orbis does not load images or draw the page, which Chrome and Edge do, so part of the difference is work it skips. "Load" is the page's load event. By default `goto()` also waits for requests the page starts afterwards, which takes 1.5 to 2 more seconds on MDN, GitHub and memora.company.

One Windows 11 laptop, December 2026, median of 3 runs. Network times change from day to day.

**Full reports:** [live websites](./reports/real-world-benchmark.md) · [speed and memory](./reports/benchmark-comparison.md) · [743 test cases in 44 suites](./reports/latest-report.md) · [how to run them yourself](./docs/testing-and-benchmarks.md)

## What is Orbis?

Orbis is a headless browser that skips layout and painting. It downloads a page, builds the DOM, runs the page's JavaScript in a sandbox, and gives you a compact text view of the page that a language model can act on:

```text
=== INTERACTIVE ACTION MAP (4 elements) ===
[@1] [input] "Work email" type="email" placeholder="Work email" (selector: input[name="email"])
[@2] [input] "Password" type="password" placeholder="Password" (selector: input[name="password"])
[@3] [button] "Sign in" type="submit" (selector: html:nth-of-type(1) > body:nth-of-type(1) > form:nth-of-type(1) > button:nth-of-type(1))
[@4] [link] "Forgot password?" href="/forgot" (selector: html:nth-of-type(1) > body:nth-of-type(1) > a:nth-of-type(1))
```

Your agent reads the map and acts with `@1`, `@2`, `label:Email`, `text=Sign in` or any CSS/XPath selector. Orbis then tells it exactly what changed.

**Main features**

- **Action map and Markdown.** Every link, button and field gets a numbered action ID; page content becomes Markdown. Options to focus on one region or strip navigation, footers and banners.
- **Multi-Tab & Worker Concurrency.** Open dozens of parallel background tabs in a single lightweight process without memory leaks. Create isolated browser contexts (`agent.newContext()`) with separate cookie jars for multi-agent workflows.
- **Challenge & CAPTCHA detection.** Early detection of Cloudflare Turnstile, reCAPTCHA v2/v3, AWS WAF, and 429 rate limits with typed signals and stop policies.
- **Ten locator strategies.** Action IDs, semantic aliases (`@email`), `text=`, `label:`, `placeholder:`, `testid:`, `role:`, XPath, CSS and bare names. See [Locators](./docs/locators.md).
- **State diffs.** `diff()` reports added, removed and changed elements plus URL and title changes since the last snapshot.
- **Forks.** Copy a page (DOM, cookies, storage) into an independent page to try several paths from one starting point.
- **Sessions.** Save and restore cookies, `localStorage` and `sessionStorage` as JSON.
- **Many interfaces.** In-process TypeScript SDK, Python SDK, REST API, Chrome DevTools Protocol, W3C WebDriver, MCP over stdio and a one-shot CLI.
- **Network control.** Proxies (HTTP, HTTPS, SOCKS5) through the SDK or environment variables, custom headers and user agent, TLS options, and opt-in robots.txt compliance (RFC 9309).
- **File uploads, `document.cookie`, and `WebSocket`.** Upload files via `<input type="file">` (`page.setInputFiles`, Playwright `locator.setInputFiles`, CDP `DOM.setFileInputFiles`, Selenium `send_keys`, and page `FormData`/`DataTransfer`). Page scripts get browser-compatible `document.cookie` (`HttpOnly`/`Secure`/`Path` enforced) and proxy/cookie/firewall-aware `WebSocket` connections.
- **Real screenshots & failure diagnostics.** When Chrome or Edge is installed, `page.screenshot()`, Playwright `screenshot: 'only-on-failure'`, Selenium `takeScreenshot()`, and MCP `memora_screenshot` render a script-free HTML+CSS snapshot on demand (zero cost when tests pass; closed after 30 s idle). Playwright `trace: 'retain-on-failure'` records step-by-step DOM snapshots, `Orbis.captureDomSnapshot` exports script-free HTML+CSS failure artifacts, and MCP `--record` + `--chrome-retry` capture failure snapshots in `orbis replay` and cross-check failures in Chrome.
- **MCP tools.** 47 tools covering clicks, typing, keys, hover, select, drag and upload, plus tabs, history, waits, dialogs, iframes, emulation, downloads, PDF, the network log and HAR export. Repeated views can return only what changed, and `@ids` stay the same within a page. See [MCP](./docs/mcp.md).
- **Shell and A2A access.** `orbis open`, `snap`, `click`, `type`, `press` and `do` use one browser that keeps running between commands. `orbis a2a` offers the same tools to other agents. See the [CLI reference](./docs/cli-reference.md#session-daemon-050).
- **Documents.** Opening a PDF, DOCX, PPTX, XLSX, CSV/TSV, JSON, XML/RSS or ZIP URL returns its text as Markdown.
- **Prompt injection firewall.** Off by default. When on, risky actions wait for approval, the agent is limited to sites you allow, text copied between sites is checked, and actions are written to a signed log. See [Firewall](./docs/prompt-injection-firewall.md).
- **Stealth profile.** A consistent Chrome-on-Windows header profile and common automation-signal patches, on by default. See [Stealth](./docs/stealth.md) for exactly what it does and does not do.

**Know the trade-offs.** Orbis skips live layout and painting during navigation—there is no live compositor and no shadow DOM, and page scripts run in a Node.js `vm` subset (without `Worker`, `indexedDB`, or `EventSource`). Screenshots and PDFs render on demand through an installed Chrome/Edge with JS off (falling back to a 1×1 placeholder over CDP/WebDriver if Chrome/Edge is absent or `ORBIS_SCREENSHOTS=0`). It is excellent on server-rendered and moderate-JS pages and may not work on heavy client-rendered apps. Read [Limitations and known issues](./docs/limitations.md) before you commit.

---

## Token footprint

On the four HTML fixtures in the Orbis benchmark, the distilled output used 33–40% fewer tokens than the raw HTML (37% on average), and parsing plus building the action map and Markdown took about 4 ms per page.

Token savings are not automatic on real sites. Each action line includes a CSS selector, and on link-dense pages those selectors can make the full snapshot larger than the HTML (for example, about 17,800 estimated tokens for the Hacker News front page, which is about 35 KB of HTML). Use `focusSelector`, `excludeSelectors`, or a compact map built from `snapshot.actions`, as described in [Best practices](./docs/best-practices.md).

---

## Quickstart

### Test, QA & Benchmark Reports (Real System Runs)

Orbis ships with an enterprise test runner and an authentic multi-browser benchmark harness (`Orbis` vs. installed `Google Chrome`, `Microsoft Edge`, and `Mozilla Firefox` — zero fake data, PID-isolated memory scaling):

- **Enterprise QA & Complex Test Case Catalog:** [docs/testing-and-benchmarks.md](./docs/testing-and-benchmarks.md)
- **Authentic Multi-Browser Benchmark Report (local deterministic):** [Markdown](./reports/benchmark-comparison.md) · [Interactive HTML](./reports/benchmark-comparison.html) · [JSON](./reports/benchmark-comparison.json)
- **Real-World Live Website Benchmark (public URLs):** [Markdown](./reports/real-world-benchmark.md) · [Interactive HTML](./reports/real-world-benchmark.html) · [JSON](./reports/real-world-benchmark.json)
- **LLM Token ROI, 500-Page Soak (p50/p95/p99) & Security Evidence:** [Markdown](./reports/value-and-roi-report.md) · [Interactive HTML](./reports/value-and-roi-report.html) · [JSON](./reports/value-and-roi-report.json)
- **All 44 test suites, with every test case:** [Markdown](./reports/latest-report.md) · [Interactive HTML](./reports/latest-report.html) · [JSON](./reports/latest-report.json)

```bash
npm run test:suite:list       # List all 44 suites by category
npm run test:suite:perf       # Benchmarks, concurrency & RAM scaling
npm run test:suite:core       # Engine, scripts, agents, declutter & docs
npm run test:suite:security   # Firewall, data-flow, submit-guard, challenge, robots, proxy
npm run test:suite:protocols  # CDP, WebDriver, Selenium, MCP, daemon & A2A
npm run test:suite:qa         # Accessibility, Web Vitals, screenshots, uploads & WS
npm run test:suite:phases     # Phase 1-3 end-to-end suites
npm run test:suite:all        # Everything
npm run benchmark:real        # Live websites: Orbis vs installed Chrome/Edge
npm run benchmark:compare     # Authentic head-to-head benchmark (Orbis vs installed Chrome/Edge/Firefox)
```

The benchmarks need only `npm install` in this repository: they measure the published package, or the build in `ORBIS_TARGET`. The test suites need the engine source.

Pass `--only <id>`, `--build`, `--timeout <ms>`, or `--target <path>` (defaults to `../memora-browser` or `ORBIS_TARGET`). `benchmark:compare` writes `reports/benchmark-comparison.{json,md,html}` with exact hardware specs, binary versions, PID-isolated memory scaling (1/5/10/20 tabs), multi-step workflows, link-dense token audit, and an honest browser decision matrix.

### Install

```bash
# Node.js SDK and CLI
npm install @memoracompany/memora-orbis

# Or a global CLI
npm install -g @memoracompany/memora-orbis

# Python SDK (talks to an Orbis daemon over HTTP)
pip install memora-orbis
```

Requires Node.js 20 or newer. Python 3.9 or newer for the Python SDK. `npx memora-orbis` does not exist on npm; use `npx -y @memoracompany/memora-orbis`.

### Command line

```bash
orbis fetch https://en.wikipedia.org/wiki/Web_browser                       # Markdown
orbis fetch https://en.wikipedia.org/wiki/Web_browser --dump action_map     # numbered actions
orbis fetch https://en.wikipedia.org/wiki/Web_browser --dump structured_data # metadata, JSON-LD
```

### TypeScript

```typescript
import { OrbisAgent } from '@memoracompany/memora-orbis';

const agent = await OrbisAgent.launch({ cdpPort: 9222 }); // stealth is on by default
try {
  const snapshot = await agent.goto('https://news.ycombinator.com');
  console.log(`${snapshot.title}: ${snapshot.interactiveCount} actions, ~${snapshot.tokenEstimate} tokens`);
  console.log(snapshot.actionMapText);

  // Follow a link. act() only fires a click event; activate() also follows links and submits forms.
  await agent.page.activate('text=new');

  // What changed since the last snapshot?
  console.log(agent.diff().summary);
} finally {
  await agent.close();
}
```

On a page with a form, fill and submit it in one call. `fillForm` submits by default; pass `false` as the second argument to fill only. Fields that are not found are reported in `skipped`.

```typescript
const result = await agent.fillForm({
  'label:Email Address': 'alex@example.com',
  'placeholder:Password': process.env.APP_PASSWORD ?? '',
}, 'text=Sign In');
console.log(result.filled, result.skipped, result.submitted, result.url);
```

#### Parallel Tabs & Worker Concurrency

Open parallel background tabs or isolated contexts within the same lightweight process:

```typescript
// Open a secondary background tab without loading a separate browser
const searchTab = await agent.newTab('https://news.ycombinator.com/newest', { switch: false });
console.log(`Open tabs: ${agent.tabs.length}`); // 2 tabs, shared memory footprint

// Create an isolated context with its own cookie jar for a separate account
const isolatedContext = agent.newContext();
const workerPage = isolatedContext.newPage();
await workerPage.goto('https://example.com/dashboard');

// Cleanly close tabs when finished (aborts in-flight network requests automatically)
agent.closeTab(searchTab.id);
```

### Python

```bash
npx -y @memoracompany/memora-orbis --port 9222   # start the daemon in another terminal
```

```python
from orbis import OrbisAgent

agent = OrbisAgent.connect("http://localhost:9222")
snap = agent.goto("https://news.ycombinator.com")
print(snap.title, snap.interactive_count)
print(snap.action_map_text)

agent.act("label:Country", "India")          # type into a field or pick a <select> option
print(agent.diff()["diff"]["summary"])
```

### Playwright or Puppeteer (CDP)

```bash
npx -y @memoracompany/memora-orbis --port 9222
```

```typescript
import { chromium } from 'playwright';

const browser = await chromium.connectOverCDP('http://localhost:9222');
const context = browser.contexts()[0] ?? (await browser.newContext());
const page = await context.newPage();
await page.goto('https://news.ycombinator.com');
console.log(await page.title());
await browser.close();
```

### Selenium (W3C WebDriver)

```bash
npx -y @memoracompany/memora-orbis serve --protocol webdriver --port 9515
```

```python
from selenium import webdriver

driver = webdriver.Remote(command_executor="http://localhost:9515", options=webdriver.ChromeOptions())
driver.get("https://news.ycombinator.com")
print(driver.title)
driver.quit()
```

### MCP (Claude Desktop, Claude Code, Cursor, Windsurf, Antigravity)

```json
{
  "mcpServers": {
    "orbis": {
      "command": "npx",
      "args": ["-y", "@memoracompany/memora-orbis", "--mcp"]
    }
  }
}
```

Claude Code: `claude mcp add orbis -- npx -y @memoracompany/memora-orbis --mcp`. The full tool list is in [MCP server](./docs/mcp.md). To upgrade an existing setup, pin `@memoracompany/memora-orbis@0.5.2` and restart the client (see the [upgrade guide](./docs/upgrading.md)).

---

## Locators

| Strategy | Example | Best for |
| :--- | :--- | :--- |
| Action ID | `@1`, `@42` | LLM agent loops. Positional: take a fresh snapshot before using one |
| Semantic alias | `@email`, `@submit` | Readable shorthand matched against name, placeholder, text or selector |
| Text | `text=Sign In`, `text="Add to cart"` | Buttons and links by visible text (case-insensitive) |
| Label | `label:Email Address` | Form fields with a `<label>` or `aria-label` |
| Placeholder | `placeholder:Search` | Inputs without labels |
| Test ID | `testid:checkout-btn` | `data-testid`, `data-test-id`, `data-qa`, `data-cy` |
| Role | `role:button[name="Submit"]` | ARIA roles and accessible names |
| XPath | `//button[contains(text(), "Pay")]`, `xpath=...` | Complex traversal, Selenium migrations |
| CSS | `#submit`, `.card > input` | Standard selectors |
| Bare name | `username` | Matches `#username`, then `[name="username"]`, then `[data-testid="username"]` |

Resolution order, matching rules and pitfalls: [Locators](./docs/locators.md).

---

## CLI at a glance

```bash
orbis                                          # CDP + REST server on localhost:9222 (same as `orbis serve`)
orbis --port 9333                              # another port
orbis serve --protocol webdriver --port 9515   # W3C WebDriver server for Selenium
orbis --mcp                                    # MCP server over stdio
orbis --mcp --engine native                    # force the built-in engine (default auto: native first, Chrome per domain when needed)
orbis open https://example.com && orbis snap   # session daemon: one browser shared by short commands (0.5.0)
ORBIS_A2A_TOKEN=secret orbis a2a --port 8787   # serve the tools to other agents over A2A 1.0 (0.5.0)
orbis --eval https://example.com               # one-shot: print action map and Markdown
orbis fetch <url> --dump markdown|html|structured_data|action_map
orbis --no-stealth                             # turn stealth off (it is on by default)
orbis --obey-robots --robots-agent MyCrawler   # respect robots.txt
```

There are no `--cdp`, `--webdriver`, `--stealth` or `--headless` flags. Full list: [CLI reference](./docs/cli-reference.md).

---

## Before you deploy

Orbis servers are built for trusted networks. Read [Security](./docs/security.md) and [Production deployment](./docs/production-deployment.md). In short:

- Page JavaScript runs in a Node.js `vm` context, which is not a security boundary. The known escape routes are blocked, but run Orbis in an isolated container with no secrets when it visits sites you do not control.
- `--host localhost` (the default) listens on `127.0.0.1` only. For containers use `--host 0.0.0.0`, set `ORBIS_API_KEY` and keep the port on a private network.
- Set `ORBIS_API_KEY`: the CDP, REST and WebDriver servers then refuse requests without it.
- Use `agent.newContext()` or `agent.newTab({ isolated: true })` for separate cookie jars and storage per agent persona.
- Action maps show `[FILLED]` instead of typed values, and passwords are never included.
- MCP agents can upload local files and write to `.orbis/` (0.5.0). Turn on the firewall (`--firewall standard`) when untrusted pages are involved.
- Production use requires a commercial license. See [License](#license).

---

## Documentation

| | |
| :--- | :--- |
| [Getting started](./docs/getting-started.md) | Install, verify, first scripts in every interface |
| [Changelog](./CHANGELOG.md) | Version-wise release history and detailed feature changes |
| [Concepts](./docs/concepts.md) | Page lifecycle, action map, action IDs, diffs, forks, sessions, engines |
| [Use cases](./docs/use-cases.md) | Complete, real-world recipes |
| [Best practices](./docs/best-practices.md) | Reliable agent loops, waiting, retries, concurrency |
| [CLI](./docs/cli-reference.md) · [TypeScript SDK](./docs/typescript-sdk.md) · [Python SDK](./docs/python-sdk.md) · [HTTP API](./docs/http-api.md) · [Locators](./docs/locators.md) | Reference |
| [MCP](./docs/mcp.md) · [Playwright/Puppeteer](./docs/playwright-puppeteer.md) · [Selenium](./docs/selenium-webdriver.md) · [Agent frameworks](./docs/integrations.md) | Integrations |
| [Production](./docs/production-deployment.md) · [Security](./docs/security.md) · [Network](./docs/network-and-proxies.md) · [Stealth](./docs/stealth.md) · [Sessions](./docs/sessions-and-auth.md) | Operations |
| [Troubleshooting](./docs/troubleshooting.md) · [Limitations](./docs/limitations.md) | When things go wrong |

## Examples

Runnable projects in [`examples/`](./examples/):

- [`01-autonomous-agent`](./examples/01-autonomous-agent/) — snapshot, act, diff, fork and sessions with the TypeScript SDK
- [`02-playwright-cdp`](./examples/02-playwright-cdp/) — an existing Playwright script connected over CDP
- [`03-selenium-webdriver`](./examples/03-selenium-webdriver/) — Selenium in Python and TypeScript with no chromedriver
- [`04-dynamic-dropdown-wizard`](./examples/04-dynamic-dropdown-wizard/) — dependent dropdowns (country to state) with stable locators and diffs
- [`05-browser-use-ai`](./examples/05-browser-use-ai/) — Browser-Use over CDP (experimental)
- [`06-mcp-server`](./examples/06-mcp-server/) — MCP configs and a raw JSON-RPC client

---

## Contributing

Contributions are welcome. Read the [Contributing guide](./CONTRIBUTING.md) and [Code of Conduct](./CODE_OF_CONDUCT.md). Report bugs with the [bug template](./.github/ISSUE_TEMPLATE/bug_report.md) and request features with the [feature template](./.github/ISSUE_TEMPLATE/feature_request.md). Report security issues privately as described in [SECURITY.md](./SECURITY.md).

## About Memora

**[Memora](https://memora.company/)** is an AI organizational memory and knowledge management platform that stops teams from losing what they know. It connects Slack, GitHub, Jira, Confluence, Linear, Notion, Google Drive and meeting transcripts into one searchable, cited memory:

- **[Organizational Memory](https://memora.company/solutions/organizational-memory)** — captures the reasoning behind decisions as they happen.
- **[Enterprise Knowledge Search](https://memora.company/solutions/enterprise-knowledge-search)** — one natural-language search across your tools, with citations.
- **[AI Meeting Notes](https://memora.company/solutions/ai-meeting-notes)** — links meeting decisions and action items to the code and tickets they affect.
- **[Orbis](https://orbis.memora.company)** — the lightweight, agent-first headless browser in this repository.

## License

Orbis is available under the [Commercial & Community Evaluation License](./LICENSE.md). Evaluation, development, proof-of-concept and personal educational use are free. Production deployments, multi-agent fleets, SLAs and commercial embedding require a commercial license from Memora: [sales@memora.company](mailto:sales@memora.company).

---

<div align="center">
  <sub>Built by the <a href="https://memora.company">Memora</a> engineering team.</sub>
</div>

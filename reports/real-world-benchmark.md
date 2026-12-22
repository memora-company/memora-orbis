# Orbis Real-World Live Website Benchmark

> **Zero Fake Data / Brutal Honest Live Audit:** Executed against live public URLs over this machine's network. Any HTTP block, rate limit, anti-bot challenge, or token bloat is reported verbatim.

- **Generated:** 2026-12-22T19:01:40.232Z
- **Orbis Version:** `0.5.2` (`main` @ `b731c40`)
- **System:** Microsoft Windows 11 Pro (10.0.26300 Build 26300) · 11th Gen Intel(R) Core(TM) i7-1165G7 @ 2.80GHz (4 cores / 8 threads) · 15.75 GB RAM · Node `v22.23.2`
- **Browser Versions Measured:** **Orbis HTML only (`waitUntil: 'commit'`)** `0.5.2` · **Orbis Full (JS + ES modules)** `0.5.2` · **Google Chrome** `159.0.8154.112` · **Microsoft Edge** `159.0.4402.55` · Mozilla Firefox *(not installed)*
- **Method:** median of 3 runs per site, a fresh browser context each time, engines interleaved

## 1. Live Load Latency & Status Comparison

| Website (Use Case) | Orbis HTML only (`waitUntil: 'commit'`) | Orbis Full (JS + ES modules) | Google Chrome | Microsoft Edge | Fastest full load |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Baseline Reference** (Minimal SSR)<br/>`https://example.com/` | 🟢 200 / Load **44 ms** | 🟢 200 / Load **80 ms** · settled 80 ms · script errors 0 | 200 / DCL **96 ms** · Load **97 ms** | 200 / DCL **88 ms** · Load **89 ms** | **Orbis Full (JS + ES modules)** |
| **MDN Web Docs (HTTP Overview)** (Technical Docs)<br/>`https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview` | 🟢 200 / Load **92 ms** | 🟢 200 / Load **232 ms** · settled 2242 ms · script errors 0 | 200 / DCL **188 ms** · Load **250 ms** | 200 / DCL **189 ms** · Load **252 ms** | **Orbis Full (JS + ES modules)** |
| **Wikipedia (Model Context Protocol)** (Long-Form Knowledge)<br/>`https://en.wikipedia.org/wiki/Model_Context_Protocol` | 🟢 200 / Load **458 ms** | 🟢 200 / Load **616 ms** · settled 620 ms · script errors 0 | 200 / DCL **563 ms** · Load **794 ms** | 200 / DCL **637 ms** · Load **892 ms** | **Orbis Full (JS + ES modules)** |
| **Hacker News Front Page** (Link-Dense Stress Test)<br/>`https://news.ycombinator.com/` | 🟢 200 / Load **788 ms** | 🟢 200 / Load **1125 ms** · settled 1125 ms · script errors 0 | 200 / DCL **1143 ms** · Load **1373 ms** | 200 / DCL **1047 ms** · Load **1272 ms** | **Orbis Full (JS + ES modules)** |
| **GitHub (microsoft/playwright)** (Heavy Code Platform)<br/>`https://github.com/microsoft/playwright` | 🟢 200 / Load **230 ms** | 🟡 200 / Load **831 ms** · settled 2566 ms · script errors 0 | 🟢 200 / DCL **621 ms** · Load **640 ms** | 200 / DCL **712 ms** · Load **718 ms** | **Google Chrome** |
| **Memora Orbis Product Page** (SaaS Marketing / Docs)<br/>`https://memora.company/orbis` | 🟢 200 / Load **172 ms** | 🟢 200 / Load **307 ms** · settled 1852 ms · script errors 0 | 200 / DCL **412 ms** · Load **412 ms** | 200 / DCL **403 ms** · Load **404 ms** | **Orbis Full (JS + ES modules)** |

**Legend:** 🟢 At or below the fastest real browser's Load · 🟡 Within 1.4× · 🔴 Slower than that

### How to read this table

- **Orbis Full** runs the page's scripts and ES modules. Load faster than every measured browser: **5 / 6** sites. No download is cut short to get there: scripts are bounded by the navigation timeout only, and uncaught script errors are counted in the table.
- **Orbis HTML only** (`waitUntil: 'commit'`) parses the server's HTML and runs no scripts. It is below the browsers' Load on **6 / 6** sites, but it does less work: use it for server-rendered pages, not as a like-for-like comparison.
- **Load** in Chrome/Edge also includes stylesheets, images, fonts, layout and painting, which Orbis does not do.
- **settled** is when Orbis's default `goto()` returns: after the requests the page's scripts started have finished too. Browsers' Load does not wait for those.
- For visual checks, or pages that need APIs Orbis lacks, use Chrome / Edge (or Orbis `--engine chrome`).


## 2. Orbis Real-Site Token Footprint & Extraction Audit

> Token estimate = `ceil(chars / 4)`. The full map prints every action with its CSS selector (`compactSelectors: false`), which can exceed raw HTML tokens on link-dense sites (see `hn` / `github`). The compact map leaves selectors out, as Orbis does by default.

| Site | HTTP | HTML KB | Actions | Extracted Chars | Raw HTML Tokens | Full Map Tokens (Δ) | Compact Map Tokens (Δ) | Challenge |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **example** | 200 | 2.3 KB | 1 | 917 | 499 | 256 (-48.7%) | **234 (-53.1%)** | None |
| **mdn** | 200 | 201.3 KB | 587 | 54100 | 51496 | 43082 (-16.3%) | **16324 (-68.3%)** | None |
| **wikipedia** | 200 | 286 KB | 818 | 70898 | 73056 | 53351 (-27.0%) | **21623 (-70.4%)** | None |
| **hn** | 200 | 31.2 KB | 197 | 17217 | 7979 | 13367 (+67.5%) | **5241 (-34.3%)** | None |
| **github** | 200 | 437.7 KB | 378 | 29473 | 112021 | 30860 (-72.5%) | **9175 (-91.8%)** | None |
| **orbis-site** | 200 | 162 KB | 83 | 22145 | 41430 | 8969 (-78.4%) | **5931 (-85.7%)** | None |

## 3. Honest Takeaways & Reproduce

- Live network timing varies by ISP, CDN edge, and server caching — treat **live URL timings** as directional real-world observations, and use [benchmark-comparison.md](./benchmark-comparison.md) (local HTTP, median of warm runs) for repeatable engine-vs-engine speed & RAM comparisons.
- Note on **link-dense sites** (`hn`, `github`, `mdn`): prefer **compact action maps**, `focusSelector`, or `excludeSelectors` so LLMs stay lean and accurate.
- Reproduce on your machine:

```bash
npm run benchmark:real
```

# Orbis by Memora — Authentic Multi-Browser Benchmark Report

> **Zero Fake Data Policy:** Every latency, throughput, token, and memory number below was measured live on the machine listed in *Test Environment*. Browsers not installed on this system are marked **Not installed** with zero estimated or fabricated values.

- **Generated:** 2026-12-22T19:00:33.806Z
- **Orbis Version:** `0.5.2` (`main` @ `b731c40`)
- **Key Dependencies:** `playwright-core 1.64.1` · `undici 7.30.1` · `parse5 7.3.0`
- **Test Environment:** Microsoft Windows 11 Pro (10.0.26300 Build 26300) · 11th Gen Intel(R) Core(TM) i7-1165G7 @ 2.80GHz (4 cores / 8 threads) · 15.75 GB RAM (4.91 GB free) · Node `v22.23.2`
- **Methodology:** Local HTTP server on `127.0.0.1` (zero internet variance). Sequential crawl = **100 pages**, median of **3** warm runs. Workflows = median of **5** runs. Memory = **PID-diff process-tree Working Set (MB)** on Windows for Chrome/Edge (unrelated user browser tabs excluded) and **fresh isolated Node process RSS (MB)** for Orbis.

## 1. Detected Browsers & Exact Versions

| Browser | Status | Exact Version | Binary |
| :--- | :---: | :--- | :--- |
| **Orbis by Memora** | MEASURED | `0.5.2` | `memora-browser/dist/index.js` |
| **Google Chrome** | MEASURED | `159.0.8154.112` | `C:\Program Files\Google\Chrome\Application\chrome.exe` |
| **Microsoft Edge** | MEASURED | `159.0.4402.55` | `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` |
| **Mozilla Firefox** | Not installed | — | — |

## 2. Speed, Throughput & Interactive Workflow Results

| Browser | Cold Start (ms) | 100-Page Crawl (median) | ms / page | pages / sec | Multi-Step Wizard (5-run median) | Dynamic SPA Filter (5-run median) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Orbis by Memora** | 48.4 ms | **353.2 ms** | 3.53 ms | 283.1 | 4.1 ms ✅ | 4.3 ms ✅ |
| **Google Chrome** | 529.1 ms | **2472.2 ms** | 24.72 ms | 40.4 | 147.4 ms ✅ | 83.9 ms ✅ |
| **Microsoft Edge** | 752 ms | **3051.2 ms** | 30.51 ms | 32.8 | 147.4 ms ✅ | 84.9 ms ✅ |

### Measured Speedups (Orbis vs. Installed Real Browsers)

- **vs. Google Chrome `159.0.8154.112`:** **7.0× faster** crawl throughput · **10.9× faster** cold start · **36.0× faster** wizard workflow · **19.5× faster** SPA filter.
- **vs. Microsoft Edge `159.0.4402.55`:** **8.6× faster** crawl throughput · **15.5× faster** cold start · **36.0× faster** wizard workflow · **19.7× faster** SPA filter.

## 3. Multi-Tab Memory Scaling (Process-Tree Isolation)

| Browser | 1 Tab | 5 Tabs | 10 Tabs | 20 Tabs |
| :--- | :---: | :---: | :---: | :---: |
| **Orbis by Memora** | 137 MB (1 proc) | 156 MB (1 proc) | 144 MB (1 proc) | 146.9 MB (1 proc) |
| **Google Chrome** | 472.4 MB (8 proc) | 743.1 MB (12 proc) | 1068.9 MB (17 proc) | 1702.8 MB (27 proc) |
| **Microsoft Edge** | 429.7 MB (8 proc) | 689.6 MB (12 proc) | 1029.6 MB (17 proc) | 1638.4 MB (27 proc) |

- **Google Chrome 10 tabs:** 1068.9 MB vs Orbis 144 MB (**7.4× less RAM**). **20 tabs:** 1702.8 MB vs Orbis 146.9 MB (**11.6× less RAM**).
- **Microsoft Edge 10 tabs:** 1029.6 MB vs Orbis 144 MB (**7.1× less RAM**). **20 tabs:** 1638.4 MB vs Orbis 146.9 MB (**11.2× less RAM**).

## 4. Token Footprint & Distillation Latency (Brutal Honest Audit)

> Token estimate = `ceil(chars / 4)`. Notice the **`linkDense`** row intentionally included below: when full CSS selectors are emitted for 100+ links, token count can **increase** over raw HTML. Always use **compact mode** (`@id role "label"`) or `focusSelector` on link-dense pages.

| Fixture | HTML Size | Actions | Distill Time | Raw HTML Tokens | Full Map Tokens (Δ) | Compact Map Tokens (Δ) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `login` | 1.7 KB | 9 | 4.74 ms | 440 | 295 (-33%) | **109 (-75.2%)** |
| `dashboard` | 15.7 KB | 136 | 20.16 ms | 4018 | 6147 (+53%) | **2984 (-25.7%)** |
| `spa` | 2.9 KB | 2 | 0.55 ms | 732 | 46 (-93.7%) | **27 (-96.3%)** |
| `linkDense` | 25.3 KB | 204 | 13.19 ms | 6484 | 10784 (+66.3%) | **3607 (-44.4%)** |
| `wizard` | 2.0 KB | 3 | 0.84 ms | 511 | 65 (-87.3%) | **42 (-91.8%)** |

## 5. Full Test Suite Health (from `latest-report.json`)

- **Generated:** 2026-12-22T18:59:34.662Z
- **Result:** **44 / 44 passed (100%)**, 0 failed, 0 timed out, 0 skipped (449.6s)

## 6. Brutal-Honest Browser Comparison: When to Use What

| Dimension | Orbis by Memora | Google Chrome (Headless) | Microsoft Edge (Headless) | Mozilla Firefox (Headless) |
| :--- | :--- | :--- | :--- | :--- |
| **Primary design goal** | AI agent perception, action maps & fast DOM/API extraction | Full web rendering, visual fidelity & universal compatibility | Same Chromium engine as Chrome, tight Windows/Entra integration | Independent Gecko engine, privacy/cross-engine testing |
| **Startup & crawl speed** | **Fastest** (no layout/paint/GPU compositor) | Moderate–slow (full multi-process startup) | Moderate–slow (Chromium multi-process) | Moderate–slow (Gecko multi-process) |
| **Multi-tab RAM footprint** | **Lowest** (single Node process) | High (separate renderer/GPU/utility procs) | High (Chromium multi-process) | High (Gecko multi-process) |
| **Complex JS / heavy SPAs** | Partial (Node `vm` subset; no Worker/WebGL/Shadow DOM) | **Best** (full V8 + Blink + Web APIs) | **Best** (full V8 + Blink + Web APIs) | **Best** (SpiderMonkey + Gecko) |
| **Anti-bot / Cloudflare / Turnstile** | Detects & escalates (does **not** bypass) | Better when run with real browser engine | Same as Chrome | Different TLS/fingerprint profile |
| **Pixel screenshots & CSS layout** | On-demand via installed Chrome/Edge (JS off) | **Native full compositor** | **Native full compositor** | **Native full compositor** |
| **AI prompt-injection firewall** | **Built-in** (opt-in taint guard, approvals, audit log) | None built-in | None built-in | None built-in |
| **Best use case** | SSR docs, scraping at scale, AI agent loops, MCP/A2A, CI API/DOM checks | Visual regression, heavy React/Next/Figma-like apps, CAPTCHA handoff | Enterprise Windows SSO / Edge-specific verification | Cross-browser QA matrix verifying Gecko layout/behavior |

> **Bottom line:** Use **Orbis** for 80% of agent browsing, documentation extraction, SSR scraping, form automation, and low-RAM parallel workers. Switch to **Chrome / Edge / Firefox** (or Orbis's `--engine chrome` auto-fallback) whenever you need real CSS layout/WebGL, Shadow DOM, heavy client-side frameworks, or real user interaction on bot-protected sites.

## 7. Hardware Tier Expectations (Architectural Guide — NOT Measured)

> **Disclosure:** Only the row marked **MEASURED** was benchmarked on real hardware. The other rows explain *why* scaling changes based on browser process architecture — **run the command below on those machines to get real numbers.**

| Hardware Tier | Expected Orbis Behavior | Expected Chromium / Firefox Behavior |
| :--- | :--- | :--- |
| **Low-spec Windows (4–8 GB RAM, 2–4 cores)** | Stays comfortable with 10–20 tabs inside a single Node process | Quickly hits swap/paging pressure at 10–20 headless tabs |
| **Measured Machine (11th Gen Intel(R) Core(TM) i7-1165G7 @ 2.80GHz, 15.75 GB RAM)** | **MEASURED** — see tables in Sections 2 & 3 | **MEASURED** — see tables in Sections 2 & 3 |
| **Apple Silicon MacBook (M1–M4, 16–36 GB RAM)** | Faster single-core JS parsing & lower idle latency; minimal RAM | Faster startup than x64 laptop; still allocates multi-process renderer trees per tab |
| **Cloud Linux Container (1–2 vCPU, 1–2 GB RAM)** | Fits easily without OOM-killing or `--disable-dev-shm-usage` tuning | Frequent OOM kills above a handful of concurrent tabs without 4+ GB RAM & `/dev/shm` sizing |

## 8. Known Limitations (Honest Disclosure)

- No live compositor, CSS layout calculation, WebGL, Canvas rendering, or Shadow DOM during normal navigation.
- Page scripts run in a Node.js `vm` subset (missing `Worker`, `indexedDB`, `EventSource`, and subtle Web APIs).
- Link-dense pages (e.g., news front pages) inflate token counts if full CSS selectors are kept on every action line — use compact action maps or `focusSelector`.
- Missing browsers on this machine: Mozilla Firefox.

## 9. Reproduce on Your Own Machine

```bash
# Run this exact multi-browser benchmark (saves JSON, MD & HTML to orbis/reports/)
node scripts/benchmark-compare.mjs

# Custom crawl size / runs
node scripts/benchmark-compare.mjs --pages 200 --runs 5

# Run the full 42-suite feature, security, protocol & QA harness
npm run test:suite:all
```

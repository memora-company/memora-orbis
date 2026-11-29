# Local AI Agent Capabilities (v0.3.0)

> **Applies to:** Orbis Engine v0.3.0 (`@memoracompany/memora-orbis` on npm, `memora-orbis` on PyPI)  
> **Target Audience:** Developers deploying autonomous AI agents on local workstations (macOS, Windows, Linux) without cloud browser SaaS dependencies.

---

## 1. Architectural Philosophy: Local-First Agentic Web

Traditional web automation engines (Chromium, Firefox) were architected for human display pipelines, rendering visual frames at 60 FPS. When autonomous LLM agents drive them, the system suffers from:
1. **High Memory Overhead:** Consuming 350MB–1.2GB RAM per tab, exhausting machine resources after a few tabs.
2. **Context Window Token Bloat:** Raw HTML trees consume 15,000–60,000 tokens per page, driving up LLM API costs and latency.
3. **Fragile Selectors:** Routine website UI redesigns break CSS/XPath selectors, halting multi-step workflows.
4. **Data Privacy Risks:** Real user credit card numbers, passwords, and API keys are accidentally sent in LLM prompt contexts.
5. **Session Friction:** Bot challenges and login forms block automation runs.

Orbis v0.3.0+ addresses these problems directly on your local workstation through the integrated capabilities below.

---

## 2. 4-Level RAM & Process Optimization

Orbis operates at a fraction of Chromium's memory footprint by stripping unused presentation layers and providing granular control over engine subsystems:

| Mode / Flag | Memory Usage | What It Does |
| :--- | :--- | :--- |
| **Default** | ~80 MB | Standard CDP server with stealth anti-detect enabled. |
| `--low-memory` | ~45 MB | Caps V8 heap (`--js-flags="--max-old-space-size=256"`), disables background codecs, throttles timers, and drops unused GPU surfaces. |
| `--block-media` | -40% to -60% RAM | Intercepts and aborts video streams, audio elements, and web font downloads (`.woff2`, `.ttf`). |
| `--block-images` | -30% RAM | Blocks image downloads and suppresses texture decoding caches. |
| `--strip-mode invisible` | -20% DOM memory | Removes stylesheets, SVGs, and hidden `display:none` elements. |
| `--eco` | **~20 MB** | **All-in-one preset:** Combines `--low-memory`, `--block-media`, `--block-images`, and `--strip-mode invisible`. Recycles automatically after 30 actions. |

### Local IPC via Named Pipes & Unix Sockets
Bypass TCP networking, firewall alerts, and port conflicts by binding directly to a local socket:
```bash
# On Linux / macOS:
orbis --unix-socket /tmp/orbis.sock

# On Windows (Named Pipe):
orbis --unix-socket \\.\pipe\orbis-cdp
```

### Health & Garbage Collection Endpoints
When running in daemon mode (`orbis --port 9222`), inspect and reclaim memory on demand:
- `GET http://localhost:9222/orbis/memory` — Returns active heap and RSS memory stats.
- `POST http://localhost:9222/orbis/gc` — Triggers instant V8 garbage collection and cache purging across inactive tabs.

---

## 3. Smart-Wait & Framework Hydration Settle

Modern web applications (React, Next.js, Vue, Nuxt, Angular, Svelte) often render HTML immediately, but event listeners are only attached once client-side JavaScript hydration finishes. Clicking an element before hydration completes results in **"dead clicks"**.

The `smartWait()` engine eliminates dead clicks deterministically:
1. **Framework Hydration Verification:** Inspects framework readiness flags (`window.next?.router?.isReady`, React Fiber root node flags, Vue root app mounting).
2. **In-Flight Network Request Counter:** Tracks active `fetch()` and `XMLHttpRequest` calls and waits until network activity remains at zero for `networkIdleMs` (default 300ms).
3. **DOM Mutation Quiescence:** Monitors the DOM via `MutationObserver` until mutations stop for `mutationQuietMs` (default 200ms).

```typescript
// In your agent code:
await agent.goto('https://app.example.com/dashboard');
await agent.smartWait({ checkHydration: true, networkIdleMs: 300 });
```

Also available via the MCP tool `memora_smart_wait`.

---

## 4. Real Screenshots & Vision Annotator (`@v1`, `@v2`)

Orbis supports real visual screenshots across every client (SDK `page.screenshot()`, CDP `Page.captureScreenshot`, WebDriver `/screenshot`, and MCP `memora_screenshot`), without slowing down normal text-only agent loops:
- **On the Native Engine (Lazy Chrome/Edge Snapshot Rendering):** Orbis captures a script-free HTML+CSS snapshot (`captureDomSnapshot()`) and renders it in an installed Chrome/Edge with JavaScript disabled—launched only on the first screenshot and closed after 30 s idle. Subresource requests pass through Orbis's firewall domain rules. Set `ORBIS_SCREENSHOTS=0` to disable rendering.
- **On the Chrome Engine (Vision Annotator):** Calling `memora_screenshot({ withBoundingBoxes: true })` (or `getVisionSnapshot()`) injects high-contrast neon badge pills (`@v1`, `@v2`, `@v3`) over interactive elements and maps their coordinates so multimodal models (GPT-4o, Claude, Gemini) can click directly via `memora_act({ actionId: "@v2", type: "click" })`.

---

## 5. Encrypted Session Vault (AES-256-GCM)

Storing authentication credentials and session cookies in plaintext JSON files poses a severe security risk. The Orbis `SessionVault`:
- Derives strong encryption keys using **PBKDF2** (100,000 iterations of SHA-256 with unique local salt).
- Encrypts stored session files with **AES-256-GCM** authenticated cipher.
- Verifies cookie expiration dates on load, filtering out expired cookies automatically.
- Hot-swaps authenticated sessions into active pages in ~5ms.

```typescript
import { SessionVault } from '@memoracompany/memora-orbis';

const vault = new SessionVault();

// Save current session
vault.saveProfile('github-prod', sessionData);

// Load profile into active browser
const session = vault.loadProfile('github-prod');
```

Also available via the MCP tool `memora_vault` (`action: "save" | "load" | "list" | "delete"`).

---

## 6. Client-Side Two-Way PII Masking Firewall

When autonomous agents process forms or view account screens, personal identifying information (PII) must not be transmitted to cloud LLM APIs.

The **Two-Way PII Masker** runs strictly inside your local Node.js process:
1. **Inbound Masking:** Before snapshots or action maps are sent to the LLM, sensitive values are tokenized:
   - Credit Cards (validated mathematically via Luhn algorithm) → `{{CARD_1}}`
   - API Keys (`sk-...`, `ghp_...`, Bearer tokens) → `{{API_KEY_1}}`
   - Passwords & Auth Secrets → `{{PASSWORD_1}}`
   - Email Addresses → `{{EMAIL_1}}`
   - Phone Numbers → `{{PHONE_1}}`
   - US Social Security Numbers → `{{SSN_1}}`
2. **Outbound Transparent Unmasking:** When the LLM generates an action targeting an input field with a token:
   ```typescript
   await agent.act('@input_card', '{{CARD_1}}');
   ```
   Orbis intercepts the value locally, replaces `{{CARD_1}}` with the original secret, and inputs the real credit card number directly into the DOM field without exposing it over the network.

Activate via `--mask-pii` CLI flag or `OrbisAgent.launch({ maskPII: true })`.

---

## 7. Agent Flight Recorder, Failure Snapshots & Chrome Retry

Debugging multi-step autonomous agent runs using raw text logs is tedious—especially when a click fails mid-workflow and you do not know whether the page broke or the engine missed a selector.

When `--record [name]` is active in MCP mode (or `enableRecording()` in SDK/adapter code):
- Orbis captures every navigation and `memora_act` step: timestamp, action type (`click`, `type`), target selector, masked input value (passwords are always masked as `••••••••`; PII is masked when `--mask-pii` is on), action map, DOM diff, and errors.
- **Self-Contained Failure DOM Snapshots:** Whenever an action fails, Orbis immediately captures a script-free HTML+CSS snapshot of the page (`buildDomSnapshot()`):
  - Strips `<script>`, `<noscript>`, `<meta http-equiv="refresh">`, `on*=` inline event handlers, and `javascript:` URLs so opening the trace never executes untrusted code.
  - Injects `<base href="...">` and inlines linked stylesheets (up to 8 stylesheets with 3 s timeout on native engine; `document.styleSheets[*].cssRules` on Chrome engine), rewriting relative CSS `url(...)` paths to absolute URLs (capped at 2 MB).
  - Saves the trace to disk **immediately on failure** (so evidence survives crashes) as well as on clean shutdown.
- **Diagnostic Chrome Retry (`--chrome-retry`):** On the native engine in MCP mode, when an action fails, Orbis can automatically retry the exact URL, cookies, and selector once in a fresh headless Chrome/Edge instance (`createChromeRetryHook`).
  - If Chrome succeeds, the trace records `Chrome retry: PASSED → Memora engine gap`, and the native `act()` throws a clear hint recommending `--engine chrome` for that page (never silently switching engines on a stale DOM).
  - If Chrome also fails, the trace records `Chrome retry: FAILED → page/test issue`, proving the bug is in the target page or selector rather than Orbis.
- Automatically generates a standalone, zero-dependency interactive HTML replay file in `.orbis/traces/trace_<timestamp>.html`.
- Run the CLI command anytime to review the session:
  ```bash
  orbis replay
  ```
- The replay player includes:
  - **Interactive Scrubber Slider:** Step backwards and forwards through each turn.
  - **Action Badges:** Color-coded badges indicating operation type and `✓ SUCCESS` / `✗ FAILED` status.
  - **Failure Snapshot Viewer:** Renders the captured failure HTML+CSS snapshot inside a locked-down `<iframe sandbox="" referrerpolicy="no-referrer">` alongside the error, Chrome retry verdict badge, and snapshot byte/stylesheet stats.
  - **Snapshot Inspector:** View the exact Markdown and Action Map the agent viewed at that moment.
  - **DOM Diff Highlights:** Visual green/red highlights showing elements added or removed by the action.
  - **Error & Log Stream:** Real-time visibility into self-healing corrections or console errors.

> **Note:** When recording is off, zero extra snapshot or CSS-fetching work happens on the hot path. Over CDP (Playwright/Puppeteer), the same snapshot builder is exposed directly via `Orbis.captureDomSnapshot`.

---

## 8. 4-Tier Autonomous Self-Healing Locators

Web developers frequently update classes, IDs, and DOM hierarchies. In standard Playwright or Selenium scripts, this results in broken tests and `ElementNotFoundException`.

Orbis features an **autonomous 4-tier self-healing locator engine**:
```
Primary Selector Fails / Times Out (2.5s)
                   │
                   ▼
    [Tier 1: Text & Content Matching]
     ↳ Exact, trimmed, or partial text match
                   │ (If not found)
                   ▼
   [Tier 2: ARIA & Accessibility Match]
     ↳ aria-label, aria-description, title
                   │ (If not found)
                   ▼
  [Tier 3: Form Placeholders & Attributes]
     ↳ placeholder, name, data-testid
                   │ (If not found)
                   ▼
     [Tier 4: Semantic Role Hierarchy]
     ↳ role="button", input[type="submit"]
```

When self-healing recovers an element, the action succeeds immediately and the healed selector is logged in the session trace for future script maintenance.

---

## 9. Multi-Tab Shared Blackboard

When an AI agent performs complex workflows across multiple tabs (e.g. comparing prices across three stores or extracting credentials in Tab 1 to use in Tab 2), a shared context is essential.

The `Blackboard` provides:
- **Fact Ledger:** Record categorized insights (`agent.blackboard.recordFact('Shipping is free over $50', 'pricing')`).
- **Shared Variables:** Store key-value pairs accessible to any tab (`agent.blackboard.setVar('auth_token', 'xyz')`).
- **Compact Summary:** Generates an ultra-compact ~100-token Markdown digest of all open tabs and facts, designed to be included in LLM system prompts without token overhead.

Also available via the MCP tool `memora_blackboard`.

---

## 10. Host Cookie Importer (Zero Login Friction)

Bypass login screens, CAPTCHAs, and 2-Factor Authentication (2FA) by importing authenticated sessions from your daily desktop browser directly into Orbis:

```bash
# 1. Import Netscape cookies.txt format:
orbis import-cookies ~/Downloads/cookies.txt --url https://github.com

# 2. Import JSON format and persist to encrypted vault:
orbis import-cookies ./cookies.json --url https://aws.amazon.com --profile work-aws
```

Once imported, agents can immediately access protected dashboards with zero login friction.

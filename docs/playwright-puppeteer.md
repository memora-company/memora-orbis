# Playwright and Puppeteer over CDP

Orbis serves a subset of the Chrome DevTools Protocol (CDP). Playwright's `chromium.connectOverCDP()` and Puppeteer's `puppeteer.connect()` can attach to it and drive pages through their normal APIs: navigation, selectors, `fill`, `click`, `evaluate`, file uploads, `page.route()`, traces, screenshots, and extra headers. The engine underneath is not Chrome—it is the native Orbis engine, an HTML parser and DOM with a V8 script sandbox, which skips live layout and painting for speed and low memory (~10x less RAM), and lazily spins up an installed Chrome/Edge (with JavaScript off) only when a visual screenshot is requested. This page shows how to connect, why each capability exists, which CDP methods are implemented, and how to run and debug Playwright suites on Orbis.

Applies to: Orbis 0.3.0+ (`@memoracompany/memora-orbis` on npm, `memora-orbis` on PyPI)

## Contents

- [Start the daemon](#start-the-daemon)
- [Connect with Playwright](#connect-with-playwright)
- [Connect with Puppeteer](#connect-with-puppeteer)
- [Compatibility matrix](#compatibility-matrix)
- [Using Orbis features from a CDP client](#using-orbis-features-from-a-cdp-client)
- [Implemented CDP methods](#implemented-cdp-methods)
- [Discovery endpoints](#discovery-endpoints)
- [Concurrency and isolation](#concurrency-and-isolation)
- [Running a Playwright test suite on Orbis](#running-a-playwright-test-suite-on-orbis)
- [Debugging](#debugging)
- [Known issues](#known-issues)

---

## Start the daemon

```bash
npx -y @memoracompany/memora-orbis --port 9222
```

CDP is the default protocol, so `orbis --port 9222` and `orbis serve --protocol cdp --port 9222` are equivalent. There are no `--cdp`, `--headless` or `--stealth` flags. Orbis is always headless and stealth is on by default (`--no-stealth` turns it off). See [cli-reference.md](./cli-reference.md).

The banner prints the endpoints:

```
  ▶ CDP WebSocket:      ws://localhost:9222/devtools/browser/memora-root
  ▶ Discovery Endpoint: http://localhost:9222/json/version
```

> **Security:** with `--host localhost` (the default) or `--host 127.0.0.1`, the server listens on `127.0.0.1` only. Use `--host 0.0.0.0` only when clients on other machines or containers must connect, and then set `ORBIS_API_KEY`. With a key set, CDP clients must send it, for example in the URL (`http://localhost:9222?apiKey=<key>`) or as an `x-api-key` / `Authorization: Bearer` header (Playwright: `connectOverCDP(url, { headers: { 'x-api-key': key } })`). See [security.md](./security.md).

## Connect with Playwright

Install the client library. Playwright does not need to download browsers to connect over CDP:

```bash
npm install playwright-core      # or: npm install playwright
```

```typescript
import { chromium } from 'playwright-core';

const browser = await chromium.connectOverCDP('http://localhost:9222');
const context = browser.contexts()[0];          // Orbis exposes one default context
const page = await context.newPage();

await page.goto('https://example.com');
console.log(await page.title());                // "Example Domain"

await page.fill('#q', 'hello');
await page.click('button[type=submit]');        // real form submission, navigates
console.log(page.url());

const info = await page.evaluate(() => ({
  ua: navigator.userAgent,
  webdriver: navigator.webdriver,               // false with stealth on
}));

await page.close();
await browser.close();                          // see "Concurrency and isolation"
```

Python Playwright works the same way:

```python
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.connect_over_cdp("http://localhost:9222")
    page = browser.contexts[0].new_page()
    page.goto("https://example.com")
    print(page.title())
    browser.close()
```

Use `connectOverCDP`. Do not use `chromium.connect()`, which expects Playwright's own server protocol, not CDP.

## Connect with Puppeteer

```bash
npm install puppeteer-core
```

```typescript
import puppeteer from 'puppeteer-core';

const browser = await puppeteer.connect({ browserURL: 'http://localhost:9222' });
const page = await browser.newPage();
await page.goto('https://example.com');
console.log(await page.title());
await page.close();
browser.disconnect();     // disconnect rather than close() to leave the daemon's pages alone
```

`browserWSEndpoint: 'ws://localhost:9222/devtools/browser/memora-root'` also works.

> Puppeteer is not covered by the Orbis 0.1.0 automated tests, but Playwright over CDP is. Puppeteer issues extra CDP calls during start-up (for example `Page.setInterceptFile`, `Performance.enable`). Orbis answers calls to unknown domains with an empty result, so these do not fail, but features that depend on them silently do nothing. Validate your own flows before relying on Puppeteer in production.

---

## Compatibility matrix

Verified against the Orbis source code and Playwright 1.5x/1.6x CDP test suites (`tests/test-screenshots-all.ts`, `tests/test-file-upload.ts`, `tests/test-failure-snapshot.ts`, `tests/test-cookie-websocket.ts`):

| Feature | Status | Notes |
| :--- | :--- | :--- |
| `page.goto`, `reload`, `goBack`, `goForward` | Works | Redirects followed, cookies from redirects kept. |
| `page.title()`, `content()`, `url()` | Works | `XMLSerializer` and `document.doctype` supported. |
| CSS, text and XPath selectors, `locator()` | Works | Selectors run through Playwright's injected script inside the Orbis sandbox. |
| `page.fill`, `type`, `press` | Works | Via `Input.insertText` / `Input.dispatchKeyEvent`. |
| `page.click` on links and submit buttons | Works | Default actions (navigate, submit) are performed. |
| `page.evaluate`, `evaluateHandle`, `$eval` | Works | Runs in the page's V8 sandbox. |
| `document.cookie`, `WebSocket` in page JS | Works | `document.cookie` enforces `HttpOnly`/`Secure`/`Path` rules. `WebSocket` inherits proxy, cookies, `Origin`, `User-Agent`, and firewall rules. |
| `page.setExtraHTTPHeaders` / `context.setExtraHTTPHeaders` | Works | Applied to subsequent requests from that page. |
| `navigator.webdriver` | `false` | With stealth on (default). |
| `context.newPage()`, `browser.newContext()` | Works | Browser contexts (`OrbisContext`) isolate cookie jars. |
| `context.cookies()`, `context.addCookies()`, `context.clearCookies()` | Works | Read, add and clear the context's cookies. Added cookies are sent on the next requests to their site. |
| `page.screenshot()`, `screenshot: 'only-on-failure'` | Works (real PNG/JPEG) | Renders the page's script-free HTML+CSS snapshot in headless Chrome/Edge (started lazily on first screenshot, closed after 30 s idle). Falls back to a 1×1 transparent PNG if Chrome/Edge is not installed or `ORBIS_SCREENSHOTS=0`. |
| `locator.screenshot()` | Partial | Renders the real image, but CDP `clip` coordinates come from Memora's synthetic layout boxes, so element crops can be offset. |
| `page.pdf()` | Fails | Throws a type error inside Playwright (no PDF data returned). |
| `locator.setInputFiles()` / `DOM.setFileInputFiles` | Works | Accepts local file paths and `{ name, mimeType, buffer }` payloads. Supports `multiple`, `multipart/form-data` binary uploads, `FormData`, `DataTransfer`, and `input.files`. |
| Playwright `trace: 'on'` / `'retain-on-failure'` | Works (DOM snapshots) | Records before/during/after DOM snapshots for every step in Trace Viewer. Filmstrip thumbnails (`Page.startScreencast`) are not emitted. |
| `Orbis.captureDomSnapshot` | Works | Custom CDP method returning a script-free, CSS-inlined HTML+CSS failure snapshot (`{ html, url, capturedAt, bytes, truncated, inlinedStylesheets }`). |
| `setViewportSize`, device emulation, geolocation, timezone, media | No effect | `Emulation.*` returns `{}`. Viewport metrics are fixed at `1280×720` for CDP layout. |
| `boundingBox()`, hover/click coordinates | Synthetic | Boxes come from a simplified internal layout, not CSS layout. `boundingBox()` may return `null`. Do not use for visual assertions. |
| iframes | Not loaded | Only the top-level frame exists (`page.frames().length === 1`). |
| Shadow DOM | Not supported | |
| `page.route()` / request interception | Works | `fulfill`, `continue` and `abort` work for navigations, scripts and page `fetch()` requests (CDP `Fetch` domain), including binary multipart `postData`. Does not intercept `WebSocket` handshakes. |
| `page.selectOption()` | Works | `<select>` value, `selectedIndex` and `options` behave like a browser. |
| `page.on('console')` | Works | Console messages from page scripts are delivered as console events. |
| `page.on('request' / 'response')` | Partial | Events fire for the main document, scripts, and `fetch()`, not WebSocket frames (`Network.webSocket*` not emitted). |
| `context.newCDPSession(page)` | Works | Use it to call `Orbis.*` methods such as `Orbis.captureDomSnapshot` (see below). |
| `browser.close()` | Closes only your pages | Calls `Browser.close`, which closes the pages this client created (`Target.createTarget`). Other clients' pages stay open, and the daemon keeps serving. |

General rules:

- **Orbis is built for fast DOM automation and server-rendered / moderate-JS apps.** The native engine's page runtime supports `fetch()`, async `XMLHttpRequest`, `history`, event constructors, `document.cookie`, `WebSocket`, `FormData`, `File`, `DataTransfer`, `element.style`, `getComputedStyle`, and `requestAnimationFrame`. However, heavy client-rendered single-page apps that rely on `Worker`, `crypto`, `indexedDB`, `customElements`, live `MutationObserver` callbacks, or true CSS layout can still fail. See [limitations.md](./limitations.md) for the complete compatibility table.
- **How screenshots work without slowing down passing tests.** Orbis does not run a live compositor during normal navigation. Instead, when `page.screenshot()` or Playwright's `screenshot: 'only-on-failure'` is called, Orbis builds a script-free HTML+CSS snapshot and renders it in an installed Chrome/Edge with JavaScript disabled. Requests made by that renderer pass through Orbis's firewall domain rules. Chrome launches only on the first screenshot and closes after 30 seconds idle, so runs with zero screenshots never pay the Chrome startup cost. Canvas, WebGL, and JS-driven animations are not drawn.
- **DOM compatibility for Playwright tools.** Element `tagName` is uppercase for HTML elements (`"INPUT"`, `"DIV"`) and lowercase inside SVG/MathML, `element.attributes` implements `NamedNodeMap`, `Node.prototype` exposes standard getters, `document.baseURI` / `URL` / `doctype` are present, and `StyleSheet` / `CSSStyleSheet` / `CSSGroupingRule` stubs allow Playwright's trace snapshotter to capture full step-by-step snapshots.
- **DOM-level automation + failure artifacts** (navigate, find, fill, upload, click, read text, evaluate, trace snapshots, failure screenshots) is the supported surface. True pixel-diff visual regression (`toHaveScreenshot`) and `page.pdf()` should still run on real Chromium.

## Using Orbis features from a CDP client

Orbis adds a custom CDP domain, `Orbis` (aliases `Memora` and `LP`), with the agent features. From Playwright, the simplest way is a CDP session:

```typescript
const cdp = await context.newCDPSession(page);
const snap = await cdp.send('Orbis.getSemanticSnapshot' as any, { excludeSelectors: ['nav', 'footer'] });
console.log((snap as any).actionMapText);
```

From any other client, call it over a raw WebSocket on the page target:

```typescript
import WebSocket from 'ws';

// 1. Find the page target
const targets = await (await fetch('http://localhost:9222/json/list')).json();
const target = targets.find((t: any) => t.url.startsWith('http'));

// 2. Open a CDP connection to that page
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => ws.once('open', r));

let nextId = 1;
function send(method: string, params: object = {}): Promise<any> {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const onMessage = (data: WebSocket.RawData) => {
      const msg = JSON.parse(data.toString());
      if (msg.id !== id) return;
      ws.off('message', onMessage);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    };
    ws.on('message', onMessage);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

// 3. Use Orbis methods
const snap = await send('Orbis.getSemanticSnapshot', { excludeSelectors: ['nav', 'footer'] });
console.log(snap.actionMapText);

const { markdown } = await send('Orbis.getMarkdown', { focusSelector: 'main' });
const { diff } = await send('Orbis.diff');
await send('Orbis.act', { actionId: '@3', type: 'type', text: 'hello' });

ws.close();
```

| Method | Params | Result |
| :--- | :--- | :--- |
| `Orbis.captureDomSnapshot` | `maxBytes?` (default 2 MB) | `{ snapshot: { html, url, capturedAt, bytes, truncated, inlinedStylesheets } }` — a self-contained, script-free HTML+CSS copy of the page (scripts and `on*=` handlers stripped, linked stylesheets inlined, `<base href>` injected) for attaching to test failure reports. |
| `Orbis.getSemanticSnapshot` (also `getSemanticTree`, `snapshot`) | `focusSelector?`, `excludeSelectors?` | `SemanticPageSnapshot` (`url`, `title`, `tokenEstimate`, `interactiveCount`, `actions`, `actionMapText`, `markdown`) |
| `Orbis.getMarkdown` | `focusSelector?`, `excludeSelectors?` | `{ markdown }` |
| `Orbis.getStructuredData` | none | `{ structuredData }` (meta, OpenGraph, Twitter, JSON-LD) |
| `Orbis.diff` | `previousSnapshot?`, `focusSelector?`, `excludeSelectors?` | `{ diff, currentSnapshot }` |
| `Orbis.fillForm` | `fields`, `submit?` (defaults to `false`), `submitActionId?`, `steps?` | `FormFillResult` plus `snapshot` |
| `Orbis.saveSession` | `filePath?` | With `filePath`: writes the file on the daemon host (a `.json` path inside the session folder). Without it: `{ success, session }` |
| `Orbis.loadSession` | `filePath` or `session` | `{ success, url }` |
| `Orbis.act` | `actionId`, `type` (`"click"` / `"type"`), `text?` | `{ success }`. A click follows links and submits forms, like a real click. |

The same agent features (except `captureDomSnapshot`) are also available over plain HTTP. See [http-api.md](./http-api.md).

A raw WebSocket opened alongside Playwright on the same page is fine.

## Implemented CDP methods

From `src/cdp/dispatcher.ts`. Any method in an unlisted domain returns `{}` without error. Any unlisted method in a listed domain also returns `{}` unless noted.

| Domain | Methods with behaviour |
| :--- | :--- |
| `Target` | `getTargets`, `createTarget`, `closeTarget`, `attachToTarget`, `detachFromTarget`, `setAutoAttach`, `setDiscoverTargets`, `getTargetInfo`, `createBrowserContext`, `getBrowserContexts`, `disposeBrowserContext` |
| `Page` | `enable`, `getFrameTree`, `getResourceTree`, `addScriptToEvaluateOnNewDocument`, `removeScriptToEvaluateOnNewDocument`, `setLifecycleEventsEnabled`, `createIsolatedWorld`, `navigate`, `reload`, `stopLoading`, `getNavigationHistory`, `navigateToHistoryEntry`, `getLayoutMetrics` (fixed viewport), `captureScreenshot` (renders HTML+CSS snapshot via Chrome/Edge when installed, else 1×1 PNG) |
| `Runtime` | `enable`, `evaluate` (`returnByValue`, `awaitPromise`), `callFunctionOn`, `getProperties`, `releaseObject`, `releaseObjectGroup`, `runIfWaitingForDebugger` |
| `DOM` | `enable`, `disable`, `getDocument`, `querySelector`, `querySelectorAll`, `getOuterHTML`, `describeNode`, `resolveNode`, `requestNode`, `scrollIntoViewIfNeeded`, `getContentQuads`, `getBoxModel` (synthetic layout), `focus`, `setFileInputFiles` (uploads local paths into `<input type="file">`) |
| `Network` | `enable`, `setExtraHTTPHeaders`, `getCookies`, `getAllCookies`, `setCookie`, `setCookies`, `deleteCookies`, `clearBrowserCookies`, `getResponseBody` (main document only) |
| `Storage` | `getCookies`, `setCookies`, `clearCookies` (per browser context) |
| `Fetch` | `enable`, `disable`, `continueRequest`, `fulfillRequest`, `failRequest` (navigations, scripts and page `fetch()`) |
| `Input` | `dispatchMouseEvent`, `dispatchKeyEvent`, `insertText` |
| `Browser` | `getVersion`, `close` (closes the pages this client created) |
| `Emulation` | all methods are no-ops |
| `Orbis` / `Memora` / `LP` | see [above](#using-orbis-features-from-a-cdp-client) |

Events emitted: `Target.targetCreated`, `Target.targetDestroyed`, `Target.attachedToTarget`, `Target.detachedFromTarget`, `Page.frameNavigated`, `Page.frameStartedLoading`, `Page.frameStoppedLoading`, `Page.frameRequestedNavigation`, `Page.domContentEventFired`, `Page.loadEventFired`, `Page.lifecycleEvent`, `Runtime.executionContextCreated`, `Runtime.executionContextsCleared`, `Network.requestWillBeSent`, `Network.responseReceived`, `Network.loadingFinished`.

`Browser.getVersion` reports `product: "MemoraEngine/<version>"` (for example `MemoraEngine/0.2.0`), while `/json/version` reports `Browser: "Chrome/130.0.0.0"` for client compatibility.

## Discovery endpoints

| Endpoint | Description |
| :--- | :--- |
| `GET /json/version` | Browser info and `webSocketDebuggerUrl` (`ws://<host>:<port>/devtools/browser/memora-root`). |
| `GET /json` or `/json/list` | All pages, each with `id`, `url`, `title` and `webSocketDebuggerUrl` (`/devtools/page/<id>`). |
| `GET /json/new` | Creates a page and returns its target. `/json/new?<url>` (or `?url=<encoded url>`) opens that URL in the new page. |
| `GET /json/close/<id>` | Closes a page. |

The `webSocketDebuggerUrl` uses the `--host` value. If clients connect from another machine, start the daemon with `--host <reachable-name-or-ip>` so the advertised URLs are reachable. With `--host` set to a specific address, the server binds only to that address.

The same port also serves the agent REST API (`/orbis/*`). See [http-api.md](./http-api.md).

---

## Concurrency and isolation

- **Cookies are shared within a context.** Pages in the same browser context share one cookie jar, like tabs in a browser: a login in one page is visible in another page of that context.
- **Cookies are scoped by site.** Within a page's jar, a cookie is only sent to the site it belongs to (domain, path, `Secure` and expiry are honoured).
- **Contexts isolate cookies.** `browser.newContext()` creates a separate cookie jar; pages in different contexts don't see each other's cookies. Storage is kept per page (tab) and origin.
- **`browser.close()` affects only your pages.** It closes the pages your client created; pages other clients are using stay open.
- **One daemon per test worker.** Run one daemon per Playwright worker or parallel job, each on its own port. That gives clean isolation and simple failure handling. See [production-deployment.md](./production-deployment.md).

## Running a Playwright test suite on Orbis

`playwright.config.ts` with a daemon per worker, started by a global fixture:

```typescript
// fixtures.ts
import { test as base, chromium, type Browser } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';

async function waitForPort(port: number, timeoutMs = 10_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try { if ((await fetch(`http://127.0.0.1:${port}/json/version`)).ok) return; } catch {}
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error(`Orbis did not start on port ${port}`);
}

export const test = base.extend<{}, { orbis: Browser }>({
  orbis: [async ({}, use, workerInfo) => {
    const port = 9400 + workerInfo.workerIndex;
    const proc: ChildProcess = spawn('npx', ['-y', '@memoracompany/memora-orbis', '--port', String(port)], {
      env: { ...process.env, ORBIS_NO_TELEMETRY: '1' },
      stdio: 'ignore',
      shell: process.platform === 'win32',
    });
    await waitForPort(port);
    const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
    await use(browser);
    await browser.close();
    proc.kill('SIGTERM');
  }, { scope: 'worker' }],

  page: async ({ orbis }, use) => {
    const page = await orbis.contexts()[0].newPage();
    await use(page);
    await page.close();
  },
});
export { expect } from '@playwright/test';
```

```typescript
// login.spec.ts
import { test, expect } from './fixtures';

test('login form submits', async ({ page }) => {
  await page.goto('https://staging.example.com/login');
  await page.fill('#email', process.env.TEST_USER!);
  await page.fill('#password', process.env.TEST_PASSWORD!);
  await page.click('button[type=submit]');
  await expect(page).toHaveURL(/dashboard/);
});
```

### File uploads, traces, failure snapshots, and Chrome retry

- **File uploads:** `await page.locator('#upload').setInputFiles('./doc.pdf')` and in-memory buffers (`{ name, mimeType, buffer }`) work natively over CDP without Chrome, including `multipart/form-data` form submissions and `FormData` uploads from page JavaScript.
- **Playwright Trace Viewer (`trace: 'retain-on-failure'` or `'on'`):** Because Orbis implements `NamedNodeMap` attributes, `baseURI`, `doctype`, `XMLSerializer`, and `CSSStyleSheet` compat classes, Playwright captures full DOM snapshots before, during, and after every action. (Only the filmstrip bar is absent because `Page.startScreencast` is not implemented.)
- **Failure screenshots (`screenshot: 'only-on-failure'`):** Produces a real PNG rendered from the page's HTML+CSS snapshot when Chrome or Edge is installed on the host. Set `ORBIS_SCREENSHOTS=0` to disable rendering and return the 1×1 placeholder instead.
- **Self-contained failure DOM snapshots (`Orbis.captureDomSnapshot`):** If you want a static, script-free HTML+CSS snapshot attached to your Playwright report on failure (useful even when Chrome is not installed, or to inspect exact computed DOM markup), call `Orbis.captureDomSnapshot` in your fixture teardown:

```typescript
// Inside a Playwright fixture `page` teardown:
const failed = testInfo.status !== testInfo.expectedStatus;
if (failed) {
  const cdp = await page.context().newCDPSession(page);
  const { snapshot } = await cdp.send('Orbis.captureDomSnapshot' as any) as any;
  await cdp.detach().catch(() => {});
  const file = testInfo.outputPath('orbis-failure-snapshot.html');
  fs.writeFileSync(file, snapshot.html, 'utf8');
  await testInfo.attach('orbis-failure-snapshot', { path: file, contentType: 'text/html' });
}
```

- **Diagnosing engine gaps vs. real bugs (Chrome retry pattern):** In CI, you can combine Playwright's `retries: 1` with an environment flag (such as `ORBIS_CHROME_RETRY=1`) in your fixture so that when `testInfo.retry > 0`, the fixture launches real headless Chrome for that retry. If the retry **passes** in Chrome, the failure was an Orbis engine gap; if it **fails** in Chrome too, it is a real application or test bug. Keep visual pixel-diff tests (`toHaveScreenshot`) and `page.pdf()` in a dedicated real-Chromium project.

## Debugging

- Set `DEBUG_CDP=1` in the daemon's environment to log every CDP request, response and event to stdout.
- Run Playwright with `DEBUG=pw:protocol` to see the client side.
- Set `ORBIS_SCREENSHOTS=0` to disable headless Chrome/Edge screenshot rendering and force the 1×1 placeholder PNG.
- When a method you need returns an empty result, check [Implemented CDP methods](#implemented-cdp-methods). Unknown methods do not raise errors.
- Page console output and script errors are visible through `page.on('console')`, or through `memora_console` in MCP mode.

## Known issues

> **Known issue:** `page.pdf()` fails with a Playwright type error instead of a clear "unsupported" message.
> **Known issue:** `locator.screenshot()` uses Memora's synthetic layout boxes for the CDP `clip` rectangle, so element-level crops in Playwright can be misplaced (use `page.screenshot()` for full-viewport or full-page images, or Selenium's `element.takeScreenshot()` which crops inside the renderer).
> **Known issue:** Playwright's `page.on('websocket')` does not receive `Network.webSocket*` events even though page scripts can open `WebSocket` connections.

See also: [selenium-webdriver.md](./selenium-webdriver.md), [http-api.md](./http-api.md), [limitations.md](./limitations.md), [troubleshooting.md](./troubleshooting.md).

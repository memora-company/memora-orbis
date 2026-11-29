# Example 02: Playwright over CDP

Connect an existing [Playwright](https://playwright.dev/) script to Orbis with `chromium.connectOverCDP()`. The same approach works for Puppeteer (`puppeteer.connect({ browserURL })`).

## Step 1: Start the Orbis daemon

In a separate terminal:

```bash
npx -y @memoracompany/memora-orbis --port 9222
```

The banner includes:

```text
  ▶ CDP WebSocket:      ws://localhost:9222/devtools/browser/memora-root
  ▶ Discovery Endpoint: http://localhost:9222/json/version
```

Stealth is on by default. There are no `--cdp` or `--stealth` flags; `--port` sets the CDP port and `--no-stealth` turns stealth off.

## Step 2: Run the script

```bash
npm install
npm start
```

The script serves a small search page on `127.0.0.1:18092`, then drives it through Orbis. Use `ORBIS_CDP_URL` to point at a different daemon.

Expected output:

```text
Title:   Docs search
Heading: Documentation
After submit: http://127.0.0.1:18092/search?q=webdriver
Results: Orbis guide, CDP reference
navigator.webdriver: false
navigator.userAgent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36
Screenshot bytes: <N> (real PNG when Chrome/Edge is installed; 68-byte placeholder if unavailable or ORBIS_SCREENSHOTS=0)
```

## What works and what does not

| Works | Does not work |
| :--- | :--- |
| `page.goto`, `page.title`, `page.url`, `waitForURL` | `page.pdf()` |
| Locators, `textContent`, `allTextContents` | `boundingBox()` is synthetic (not real CSS layout) |
| `fill`, `click`, keyboard input, form submission | iframes, shadow DOM |
| `locator.setInputFiles()` (paths & buffers), `FormData` | `locator.screenshot()` crop uses synthetic clip coordinates |
| `page.screenshot()`, `trace: 'retain-on-failure'` snapshots, `Orbis.captureDomSnapshot` | `Page.startScreencast` trace filmstrips |
| `page.evaluate`, `document.cookie`, `WebSocket` | `Worker`, `crypto`, `indexedDB`, `customElements` |
| Multiple pages, `context.cookies()` / `addCookies()` | `page.on('websocket')` events |
| Request interception (`page.route`) | `page.route()` on WebSocket handshakes |

Page scripts get `document.cookie`, `WebSocket`, `FormData`, `File`, `DataTransfer`, `fetch()`, and async `XMLHttpRequest`, though heavy client-rendered SPAs using missing APIs (`Worker`, `crypto`, `indexedDB`, `customElements`, live `MutationObserver` callbacks) may still fail. Read [Playwright and Puppeteer](../../docs/playwright-puppeteer.md) and [Limitations](../../docs/limitations.md) before moving a test suite.

## Production notes

- `browser.close()` sends `Browser.close`, which closes only the pages your client created. Still, use one daemon per test worker or agent for clean isolation.
- With `--host localhost` (the default), the daemon listens on `127.0.0.1` only. Set `ORBIS_API_KEY` if you bind `--host 0.0.0.0`. See [Security](../../docs/security.md).

# Selenium and W3C WebDriver

Orbis can serve the W3C WebDriver protocol, so Selenium (Python, Java, JavaScript, C#, Ruby), WebdriverIO and other WebDriver clients can drive it through `webdriver.Remote(...)`. You do not need to install a browser or a `chromedriver` binary. Each WebDriver session gets its own isolated Orbis browser running on the native engine. This page covers starting the server, connecting from each language, the complete list of implemented endpoints, what is not supported, and how to run test suites in parallel.

Applies to: Orbis 0.3.0+ (`@memoracompany/memora-orbis` on npm, `memora-orbis` on PyPI)

## Contents

- [Start the WebDriver server](#start-the-webdriver-server)
- [Connect from your language](#connect-from-your-language)
- [Capabilities](#capabilities)
- [Sessions, limits and timeouts](#sessions-limits-and-timeouts)
- [Supported endpoints](#supported-endpoints)
- [Not supported](#not-supported)
- [Behavioural differences from Chrome](#behavioural-differences-from-chrome)
- [pytest fixture](#pytest-fixture)
- [Selenium Grid](#selenium-grid)
- [Debugging](#debugging)
- [Known issues](#known-issues)

---

## Start the WebDriver server

```bash
npx -y @memoracompany/memora-orbis serve --protocol webdriver --port 9515
```

- `--protocol webdriver` is required. Without it the server speaks CDP.
- The default port is `9222` for every protocol. Port `9515` is used here only by convention (it is chromedriver's default).
- There is no `--webdriver` flag.
- Useful options: `--max-sessions <n>` (default `16`), `--session-idle-timeout <sec>` (default `300`), `--no-stealth`, and all network flags ([cli-reference.md](./cli-reference.md), [network-and-proxies.md](./network-and-proxies.md)).

Health check:

```bash
curl http://localhost:9515/status
# {"value":{"ready":true,"message":"Memora WebDriver is ready","build":{"version":"0.2.0","engine":"memora-native"}}}
```

`ready` turns `false` when the session limit is reached.

> **Security:** with `--host localhost` (the default) the server listens on `127.0.0.1` only. Pass `--host 0.0.0.0` when test runners on other machines or containers must connect, and then set an API key (see below). Anyone who can use the endpoint can start sessions and run JavaScript that makes network requests from your host, so also restrict the port with a firewall or a private network ([security.md](./security.md)).

### API key

When `ORBIS_API_KEY` (or `MEMORA_API_KEY`) is set, every request must send the key, including `/status`. Send it in one of these ways:

- `x-api-key: <key>` header,
- `Authorization: Bearer <key>` header,
- `Authorization: Basic` with the key as the password (any user name). This is what Selenium sends when the key is in the URL: `http://orbis:<key>@localhost:9515`,
- `?apiKey=<key>` in the URL.

A missing or wrong key gets HTTP `401`. Requests made by a web page open in someone's browser (cross-site requests) get `403`.

```python
driver = webdriver.Remote(command_executor=f"http://orbis:{key}@localhost:9515", options=options)
```

> **Changed in 0.2.0:** in 0.1.x the WebDriver server had no authentication. If you set `ORBIS_API_KEY` in the server's environment, every Selenium client and health check must now send the key.

The legacy Grid prefix `/wd/hub` is accepted, so `http://localhost:9515/wd/hub` and `http://localhost:9515` both work.

## Connect from your language

The browser name you request does not matter. Orbis accepts any capabilities and echoes `browserName` back. Using `ChromeOptions` is the simplest choice, because most client code already does.

### Python

```bash
pip install selenium
```

```python
from selenium import webdriver
from selenium.webdriver.common.by import By

options = webdriver.ChromeOptions()
driver = webdriver.Remote(command_executor="http://localhost:9515", options=options)
try:
    driver.get("https://example.com")
    print(driver.title)                                    # Example Domain
    print(driver.find_element(By.TAG_NAME, "h1").text)
finally:
    driver.quit()                                           # always quit: sessions count against --max-sessions
```

### Java

```java
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.remote.RemoteWebDriver;
import java.net.URL;

public class OrbisSmokeTest {
    public static void main(String[] args) throws Exception {
        WebDriver driver = new RemoteWebDriver(new URL("http://localhost:9515"), new ChromeOptions());
        try {
            driver.get("https://example.com");
            System.out.println(driver.getTitle());
            System.out.println(driver.findElement(By.tagName("h1")).getText());
        } finally {
            driver.quit();
        }
    }
}
```

### JavaScript / TypeScript (selenium-webdriver)

```bash
npm install selenium-webdriver
```

```typescript
import { Builder, By } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';

const driver = await new Builder()
  .usingServer('http://localhost:9515')
  .forBrowser('chrome')
  .setChromeOptions(new chrome.Options())
  .build();
try {
  await driver.get('https://example.com');
  console.log(await driver.getTitle());
} finally {
  await driver.quit();
}
```

### C#

```csharp
using OpenQA.Selenium;
using OpenQA.Selenium.Chrome;
using OpenQA.Selenium.Remote;

var driver = new RemoteWebDriver(new Uri("http://localhost:9515"), new ChromeOptions());
try
{
    driver.Navigate().GoToUrl("https://example.com");
    Console.WriteLine(driver.Title);
}
finally
{
    driver.Quit();
}
```

### WebdriverIO

```typescript
// wdio.conf.ts (excerpt)
export const config = {
  hostname: 'localhost',
  port: 9515,
  path: '/',
  capabilities: [{ browserName: 'chrome' }],
};
```

Runnable Python and TypeScript examples are in [`examples/03-selenium-webdriver`](../examples/03-selenium-webdriver/).

---

## Capabilities

Orbis merges `alwaysMatch` with the **first** `firstMatch` entry. It never rejects a session for unknown capabilities. These capabilities have an effect:

| Capability | Effect |
| :--- | :--- |
| `acceptInsecureCerts: true` | Skips TLS certificate verification for this session. |
| `proxy` with `proxyType: "manual"` | `httpProxy` / `sslProxy` (HTTP proxy) or `socksProxy` (with `socksUsername` / `socksPassword`), plus `noProxy` (array or comma-separated string). Applied to this session only. |
| `proxy` with `proxyType: "direct"` | No proxy, and environment proxies are ignored. |
| `proxy` with `proxyType: "system"` | Uses `HTTP_PROXY` / `HTTPS_PROXY` / `ALL_PROXY` / `NO_PROXY`. |
| `proxy` with `proxyType: "pac"` or `"autodetect"` | Session creation fails ("not supported"). |
| `timeouts` | `implicit`, `pageLoad`, `script` in ms. |
| `pageLoadStrategy` | Echoed back only. Navigation always waits for the document and its scripts. |
| `browserName` | Echoed back. Defaults to `memora` if not sent. |

Everything else (`goog:chromeOptions` arguments, extensions, window size, mobile emulation) is ignored.

Returned capabilities include `"memora:engine": "native"`, `setWindowRect: false` and `unhandledPromptBehavior: "dismiss and notify"`.

Example: a per-session proxy from Python:

```python
from selenium.webdriver.common.proxy import Proxy, ProxyType

options = webdriver.ChromeOptions()
options.proxy = Proxy({"proxyType": ProxyType.MANUAL, "httpProxy": "proxy.internal:3128", "sslProxy": "proxy.internal:3128"})
options.accept_insecure_certs = False
driver = webdriver.Remote("http://localhost:9515", options=options)
```

## Sessions, limits and timeouts

| Setting | Default | How to change |
| :--- | :--- | :--- |
| Maximum concurrent sessions | 16 | `--max-sessions <n>` |
| Idle session timeout | Sessions unused for **5 minutes** (300 s) are closed | `--session-idle-timeout <sec>`; `0` turns it off |
| Implicit wait | 0 ms | `driver.implicitly_wait(...)` or the `timeouts` capability |
| Page load timeout | 300,000 ms | `driver.set_page_load_timeout(...)` |
| Script timeout | 30,000 ms | `driver.set_script_timeout(...)` |

- Each session has its own Orbis browser: separate cookies, storage, windows and history. Sessions never share state.
- When the limit is reached, `POST /session` fails with `session not created: Maximum number of sessions (16) reached. Call driver.quit() after each test or raise --max-sessions.`. Leaked sessions (tests that crash before `quit()`) free their slot only when the idle timeout closes them. Lower `--session-idle-timeout` if crashed tests often fill the server.
- A session whose last window is closed (`DELETE /window`) is deleted.
- Page loads through WebDriver do not wait for the page's async work to settle after scripts run (the settle phase is disabled). If content arrives by `fetch` after load, wait for it explicitly with `WebDriverWait`.

## Supported endpoints

All paths below are relative to `/session/{sessionId}` unless marked as global. The source is `src/webdriver/server.ts`.

| Method | Path | Notes |
| :--- | :--- | :--- |
| GET | `/status` (global) | Readiness and build info. |
| POST | `/session` (global) | New session. |
| DELETE | `` (the session itself) | Quit. |
| GET / POST | `/timeouts` | |
| POST | `/url` | Navigate. `about:blank` is handled locally. |
| GET | `/url` | Current URL. |
| POST | `/back`, `/forward`, `/refresh` | |
| GET | `/title` | |
| GET | `/source` | Serialized DOM (`<!DOCTYPE html>` plus `<html>...`). |
| GET | `/window` | Current handle (the page id). |
| GET | `/window/handles` | |
| POST | `/window` | Switch window. |
| DELETE | `/window` | Close the current window. Returns the remaining handles. |
| POST | `/window/new` | New tab or window. |
| GET / POST | `/window/rect`, `/window/maximize`, `/window/minimize`, `/window/fullscreen` | Always return `{x:0, y:0, width:1280, height:800}`. Resizing has no effect. |
| POST | `/frame` | Only `{"id": null}` (top-level) is accepted. Any other frame raises `no such frame`. |
| POST | `/frame/parent` | No-op. |
| POST | `/element`, `/elements` | Strategies: `css selector`, `tag name`, `link text`, `partial link text`, `xpath`. Selenium clients translate `By.ID`, `By.NAME` and `By.CLASS_NAME` to CSS. |
| POST | `/element/{id}/element`, `/element/{id}/elements` | Scoped search. |
| GET | `/element/active` | Focused element. |
| GET | `/element/{id}/selected`, `/enabled`, `/displayed` | Computed from markup and inline styles only. |
| GET | `/element/{id}/attribute/{name}` | |
| GET | `/element/{id}/property/{name}` | |
| GET | `/element/{id}/css/{name}` | **Inline `style` attribute only.** Stylesheets are not applied, so values are `""` unless set inline. |
| GET | `/element/{id}/text` | Visible text. |
| GET | `/element/{id}/name` | Tag name. |
| GET | `/element/{id}/rect` | From a simplified internal layout, not real CSS layout. |
| GET | `/element/{id}/computedrole` | The `role` attribute only (implicit ARIA roles are not computed). |
| GET | `/element/{id}/computedlabel` | `aria-label`, else the visible text. |
| POST | `/element/{id}/click` | Focuses, then performs the default action (follows links, submits forms, toggles checkboxes, selects options). Raises `element not interactable` if not displayed. |
| POST | `/element/{id}/clear` | Clears editable fields, or clears selected files on `<input type="file">`. |
| POST | `/element/{id}/value` | Send keys. On `<select>`, picks the first option whose text starts with the keys. On `<input type="file">`, when the newline-separated local file paths exist on disk, attaches the real files (`setInputFiles`) for binary-safe `multipart/form-data` upload; otherwise falls back to setting the filename string. `ENTER` / `RETURN` submit. |
| GET | `/element/{id}/screenshot` | Renders the page's script-free HTML+CSS snapshot in headless Chrome/Edge and crops the element's real rendered box (PNG). Falls back to a 1×1 blank PNG if Chrome/Edge is not installed or `ORBIS_SCREENSHOTS=0`. |
| POST | `/execute/sync`, `/execute/async` | Runs in the page's V8 sandbox. Element references in arguments and results are supported. A script that assigns `window.location` triggers navigation. |
| GET | `/cookie`, `/cookie/{name}` | Returns the cookies that apply to the current page's site. They are reported with the current host as `domain`, `path: "/"` and `secure`/`httpOnly` false, whatever their real attributes. |
| POST | `/cookie` | Requires an `http(s)` page to be loaded first. |
| DELETE | `/cookie/{name}`, `/cookie` | |
| POST / DELETE | `/actions` | Key sources (`keyDown` types into the active element) and pointer sources (`pointerMove` to an element, `pointerDown`/`pointerUp` → click, button 2 → `contextmenu`). `pause` is honoured. Wheel actions are ignored. |
| GET | `/screenshot` | Renders the page's script-free HTML+CSS snapshot in headless Chrome/Edge (`1280×720` PNG). Chrome launches lazily on the first screenshot and closes after 30 s idle. Falls back to a 1×1 blank PNG if Chrome/Edge is not installed or `ORBIS_SCREENSHOTS=0`. |
| POST | `/alert/*`, GET `/alert/text` | Always `no such alert`. |
| POST | `/print` | `unsupported operation`. |
| GET | `/element/{id}/shadow` | `no such shadow root`. |

Error responses follow the W3C format: `{"value": {"error": "<code>", "message": "...", "stacktrace": ""}}` with the matching HTTP status (400, 404 or 500). Requests rejected by the [API key check](#api-key) get `401` (missing or wrong key) or `403` (cross-site request) before they reach a session.

### File uploads and screenshots in Selenium

- **File uploads:** `driver.find_element(By.CSS_SELECTOR, "input[type=file]").send_keys("/abs/path/report.pdf")` reads the local file from disk (newline-separated paths for `<input type=file multiple>`) and attaches it as a real `File` object, firing `input` and `change` events. Submitting a `method="post" enctype="multipart/form-data"` form sends a binary-safe multipart request. Calling `.clear()` removes the selected files. (If a path does not exist on disk, WebDriver falls back to setting only the filename attribute.)
- **Screenshots:** `driver.save_screenshot("page.png")` and `element.screenshot("card.png")` render real PNGs using installed Chrome/Edge with JavaScript disabled (so passing runs never launch Chrome). Because element screenshots are cropped directly inside Chrome's layout of the snapshot, `element.screenshot()` captures the element's real rendered box.

## Not supported

| Feature | Result | Workaround |
| :--- | :--- | :--- |
| Alerts, confirms, prompts | `no such alert`. `window.alert` is not even defined in page scripts, so calling it throws a script error. | Test dialog logic on real Chrome. |
| iframes | `switch_to.frame(...)` raises `no such frame`. Frame content is not loaded. | Navigate to the frame's `src` URL directly. |
| Shadow DOM | `no such shadow root`. | None. |
| Screenshots without Chrome/Edge (or with `ORBIS_SCREENSHOTS=0`) | Blank 1×1 PNG. Calls succeed without crashing. | Ensure Chrome/Edge is installed if you want real failure PNGs. Canvas/WebGL/JS animations are not rendered. |
| Print to PDF | `unsupported operation`. | |
| Window size and position | Fixed at 1280×800 and cannot be changed. | |
| Drag-and-drop file upload (`DragEvent`) | Not supported (`send_keys` on `<input type="file">` is supported). | Target the `<input type="file">` element directly with `send_keys()`. |
| CSS computed styles | Only inline `style` values. | Assert on classes or attributes instead. |
| Visibility from stylesheets | An element hidden by a CSS class (not inline style, not `hidden`) is reported as displayed and is clickable. | Assert visibility through classes or ARIA attributes. |
| Client-rendered SPAs | `document.cookie` and `WebSocket` are supported, but pages that depend on `Worker`, `indexedDB`, `customElements`, live `MutationObserver` callbacks, and similar APIs usually do not render. | Use Orbis for server-rendered and moderate-JS pages. See [limitations.md](./limitations.md). |
| BiDi (`webSocketUrl: true`), CDP-over-Selenium (`execute_cdp_cmd`) | Not available. | |

## Behavioural differences from Chrome

- **No layout.** `rect`, element location and pointer coordinates come from a simplified model. Tests that compare positions or sizes will not match Chrome.
- **Typing is not keystroke-by-keystroke.** `send_keys` sets the value and dispatches `input` and `change` events. Listeners on `keydown` and `keypress` for individual characters may not fire as they do in Chrome.
- **Navigation is fetch-based.** The engine fetches the HTML, runs classic and module scripts, then reports the page loaded. Lazy content that appears after load needs explicit waits.
- **Stealth is on by default.** Requests carry Chrome 130 on Windows headers, and `navigator.webdriver` is `false` ([stealth.md](./stealth.md)). Use `--no-stealth` if your application under test should see an honest client.

## pytest fixture

```python
# conftest.py
import os
import subprocess
import time
import urllib.request

import pytest
from selenium import webdriver

ORBIS_PORT = int(os.environ.get("ORBIS_PORT", "9515"))


def _wait_ready(port: int, timeout: float = 15.0) -> None:
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/status", timeout=1) as r:
                if r.status == 200:
                    return
        except OSError:
            time.sleep(0.2)
    raise RuntimeError(f"Orbis WebDriver did not start on port {port}")


@pytest.fixture(scope="session")
def orbis_server():
    # One server per pytest-xdist worker: gw0 -> 9515, gw1 -> 9516, ...
    worker_id = os.environ.get("PYTEST_XDIST_WORKER", "master")
    port = ORBIS_PORT + (int(worker_id[2:]) if worker_id.startswith("gw") else 0)
    proc = subprocess.Popen(
        ["npx", "-y", "@memoracompany/memora-orbis", "serve", "--protocol", "webdriver",
         "--port", str(port), "--max-sessions", "4"],
        env={**os.environ, "ORBIS_NO_TELEMETRY": "1"},
        stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT,
        shell=(os.name == "nt"),
    )
    try:
        _wait_ready(port)
        yield f"http://127.0.0.1:{port}"
    finally:
        proc.terminate()
        proc.wait(timeout=10)


@pytest.fixture
def driver(orbis_server):
    d = webdriver.Remote(command_executor=orbis_server, options=webdriver.ChromeOptions())
    d.implicitly_wait(2)
    yield d
    d.quit()
```

```python
# test_login.py
from selenium.webdriver.common.by import By

def test_login(driver):
    driver.get("https://staging.example.com/login")
    driver.find_element(By.ID, "email").send_keys("qa@example.com")
    driver.find_element(By.ID, "password").send_keys("test-only-password")
    driver.find_element(By.CSS_SELECTOR, "button[type=submit]").click()
    assert "/dashboard" in driver.current_url
```

`pytest-xdist` sets `PYTEST_XDIST_WORKER` (`gw0`, `gw1`, ...) in each worker process. Without xdist, a single server on `ORBIS_PORT` is used. Install `pytest-xdist` and run `pytest -n 4` for parallel workers, each with its own server.

## Selenium Grid

Orbis is a WebDriver endpoint, not a Grid node, and it does not register itself with a Grid hub. Options:

1. **Point tests directly at Orbis** (recommended). Run one Orbis server per CI job or per worker, as in the fixture above.
2. **Grid relay.** Selenium Grid 4 can forward sessions for a given stereotype to an external WebDriver endpoint through the node's relay configuration (`[relay] url = "http://orbis:9515"` with a `configs` stereotype such as `{"browserName": "chrome", "platformName": "linux"}`). Requests that match the stereotype are relayed to Orbis. The Grid's own features (video, live view) do not apply.

In both cases, size `--max-sessions` to the parallelism you route to each server. Monitor `/status` from your orchestrator: `ready: false` means the server is full.

## Debugging

- Set `DEBUG_WEBDRIVER=1` on the server to log every request (`[WebDriver] METHOD /path body...`) to stderr.
- `driver.page_source` shows the DOM as Orbis sees it after scripts ran. Use it to check whether client-side rendering happened.
- Use `driver.execute_script("return document.readyState")` and similar probes to inspect page state.

## Known issues

There are no WebDriver-specific known issues in 0.2.0. Unsupported commands are listed in [Supported endpoints](#supported-endpoints) and [limitations.md](./limitations.md).

See also: [playwright-puppeteer.md](./playwright-puppeteer.md), [limitations.md](./limitations.md), [production-deployment.md](./production-deployment.md), [troubleshooting.md](./troubleshooting.md).

# Upgrading Orbis

Applies to: Orbis 0.5.2 and earlier (`@memoracompany/memora-orbis` on npm, `memora-orbis` on PyPI)

This page explains how to move to a newer Orbis version and what changes between versions. The full list of changes is in the [changelog](../CHANGELOG.md).

## Contents

- [Which version do I have?](#which-version-do-i-have)
- [How to upgrade](#how-to-upgrade)
- [Upgrading from 0.5.0 or 0.5.1 to 0.5.2](#upgrading-from-050-or-051-to-052)
- [Upgrading from 0.4.0 to 0.5.0](#upgrading-from-040-to-050)
- [0.2.x or 0.3.x → 0.4.0](#02x-or-03x--040)
- [0.1.2 → 0.2.0](#012--020)
- [From 0.1.0 or 0.1.1](#from-010-or-011)
- [From the old package name (`@memoracompany/orbis`)](#from-the-old-package-name-memoracompanyorbis)
- [Renamed and deprecated names](#renamed-and-deprecated-names)
- [How Orbis versions work](#how-orbis-versions-work)

---

## Which version do I have?

| Where | Command | Shows |
| :--- | :--- | :--- |
| CLI | `npx @memoracompany/memora-orbis --version` | `0.5.2` |
| npm project | `npm ls @memoracompany/memora-orbis` | the installed version |
| Running server | `curl http://localhost:9222/json/version` | `"product": "Orbis/0.5.2"` |
| Python | `pip show memora-orbis` or `python -c "import orbis; print(orbis.__version__)"` | `0.5.2` |

## How to upgrade

**MCP clients** (Claude Desktop, Claude Code, Cursor, Windsurf, …): add `@latest` to the package name, then restart your AI tool.

```json
"args": ["-y", "@memoracompany/memora-orbis@latest", "--mcp"]
```

Without a version, `npx` can keep running an older copy it saved earlier. `@latest` always gets the newest release. In production, a fixed version (`@memoracompany/memora-orbis@<version>`) is safer: you decide when to move to the next one.

**npm project:**

```bash
npm install @memoracompany/memora-orbis@latest
```

**Global install:**

```bash
npm install -g @memoracompany/memora-orbis@latest
```

**Python:**

```bash
pip install --upgrade memora-orbis
```

**Python and the server go together.** The Python package talks to a running Orbis server. Upgrade both to the same version. An older Python package still works with a newer server, but it won't recognise the firewall's error (it raises a plain `HTTPError` instead of `FirewallBlockedError`).

After upgrading, run `npx @memoracompany/memora-orbis@latest --eval https://example.com` once. If you see the page title and the action map, you're done.

---

## Upgrading from 0.5.0 or 0.5.1 to 0.5.2

0.5.2 makes real pages load faster and behave more like they do in a browser. Tools, commands, flags and the Python API are the same as in 0.5.0, so for most setups changing the version is enough. 0.5.1 only updated the documentation.

These changes are in the native engine. Pages opened in Chrome are not affected.

| Change | Who notices | What to do |
| :--- | :--- | :--- |
| **Each page has its own prototypes and Web API classes.** A script that patches `Element.prototype` or `classList` no longer changes other pages or your application | Library code that patched a prototype in Node.js and expected pages to see it | Run the patch inside the page, with `page.evaluate()` or an init script. |
| **`el.constructor` is the element's own class** (`HTMLDivElement`) | Code that compared `constructor` | Use `instanceof` or `el.localName`. |
| **`<script nomodule>` is skipped**, as in current browsers | Pages that only worked because their legacy bundle ran | Nothing. If a page needs its legacy bundle, open it with `--engine chrome`. |
| **HTTPS requests use HTTP/2** when the site offers it | Tests that expect one HTTP/1.1 connection per request | Nothing. Sites without HTTP/2 still get HTTP/1.1. |
| **`CDPServer.stop()` disconnects connected clients** | Code that relied on `stop()` waiting for clients to leave | Close your clients first if they still have work to finish. |

New in the TypeScript SDK: `page.goto(url, { waitUntil: 'commit' })` returns the server's HTML without running scripts, and `'domcontentloaded'` does not wait for `async` scripts. The default is still `'load'`. See [`page.goto`](./typescript-sdk.md#gotourl-timeoutoropts).

---

## Upgrading from 0.4.0 to 0.5.0

Most of 0.5.0 is new tools and commands that you only get if you use them. Seven changes affect existing setups. Go through them before you upgrade.

### Changes that may need action

**1. `--engine auto` starts with the native engine.**
In 0.4.0, `auto` (the default) used Chrome or Edge whenever one was installed. In 0.5.0 each page is loaded in the native engine first, and loaded again in Chrome only if the result is an empty app shell, a JavaScript challenge, or a 403/429 behind a challenge. The choice is saved per domain in `.orbis/engine-cache.json`.
To keep the 0.4.0 behaviour, add `"--engine", "chrome"`. `memora_engine` with `{ "action": "status" }` shows the saved choices. Delete the cache file to reset them.

**2. `memora_browse` is no longer truncated.**
0.4.0 cut the Markdown at 4,000 characters and the action map at 80 entries. If replies are now too large for your context, pass `"maxActions": 80`, `"interactiveOnly": true`, `"maxDepth"`, `"selector": "main"`, `"focus"` / `"exclude"`, or use `"mode": "delta"` after the first load.

**3. `memora_act` and `memora_fill_form` return only what changed.**
0.4.0 returned the full action map after every action. The `@ids` the agent already has are still valid. If your prompt or code reads the full map from these replies, pass `"snapshot": "full"`, or call `memora_snapshot`.

**4. `file:` URLs are refused.**
This also covers `chrome://`, `view-source:`, `devtools:`, `edge:` and similar schemes, on both engines. If you open local HTML files, for example test reports, start Orbis with `--allow-file-urls` or serve the files over HTTP (`npx serve ./reports`). Only allow this if you trust what the agent will be asked to open.

**5. The firewall asks about data copied between sites.**
With `--firewall standard` or `strict`, Orbis asks before the agent types, fills, runs, or puts into a URL or search text that it read on a different site. An approval applies to that value between those two sites until the session ends. To turn the check off, add `"dataFlow": { "crossSite": "allow" }` to a policy file. With the daemon or A2A nobody can answer the question, so allow what you need up front.

**6. `OrbisAgent.newTab(url)` is checked by the firewall.**
It now goes through the `navigate` gate, as `goto()` does. In 0.4.0 it was not checked. If the URL is refused, `newTab` throws `FirewallBlockedError` and does not leave a tab open.

**7. `--mask-pii` now does something.**
The flag was documented in 0.3.0 and 0.4.0 but did not enable masking. In 0.5.0, tool output contains placeholders such as `[PII:EMAIL:1]` and `[PII:CREDIT_CARD:1]`. The agent sends a placeholder back unchanged and Orbis types the real value. The `{{CARD_1}}` format in the 0.3.0 notes was never used.

### New options

None of these are on by default.

| Feature | How to use it |
| :--- | :--- |
| Session daemon | `orbis open <url>`, then `orbis snap`, `orbis click @3`, `orbis type @5 "text"`, `orbis press Enter`, `orbis do <tool> '<json>'`. Stop it with `orbis daemon stop`. |
| A2A server | `ORBIS_A2A_TOKEN=change-me orbis a2a --port 8787` |
| Hide cookie banners | `--declutter` or `--declutter reject`, or the `memora_declutter` tool |
| Use your own Chrome | `--cdp-url http://127.0.0.1:9222`, `--chrome-profile <dir>`, `--headed` |
| Logins | `--credentials`, `--1password`, `--bitwarden`, `--secret-bindings`, `--otp-url` / `--otp-file` |
| Web Bot Auth | `--wba-key`, `--wba-agent`, `--wba-serve` |
| HTTP 402 payments | `--payment-policy <file>`. Only a test signer is included, and each payment needs a person's approval. |
| Emulation | `--device`, `--viewport`, `--locale`, `--timezone`, `--geolocation`, `--color-scheme` |

The other new tools (`memora_tabs`, `memora_wait`, `memora_pdf`, `memora_network`, `memora_a11y` and so on) need no flags. They show up in `tools/list` after the client restarts.

### MCP clients

1. Put the version in your MCP config. Without it, `npx` may keep using a copy it cached earlier.

   ```json
   "args": ["-y", "@memoracompany/memora-orbis@latest", "--mcp"]
   ```

   For a global install: `npm install -g @memoracompany/memora-orbis@latest`.
2. Restart the client (Claude Desktop, Cursor, Windsurf and so on). In Claude Code: `claude mcp remove orbis`, then `claude mcp add orbis -- npx -y @memoracompany/memora-orbis@latest --mcp`.
3. The client should list 47 tools, including `memora_tabs`, `memora_wait` and `memora_declutter`. To check without a client, see [Testing the server by hand](./mcp.md#testing-the-server-by-hand).

### Python

Run `pip install --upgrade memora-orbis`. The Python API has not changed, so existing code keeps working. The new tools are not Python methods. You can call them through the A2A server:

```python
import json, urllib.request

def a2a(tool, args, context_id=None, url="http://127.0.0.1:8787/a2a", token="change-me"):
    message = {"messageId": "m1", "role": "ROLE_USER", "parts": [{"data": {"tool": tool, "args": args}}]}
    if context_id:
        message["contextId"] = context_id
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": "SendMessage", "params": {"message": message}}).encode()
    req = urllib.request.Request(url, body, {"content-type": "application/json", "authorization": f"Bearer {token}"})
    reply = json.load(urllib.request.urlopen(req))["result"]["message"]
    return reply["parts"][0]["text"], reply["contextId"]

text, ctx = a2a("browse", {"url": "https://example.com"})
text, ctx = a2a("tabs", {"action": "list"}, ctx)   # same browser session
print(text)
```

Or call the session daemon with `subprocess.run(["orbis", "do", "tabs", '{"action":"list"}'], capture_output=True, text=True)`.

### Checklist

- [ ] `0.5.2` pinned in MCP configs, `package.json`, Dockerfiles and `requirements.txt`.
- [ ] `npx @memoracompany/memora-orbis@latest --version` prints `0.5.2` or newer.
- [ ] Agents that open `file:` URLs have `--allow-file-urls`, or the files are served over HTTP.
- [ ] If you use the firewall, `dataFlow.crossSite` is set the way you want (default `confirm`).
- [ ] Prompts that relied on short `memora_browse` replies now pass `maxActions` or use `"mode": "delta"`.

---

## 0.2.x or 0.3.x → 0.4.0

These changes shipped in 0.4.0. The 0.3.0 changelog listed some of them by mistake.

| Change | Who notices | What to do |
| :--- | :--- | :--- |
| **`element.tagName` is now uppercase for HTML elements** (`"INPUT"`, `"DIV"`) and lowercase inside SVG/MathML (matching browsers and fixing Playwright `setInputFiles`) | Library users checking `el.tagName === 'button'` | Use `el.localName === 'button'` (or compare uppercase `'BUTTON'`). |
| **`element.attributes` is now a `NamedNodeMap`** (`length`, `[i]`, `item()`, `getNamedItem()`, iterable `Attr` objects) instead of a raw `Map` | Library code iterating `el.attributes.entries()` | Use `el.attributeMap` for the internal `Map<string, string>`, or standard `NamedNodeMap` APIs on `el.attributes`. |
| **Real screenshots enabled by default** when Chrome/Edge is installed (`page.screenshot()`, CDP `Page.captureScreenshot`, WebDriver `/screenshot`, MCP `memora_screenshot`) | Tests expecting a 68-byte 1×1 placeholder | Set `ORBIS_SCREENSHOTS=0` if you want the 1×1 placeholder over CDP/WebDriver without launching Chrome. |
| **File uploads, `document.cookie`, and `WebSocket` supported** | Playwright, Selenium, SDK, and page scripts | Remove workarounds that bypassed `<input type="file">`, `document.cookie`, or `WebSocket`. |
| **MCP `--record [name]` and `--chrome-retry`** | MCP users debugging failed actions | Pass `--record` for failure DOM snapshots in `.orbis/traces/` and `--chrome-retry` to verify failed native actions in headless Chrome. |

---

## 0.1.2 → 0.2.0

**Upgrade soon.** 0.2.0 fixes several security problems of 0.1.x: a web page could make Orbis read files from the computer it runs on, page scripts could reach the host process, the API key was not checked, the server listened on every network interface, and cookies were sent to every site.

0.2.0 also fixes all known issues listed in 0.1.x's [limitations](./limitations.md#10-issues-fixed-in-020). Some of those fixes change behaviour you may rely on. Go through the table below.

### Changes that may need action

| Change | Who notices | What to do |
| :--- | :--- | :--- |
| **`page.click()` and `agent.act()` are now async** and follow links / submit forms | TypeScript code | Add `await`: `await agent.act('@3')`, `await page.click('#go')`. `agent.actAsync()` still works. |
| **`fillForm()` no longer submits by default** | Code that relied on the old default | Pass `true` (or the submit button): `agent.fillForm(fields, true)`, Python `fill_form(fields, submit=True)`, REST `"submit": true`. |
| **`OrbisAgent.connect(url)` returns a `RemoteOrbisAgent`** that drives the daemon; every method is async | TypeScript code that used `connect()` | `await` its methods (`await agent.snapshot()`). Before, `connect()` silently ran a local browser instead of using the daemon. |
| **The server listens on `127.0.0.1` only** when `--host` is `localhost` (the default) | Docker, Kubernetes, other machines connecting | Start it with `--host 0.0.0.0` and protect it (API key, firewall rules). |
| **The API key is checked** when `ORBIS_API_KEY` is set | Clients that set a key on the server but not in the client | Send `x-api-key`, `Authorization: Bearer` or `?apiKey=`. Python and TypeScript clients do this when given the key. |
| **Requests from web pages in a browser are refused** (no CORS) | Browser-based dashboards calling the daemon directly | Call it from a server, not from browser JavaScript. |
| **Session files** (`/orbis/session*`, MCP `memora_session`) must be `.json` files inside the server's folder | Scripts saving sessions elsewhere | Save inside the folder, or set `ORBIS_SESSION_DIR`. |
| **Cookies are kept per site** | Flows that relied on one site's cookie being sent to another | Set the cookie on the site that needs it. Old session files still load: their cookies are applied to the site in the file's `url`. |
| **Typed text is hidden from action maps** (`[FILLED]` instead of `value="..."`; passwords never shown) | Agents that read typed values back from the map | Read values from `snapshot.actions[n].value` in code, or with `extract()`. |
| **`orbis fetch` and `--eval` exit with code 1** on HTTP 4xx/5xx or failure | Scripts that expect 0 | Check the exit code, or ignore it in your script if you only want the output. |
| **`--obey-robots` honours `Crawl-delay`** (up to 60 s between requests to a site) | Crawlers using `--obey-robots` | Nothing; expect slower crawls of sites that set it. |
| **Python SDK waits 60 s** per call (was 15 s) | Code with its own short timeouts | Pass `OrbisAgent(url, timeout=...)` to change it. |
| **`--http-proxy` now sends traffic through the proxy** | Anyone who passed it (it used to do nothing) | Make sure the proxy is the one you want. |
| Page scripts can't load modules from a computed path (`import("./" + name)`) | Almost nobody: this only "worked" by reading local files | Nothing. The page's console shows the error. |
| The MCP server lists one more tool, `memora_firewall`, and runs tool calls one at a time | Setups that check the exact tool list | Update the list. |
| Newer MCP clients now get protocol version `2025-11-25` | Nobody, unless you test the handshake | Nothing. |
| **MCP `memora_eval` returns plain values** (strings as-is, other values as JSON) and awaits promises (up to 10 s), with the native engine too; errors are tool errors | Code that parsed the old `{type, value}` output | Read the result directly instead of its `value` field. |
| **`fillForm()` `success` can be `false`** when a field was not found or a requested submit did not happen | Code that treated every fill as a success | Check `success` and the `skipped` list. |
| **The WebDriver server requires the API key** when `ORBIS_API_KEY` is set (HTTP 401 without it) | Selenium and other WebDriver clients | Put the key in the URL: `http://orbis:KEY@host:port`, or send `x-api-key` / `Authorization: Bearer`. |

### New, and off until you turn it on

- **Prompt injection firewall:** `--firewall standard`. When it's on, page content reaches the model inside "untrusted content" tags, and some tools ask for your approval. If you parse MCP output yourself, expect the extra lines. See [prompt-injection-firewall.md](./prompt-injection-firewall.md).
- **Site rules:** `--allow-domain`, `--block-domain`, `--block-sensitive-domains`.
- **Activity log:** `--audit-log <file>`, checked with `orbis firewall verify`.

### Checklist

1. Upgrade the npm package and the Python package to 0.2.0.
2. Put `@0.2.0` in your MCP configuration and restart the AI tool.
3. TypeScript: add `await` to `act()`, `click()` and any `connect()` agent calls; pass `true` to `fillForm()` where you want a submit.
4. Servers in containers: add `--host 0.0.0.0`; if you use an API key, check every client sends it.
5. Optional: try the firewall in monitor mode first: `--firewall standard --firewall-mode monitor --audit-log ./orbis-activity.jsonl`.

---

## From 0.1.0 or 0.1.1

Everything in [0.1.2 → 0.2.0](#012--020) applies, plus these changes that arrived in 0.1.2:

| Change | Who notices | What to do |
| :--- | :--- | :--- |
| **The npm package was renamed** from `@memoracompany/orbis` to `@memoracompany/memora-orbis` | Everyone on npm | See [below](#from-the-old-package-name-memoracompanyorbis). |
| **CAPTCHA and bot-check pages are reported, not returned as content.** When a site answers with a challenge, a block page or HTTP 429, MCP tools return a short `# CHALLENGE DETECTED` message instead of the page. | Agents and scripts that visit protected sites | Nothing, usually. Your agent can tell the user, wait, or use `memora_handoff`. See [challenges.md](./challenges.md). |
| **Requests to that site pause for 60 seconds** after a challenge or a 429 (or as long as the site's `Retry-After` says). During the pause, requests to that site fail straight away. | Scrapers that retry quickly | To turn the pause off: `--challenge-cooldown 0` (TypeScript: `network: { challengeCooldownSec: 0 }`). |
| New errors for challenges | Code that catches errors | Python: `ChallengeCooldownError`, `ChallengeDetectedError`. HTTP API: `429` with `Retry-After`, or `409` with `--on-challenge stop`. TypeScript: the same class names. |
| New MCP tool `memora_handoff` | Setups that check the exact tool list | Update the list. |

---

## From the old package name (`@memoracompany/orbis`)

Versions up to 0.1.1 were published on npm as `@memoracompany/orbis`. From 0.1.2 the package is `@memoracompany/memora-orbis`. The old name gets no updates.

```bash
npm uninstall @memoracompany/orbis
npm install @memoracompany/memora-orbis@latest
```

Then change your imports:

```diff
- import { OrbisAgent } from '@memoracompany/orbis';
+ import { OrbisAgent } from '@memoracompany/memora-orbis';
```

…and the MCP configuration: `"@memoracompany/orbis"` → `"@memoracompany/memora-orbis@latest"`. The Python package was always `memora-orbis`.

## Renamed and deprecated names

These still work, but switch to the new name when you can:

| Old name | Use instead | Status |
| :--- | :--- | :--- |
| `memora-browser` command | `orbis` | Prints a warning; will be removed in 2.0 |
| `MemoraAgent` | `OrbisAgent` | Deprecated alias |
| `MemoraBrowser` | `OrbisBrowser` | Deprecated alias |
| `orbis_*` MCP tool names (`orbis_browse`, …) | `memora_*` (`memora_browse`, …) | Both work; `memora_*` is what the server lists |

## How Orbis versions work

Orbis follows [Semantic Versioning](https://semver.org) for versions below 1.0:

- **Patch** (0.2.0 → 0.2.1): fixes only. Safe to take.
- **Minor** (0.1.x → 0.2.0): new features, and default behaviour may change. Each minor version gets a section on this page.
- Anything removed is first marked deprecated, with a warning, in an earlier version.

Fix the version you use (`@memoracompany/memora-orbis@<version>`, `memora-orbis==<version>`), read this page before moving to the next minor version, and watch the [changelog](../CHANGELOG.md).

# MCP Server Guide

Orbis includes a Model Context Protocol (MCP) server that gives AI assistants (Claude Desktop, Claude Code, Cursor, Windsurf, Antigravity, VS Code, or any MCP client) a token-efficient web browser. The server speaks JSON-RPC 2.0 over stdio and exposes 47 tools. Each one loads a page, acts on it, or reads from it, and returns compact text: an action map plus Markdown instead of raw HTML. This page covers client setup, engine selection, flight recording & diagnostics (`--record`, `--chrome-retry`), every tool's inputs and outputs, and the security implications of handing these tools to a model.

Applies to: Orbis 0.5.0 (`@memoracompany/memora-orbis` on npm, `memora-orbis` on PyPI)

## Contents

- [Quick setup](#quick-setup)
- [Client configuration](#client-configuration)
- [Engine selection](#engine-selection)
- [Passing network options](#passing-network-options)
- [Tool reference](#tool-reference)
- [Tools added in 0.5.0](#tools-added-in-050)
- [Protocol details](#protocol-details)
- [Testing the server by hand](#testing-the-server-by-hand)
- [Security](#security)
- [Troubleshooting](#troubleshooting)
- [Known issues](#known-issues)

---

## Quick setup

The command every client runs:

```bash
npx -y @memoracompany/memora-orbis --mcp
```

- The npm package is **`@memoracompany/memora-orbis`**. `memora-orbis` is the name of a binary inside that package and of the Python package. **There is no npm package called `memora-orbis`**, so `npx -y memora-orbis --mcp` fails with a 404 from the registry.
- Requires Node.js 20 or later on the machine running the client.
- For faster start-up and pinned versions, install once and point the client at the binary:

```bash
npm install -g @memoracompany/memora-orbis@0.5.0
orbis --mcp        # what the client will run
```

**Recommended environment variable:** set `ORBIS_NO_TELEMETRY=1` in the server's environment. On start-up the CLI calls `https://orbis.memora.company/api/v1/version-check`. If a newer version exists, it prints an "UPDATE AVAILABLE" line to stderr, so it does not interfere with the MCP JSON-RPC stream on stdout. The variable disables the check entirely, which is useful in air-gapped or CI environments.

## Client configuration

All examples use `npx`. To use a global install, replace `"command": "npx", "args": ["-y", "@memoracompany/memora-orbis", "--mcp"]` with `"command": "orbis", "args": ["--mcp"]`.

### Claude Desktop

Config file location:

| OS | Path |
| :--- | :--- |
| macOS | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| Windows | `%APPDATA%\Claude\claude_desktop_config.json` |
| Linux | `~/.config/Claude/claude_desktop_config.json` |

```json
{
  "mcpServers": {
    "orbis": {
      "command": "npx",
      "args": ["-y", "@memoracompany/memora-orbis", "--mcp"],
      "env": { "ORBIS_NO_TELEMETRY": "1" }
    }
  }
}
```

Restart Claude Desktop fully (quit from the tray or menu bar, not just close the window). The 47 `memora_*` tools appear in the tools menu.

On Windows, if `npx` is not found, use `"command": "cmd", "args": ["/c", "npx", "-y", "@memoracompany/memora-orbis", "--mcp"]`, or the absolute path to `npx.cmd`.

### Claude Code

```bash
claude mcp add orbis -e ORBIS_NO_TELEMETRY=1 -- npx -y @memoracompany/memora-orbis --mcp
```

Use `--scope project` to write the server into the repository's `.mcp.json` so your team shares it, or `--scope user` to make it available in all your projects. Check it with:

```bash
claude mcp list
```

### Cursor

Settings → MCP → Add new MCP server, or edit `~/.cursor/mcp.json` (global) or `.cursor/mcp.json` (project):

```json
{
  "mcpServers": {
    "orbis": {
      "command": "npx",
      "args": ["-y", "@memoracompany/memora-orbis", "--mcp"],
      "env": { "ORBIS_NO_TELEMETRY": "1" }
    }
  }
}
```

### Windsurf

Edit `~/.codeium/windsurf/mcp_config.json`:

```json
{
  "mcpServers": {
    "orbis": {
      "command": "npx",
      "args": ["-y", "@memoracompany/memora-orbis", "--mcp"],
      "env": { "ORBIS_NO_TELEMETRY": "1" }
    }
  }
}
```

### Google Antigravity

Open the MCP server settings (Agent panel → MCP Servers → Manage → View raw config) and add the same `mcpServers.orbis` block as above.

### VS Code (GitHub Copilot agent mode)

Create `.vscode/mcp.json` in the workspace. VS Code uses a `servers` key:

```json
{
  "servers": {
    "orbis": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@memoracompany/memora-orbis", "--mcp"],
      "env": { "ORBIS_NO_TELEMETRY": "1" }
    }
  }
}
```

### Any other stdio MCP client

Launch `npx -y @memoracompany/memora-orbis --mcp` (or `orbis --mcp`) as a child process. Write one JSON-RPC message per line to its stdin and read one response per line from its stdout. The [protocol details](#protocol-details) below list what the server implements.

Client config files for Claude Desktop, Cursor and Antigravity are also in [`examples/06-mcp-server`](../examples/06-mcp-server/).

## Engine selection

The MCP server is the only Orbis mode that can drive a real Chrome. Choose with `--engine`:

| `--engine` | Behaviour |
| :--- | :--- |
| `auto` (default) | Starts with the **native engine** and loads each page there first. When the result is an unrendered app shell, a JavaScript challenge, or a 403/429 behind a challenge, it repeats the load in system Chrome or Edge and remembers the choice per domain in `.orbis/engine-cache.json`. `memora_engine` shows and changes these choices. (In 0.4.0 and earlier, `auto` used Chrome whenever it was installed.) |
| `native` | Always the native Orbis engine: a Node.js HTML parser, DOM and V8 sandbox. No rendering, no GPU, low memory. |
| `chrome` | Always system Chrome or Edge through `playwright-core`, headless. Fails at start-up if none is found. |

Paths checked when Chrome is needed, in order:

- Windows: `C:\Program Files\Google\Chrome\Application\chrome.exe`, `C:\Program Files (x86)\Google\Chrome\Application\chrome.exe`, `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`, `C:\Program Files\Microsoft\Edge\Application\msedge.exe`, `%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe`
- Linux: `/usr/bin/google-chrome`, `/usr/bin/chromium-browser`, `/usr/bin/chromium`
- macOS: `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`

From 0.5.0, `auto` uses the native engine for most pages even when Chrome is installed. Pass `--engine chrome` to use Chrome for every page.

Which engine to use:

- **Client-rendered apps** (heavy React, Vue, Angular or Svelte SPAs, including your local dev server at `http://localhost:3000`): use `--engine chrome`. While the native engine now supports `document.cookie`, `WebSocket`, `FormData`, `File`, and `DataTransfer`, it still lacks `Worker`, `crypto`, `indexedDB`, `customElements`, live `MutationObserver` callbacks, and true CSS layout, so heavy SPAs can still render an empty shell. See [limitations.md](./limitations.md) for the full table.
- **Server-rendered & moderate-JS pages** (documentation, articles, marketing sites, classic multi-page apps, most search results): `--engine native` is lighter and faster, and supports every Orbis locator. You can also pass `--chrome-retry` with `--engine native` so failed actions are automatically cross-checked in headless Chrome for diagnosis.

For predictable behaviour, set the engine explicitly:

```json
"args": ["-y", "@memoracompany/memora-orbis", "--mcp", "--engine", "native"]
```

Differences that matter:

| Topic | Native engine | Chrome engine |
| :--- | :--- | :--- |
| JavaScript-heavy apps (React/Vue SPAs, WebGL, canvas) | Runs classic and module scripts in a sandbox that lacks many browser APIs. SPAs often render an empty shell. | Full Chrome behaviour. Waits up to 2.5 s for `#root`/`#app` to mount. |
| Memory and start-up | Low (no browser process). | One headless Chrome process, started on the first tool call. |
| Locators in `memora_act` | All Orbis locators ([locators.md](./locators.md)). | `@N` IDs from the latest snapshot, or **Playwright selector syntax** (CSS, `text=`, `xpath=`, `role=`). Orbis-only prefixes such as `label:` and `placeholder:` do not work. |
| Stealth | Orbis stealth headers and fingerprint script ([stealth.md](./stealth.md)). | Only the user agent override and `--disable-blink-features=AutomationControlled`. The Orbis fingerprint script is not injected. |
| `memora_fork` | In-memory clone of URL, serialized DOM, cookies and storage. | Opens a new tab and re-navigates to the same URL (fresh load). |
| Cookies | Per-page jar, scoped by domain, path, `Secure` and expiry like a browser. | Chrome's real, domain-scoped cookie store. |
| `--proxy-bearer-token` | Supported for http(s) proxies. | Ignored (prints a warning). Use `user:pass@` in the proxy URL instead. |

## Passing network options

All network flags from [cli-reference.md](./cli-reference.md) work in MCP mode. Add them after `--mcp`:

```json
"args": [
  "-y", "@memoracompany/memora-orbis", "--mcp", "--engine", "native",
  "--obey-robots",
  "--http-header", "X-Team: research",
  "--user-agent", "AcmeResearchBot/1.0 (+https://acme.example/bot)",
  "--http-timeout", "15000",
  "--use-env-proxy"
]
```

**Prompt injection firewall (0.2.0+).** Add `"--firewall", "standard"` to make risky tools (JavaScript, cookies, storage, session files, form submits) ask you before they run, keep the agent on sites you allow, and label page text as untrusted for the model. See [prompt-injection-firewall.md](./prompt-injection-firewall.md).

**Flight recording & Chrome retry diagnostics (0.4.0+).**
- Add `"--record"` (or `"--record", "session-name"`) to capture navigations and every `memora_act` call into `.orbis/traces/<id>.html` and `.json`. When an action fails, Orbis captures a script-free HTML+CSS snapshot of the page and writes the trace immediately so evidence survives crashes. Traces are finalized on shutdown (`SIGINT`, `SIGTERM`, or stdin pipe close) and can be opened with `orbis replay`.
- Add `"--chrome-retry"` (with `--engine native`) to automatically retry any failed `memora_act` once in headless Chrome/Edge (with the same URL, cookies, and selector). If Chrome succeeds, the native tool call still reports an error (because the native page did not advance) with a diagnostic hint telling the model to switch to `--engine chrome` for that page, and records the retry verdict in the Flight Recorder trace.

Flags added in 0.5.0. They work with `--mcp`, `orbis daemon start` and `orbis a2a`:

| Flag | What it does |
| :--- | :--- |
| `--cdp-url <url>` | Attach to a Chrome you already run (`chrome --remote-debugging-port=9222`) instead of launching one. Selects the Chrome engine. Your own tabs are left alone, and closing Orbis leaves that Chrome running. |
| `--chrome-profile <dir>` | Use this Chrome user-data directory, so logins persist. Selects the Chrome engine. |
| `--headed` | Show the Chrome window. Selects the Chrome engine. |
| `--device <name>`, `--viewport <WxH>`, `--locale`, `--timezone`, `--geolocation <lat,lng[,acc]>`, `--color-scheme` | Emulation for every page. `memora_emulate { "listDevices": true }` lists the device names. |
| `--declutter [hide\|reject]` | Hide cookie and consent banners and blocking overlays on every page as it loads. It never accepts cookies. |
| `--mask-pii` | Replace card numbers, keys, tokens, emails, phone numbers and government IDs in tool output with `[PII:TYPE:N]` placeholders. The real values are restored when the agent sends the placeholders back. |
| `--allow-file-urls` | Allow `file:` and browser-internal URLs. They are refused by default. |
| `--credentials <file>`, `--1password`, `--bitwarden`, `--secret-bindings <json\|file>` | Secret sources for `memora_vault_fill`. |
| `--otp-url <url>`, `--otp-auth <value>`, `--otp-file <file>` | Where `memora_otp` reads emailed or texted codes. |
| `--live-port <n>`, `--live-takeover`, `--ffmpeg <path>` | `memora_live` and `memora_record_video`. The viewer URL is printed on stderr. |
| `--payment-policy <file>` | Enables `memora_pay` with your limits. Only a test signer ships. |
| `--wba-key <file>`, `--wba-agent <url>`, `--wba-serve <port>` | Web Bot Auth request signing (Ed25519, RFC 9421). |

`--cdp-url`, `--chrome-profile` and `--headed` cannot be combined with `--engine native`.

The same server can also run in the background for shell commands (`orbis daemon start`, then `orbis open`, `snap`, `click`, `type`, `press`, `do`), or serve other agents over A2A 1.0 (`orbis a2a`). See [cli-reference.md](./cli-reference.md#session-daemon-050).

`--port`, `--host`, `--protocol` and `--max-sessions` have no effect in MCP mode, because no network port is opened. See [network-and-proxies.md](./network-and-proxies.md) for proxy behaviour.

---

## Tool reference

The server holds **one active page** for the lifetime of the process. Every tool operates on it. Tool names are `memora_*`. Calls to `orbis_*` names are accepted as aliases (for example `orbis_browse` → `memora_browse`), but `tools/list` advertises only the `memora_*` names. All results are returned as a single `text` content item. Failures return `isError: true` with the text `Error executing <tool>: <message>`.

### Summary

| Tool | Purpose | Changes state |
| :--- | :--- | :--- |
| `memora_browse` | Load a URL, return action map plus Markdown | yes (navigates) |
| `memora_act` | Click, type, fill, press, hover, select, check, scroll, upload or drag on one element (0.4.0: click and type only) | yes |
| `memora_fill_form` | Fill several fields, optionally submit | yes |
| `memora_diff` | What changed since the last snapshot | baseline only |
| `memora_inspect` | Current title, URL, action map | baseline only |
| `memora_extract` | CSS-selector extraction to JSON | no |
| `memora_html` | Raw HTML of the page or one element | no |
| `memora_metadata` | Meta tags, OpenGraph, Twitter, JSON-LD | no |
| `memora_console` | Page console logs | optional clear |
| `memora_reload` | Reload the page | yes |
| `memora_eval` | Run arbitrary JavaScript in the page | yes |
| `memora_storage` | Read and write localStorage / sessionStorage | yes |
| `memora_cookies` | List, set and clear cookies | yes |
| `memora_session` | Save or load a session file | yes (filesystem) |
| `memora_fork` | Clone the page and switch to the clone | yes |
| `memora_handoff` | Let a person complete a CAPTCHA or bot check in a visible window (0.1.2+) | yes (switches engine on success) |
| memora_firewall | Show the prompt injection firewall's rules and recent activity; cannot change them (0.2.0+) | no |
| memora_extract_schema | Extract products, articles or reviews as JSON from JSON-LD, microdata and the DOM | no |
| memora_smart_search | Run one or more web searches and merge the results | yes |
| memora_smart_wait | Settle SPA framework hydration (Next.js/React/Vue), network requests & mutations (0.3.0+) | no |
| memora_screenshot | Viewport screenshot with visual badge overlays (@v1, @v2) for vision models (0.3.0+) | no |
| memora_vault | AES-256-GCM encrypted session vault (save/load/list/delete profiles) (0.3.0+) | yes (filesystem) |
| memora_blackboard | Cross-tab shared working memory, fact tracking & ~100-token summary (0.3.0+) | yes |
| `memora_navigate` | Back, forward or reload | yes |
| `memora_tabs` | List, open, switch and close tabs | yes |
| `memora_wait` | Wait for a selector, text, URL, load state, JS condition or time | no |
| `memora_dialog` | See answered JS dialogs; set accept or dismiss | policy only |
| `memora_snapshot` | Snapshot the current page without navigating; full or delta | baseline only |
| `memora_frames` | List the page's iframes | no |
| `memora_emulate` | Device, viewport, locale, timezone, geolocation, color scheme, offline, headers | yes |
| `memora_download` | Download a file by URL or click into the output folder | yes (filesystem) |
| `memora_pdf` | Save the page as PDF into the output folder | yes (filesystem) |
| `memora_network` | Request log, mocks, HAR 1.2 export | mocks only |
| `memora_cache` | Record a task, replay it without the model, compile it to a skill | yes (filesystem) |
| `memora_engine` | Show or switch the engine; `--engine auto` choices per domain | yes |
| `memora_vault_fill` | Type a stored secret by reference; the value never appears in output | yes |
| `memora_totp` | Fill the current TOTP code | yes |
| `memora_otp` | Wait for an emailed or texted code and fill it | yes |
| `memora_passkey` | Chrome: virtual passkey authenticator | yes |
| `memora_webmcp` | List and call the page's WebMCP tools | depends on the tool |
| `memora_live` | Token-protected live view on 127.0.0.1, take-over on Chrome | no |
| `memora_record_video` | Record the tab as MP4 (ffmpeg) or an HTML replay | yes (filesystem) |
| `memora_pay` | HTTP 402 / x402: quote, then pay after a person approves; off without `--payment-policy` | yes |
| `memora_a11y` | Accessibility audit with WCAG criterion per issue | no |
| `memora_vitals` | Chrome: LCP, CLS, INP, FCP, TTFB | no |
| `memora_visual` | Screenshot baselines and pixel diff | yes (filesystem) |
| `memora_declutter` | Hide consent banners and blocking overlays; never accepts | yes (hides elements) |

The 24 rows from `memora_navigate` down were added in 0.5.0.

**Challenge pages (0.1.2+).** When a page is a CAPTCHA interstitial, block page or 429, `memora_browse`, `memora_act`, `memora_fill_form` and `memora_reload` return a `# CHALLENGE DETECTED` block instead of page content, and further requests to that host pause for 60 s. With `--on-challenge stop` the same text comes back as an error. See [challenges.md](./challenges.md).

### `memora_browse`

Loads a URL and returns the distilled page.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `url` | string | yes | URL to load. `http(s)://` and `data:` URLs work on the native engine. |
| `timeout` | number | no | Navigation timeout in ms. Default `20000`. On the Chrome engine, `--http-timeout` takes precedence when it is set. |
| `focus` | string | no | CSS selector to distil only one subtree (for example `main`, `article`). |
| `exclude` | string[] | no | CSS selectors to drop (for example `["nav", "footer", ".cookie-banner"]`). |

Returns:

```
# Page Loaded: <title> (<ms>ms)
URL: <final url> [HTTP <status>]
Token Estimate: ~<n> tokens | Interactive Elements: <n>

=== INTERACTIVE ACTION MAP (<n> elements) ===
[@1] [link] "..." href="..." (selector: ...)
...

--- Distilled Content ---
<the whole Markdown of the page>
```

> **Changed in 0.5.0:** the reply is no longer cut. 0.4.0 stopped the Markdown at 4,000 characters and the action map at 80 actions. For a PDF, DOCX, XLSX, CSV or JSON URL the content section is headed `--- Document Content (PDF) ---` (or the matching kind), and it holds the extracted document.

Inputs added in 0.5.0:

| Input | Type | Description |
| :--- | :--- | :--- |
| `maxActions` | number | Most actions to list (default: all). |
| `mode` | `full` \| `delta` | `delta` returns only what changed since the last view of the same document. |
| `interactiveOnly` | boolean | Only the action map, no page content. |
| `maxDepth` | number | Leave out elements nested deeper than this below the snapshot root. |
| `selector` | string | Snapshot only part of the page (same as `focus`). |
| `compact` | boolean | Shorter action lines (no placeholders, hrefs or values). |
| `compactSelectors` | boolean | Leave CSS selectors out of action lines (default `true`). |

On link-dense pages a full reply can be larger than the page's raw HTML. To keep replies small:

- Pass `focus` / `selector` (for example `"main"`) and `exclude` (for example `["nav", "footer", "aside"]`) on large pages.
- Use `interactiveOnly`, `maxActions` or `maxDepth` when the agent only needs to act.
- After the first load, use `mode: "delta"`, `memora_snapshot { "mode": "delta" }` or `memora_diff` instead of a full browse.
- Use `memora_extract` with a precise selector when you need specific data.

Since 0.5.0 an element keeps its `@id` across snapshots of the same document, even when elements are inserted before it; new elements get the next free number. A navigation starts again at `@1`.

When `focus` or `exclude` is set, the action IDs in that output are numbered within the filtered view, and `memora_act` and `memora_fill_form` resolve `@N` to the element shown with that number in the filtered output.

The tool descriptions returned by `tools/list` say that the output usually uses far fewer tokens than raw HTML. On the project's four benchmark pages the reduction was 33–40%; on link-dense pages it can be smaller or negative, as shown above.

### `memora_act`

Acts on one element, or on the page for `press` and `scroll`.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `type` | `click` \| `dblclick` \| `rightclick` \| `type` \| `fill` \| `press` \| `hover` \| `focus` \| `select` \| `check` \| `uncheck` \| `scroll` \| `upload` \| `drag` | yes | Action to perform. 0.4.0 supported only `click` and `type`. |
| `actionId` | string | for most types | `@N` from the latest view, or a locator ([locators.md](./locators.md); Playwright syntax on the Chrome engine). Optional for `press` and `scroll`. |
| `text` | string | for `type`, `fill` | `type` replaces the field's value key by key; `fill` replaces it in one step. |
| `key` | string | for `press` | A key or chord, for example `Enter`, `Tab`, `Control+A`. |
| `value` | string or string[] | for `select` | Option value or visible label; an array for multi-selects. |
| `files` | string[] | for `upload` | File paths, absolute or relative to the server's working directory. |
| `toActionId` | string | for `drag` | Drop target. |
| `modifiers` | string[] | no | Keys held during a click, for example `["Control"]`. |
| `button` | `left` \| `right` \| `middle` | no | Mouse button (default `left`). |
| `clickCount` | number | no | Number of clicks (default 1). |
| `direction`, `amount` | `up` \| `down` \| `left` \| `right`, number | no | `scroll`: direction and pixels (default one viewport). Without `direction`, the target is scrolled into view. |
| `snapshot` | `delta` \| `full` | no | Page view in the reply. Default `delta`. |

Returns `Successfully performed "<type>" on <actionId>.`, the current URL and title, then the page view.

> **Changed in 0.5.0:** the reply shows only what changed (`snapshot: "delta"`), and earlier `@ids` stay valid. 0.4.0 returned the whole new action map. Pass `"snapshot": "full"` for the whole page.

- On the native engine a click performs the browser's **default action**: links are followed, submit buttons submit their form, checkboxes and radios toggle, and `<option>`s are selected.
- `upload` reads files from the machine running the server. With the firewall on, it goes through the `submit` gate. Without the firewall, the agent can upload any file the server process can read.
- If the target is not found, the call returns `isError` with the reason.

### `memora_fill_form`

> **Changed in 0.5.0:** like `memora_act`, the reply shows only what changed unless you pass `"snapshot": "full"`.

Fills several fields in one call.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `fields` | object (string → string) | yes | Locator → value. Checkboxes and radios accept `true`/`1`/`yes`/`checked`/`on`. |
| `submitActionId` | string | no | Locator of the button (or `form`) to activate after filling. **If omitted, the form is not submitted.** |

Returns `Form fill completed! Filled <n> field(s)[, submitted form].`, then the URL, title and new action map.

Fields whose locator matches nothing are skipped silently. The skipped list is not included in the MCP response. Compare the count with the number of fields you sent.

### `memora_diff`

No inputs. Returns the diff summary between the previous snapshot and now:

```
=== PAGE STATE DELTA ===
URL navigated: "..." -> "..."
Title changed: "..." -> "..."

Added (2 elements):
  + [@5] [select] "State" (selector: #state)
Removed (0 elements): ...
Mutated (1 elements):
  * [@3] [checkbox] "Remember me" (checked: undefined -> true)
```

The baseline is set by `memora_browse`, `memora_reload`, `memora_inspect`, `memora_diff` itself, and a resolved `memora_handoff`. `memora_act` and `memora_fill_form` do **not** move it, so `memora_diff` after one or more actions shows everything those actions changed. It is also useful after `memora_eval`, `memora_storage` or a wait.

> **Changed in 0.2.0:** in 0.1.x, `memora_act` and `memora_fill_form` reset the baseline, so `memora_diff` right after them usually reported no changes.

### `memora_inspect`

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `focus` | string | no | CSS selector to scope the action map. |

Returns the title, URL, interactive count and the action map. No Markdown.

`@N` numbers from a **focused** inspection are counted within the focused subtree, and `memora_act` resolves them to the elements shown in that inspection.

### `memora_extract`

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `selector` | string | yes | CSS selector (for example `table tr`, `a.result`, `.price`). |
| `attribute` | string | no | `text` (trimmed text), `html` (innerHTML), or any attribute name (`href`, `src`, `value`, ...). |
| `limit` | number | no | Maximum elements. Default `50`. |

Returns a JSON array. Without `attribute`, each item is `{ "tag", "text", "attributes" }` on the native engine. Missing attributes come back as `null`.

### `memora_html`

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `selector` | string | no | CSS selector. When omitted, the whole document is returned. |

Returns raw HTML (`outerHTML`), or `Element "<selector>" not found.`. The whole document starts with `<!DOCTYPE html>`. Whole-document HTML is not truncated and can be very large. Prefer a selector.

### `memora_metadata`

No inputs. Also callable as `memora_structured_data`. Returns JSON:

```json
{
  "url": "...", "title": "...", "description": "...", "canonical": "...",
  "openGraph": { "og:title": "..." },
  "twitter":   { "twitter:card": "..." },
  "meta":      { "robots": "index,follow" },
  "jsonLd":    [ { "@type": "Product" } ]
}
```

### `memora_console`

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `clear` | boolean | no | Clear the buffer after reading. Default `false`. |

Returns lines formatted as `[ISO time] [LEVEL] message`, or `No console logs recorded.`. On the native engine the buffer includes script load failures, scripts terminated after 5 s, and uncaught errors (for example `alert is not defined`, because `alert()` is not available on the native engine). The buffer is per document and is replaced on navigation.

### `memora_reload`

No inputs. Reloads the current URL. Returns the duration, HTTP status, title, element count and action map.

### `memora_eval`

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `code` | string | yes | JavaScript expression or statements, evaluated in the page. |

Both engines return plain values: a string comes back as-is (`Example Domain`), and any other value as JSON (`{"a": 1}`, `42`, `true`). If the code returns a promise (for example `fetch(...).then(r => r.status)` or an async function), the tool waits for it.

On the native engine, the code itself runs synchronously in the page's sandbox with a **5-second timeout**, and a returned promise is awaited for up to **10 seconds**. After that the tool returns an error, `Timed out waiting for the promise`. An exception, or a rejected promise, comes back as a tool error (`isError: true`) with its message.

On the Chrome engine, the code goes to Playwright's `page.evaluate`.

> **Changed in 0.2.0:** in 0.1.x the native engine did not await promises and wrapped results in `{ "type": "...", "value": ... }` (errors as `{ "error": "..." }`). If you parse `memora_eval` output, read the plain value instead.

See [Security](#security) before enabling this tool for untrusted prompts.

### `memora_storage`

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `storage` | `"local"` \| `"session"` | no | Default `local`. |
| `action` | `"get"` \| `"set"` \| `"remove"` \| `"clear"` \| `"list"` | yes | Operation. |
| `key` | string | get/set/remove | Key name. |
| `value` | string | set | Value. |

A common use is pre-authenticating a single-page app: `set` a token key, then `memora_reload`.

### `memora_cookies`

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `action` | `"list"` \| `"set"` \| `"clear"` | yes | Operation. |
| `name` | string | set | Cookie name. |
| `value` | string | set | Cookie value. |

Native engine: cookies are scoped like in a browser (domain, path, `Secure`, expiry), so a cookie from one site is not sent to other sites. `list` shows the cookies for the current site, `set` sets a cookie for the current site, and `clear` removes all cookies.

On the Chrome engine, `set` also scopes the cookie to the current page's hostname, and `clear` works the same way.

### `memora_session`

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `action` | `"save"` \| `"load"` | yes | Operation. |
| `path` | string | yes | A `.json` file path on the machine running the MCP server, resolved relative to the folder the server was started in (or `ORBIS_SESSION_DIR`, if set). Paths outside that folder, or not ending in `.json`, are refused with a tool error. |

`save` writes cookies, `localStorage` and `sessionStorage` (version-1 JSON, see [sessions-and-auth.md](./sessions-and-auth.md)) and creates parent directories. `load` restores them into the current page and does not navigate. Session files contain authentication cookies in plain text.

### `memora_fork`

No inputs. Clones the current page and **switches the active page to the clone**. There is no tool to switch back. The original page stays in memory until the server exits.

- Native engine: copies the URL, the serialized DOM, cookies and storage. **JavaScript state and event listeners are not copied.** A button wired up by a script will do nothing in the fork until the page is reloaded.
- Chrome engine: opens a new tab and re-navigates to the same URL. This is a fresh load, so unsaved form input and client-side state are lost.

Use it to try a risky path when you can afford to lose the original. To return to the original state, save a session before forking and reload the page afterwards.

### `memora_handoff`

> **Availability:** added in 0.1.2.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `action` | `"start"` \| `"status"` \| `"cancel"` | yes | `start` opens the window, `status` checks progress once (non-blocking), `cancel` closes the window |
| `url` | string | no | Page to open. Default: the page where the last challenge was detected |

Opens the page in a **visible** Chrome/Edge window so the user can complete a CAPTCHA or bot check themselves. The agent should tell the user to do so, then poll `status`. Orbis does not interact with the window. When the state becomes `resolved`, the server's active engine **switches to that window** (the previous engine is closed) and the result includes the new page's action map. Later tool calls run in the visible window.

Outputs: `Handoff started: …`, `Handoff state: waiting | expired | cancelled | unavailable | idle` (with `Reason:` where relevant), or `Handoff resolved: …`.

- Timeout: `--handoff-timeout <sec>` (default 300).
- `unavailable` without a display (Linux servers, containers) or without Chrome/Edge.
- Cookies from the native engine are not carried into the window.

Full behaviour: [challenges.md](./challenges.md#5-human-handoff-mcp).

---


### `memora_smart_wait`

> **Availability:** added in 0.3.0.

Waits for modern Single-Page Applications (Next.js, React, Vue, Nuxt, Angular, Svelte) to complete framework hydration, background `fetch()`/XHR requests, and DOM mutations before performing clicks or form submissions. Prevents "dead clicks" caused by clicking elements before JavaScript event listeners are attached.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `networkIdleMs` | number | no | Required quiet duration in ms with zero active network requests (default: 300). |
| `mutationQuietMs` | number | no | Required quiet duration in ms with zero DOM mutations (default: 200). |
| `checkHydration` | boolean | no | Verify React/Next.js/Vue framework readiness flags (default: true). |
| `timeoutMs` | number | no | Maximum wait timeout before settling gracefully (default: 5000). |

Returns a settle summary including framework detected, in-flight requests settled, and elapsed duration.

---

### `memora_screenshot`

> **Availability:** added in 0.3.0.

Captures a visual viewport screenshot (`data:image/png;base64,...` or `jpeg`).
- **Native engine:** Renders the page's script-free HTML+CSS snapshot in installed Chrome/Edge (`1280×720`, JS disabled, closed after 30 s idle). Throws a clear error if Chrome/Edge is not installed or `ORBIS_SCREENSHOTS=0`.
- **Chrome engine:** Takes a live browser screenshot. When `withBoundingBoxes` is `true`, overlays high-contrast neon badge pills (`@v1`, `@v2`, `@v3`) on top of all interactive DOM elements and returns visual bounding boxes.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `withBoundingBoxes` | boolean | no | Overlay visual action badges (`@v1`, `@v2`) on elements. Chrome engine only (default: false). |
| `format` | `"png"` \| `"jpeg"` | no | Image format (default: png). |
| `quality` | number | no | Image compression quality (0-100) for jpeg format. |

When used with vision models on the Chrome engine, the model can output clicks targeting visual badges directly via `memora_act({ actionId: "@v1", type: "click" })`.

---

### `memora_vault`

> **Availability:** added in 0.3.0.

Enterprise encrypted session vault backed by **AES-256-GCM** authenticated encryption with PBKDF2 key derivation. Allows agents to securely save, load, list, or delete authenticated browser profiles (cookies, localStorage, session tokens) without plaintext credential exposure.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `action` | `"save"` \| `"load"` \| `"list"` \| `"delete"` | yes | Vault action to perform. |
| `profile` | string | no | Profile name (e.g. `"work-github"`, `"staging-admin"`). Required for save/load/delete. |
| `passphrase` | string | no | Custom encryption passphrase. If omitted, uses default local machine vault key. |

Hot-swaps authentication state into the active page in ~5ms and validates cookie expiration dates automatically.

---

### `memora_blackboard`

> **Availability:** added in 0.3.0.

Cross-tab shared working memory and context scratchpad. Allows multi-tab or multi-agent workflows to record discovered facts, share key-value variables across tabs, or generate a compact ~100-token Markdown summary of all open tabs and facts.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `action` | `"summary"` \| `"record_fact"` \| `"set_var"` \| `"get_var"` \| `"list_facts"` \| `"clear"` | yes | Blackboard action to execute. |
| `key` | string | no | Variable key name (for `set_var` / `get_var`). |
| `value` | string | no | Variable value or fact string to record. |
| `category` | string | no | Optional category tag for facts (e.g. `"pricing"`, `"auth"`, `"specs"`). |

Example summary output:
```text
### Active Browser Blackboard
- Open Tabs: 2 (Current: Tab 1 "GitHub Dashboard")
- Discovered Facts (2):
  - [auth] User is logged in as "developer-42"
  - [billing] Team is on Enterprise Tier ($99/mo)
- Variables: checkout_id="chk_991823"
```

---

### `memora_extract_schema`

Dynamic AI-guided schema extraction. Automatically extracts structured entities (products, prices, reviews, ratings, specifications, addresses) by aggregating JSON-LD, microdata, OpenGraph, and semantic DOM elements into clean structured JSON.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `schema` | string | no | Entity type to extract (e.g. `"Product"`, `"Article"`, `"Recipe"`, `"Review"`). If omitted, extracts all detected schemas. |

---

### `memora_smart_search`

Autonomous web search engine that queries search engines (DuckDuckGo / Google) and aggregates multi-query variations in parallel, returning deduplicated search results with clean titles, URLs, and snippets without LLM token bloat.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `query` | string | no | Single search query string. |
| `queries` | string[] | no | Array of search query variations to run in parallel. |
| `limit` | number | no | Max results to return per query (default: 5). |

## Tools added in 0.5.0

The descriptions and inputs below are copied from the server's `tools/list` response, so they are what the model sees.

### `memora_navigate`

Go back or forward in the tab's history, or reload the page, and return the page's action map.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `action` | `back` \| `forward` \| `reload` | yes | back, forward or reload |

### `memora_tabs`

List, open, switch to, or close browser tabs. Other tools act on the active tab.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `action` | `list` \| `new` \| `switch` \| `close` | yes | list: all tabs; new: open a tab (optionally at url) and make it active; switch: make tab "id" active; close: close tab "id" (default: the active tab) |
| `id` | string | no | Tab ID from "list" (switch, close) |
| `url` | string | no | URL to open in the new tab (new) |

### `memora_wait`

Wait for a condition: an element (selector, with state), visible text, a URL (substring, glob with *, or /regex/), a load state (load, domcontentloaded, networkidle), a JavaScript expression becoming truthy (function), or a fixed time in ms.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `kind` | `selector` \| `text` \| `url` \| `load` \| `function` \| `time` | yes | What to wait for |
| `value` | string | no | selector: CSS selector or @id; text: text to appear; url: substring, glob or /regex/; load: load state (default load); function: JS expression; time: milliseconds |
| `state` | `attached` \| `detached` \| `visible` \| `hidden` | no | selector only (default: visible) |
| `timeoutMs` | number | no | Give up after this many ms (default: 30000) |

### `memora_dialog`

JavaScript dialogs (alert, confirm, prompt, beforeunload) are answered automatically. "status" lists the dialogs seen and how they were answered; "policy" sets how the next ones are answered (accept or dismiss, and the text for prompts).

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `action` | `status` \| `policy` | no | status (default) or policy |
| `accept` | boolean | no | policy: true to accept, false to dismiss |
| `promptText` | string | no | policy: text entered into prompt() dialogs when accepting |
| `clear` | boolean | no | status: forget the listed dialogs afterwards |

### `memora_snapshot`

Snapshot the current page without navigating: the action map (@ids stay the same for the same element across snapshots) and content, including iframes. mode "delta" returns only what changed since the last view. Options: interactiveOnly, maxDepth, selector, compact. Ends with a token estimate.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `mode` | `full` \| `delta` | no | full (default) or delta: only what changed since the last view |
| `interactiveOnly` | boolean | no | Only the action map, no page content |
| `maxDepth` | number | no | Leave out elements nested deeper than this below the snapshot root (body or selector) |
| `selector` | string | no | CSS selector to snapshot only part of the page (same as focus) |
| `compact` | boolean | no | Shorter action lines (no placeholders, hrefs or values) |
| `exclude` | array of string | no | CSS selectors to leave out |

### `memora_frames`

List the iframes of the current page (id, URL, name, parent frame, cross-origin). Snapshots include iframe content and their @ids work with memora_act directly.

No inputs.

### `memora_emulate`

Emulate a device (Playwright device name, e.g. "iPhone 15", "Pixel 7"), viewport, user agent, locale, timezone, geolocation, color scheme, reduced motion, offline mode or extra HTTP headers. Returns the emulation now in effect. listDevices: true lists the device names.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `listDevices` | boolean | no | List the known device names instead of changing anything |
| `device` | string | no | Device name, e.g. "iPhone 15" |
| `width` | number | no | Viewport width in CSS pixels |
| `height` | number | no | Viewport height in CSS pixels |
| `deviceScaleFactor` | number | no | Device pixel ratio |
| `isMobile` | boolean | no | Mobile viewport (meta viewport, overlay scrollbars) |
| `hasTouch` | boolean | no | Touch events supported |
| `userAgent` | string | no | User-Agent string |
| `locale` | string | no | BCP 47 locale, e.g. "de-DE" |
| `timezone` | string | no | IANA timezone, e.g. "Asia/Kolkata" |
| `latitude` | number | no | Geolocation latitude |
| `longitude` | number | no | Geolocation longitude |
| `accuracy` | number | no | Geolocation accuracy in meters |
| `clearGeolocation` | boolean | no | Remove the emulated geolocation |
| `colorScheme` | `light` \| `dark` \| `no-preference` | no | prefers-color-scheme |
| `reducedMotion` | `reduce` \| `no-preference` | no | prefers-reduced-motion |
| `offline` | boolean | no | Simulate no network |
| `headers` | object | no | Extra HTTP headers sent with every request |

### `memora_download`

Download a file to disk, either from a URL (with the page's cookies/session) or by clicking an element that starts a download. Files are written only inside the output folder (.orbis, or ORBIS_OUTPUT_DIR set by the user) and never overwrite an existing file. Returns the saved path, size and type.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `url` | string | no | File URL to fetch |
| `actionId` | string | no | Or: action ID / CSS selector of the link or button that starts the download |
| `dir` | string | no | Folder inside the output folder to save into (default: downloads) |
| `filename` | string | no | File name (default: the server-suggested name) |

### `memora_pdf`

Save the current page as a PDF file (a page that is already a PDF is saved as-is). Files are written only inside the output folder (.orbis, or ORBIS_OUTPUT_DIR set by the user) and never overwrite an existing file. Returns the saved path and size.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `path` | string | no | Output file inside the output folder (default: pdf/<host>-<timestamp>.pdf) |
| `format` | string | no | Paper format, e.g. "A4", "Letter" |
| `landscape` | boolean | no | Landscape orientation (default: false) |
| `printBackground` | boolean | no | Print background graphics (default: false) |

### `memora_network`

Network log, request mocking and HAR export. log: requests (method, URL, status, type, size, timing, headers; filter by URL substring, /regex/, method, type, status, "failed" or "mocked"). clear: empty the log. mock: answer requests matching urlPattern (glob with *, /regex/ or substring) with status/body/headers, or abort them. unmock: remove mocks (one urlPattern or all). har: save a HAR 1.2 file in the output folder (har/). Credential headers are redacted unless includeSecrets is true.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `action` | `log` \| `clear` \| `mock` \| `unmock` \| `har` | no | log (default), clear, mock, unmock or har |
| `filter` | string | no | log / har: only matching requests |
| `urlPattern` | string | no | mock / unmock: URL glob (*), /regex/ or substring |
| `method` | string | no | mock: only this HTTP method |
| `status` | number | no | mock: response status (default 200) |
| `body` | string | no | mock: response body |
| `headers` | object | no | mock: response headers |
| `contentType` | string | no | mock: Content-Type (default: guessed from the body) |
| `abort` | any | no | mock: fail matching requests instead (true or an error name such as "blockedbyclient") |
| `path` | string | no | har: file inside the output folder (default: har/<host>-<time>.har) |
| `includeBodies` | boolean | no | har: include request and response bodies |
| `includeSecrets` | boolean | no | log / har: keep Authorization, Cookie, Set-Cookie and Proxy-Authorization values |
| `withHeaders` | boolean | no | log: false to list requests without their headers (default: true) |

### `memora_cache`

Record a task once and replay it without the model. start: record the following tool calls (with element fingerprints) under "name"; stop: save it to .orbis/cache/; list; replay: run it again (each step goes through the firewall; a moved or renamed element is found again by its fingerprint; if that fails the replay stops and returns the page at that step); delete; compile: write a reusable parameterised script to .orbis/skills/ (format ts or json). Typed text becomes parameters (pass "params" to replay); password values are never stored.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `action` | `start` \| `stop` \| `list` \| `replay` \| `delete` \| `compile` | yes | start, stop, list, replay, delete or compile |
| `name` | string | no | Recording name (letters, digits, ".", "_", "-") |
| `params` | object | no | replay: parameter values (secrets such as passwords must be given) |
| `format` | `ts` \| `json` | no | compile: TypeScript (default) or JSON |

### `memora_engine`

Which engine renders pages. status: current engine, mode, and the per-domain choices remembered by --engine auto (native first; Chrome for app shells that need a real browser and JS challenges). use: switch to "native" or "chrome" now (cookies carry over, the current page reloads); in auto mode the choice is remembered for this domain.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `action` | `status` \| `use` | no | status (default) or use |
| `engine` | `native` \| `chrome` | no | use: the engine to switch to |

### `memora_vault_fill`

Type a stored credential (password, username, API token...) into a field without ever seeing it. "ref" names the secret (env:NAME, file:entry/field, op://vault/item/field, bw:item/field); omit "ref" to list the references available. With totp:true the ref must hold a TOTP seed and the current one-time code is typed instead. The output never contains the value.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `actionId` | string | no | Field to fill (@id from the snapshot or a CSS selector) |
| `ref` | string | no | Secret reference |
| `totp` | boolean | no | Treat the secret as a TOTP seed and fill the current code |

### `memora_totp`

Fill the current TOTP (authenticator app) code for a stored seed into a field. "ref" names the seed (base32 or otpauth:// URI) in the credential vault. The code itself is never returned.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `ref` | string | yes |  |
| `actionId` | string | no | Field to fill |

### `memora_otp`

Wait for a one-time code sent by email or SMS to the configured inbox and type it into a field. Optional "from" (sender substring or /regex/) and "pattern" (regex, first group is the code). The code is never returned.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `actionId` | string | yes | Field to fill |
| `from` | string | no |  |
| `pattern` | string | no |  |
| `timeoutSec` | number | no | How long to wait (default 120) |

### `memora_passkey`

Chrome only. "enable" attaches a virtual passkey authenticator (CTAP2 platform authenticator with resident keys and user verification) to the current tab so the site can register and use passkeys; "list" shows the passkeys it holds (ids and sites only); "remove" detaches it and discards its passkeys.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `action` | `enable` \| `list` \| `remove` | yes |  |

### `memora_webmcp`

Use the tools a web page exposes through WebMCP (window.toolManager / document.modelContext) instead of clicking through its UI. action "list" returns each tool with its description, input schema and annotations; action "call" runs one with JSON args and returns its JSON result. Prefer this over DOM actions when the page offers a matching tool.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `action` | `list` \| `call` | yes |  |
| `name` | string | no | Tool name (call) |
| `args` | object | no | Tool input matching its inputSchema (call) |

### `memora_live`

Live view for a person to watch this browser session: "start" opens a token-protected viewer on 127.0.0.1 (with takeover:true the person can also click and type into the page; Chrome only), "status" reports viewers and the current frame (snapshot:true saves it under .orbis/live/), "stop" closes it.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `action` | `start` \| `stop` \| `status` | yes |  |
| `takeover` | boolean | no |  |
| `snapshot` | boolean | no |  |

### `memora_record_video`

Record the session as video. "start" begins capturing frames; "stop" writes an MP4 (when ffmpeg is installed) or a self-contained HTML replay under .orbis/video/ and returns its path.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `action` | `start` \| `stop` | yes |  |
| `name` | string | no | Recording folder name (start) |

### `memora_pay`

Handle "HTTP 402 Payment Required" (x402 or Cloudflare pay per crawl). "quote" shows what the site asks for and whether the payment policy allows it; "pay" pays the allowed (cheapest) option, or "option" by number, after a person approves it, and returns the unlocked content. url defaults to the current page.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `action` | `quote` \| `pay` | yes |  |
| `url` | string | no |  |
| `option` | number | no | Option number from quote (pay) |

### `memora_a11y`

Accessibility audit of the current page: missing alt text, unlabelled form fields, nameless buttons and links, missing page language and title, heading order, invalid ARIA roles and references, focusable content inside aria-hidden, positive tabindex, zoom-blocking viewport, duplicate ids, and (Chrome engine) text colour contrast. Each issue has its WCAG criterion, impact and element.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `contrast` | boolean | no | Measure text colour contrast (Chrome engine only; default true) |
| `maxFindings` | number | no | Most issues to list (default 100) |

### `memora_vitals`

Web Vitals of the current page load (Chrome engine): LCP, CLS, INP (after you interact), FCP and TTFB, each rated good / needs improvement / poor, plus load timings. A lab measurement of this load, not field data.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `settleMs` | number | no | Wait this long before reading, so late paints and layout shifts count (default 1000, max 10000) |

### `memora_visual`

Visual regression check. "baseline" saves a screenshot of the page (or element) as the named baseline; "compare" takes a new screenshot and reports how many pixels changed and where, saving <name>.current.png and a <name>.diff.png (changes in red) in the output folder's visual/ directory; "list" and "delete" manage baselines.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `action` | `baseline` \| `compare` \| `list` \| `delete` | yes |  |
| `name` | string | no | Baseline name (letters, digits, - and _) |
| `fullPage` | boolean | no | Whole page instead of the viewport |
| `actionId` | string | no | Only this element (@ref or CSS selector) |
| `threshold` | number | no | Colour distance 0..1 above which a pixel counts as changed (default 0.1) |
| `maxDiffPercent` | number | no | compare passes when at most this percentage of pixels changed (default 0) |

### `memora_declutter`

Hide cookie/consent banners and overlays that block the page (newsletter popups, interstitials, full-width notice bars), and restore scrolling they locked. Never accepts cookies: mode "hide" only hides banners; mode "reject" first uses the consent platform's own reject-all where it has one. Navigation bars, headers and login dialogs are left alone. Returns what was hidden; take a new snapshot afterwards.

| Input | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `mode` | `hide` \| `reject` | no | hide (default) or reject |
| `structural` | boolean | no | Also hide overlays found by layout, not only known consent platforms (default true) |

## Protocol details

| Item | Value |
| :--- | :--- |
| Transport | stdio, newline-delimited JSON-RPC 2.0 (one message per line, no `Content-Length` framing) |
| `protocolVersion` returned by `initialize` | The version the client asks for, from `2024-11-05` up to `2025-11-25`; for an unknown version, the newest one supported |
| `serverInfo` | `{ "name": "orbis-browser", "version": "0.5.0", "title": "Orbis by Memora", "website": "https://orbis.memora.company" }` |
| Capabilities | `tools` only (no resources, prompts, sampling or logging) |
| Methods implemented | `initialize`, `notifications/initialized`, `ping`, `tools/list`, `tools/call` |
| Unknown method | JSON-RPC error `-32601 Method not found` |
| Unparseable line | JSON-RPC error `-32700` with `id: null` |
| Shutdown | `SIGINT` / `SIGTERM` close the engine and exit. On the Chrome engine this closes Chrome. |

Tool calls run **one at a time, in the order they arrive**. A client that sends a second `tools/call` before the first finishes gets it run after the first one completes, so piping a `memora_browse` and a `memora_act` back-to-back works as expected.

## Testing the server by hand

```bash
printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
  '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"memora_browse","arguments":{"url":"https://example.com"}}}' \
| ORBIS_NO_TELEMETRY=1 npx -y @memoracompany/memora-orbis --mcp --engine native
```

Expected: three JSON lines. The second lists 47 tools, and the third contains `# Page Loaded: Example Domain`. The process stays alive until stdin closes or you press Ctrl+C.

A scripted test client is in [`examples/06-mcp-server/test_mcp_client.ts`](../examples/06-mcp-server/). The [MCP Inspector](https://github.com/modelcontextprotocol/inspector) also works:

```bash
npx @modelcontextprotocol/inspector npx -y @memoracompany/memora-orbis --mcp --engine native
```

---

## Security

Giving a model these tools gives it a browser, a JavaScript console and limited filesystem access **on the machine running the server**. Treat every page the model reads as untrusted input that can contain prompt-injection text.

| Risk | Detail | Mitigation |
| :--- | :--- | :--- |
| Arbitrary JavaScript | `memora_eval` runs any code in the page context. A prompt-injected instruction could read tokens from storage and send them to another site with `fetch`. | Disable or require approval for `memora_eval` in your client's tool permissions. Keep "always allow" off for it. |
| Filesystem read and write | `memora_session` reads and writes `.json` files, but only inside the folder the server was started in (or `ORBIS_SESSION_DIR`). `save` can overwrite a session file there. | Start the server in a dedicated folder, or set `ORBIS_SESSION_DIR`. Require approval for `memora_session`. |
| Secrets in context | Values typed with `memora_act` or `memora_fill_form` are hidden in later action maps (`[FILLED]`) and diff summaries, and password values are never included. They are still in the page, so `memora_html` and `memora_eval` can return them. | Do not let the model type real secrets. Pre-authenticate with `memora_session load` or `memora_storage set` from a prepared file instead. |
| Internal network access | The server can fetch `localhost`, intranet hosts and cloud metadata endpoints (`169.254.169.254`). | Run it where it cannot reach sensitive internal services. Do not run it on servers that hold cloud credentials. |
| Robots and terms of service | The server does not check `robots.txt` unless told to. | Add `--obey-robots` and an honest `--user-agent` for crawling-style tasks. |
| Version check | On start-up the CLI contacts `orbis.memora.company` unless `ORBIS_NO_TELEMETRY` is set. | Set `ORBIS_NO_TELEMETRY=1`. |
| Local file upload | `memora_act` with `type: "upload"` reads any file the server process can read and attaches it to a form on the page. | Turn on the firewall (`upload` goes through the `submit` gate), or require approval for `memora_act` uploads in your client. |
| Files written to the output folder | `memora_download`, `memora_pdf`, `memora_visual`, `memora_record_video` and `memora_cache` write inside `.orbis/` in the working directory (or `ORBIS_OUTPUT_DIR`). | Start the server in a dedicated folder. Downloads are gated by the firewall capability `download`. |
| Secrets | `memora_vault_fill`, `memora_totp` and `memora_otp` type secrets into pages. Values are removed from tool output, traces, HAR and cache recordings. | Bind each secret to its sites (`--origin` / `--secret-bindings`); unbound references are refused. |
| Payments | `memora_pay` can answer HTTP 402 requests. | Off unless `--payment-policy` is set. Every payment needs a person's approval, and only a test signer ships. |
| Live view | `memora_live` serves the page on 127.0.0.1 with a token; take-over lets a person click and type. | The viewer URL (with its token) is printed on stderr only. Don't share it. |

The 0.2.0 [prompt injection firewall](./prompt-injection-firewall.md) covers several of these risks inside Orbis itself: `--firewall standard` makes `memora_eval`, `memora_cookies`, `memora_storage`, `memora_session` and form submits ask you first, and `--allow-domain` / the built-in sensitive-site list keep the agent away from internal addresses, webmail and banking.

See [security.md](./security.md) for the full hardening guide.

## Troubleshooting

| Symptom | Cause and fix |
| :--- | :--- |
| `npm error 404 Not Found - memora-orbis` | Wrong package name. Use `@memoracompany/memora-orbis`. |
| Server shows as failed or disconnected immediately | Node.js older than 20, or `npx` not on the client's `PATH` (common for GUI apps on macOS and Windows). Use an absolute path to `npx`/`orbis`, or install globally. |
| `--engine chrome needs Google Chrome or Microsoft Edge installed` | `--engine chrome` on a machine without Chrome or Edge at the known paths. Install one, or use `--engine native`. |
| Locators like `label:Email` fail | You are on the Chrome engine (the default when Chrome is installed). Use `@N`, Playwright selectors, or `--engine native`. |
| Pages look empty | The site renders everything client-side and the native engine could not execute it. Check `memora_console`, then try `--engine chrome`. |
| Page content cut off | Only in 0.4.0 and earlier: `memora_browse` cut Markdown at 4,000 characters. 0.5.0 returns the whole page; upgrade, or use `focus`, `memora_extract` or `memora_html`. |
| Replies too large | Pass `maxActions`, `interactiveOnly`, `selector`, or `mode: "delta"` (0.5.0+). |
| `# CHALLENGE DETECTED` / `Requests to <host> are paused` (0.1.2+) | The site served a CAPTCHA, bot check, block page or 429. Wait, or use `memora_handoff` so the user can complete it. See [challenges.md](./challenges.md). |
| `memora_handoff` returns `unavailable: no display` | The server runs where no window can be shown (Linux server or container). Run the MCP server on the user's desktop. |

More in [troubleshooting.md](./troubleshooting.md).

## Known issues

> **Known issue (0.1.0 to 0.4.0):** `--engine auto` silently switched to Chrome when Chrome or Edge was installed, so behaviour differed between machines. From 0.5.0, `auto` starts native on every machine and moves single domains to Chrome only when a page needs it (`memora_engine` shows which). Pin `--engine native` or `--engine chrome` in shared configurations if you need the same engine everywhere.

See also: [cli-reference.md](./cli-reference.md), [locators.md](./locators.md), [concepts.md](./concepts.md), [security.md](./security.md), [use-cases.md](./use-cases.md).

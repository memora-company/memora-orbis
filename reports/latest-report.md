# Orbis Test & Performance Report

- **Generated:** 2026-12-22T19:40:43.539Z
- **Orbis version:** `0.5.2` (main @ `83b8882` plus uncommitted changes)
- **Runtime:** Node v22.23.2 · win32 x64 · 8 CPUs
- **Total Duration:** 212.45s

## Summary

| Suites | Passed | Failed | Timeout | Skipped | Pass Rate | Test cases passed |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 44 | 41 | 3 | 0 | 0 | 93.2% | 737 / 741 |

## Category Breakdown

| Category | Passed | Failed | Skipped | Duration |
| :--- | :---: | :---: | :---: | :---: |
| perf | 3 | 0 | 0 | 3.70s |
| core | 9 | 0 | 0 | 59.50s |
| security | 5 | 1 | 0 | 80.95s |
| protocols | 6 | 0 | 0 | 148.75s |
| qa | 5 | 0 | 0 | 34.33s |
| phases | 13 | 2 | 0 | 413.75s |

## Suite Results

| Suite | What it checks | Status | Test cases | Duration |
| :--- | :--- | :---: | :---: | :---: |
| `benchmark` | Core distillation, latency, token compression & RSS benchmark | **PASS** | 20 / 20 | 1.34s |
| `concurrency` | Multi-tab & isolated context concurrency load test | **PASS** | 6 / 6 | 1.24s |
| `ram-levels` | Memory scaling across tab/page counts | **PASS** | 4 / 4 | 1.13s |
| `scripts` | V8 sandbox JS execution & DOM mutation | **PASS** | 10 / 10 | 4.91s |
| `page-loading` | HTTP/2 scheduling, ES module graph, DOM members & page error isolation | **PASS** | 14 / 14 | 5.62s |
| `page-isolation` | Per-page prototypes: pages, engine and host do not see each other's patches | **PASS** | 9 / 9 | 2.59s |
| `agents` | Agent action maps, locators, state diffs & forks | **PASS** | 17 / 17 | 3.41s |
| `declutter` | Consent banner & overlay declutter shield | **PASS** | 13 / 13 | 9.82s |
| `documents` | PDF/DOCX/XLSX/CSV/JSON document extraction | **PASS** | 24 / 24 | 1.70s |
| `known-issues` | Regression suite for known engine edge cases | **PASS** | 41 / 41 | 18.00s |
| `review-fixes` | Regression suite for review fixes | **PASS** | 12 / 12 | 8.13s |
| `open-engine` | Open engine regression suite | **PASS** | 6 / 6 | 5.31s |
| `firewall` | Prompt-injection firewall policy enforcement | **PASS** | 47 / 47 | 24.25s |
| `submit-guard` | Form submission & write-action guardrails | **FAILED** | 8 / 9 | 20.58s |
| `dataflow` | Cross-site taint & data-flow guard | **PASS** | 21 / 21 | 3.03s |
| `challenge` | CAPTCHA/WAF/429 challenge detection | **PASS** | 33 / 33 | 14.73s |
| `robots` | RFC 9309 robots.txt compliance | **PASS** | 14 / 14 | 7.76s |
| `proxy` | HTTP/HTTPS/SOCKS5 proxy routing | **PASS** | 28 / 28 | 10.59s |
| `open-cdp` | Chrome DevTools Protocol compliance | **PASS** | 3 / 3 | 5.39s |
| `open-webdriver` | W3C WebDriver protocol compliance | **PASS** | 8 / 8 | 10.48s |
| `selenium` | Selenium WebDriver end-to-end checks | **PASS** | 25 / 25 | 6.90s |
| `open-mcp` | MCP tool discovery & invocation checks | **PASS** | 8 / 8 | 13.53s |
| `daemon` | Persistent shell session daemon | **PASS** | 9 / 9 | 102.57s |
| `a2a` | A2A 1.0 agent server protocol | **PASS** | 10 / 10 | 9.88s |
| `qa` | Accessibility audit, Web Vitals & visual regression | **PASS** | 13 / 13 | 5.88s |
| `screenshots` | On-demand screenshot rendering across surfaces | **PASS** | 4 / 4 | 6.96s |
| `uploads` | File upload via SDK/CDP/Selenium/FormData | **PASS** | 10 / 10 | 5.01s |
| `failure-snapshot` | Script-free HTML+CSS failure snapshot artifacts | **PASS** | 8 / 8 | 12.56s |
| `cookie-ws` | document.cookie & WebSocket support | **PASS** | 11 / 11 | 3.92s |
| `phase1-mcp` | Phase 1 MCP tests | **PASS** | 24 / 24 | 3.12s |
| `phase1-native` | Phase 1 native engine tests | **PASS** | 26 / 26 | 10.10s |
| `phase1-chrome` | Phase 1 Chrome engine tests | **PASS** | 16 / 16 | 52.81s |
| `phase1-e2e` | Phase 1 E2E tests | **FAILED** | 110 / 112 | 208.75s |
| `phase2-units` | Phase 2 unit tests | **PASS** | 6 / 6 | 1.92s |
| `phase2-mcp-native` | Phase 2 MCP native tests | **PASS** | 18 / 18 | 9.92s |
| `phase2-mcp-chrome` | Phase 2 MCP chrome tests | **PASS** | 18 / 18 | 30.78s |
| `phase2-fallback` | Phase 2 engine fallback tests | **PASS** | 6 / 6 | 7.85s |
| `phase3-webbotauth` | Phase 3 Web Bot Auth tests | **PASS** | 11 / 11 | 0.64s |
| `phase3-webmcp` | Phase 3 WebMCP tests | **PASS** | 14 / 14 | 5.39s |
| `phase3-login` | Phase 3 login flow tests | **PASS** | 22 / 22 | 21.81s |
| `phase3-live` | Phase 3 live view tests | **PASS** | 7 / 7 | 43.72s |
| `phase3-payments` | Phase 3 payments guard tests | **FAILED** | 9 / 10 | 1.23s |
| `phase3-mcp` | Phase 3 MCP tests | **PASS** | 3 / 3 | 4.64s |
| `phase3-e2e` | Phase 3 E2E tests | **PASS** | 11 / 11 | 11.06s |

## Failures

### `submit-guard` (tests/test-submit-guard.ts)

```text
    '    - element is visible, enabled and stable\n' +
    '    - scrolling into view if needed\n' +
    '    - done scrolling\n' +
    '    - performing click action\n' +
    '    - click action done\n' +
    '    - waiting for scheduled navigations to finish\n' +
    '    - navigations have finished\n',
  expected: /submit a form/,
  operator: 'match',
  diff: 'simple'
}
Node.js v22.23.2
```

### `phase1-e2e` (tests/test-phase1-e2e.ts)

```text
        data:text/html,<h1>data-url</h1> -> OK  # Page Loaded: Untitled Page (80.3ms)
        http:// -> ERR Error executing memora_browse: page.goto: Protocol error (Page.navigate): Cannot navigate to invalid URL
        not a url -> ERR Error executing memora_browse: page.goto: Protocol error (Page.navigate): Cannot navigate to invalid URL
        http://127.0.0.1:52674/ünï/路径 -> OK  # Page Loaded: Unicode path (115.4ms)
        http://127.0.0.1:52674/missing-404 -> OK  # Page Loaded: 404 (88.3ms)
        http://127.0.0.1:1/ -> ERR Error executing memora_browse: page.goto: net::ERR_UNSAFE_PORT at http://127.0.0.1:1/
  [chrome] file:// browse -> isError=true: Error executing memora_browse: Refusing to open file: URLs (local files and browser-internal pages). Start Orbis with --allow-file-urls to allow it.
  [chrome] huge page browse 2446ms, reply 1613643 chars
  [chrome] iframe: inner button in action map = true; click #inner-btn -> ok
  [chrome] X-Test after device switch: e2e
  [chrome] browse URL with a placeholder -> server saw query "/headers?e=%5BPII%3AEMAIL%3A1%5D" (URLs are not unmasked; isError=false)
  [chrome] select with onchange=form.submit(): isError=true, POST reached server=false
```

### `phase3-payments` (tests/test-phase3-payments.ts)

```text
      natural_language_description: 'Red basketball shoes under $120',
      merchants: [ 'Example Shoes' ],
      skus: null,
      requires_refundability: true,
      intent_expiry: '2026-12-19T11:00:00.000Z'
    }
  },
  expected: null,
  operator: 'strictEqual',
  diff: 'simple'
}
Node.js v22.23.2
```


## Test cases

Every check the suites printed in this run.

<details>
<summary><b>benchmark</b> (20): Core distillation, latency, token compression &amp; RSS benchmark</summary>

- ✅ CDPServer started on http://127.0.0.1:9225
- ✅ GET /json/version responded (200): Chrome/130.0.0.0 \[Protocol: 1.3\]
- ✅ GET /json/list responded (200): 0 active target(s)
- ✅ GET /memora/snapshot responded (200): Title=&quot;Memora Empty Page&quot;
- ✅ Connected to CDP WebSocket: ws://127.0.0.1:9225/devtools/browser/memora-root
- ✅ CDP Target.getTargets: Received 1 target(s)
- ✅ CDP Page.enable: OK (Frame navigated event handled)
- ✅ CDP Runtime.evaluate (&quot;40 + 2&quot;): { type: 'number', value: 42, description: '42' }
- ✅ CDP Memora.getSemanticSnapshot: interactiveCount=0
- ✅ CDP WebSocket closed cleanly.
- ✅ Script Tag Execution during setContent: secretToken = MEMORA-V8-SECURE-99
- ✅ Anti-Detect Stealth Environment: {
- ✅ V8 DOM Mutation Script Result: DOM\_MUTATION\_COMPLETE
- ✅ Verify mutated element in Memora DOM: {
- ✅ Generated Semantic Action Map with 15 mapped actions.
- ✅ page.type('@4', 'senior.architect@google.com'): {
- ✅ page.type('@6', 'SuperSecretP@ssw0rd2026!'): { success: true, newValue: 'SuperSecretP@ssw0rd2026!' }
- ✅ page.click('@9'): { success: true, clickListenerTriggered: true }
- ✅ Disambiguation test PASSED: Action IDs uniquely and accurately resolve target nodes!
- ✅ CDPServer and Browser closed successfully.

</details>

<details>
<summary><b>concurrency</b> (6): Multi-tab &amp; isolated context concurrency load test</summary>

- ✅ Tabs in the same context share session cookies
- ✅ Different browser contexts maintain 100% isolated cookie jars and storage
- ✅ page.fork() copies state, clones cookies independently, and registers with browser
- ✅ OrbisAgent can open, switch, and close multiple tabs smoothly
- ✅ Runs 25 concurrent tabs in parallel with zero leaks and clean disposal
- ✅ context.close() closes all assigned pages and wipes context cookies

</details>

<details>
<summary><b>ram-levels</b> (4): Memory scaling across tab/page counts</summary>

- ✅ Level 1 Native Engine verified
- ✅ Level 2 Chrome Low-Memory flags &amp; GC hooks verified
- ✅ Level 3 Network Asset Aborting verified
- ✅ Level 4 Page Lifecycle, Auto-Recycle, and /orbis/gc verified

</details>

<details>
<summary><b>scripts</b> (10): V8 sandbox JS execution &amp; DOM mutation</summary>

- ✅ inline + external scripts run in document order; defer, then async after
- ✅ external scripts are downloaded in parallel
- ✅ pages without scripts never create a JS context
- ✅ fetch() + response.json() + timer chain finish before goto() resolves
- ✅ settleTimeoutMs: 0 returns before async work (waitForIdle finishes it)
- ✅ never-ending setInterval / polling / hung fetch do not hang goto()
- ✅ interval-only page settles immediately
- ✅ --obey-robots blocks a disallowed script; later scripts still run
- ✅ module scripts cannot read local files via computed import()/require() paths
- ✅ snapshot of a page with thousands of links stays fast

</details>

<details>
<summary><b>page-loading</b> (14): HTTP/2 scheduling, ES module graph, DOM members &amp; page error isolation</summary>

- ✅ HTTP/2: parallel requests share one connection and are really concurrent
- ✅ HTTPS without HTTP/2: requests run on parallel connections
- ✅ HTTP/2: a POST is not held back by an open event stream
- ✅ a slow script is waited for, not dropped
- ✅ modules are fetched and evaluated once across script tags; large graphs load completely
- ✅ module semantics: cycles, export \*, top-level await, import.meta, self import, page strings
- ✅ import() loads on demand and shares the module map; unused lazy chunks are never requested
- ✅ a failing module only affects itself
- ✅ waitUntil: commit runs nothing, domcontentloaded runs modules and does not wait for async scripts
- ✅ microtasks run between scripts, with document.currentScript still set
- ✅ unhandled page errors (promise chains, animation frames) are logged and never end the process
- ✅ custom elements: upgrade, lifecycle, attributes, shadow root and slots
- ✅ DOM members: fragments, templates, insertion, traversal, token lists
- ✅ nomodule scripts are skipped, inline and external; token lists are readable by index

</details>

<details>
<summary><b>page-isolation</b> (9): Per-page prototypes: pages, engine and host do not see each other's patches</summary>

- ✅ prototype and static patches stay in the page that made them (pages without scripts)
- ✅ prototype and static patches stay in the page that made them (pages with scripts)
- ✅ a page sees its own patches on existing, created, parsed and cloned nodes
- ✅ classes, constructors and instanceof
- ✅ engine members do not run through page patches (no recursion, no double calls)
- ✅ page classes extending Web API classes
- ✅ each page has its own performance timeline
- ✅ storage, network objects and JSON keep working
- ✅ classes are built on first use, whatever is read first; childNodes is one live list

</details>

<details>
<summary><b>agents</b> (17): Agent action maps, locators, state diffs &amp; forks</summary>

- ✅ Preserves inline links, bold, code inside paragraphs
- ✅ Honors focusSelector and excludeSelectors in Markdown distillation
- ✅ Disambiguates duplicate elements sharing identical CSS classes
- ✅ Filters out hidden elements, aria-hidden, and hidden inputs
- ✅ Computes accurate page diff between consecutive snapshots
- ✅ Fills multiple fields and submits form in one atomic turn
- ✅ Executes Multi-Step Form Wizard sequentially or atomically via steps
- ✅ Autonomous self-healing: gracefully skips absent fields and steps without failure
- ✅ Exports session to file and restores into a new page session
- ✅ Native MCPServer initializes and executes tools cleanly
- ✅ Executes inline &lt;script type=&quot;module&quot;&gt; and modifies DOM &amp; window state
- ✅ Loads external &lt;script type=&quot;module&quot; src=&quot;...&quot;&gt; with dependency resolution &amp; importmap
- ✅ Handles Memora.\* domain over raw CDP WebSocket
- ✅ Handles HTTP REST /memora/diff, /memora/fill-form, and /memora/session endpoints
- ✅ MemoraAgent 1-line launcher and framework configs work out of the box
- ✅ Verifies Orbis aliases, OrbisAgent, Orbis CDP domains and REST endpoints
- ✅ Resolves elements via labels, placeholders, text, role, testid, XPath and semantic aliases

</details>

<details>
<summary><b>declutter</b> (13): Consent banner &amp; overlay declutter shield</summary>

- ✅ modes and --declutter parsing
- ✅ native: consent platform banner is hidden by its markup; scroll lock removed; content stays
- ✅ native: reject mode calls the platform's reject-all, then hides
- ✅ native: full-screen overlay and a bottom notice bar (Hindi) are found by layout
- ✅ native: navigation header, login dialog and sticky elements are kept
- ✅ native: --declutter hides banners as the page loads, before the agent reads it
- ✅ chrome: consent platform banner is hidden by its markup; scroll lock removed; content stays
- ✅ chrome: reject mode calls the platform's reject-all, then hides
- ✅ chrome: full-screen overlay and a bottom notice bar (Hindi) are found by layout
- ✅ chrome: navigation header, login dialog and sticky elements are kept
- ✅ chrome: --declutter hides banners as the page loads, before the agent reads it
- ✅ chrome: a banner injected after load is hidden too
- ✅ chrome: a dialog the agent opens (email-only login) is not auto-hidden

</details>

<details>
<summary><b>documents</b> (24): PDF/DOCX/XLSX/CSV/JSON document extraction</summary>

- ✅ detects PDF by magic bytes even with a wrong Content-Type
- ✅ uncompressed Type1 PDF: text, line breaks, escapes, inherited resources, UTF-16BE /Title
- ✅ FlateDecode + Type0/Identity-H + ToUnicode (bfchar, bfrange, array bfrange) + object streams + TJ spacing
- ✅ scanned (image-only) PDF → honest OCR notice, no garbage
- ✅ encrypted PDF → notice instead of garbled text
- ✅ DOCX: title, headings (style + outline level), runs, lists, tables with escaped pipes
- ✅ PPTX: slides in presentation order, titles, bullets, tables, footer placeholders skipped
- ✅ XLSX: sheets, shared + rich + inline strings, numbers, booleans, formula values, column gaps
- ✅ CSV → Markdown table (quotes, embedded commas, newlines, escaped quotes)
- ✅ TSV and semicolon CSV are detected
- ✅ JSON: record arrays become tables, other JSON is pretty-printed
- ✅ XML: RSS feeds become entries; generic XML is shown as code
- ✅ Markdown is returned verbatim; plain text keeps paragraphs
- ✅ legacy charset (windows-1252) text is decoded, not garbled
- ✅ ZIP archive → file listing (stored and deflated entries)
- ✅ PNG → dimensions and size, no garbled bytes
- ✅ unknown binary → clean metadata only
- ✅ HTML stays on the HTML path (null), including HTML error pages served as PDF
- ✅ no default caps: 5,000-row CSV, 3,000-entry ZIP and 300-column sheet come back whole
- ✅ maxChars (opt-in only) truncates with a notice
- ✅ fetcher keeps exact bytes in rawBody for binary responses, not for HTML
- ✅ Page.goto on a PDF: Markdown, title, semantic snapshot, no JS
- ✅ Page.goto on PPTX, CSV and a ZIP mislabelled as text/html
- ✅ HTML pages are unchanged: scripts still run, no document view

</details>

<details>
<summary><b>known-issues</b> (41): Regression suite for known engine edge cases</summary>

- ✅ #1 localhost binds to loopback only
- ✅ #2 --host ::1 serves requests
- ✅ #3 API key is enforced (HTTP and WebSocket)
- ✅ #4 session endpoints cannot write outside the session folder
- ✅ #5 page JavaScript cannot reach the host process
- ✅ #6 cookies are scoped to the site that set them
- ✅ #7 localStorage survives navigation within a site
- ✅ #8 typed values are not shown in the action map
- ✅ #9 --http-proxy routes traffic through the proxy
- ✅ #10 --http-timeout limits navigations
- ✅ #11 click() follows links and submits forms
- ✅ #12 fillForm() does not submit unless asked
- ✅ #13 action IDs from a filtered snapshot resolve to the same elements
- ✅ #14 &lt;label&gt; text names inputs in the action map
- ✅ #15 REST /orbis/select-option exists (Python select\_option)
- ✅ #16 Python SDK waits longer than a navigation
- ✅ #17 REST /orbis/goto honours ?id= for other pages
- ✅ #18 OrbisAgent.connect() drives the remote daemon
- ✅ #19 CDP Browser.close only closes the caller's own pages
- ✅ #20 update notice never goes to stdout
- ✅ #21 --eval exits non-zero when the page fails
- ✅ #22 common DOM APIs exist (style, dataset, remove, XHR, history, Event)
- ✅ #23 MCP browse returns every link of a link-dense page; a delta snapshot is smaller than its HTML
- ✅ #24 select.value reflects the selected option
- ✅ #25 waitForFunction(string) waits for a true result
- ✅ #26 closing a fork leaves the parent running
- ✅ #27 label: matches aria-label case-insensitively
- ✅ #28 role:link matches &lt;a href&gt;
- ✅ #29 @email prefers the email input over a link mentioning email
- ✅ #30 MCP tool calls run one at a time, in order
- ✅ #31 memora\_cookies clear removes cookies
- ✅ #32 goto(&quot;about:blank&quot;) works
- ✅ #33 extract() without attribute returns attributes
- ✅ #34 Playwright newCDPSession works
- ✅ #35 --engine chrome without Chrome gives a clear error, no crash
- ✅ #36 REST /orbis/act keeps the diff baseline
- ✅ #37 orbis fetch exits non-zero on HTTP errors
- ✅ #38 robots.txt Crawl-delay is honoured
- ✅ #39 Playwright selectOption, route() and console events work
- ✅ #40 --user-agent also changes navigator.userAgent
- ✅ #41 typed values do not become an element's text in the action map

</details>

<details>
<summary><b>review-fixes</b> (12): Regression suite for review fixes</summary>

- ✅ a page cannot get a price header signed; the payment service can
- ✅ the network log never shows the payment marker, even with includeSecrets
- ✅ memora\_network with includeSecrets needs the &quot;cookies&quot; permission
- ✅ pressing &quot;\n&quot; in a form field is gated as Enter (submit), not as Space
- ✅ download from a text field inside a POST form is refused and posts nothing
- ✅ Space toggles a focused checkbox; Enter cancelled by keypress does not submit
- ✅ an @id never acts on another element
- ✅ native: an @id whose element was removed fails
- ✅ chrome: an @id whose element was removed fails
- ✅ only a higher version counts as an update
- ✅ native: a stored secret is not typed into an iframe from another origin
- ✅ chrome: a stored secret is not typed into an iframe from another origin

</details>

<details>
<summary><b>open-engine</b> (6): Open engine regression suite</summary>

- ✅ content() returns real HTML with doctype and no #document wrapper
- ✅ fillForm: all fields filled + submit -&gt; success true
- ✅ fillForm: missing field -&gt; success false, skipped lists it
- ✅ fillForm: requested submit that does not happen -&gt; success false
- ✅ fillForm steps: success only if every step succeeded
- ✅ BrowserOptions.timeout is the default navigation timeout

</details>

<details>
<summary><b>firewall</b> (47): Prompt-injection firewall policy enforcement</summary>

- ✅ standard preset: submit/storage/cookies/script/session confirm, download deny, sensitive blocked
- ✅ strict preset denies script/storage/cookies/session and blocks private networks
- ✅ overrides merge over the preset; off disables everything
- ✅ typos and unknown values are rejected, the audit key cannot live in the file
- ✅ allow list: host + subdomains; everything else refused for navigation only
- ✅ pattern forms: \*.sub-only, path prefix, port ignored, case-insensitive
- ✅ block list applies to every request and wins over allow
- ✅ sensitive categories: email, banking, keyword, identity, console, admin path, metadata
- ✅ explicit allow overrides a sensitive match; private network and schemes
- ✅ monitor mode reports but does not throw
- ✅ catches the common attack phrasings
- ✅ ordinary page text produces no findings
- ✅ zero-width characters cannot split a payload past the scanner
- ✅ Unicode tag characters are decoded and scanned (ASCII smuggling)
- ✅ hidden markup: display:none, font-size:0, off-screen, aria-hidden, comment; visible text ignored
- ✅ redact: high-severity spans removed, wrapper with per-session nonce and warning
- ✅ forged delimiters inside page text are neutralised
- ✅ flag mode keeps text, monitor mode does not modify it, clean text has no warning
- ✅ allow / deny / confirm (approved, declined, no channel, async in sync call)
- ✅ monitor mode lets everything run and audits what would have been blocked
- ✅ chain verifies; modify / delete / reorder are detected
- ✅ HMAC chain needs the key; a reopened log continues the same chain
- ✅ limit: tail truncation passes verify; only a recorded head hash exposes it
- ✅ limit: a keyless chain can be rewritten consistently; an HMAC chain cannot without the key
- ✅ typed text, eval code and form values are redacted in the log
- ✅ allow list refuses other hosts before any request is sent
- ✅ redirect from an allowed host to a refused one is stopped at the hop
- ✅ block list also stops subresources and page fetch()
- ✅ firewall off: output unchanged (backward compatible)
- ✅ browse: content fenced, injection removed, hidden text reported, audited
- ✅ challenge page: Orbis' own handoff hint is not scanned as page text and sits outside the fence
- ✅ eval/cookies/storage need confirmation; no channel → refused with a policy message
- ✅ sensitive and non-allowlisted URLs are refused before loading
- ✅ click on a form submit button is &quot;submit&quot;; plain link click is &quot;interact&quot;
- ✅ MCP elicitation: client approves → runs; declines → refused (over the JSON-RPC wire)
- ✅ protocol negotiation: exact match, newest for unknown versions, form-mode elicitation only
- ✅ memora\_firewall status shows the policy and is never gated or wrapped
- ✅ audit file written by the MCP server verifies
- ✅ CDP Page.navigate → net::ERR\_BLOCKED\_BY\_ADMINISTRATOR; REST /orbis/goto → 403
- ✅ launch({ firewall }): domain rules, observe() fencing, submit confirmation
- ✅ launch() without firewall behaves as before
- ✅ orbis firewall scan: findings listed, exit 2 on high severity, 0 when clean
- ✅ orbis firewall verify: 0 on an intact log, 1 after tampering
- ✅ MCP stdio with --firewall: tool list has memora\_firewall, status over the wire
- ✅ allow list: direct navigation and redirect hop both refused
- ✅ --obey-robots still enforced in Chrome (moved to the same Fetch handler)
- ✅ block list stops subresources in Chrome too

</details>

<details>
<summary><b>submit-guard</b> (9): Form submission &amp; write-action guardrails</summary>

- ✅ native: select whose onchange posts the form is blocked when &quot;submit&quot; is denied
- ✅ native: checkbox whose onchange calls requestSubmit() is blocked too
- ✅ native: under &quot;confirm&quot; the person is asked; declined blocks, approved posts
- ✅ native: &quot;confirm&quot; with no confirmation channel fails closed
- ✅ native: &quot;submit&quot; allowed, or the firewall off: the post goes through without asking
- ✅ native: a GET form auto-submit and a select with no handler are plain interactions
- ✅ native: a blocked post is not retried in Chrome by --chrome-retry
- ✅ chrome: select whose onchange posts the form is blocked when &quot;submit&quot; is denied
- ❌ chrome: checkbox whose onchange calls requestSubmit() is blocked too

</details>

<details>
<summary><b>dataflow</b> (21): Cross-site taint &amp; data-flow guard</summary>

- ✅ site = registrable domain; shared hosting tenants and IPs are separate sites
- ✅ normalisation folds width, case, zero-width characters and whitespace
- ✅ text read on A and sent to B is a flow; to A itself it is not
- ✅ any script works the same (no word lists): Hindi, Japanese, mixed case
- ✅ short values, punctuation runs and text the destination also shows are not flows
- ✅ URLs: query, fragment and path carry values; following a shown link is not a flow
- ✅ several-site output (search results, tab list) matches any destination
- ✅ long values (eval code) are sampled and still caught; memory cap drops oldest text
- ✅ a single long word (a topic in a URL path, a search term) is not a flow; copied phrases and codes are
- ✅ a large non-Latin history keeps checks fast; a copied run is still found in it
- ✅ an approval covers that value between those two sites only
- ✅ presets confirm cross-site flows; off allows; settings are validated
- ✅ gate: page text is tracked through processContent; deny, monitor, confirm and audit
- ✅ typing text read on site A into site B asks the person; declined → refused, nothing typed
- ✅ approved once: typed; the same value again is not asked twice
- ✅ text both sites show, and the agent's own words, type without a prompt
- ✅ fill\_form and a navigation URL carrying site A text are gated; the URL is never requested
- ✅ dataFlow.crossSite &quot;allow&quot; turns the guard off; firewall status shows the setting
- ✅ OrbisAgent: observe() on A, then act/fillForm/goto on B ask; selectOption (sync) too
- ✅ OrbisAgent.newTab: a URL the firewall refuses leaves no tab and keeps the current page
- ✅ tool modules declare sinks (flowSink); the server gates them like built-in tools

</details>

<details>
<summary><b>challenge</b> (33): CAPTCHA/WAF/429 challenge detection</summary>

- ✅ Cloudflare cf-mitigated header → interstitial, high
- ✅ Cloudflare 503 with \_cf\_chl\_opt (no header) → interstitial
- ✅ Cloudflare 1020 error page → blocked
- ✅ AWS WAF header → interstitial
- ✅ DataDome 403 with captcha-delivery → interstitial
- ✅ PerimeterX px-captcha → interstitial
- ✅ Imperva incident page → blocked
- ✅ Akamai Access Denied + Reference # → blocked
- ✅ 429 → rate\_limited with Retry-After
- ✅ reCAPTCHA v2 widget → captcha, not blocking
- ✅ reCAPTCHA v3 (render=&lt;sitekey&gt;) → passive
- ✅ hCaptcha widget → captcha
- ✅ Turnstile widget → captcha
- ✅ normal Cloudflare page with jsd beacon → null
- ✅ app's own 403 (no vendor markers) → null
- ✅ blog post mentioning Cloudflare / &quot;Just a moment&quot; → null
- ✅ 503 maintenance page → null
- ✅ Retry-After HTTP-date parses to seconds
- ✅ blocking signal pauses the host, other hosts unaffected
- ✅ non-blocking signal and disabled cooldown record nothing
- ✅ blocking challenge: scripts skipped, signal set, host paused
- ✅ 429 uses Retry-After for the pause
- ✅ embedded widget: page loads normally, no pause
- ✅ MCP memora\_browse returns CHALLENGE block instead of content
- ✅ stop: blocking challenge throws ChallengeDetectedError with the signal
- ✅ stop: embedded widget does not throw
- ✅ stop: MCP tool call returns the challenge as an error
- ✅ CDP: Page.navigate maps stop → ERR\_BLOCKED\_BY\_RESPONSE, cooldown → ERR\_BLOCKED\_BY\_CLIENT
- ✅ MCP stdio: each response ends with a real newline (clients split on \n)
- ✅ REST /orbis/goto: report → 200 + challenge, cooldown → 429 + Retry-After
- ✅ REST /orbis/goto: stop → 409 ERR\_CHALLENGE\_DETECTED
- ✅ Python SDK: snapshot.challenge, ChallengeDetectedError, ChallengeCooldownError
- ✅ unavailable: reports the reason, opens nothing

</details>

<details>
<summary><b>robots</b> (14): RFC 9309 robots.txt compliance</summary>

- ✅ no matching rule → allowed
- ✅ longest match wins, allow wins ties
- ✅ &quot;\*&quot; wildcard and &quot;$&quot; end anchor
- ✅ query string is part of the matched path
- ✅ agent groups: case-insensitive, merged, fall back to &quot;\*&quot;
- ✅ empty Disallow, comments, unknown keys and /robots.txt
- ✅ percent-encoding is normalised
- ✅ allowed page loads, disallowed page throws RobotsBlockedError
- ✅ singleflight: 20 concurrent pages fetch robots.txt once per session
- ✅ redirect into a disallowed path is blocked before it is requested
- ✅ page fetch() to a disallowed URL is blocked
- ✅ robots.txt 404 → everything allowed; 500 → everything blocked
- ✅ without --obey-robots nothing is checked
- ✅ CDP: Page.navigate reports net::ERR\_BLOCKED\_BY\_CLIENT like Chrome

</details>

<details>
<summary><b>proxy</b> (28): HTTP/HTTPS/SOCKS5 proxy routing</summary>

- ✅ page loads directly
- ✅ no proxy traffic
- ✅ page loads through proxy
- ✅ proxy saw the request
- ✅ authenticated request succeeds
- ✅ proxy received Basic credentials
- ✅ navigation rejected
- ✅ error mentions proxy auth (407)
- ✅ bearer-authenticated request succeeds
- ✅ proxy received Bearer token
- ✅ page loads through SOCKS5
- ✅ SOCKS5 auth + CONNECT seen
- ✅ exact host
- ✅ subdomain via leading dot
- ✅ wildcard
- ✅ port-specific rule
- ✅ non-matching host is proxied
- ✅ bypassed host skips the proxy
- ✅ in-page fetch() resolved
- ✅ in-page fetch() went through proxy
- ✅ redirect followed
- ✅ cookie from 302 hop sent to the next hop
- ✅ custom header sent
- ✅ user agent override
- ✅ CLI exits 0
- ✅ CLI output came from target
- ✅ CLI request went through proxy
- ✅ CLI rejects unsupported proxy scheme

</details>

<details>
<summary><b>open-cdp</b> (3): Chrome DevTools Protocol compliance</summary>

- ✅ Playwright addCookies / cookies / clearCookies
- ✅ REST wrong method returns 405 (no hang)
- ✅ /json/new?&lt;url&gt; navigates the new page

</details>

<details>
<summary><b>open-webdriver</b> (8): W3C WebDriver protocol compliance</summary>

- ✅ POST /session without key -&gt; 401
- ✅ wrong key -&gt; 401
- ✅ cross-site browser request -&gt; 403
- ✅ x-api-key and Bearer and ?apiKey accepted
- ✅ selenium with Basic auth URL creates session and loads page
- ✅ no key configured -&gt; no auth required
- ✅ sessionIdleTimeoutMs 1000 closes idle session
- ✅ CLI --help lists --session-idle-timeout

</details>

<details>
<summary><b>selenium</b> (25): Selenium WebDriver end-to-end checks</summary>

- ✅ test\_login: submit form, wait for Logout link
- ✅ test\_js\_rendered\_quotes: 10 quotes injected by JavaScript
- ✅ title, url, back/forward/refresh
- ✅ window.location redirect from page script
- ✅ css, id, name, class, tag, xpath, link text
- ✅ missing element raises NoSuchElementError
- ✅ invalid selector raises InvalidSelectorError
- ✅ isDisplayed / isEnabled / getAttribute / getCssValue
- ✅ inline onclick and addEventListener handlers run on click
- ✅ clicking hidden element raises ElementNotInteractableError
- ✅ checkbox, radio, select, textarea, then POST form
- ✅ Enter key submits a GET form
- ✅ Actions API: move + click and keyboard typing
- ✅ stale element after navigation raises StaleElementReferenceError
- ✅ explicit wait for element added by setTimeout
- ✅ implicit wait is honoured
- ✅ executeScript with element args and element results
- ✅ executeAsyncScript
- ✅ script errors raise JavascriptError
- ✅ cookies: add, get, delete
- ✅ login session cookie visible to Selenium
- ✅ new tab, switch, close
- ✅ screenshot returns PNG data
- ✅ parallel sessions are isolated (cookies)
- ✅ W3C proxy capability routes the session through the proxy

</details>

<details>
<summary><b>open-mcp</b> (8): MCP tool discovery &amp; invocation checks</summary>

- ✅ memora\_eval awaits a promise and returns the plain value
- ✅ memora\_eval returns strings as-is and objects as pretty JSON
- ✅ memora\_eval reports thrown and rejected errors as tool errors
- ✅ memora\_eval times out on a promise that never settles
- ✅ memora\_diff after memora\_act shows the change
- ✅ memora\_diff after memora\_fill\_form shows the change
- ✅ action IDs from memora\_act reply still resolve
- ✅ tools/list has no unmeasured &quot;95%&quot; claim

</details>

<details>
<summary><b>daemon</b> (9): Persistent shell session daemon</summary>

- ✅ open auto-starts the daemon and prints the page; state file is private
- ✅ page, refs and field values persist across commands
- ✅ tool errors exit 1; bad JSON and bad session names are refused
- ✅ a wrong token is refused
- ✅ sessions are separate browsers; status and list show them
- ✅ firewall confirm: a non-interactive client declines; an approving client lets it run
- ✅ two commands starting the same session at once start one daemon
- ✅ daemon status and list mask secret flag values
- ✅ stop removes the session; idle timeout stops a daemon by itself

</details>

<details>
<summary><b>a2a</b> (10): A2A 1.0 agent server protocol</summary>

- ✅ Agent Card: 1.0 fields, JSONRPC interface, bearer scheme, one skill per tool
- ✅ JSON-RPC needs the bearer token
- ✅ SendMessage with a data part runs the tool; the reply is a ROLE\_AGENT message with a contextId
- ✅ the same contextId is the same browser; a new context is a new browser
- ✅ bad requests: no tool, unknown skill, bad args, missing message
- ✅ task, streaming and unknown methods answer with the spec error codes
- ✅ firewall &quot;confirm&quot; actions are refused over A2A (nobody to ask)
- ✅ maxSessions: the least recently used context is closed
- ✅ concurrent first messages of a context share one session; a session that failed to start is retried
- ✅ orbis a2a CLI: serves the card; refuses a public address without ORBIS\_A2A\_TOKEN

</details>

<details>
<summary><b>qa</b> (13): Accessibility audit, Web Vitals &amp; visual regression</summary>

- ✅ RGBA encode → decode round trip
- ✅ decoder: RGB with every filter type, palette 4-bit with tRNS, grayscale
- ✅ diff: identical → 0 changed; small change → count and box; tiny shade change under threshold ignored; size change
- ✅ a broken page triggers each rule with its WCAG criterion and impact
- ✅ a correct page in Hindi passes: names come from markup, not words
- ✅ Web Vitals ratings follow the published thresholds
- ✅ tools are listed and memora\_a11y audits the loaded page
- ✅ memora\_vitals on native explains that Chrome is needed
- ✅ memora\_visual validates names and needs a baseline before compare
- ✅ with the firewall on, a11y output is fenced as page content and baseline needs approval
- ✅ contrast is measured: pale text fails, dark text passes
- ✅ Web Vitals: FCP, LCP, CLS and TTFB are measured and rated
- ✅ visual: baseline, unchanged compare passes, changed page fails with the changed area

</details>

<details>
<summary><b>screenshots</b> (4): On-demand screenshot rendering across surfaces</summary>

- ✅ library: page.screenshot() page / element / jpeg
- ✅ Selenium: driver.takeScreenshot() and element.takeScreenshot()
- ✅ MCP (native engine): memora\_screenshot
- ✅ CDP Page.captureScreenshot (Puppeteer path)

</details>

<details>
<summary><b>uploads</b> (10): File upload via SDK/CDP/Selenium/FormData</summary>

- ✅ setInputFiles + multipart submit (binary-safe)
- ✅ empty selection sends empty part; multiple/non-file rejected
- ✅ multiple files (path + buffer payload)
- ✅ urlencoded form sends file name
- ✅ page JS: DataTransfer, new FormData(form), fetch upload
- ✅ CDP DOM.setFileInputFiles (Puppeteer path) + Playwright submit
- ✅ CDP rejects non-file input
- ✅ Playwright locator.setInputFiles(path)
- ✅ Playwright locator.setInputFiles(buffers, multiple)
- ✅ tagName uppercase, localName lowercase

</details>

<details>
<summary><b>failure-snapshot</b> (8): Script-free HTML+CSS failure snapshot artifacts</summary>

- ✅ recording off: no snapshot work
- ✅ failure snapshot: HTML+CSS inlined, scripts/handlers stripped, saved at failure time
- ✅ failure hook: retry outcome recorded; success reported as engine gap
- ✅ snapshot truncated at the size cap
- ✅ replay payload safely embedded
- ✅ real Chrome retry: missing element fails, existing element passes
- ✅ Playwright page.screenshot(): real 1280x720 PNG; Orbis.captureDomSnapshot over CDP
- ✅ Playwright trace snapshot streamer runs on Memora DOM (NamedNodeMap, baseURI, doctype, ownerDocument)

</details>

<details>
<summary><b>cookie-ws</b> (11): document.cookie &amp; WebSocket support</summary>

- ✅ document.cookie read/write, HttpOnly hidden but still sent
- ✅ HttpOnly cookies protected from scripts
- ✅ Max-Age=0 deletes; Path scoping respected
- ✅ Secure cookies only from secure origins
- ✅ about:blank: empty, writes ignored
- ✅ WebSocket: relative URL, subprotocol, echo, handshake cookies/Origin/UA
- ✅ binary frames (arraybuffer)
- ✅ listener exception contained and reported
- ✅ browser-compatible errors (bad scheme, fragment, send while CONNECTING)
- ✅ open sockets closed when the page navigates
- ✅ firewall domain rules block WebSocket targets

</details>

<details>
<summary><b>phase1-mcp</b> (24): Phase 1 MCP tests</summary>

- ✅ tools/list has every new tool with its parameters; memora\_act lists all action types
- ✅ per-type validation gives clear errors and never reaches the engine
- ✅ arguments map onto act(target, type, text, ActOptions)
- ✅ memora\_navigate: back / forward return the new view and reset the diff baseline; reload delegates
- ✅ memora\_tabs: list / new / switch / close
- ✅ memora\_wait: spec mapping, validation, failure is an error
- ✅ memora\_dialog: status lists dialogs, policy sets accept / dismiss
- ✅ memora\_emulate: options mapping, resolved state, device list
- ✅ memora\_download / memora\_pdf / memora\_screenshot map their options
- ✅ classify(): capability of every new tool and act variant
- ✅ memora\_tabs switch is checked against the destination tab URL
- ✅ download from a submit button needs both gates; memora\_pdf is gated as download
- ✅ standard preset: download denied, upload / Enter-submit / wait-function need a confirmation that is not available
- ✅ confirm handler sees an accurate summary for an upload; approved upload runs
- ✅ page-changing new tools trigger the hidden-HTML rescan
- ✅ page output is masked; screenshots exempt; off by default
- ✅ placeholders typed back are restored before reaching the engine; stable across calls
- ✅ masking works with the firewall on, and the audit log keeps the placeholder
- ✅ error messages are masked, in the reply and in the audit log
- ✅ memora\_wait value and memora\_download url are unmasked
- ✅ engine trace masking is switched on and shares the server masker (no second placeholder set)
- ✅ Chrome options with --engine native are refused
- ✅ parseAgentBrowserOptions: Chrome flags imply the chrome engine
- ✅ parseAgentBrowserOptions: emulation flags

</details>

<details>
<summary><b>phase1-native</b> (26): Phase 1 native engine tests</summary>

- ✅ click fires pointer/mouse/focus/click in order, with modifier and button flags
- ✅ dblclick: two clicks then dblclick; rightclick: button 2 + contextmenu
- ✅ hover fires over/enter/move
- ✅ focus sets activeElement and fires focus/focusin
- ✅ type replaces key by key; fill replaces with beforeinput/input/change
- ✅ press: characters, Shift, Backspace, Control+A, Tab focus move, Enter submits
- ✅ select by value, by label, and multiple
- ✅ check/uncheck toggle only when needed (via click); radio uncheck errors
- ✅ scroll: element and window positions, wheel + scroll events
- ✅ upload sets files and fires input/change
- ✅ drag: dragstart/dragenter/dragover/drop/dragend with a shared DataTransfer
- ✅ goBack / goForward move through history; moved=false at the ends
- ✅ window.open and target=\_blank open tabs; list/switch/close
- ✅ selector (visible/attached/detached/hidden), text, url (substring/glob/regex), function, time
- ✅ load / domcontentloaded / networkidle
- ✅ timeouts return ok:false with a detail instead of throwing
- ✅ alert/confirm/prompt under accept and dismiss are answered and recorded
- ✅ defaults, viewport, matchMedia width/dark + change listener
- ✅ locale: navigator.language, Intl default, Accept-Language header
- ✅ timezone: getTimezoneOffset, local getters, constructor, Intl and toString
- ✅ geolocation: position, watch updates, PERMISSION\_DENIED when null
- ✅ offline: fetch fails, navigation fails, onLine + offline/online events
- ✅ device &quot;iPhone 15&quot;: viewport, UA (page + network), touch, coarse pointer
- ✅ download by URL and by target: raw bytes, server filename, no overwrite
- ✅ pdf of a served PDF document is byte-equal to the original
- ✅ fullPage screenshot and element screenshot (PNG); print-to-PDF of an HTML page

</details>

<details>
<summary><b>phase1-chrome</b> (16): Phase 1 Chrome engine tests</summary>

- ✅ act: click options, dblclick, rightclick, hover, focus, press, fill, type, select, check, upload, drag
- ✅ act scroll: page by direction, element into view, element by amount
- ✅ goBack / goForward, moved=false at either end
- ✅ tabs: target=\_blank and window.open become tabs; switch and close; never zero tabs
- ✅ wait: selector, @id, text, url (substring, glob, regex), load, function, time, timeout
- ✅ dialogs: accept by default, prompt text, dismiss policy, records and logs
- ✅ emulate: viewport, device, locale, timezone, geolocation, color scheme, offline; new tabs inherit
- ✅ constructor emulation applies on launch
- ✅ download: by URL (Content-Disposition, no overwrite) and by clicking a link; plain clicks are captured
- ✅ pdf: print an HTML page (default path), save the original of a shown PDF
- ✅ output paths: escapes are refused, existing files are never replaced
- ✅ tab changes forget @ids of the previous tab; shown documents survive switching away and back
- ✅ firewall: redirect hops of download/document fetches and popups are checked; recycle keeps one browser
- ✅ screenshot: fullPage taller than the viewport, element target, jpeg
- ✅ userDataDir: a persistent profile keeps cookies across restarts
- ✅ cdpUrl: attach to a running Chrome; the user's tabs are untouched; close() leaves it running

</details>

<details>
<summary><b>phase1-e2e</b> (112): Phase 1 E2E tests</summary>

- ✅ \[native\] tools/list exposes every Phase 1 tool
- ✅ \[native\] login: fill user/pass, press Enter in password submits the form
- ✅ \[native\] login: action IDs from the browse Action Map drive the flow
- ✅ \[native\] wizard: select/check/uncheck, next, back, forward, upload, finish
- ✅ \[native\] navigate: back at the start of history says so; reload works
- ✅ \[native\] tabs: popup from click opens a tab; switch, act, close, keep working in the opener
- ✅ \[native\] tabs: switch reply shows the popup page loaded (not about:blank)
- ✅ \[native\] tabs: switching to a missing id and closing a missing id are clear errors
- ✅ \[native\] tabs: closing the last tab leaves one blank tab that still works
- ✅ \[native\] wait: SPA content after 1.5s via text, selector and url; act right after
- ✅ \[native\] wait: timeouts are tool errors and return in time
- ✅ \[native\] dialogs: default accept; confirm/prompt return values seen by the page
- ✅ \[native\] dialogs: dismiss policy -&gt; confirm false, prompt null; promptText with dismiss refused
- ✅ \[native\] dialogs: a dialog raised by memora\_eval is answered too (no hang)
- ✅ \[native\] download by URL and by link click land in ORBIS\_OUTPUT\_DIR
- ✅ \[native\] download: hostile Content-Disposition and filename stay inside the output dir
- ✅ \[native\] download/pdf: ../ and absolute paths outside the output dir are refused
- ✅ \[native\] pdf of an HTML page and full-page screenshot
- ✅ \[native\] drag &amp; drop (HTML5 DataTransfer)
- ✅ \[native\] hover menu (JS mouseenter) then click the revealed item
- ✅ \[native\] keyboard: Control+A then Backspace clears; Tab / Shift+Tab focus order; Control+K shortcut
- ✅ \[native\] type vs fill: type appends? fill replaces; unicode text round-trips
- ✅ \[native\] scroll: page scroll down loads more infinite-list items
- ✅ \[native\] JS-driven form submit (form.submit / requestSubmit / document.forms)
- ✅ \[native\] errors: unknown actionId, bad type combos, missing params
- ✅ \[native\] errors: unknown actionId fails fast (&lt; 10s), names the id
- ✅ \[native\] errors: invalid wait / emulate / navigate args
- ✅ \[native\] adversarial: weird URLs are refused or handled without crashing the server
- ✅ \[native\] browse right after a failed navigation works
- ✅ \[native\] adversarial: file:// URL must not expose local files to the agent
- ✅ \[native\] adversarial: huge page (20k rows) browses in time with the full content and every action
- ✅ \[native\] adversarial: 12 tool calls sent at once all answer with the right ids, in order
- ✅ \[native\] adversarial: malformed JSON-RPC lines get errors, server survives
- ✅ \[native\] emulate via tool: locale/timezone/viewport/colorScheme/headers seen by page JS and server
- ✅ \[native\] emulate via tool: geolocation visible to the page
- ✅ \[native\] emulate via tool: device iPhone 15 -&gt; UA in page and request headers, touch
- ✅ \[native\] emulate via tool: offline blocks navigation, back online works
- ✅ \[native\] emulate: new tabs inherit the emulation
- ✅ \[native\] emulate listDevices returns device names
- ✅ \[native\] emulation flags: page JS and Accept-Language reflect --locale/--timezone/--viewport/--color-scheme/--geolocation
- ✅ \[native\] emulation flags: tool can override a flag value later
- ✅ \[native\] emulation flags: --device Pixel 7 UA in request headers and page
- ✅ \[native\] mask-pii: email/phone/card masked in browse, html, extract, eval, inspect
- ✅ \[native\] mask-pii: agent types a placeholder back; the page and server get the real value
- ✅ \[native\] mask-pii: placeholder embedded in text and in memora\_fill\_form is restored
- ✅ \[native\] mask-pii: memora\_wait text with a placeholder matches the real text
- ✅ \[native\] mask-pii: dialog messages and console logs are masked
- ✅ \[native\] firewall standard (no elicitation): fill is allowed, Enter-submit is refused, no POST sent
- ✅ \[native\] firewall standard: click submit / dblclick submit / type &quot;\n&quot; / press Enter without target / upload / download / eval / pdf are gated
- ✅ \[native\] firewall standard: harmless actions still run (hover, focus, Tab, scroll, select, navigate back, tabs, wait text, dialog status)
- ✅ \[native\] firewall standard: a select whose onchange posts the form is held by the submit gate
- ✅ \[native\] firewall standard: firewall status and audit list the refused submit
- ✅ \[native\] firewall standard (elicitation accept): Enter-submit runs and the user saw a summary
- ✅ \[native\] firewall standard (elicitation decline): Enter-submit is refused and the user saw a summary
- ✅ \[native\] bad CLI flags exit non-zero with a message
- ✅ \[chrome\] tools/list exposes every Phase 1 tool
- ✅ \[chrome\] login: fill user/pass, press Enter in password submits the form
- ✅ \[chrome\] login: action IDs from the browse Action Map drive the flow
- ✅ \[chrome\] wizard: select/check/uncheck, next, back, forward, upload, finish
- ✅ \[chrome\] navigate: back at the start of history says so; reload works
- ✅ \[chrome\] tabs: popup from click opens a tab; switch, act, close, keep working in the opener
- ✅ \[chrome\] tabs: switch reply shows the popup page loaded (not about:blank)
- ✅ \[chrome\] tabs: switching to a missing id and closing a missing id are clear errors
- ✅ \[chrome\] tabs: closing the last tab leaves one blank tab that still works
- ✅ \[chrome\] wait: SPA content after 1.5s via text, selector and url; act right after
- ❌ \[chrome\] wait: timeouts are tool errors and return in time
- ✅ \[chrome\] dialogs: default accept; confirm/prompt return values seen by the page
- ✅ \[chrome\] dialogs: dismiss policy -&gt; confirm false, prompt null; promptText with dismiss refused
- ✅ \[chrome\] dialogs: a dialog raised by memora\_eval is answered too (no hang)
- ✅ \[chrome\] download by URL and by link click land in ORBIS\_OUTPUT\_DIR
- ✅ \[chrome\] download: hostile Content-Disposition and filename stay inside the output dir
- ✅ \[chrome\] download/pdf: ../ and absolute paths outside the output dir are refused
- ✅ \[chrome\] pdf of an HTML page and full-page screenshot
- ✅ \[chrome\] drag &amp; drop (HTML5 DataTransfer)
- ✅ \[chrome\] hover menu (JS mouseenter) then click the revealed item
- ✅ \[chrome\] keyboard: Control+A then Backspace clears; Tab / Shift+Tab focus order; Control+K shortcut
- ✅ \[chrome\] type vs fill: type appends? fill replaces; unicode text round-trips
- ✅ \[chrome\] scroll: page scroll down loads more infinite-list items
- ✅ \[chrome\] JS-driven form submit (form.submit / requestSubmit / document.forms)
- ✅ \[chrome\] errors: unknown actionId, bad type combos, missing params
- ✅ \[chrome\] errors: unknown actionId fails fast (&lt; 10s), names the id
- ✅ \[chrome\] errors: invalid wait / emulate / navigate args
- ✅ \[chrome\] adversarial: weird URLs are refused or handled without crashing the server
- ✅ \[chrome\] browse right after a failed navigation works
- ✅ \[chrome\] adversarial: file:// URL must not expose local files to the agent
- ✅ \[chrome\] adversarial: huge page (20k rows) browses in time with the full content and every action
- ✅ \[chrome\] adversarial: 12 tool calls sent at once all answer with the right ids, in order
- ✅ \[chrome\] adversarial: malformed JSON-RPC lines get errors, server survives
- ✅ \[chrome\] emulate via tool: locale/timezone/viewport/colorScheme/headers seen by page JS and server
- ✅ \[chrome\] emulate via tool: geolocation visible to the page
- ✅ \[chrome\] emulate via tool: device iPhone 15 -&gt; UA in page and request headers, touch
- ✅ \[chrome\] emulate via tool: offline blocks navigation, back online works
- ✅ \[chrome\] emulate: new tabs inherit the emulation
- ✅ \[chrome\] emulate listDevices returns device names
- ✅ \[chrome\] server exits when the client closes stdin
- ✅ \[chrome\] emulation flags: page JS and Accept-Language reflect --locale/--timezone/--viewport/--color-scheme/--geolocation
- ✅ \[chrome\] emulation flags: tool can override a flag value later
- ✅ \[chrome\] emulation flags: --device Pixel 7 UA in request headers and page
- ✅ \[chrome\] mask-pii: email/phone/card masked in browse, html, extract, eval, inspect
- ✅ \[chrome\] mask-pii: agent types a placeholder back; the page and server get the real value
- ✅ \[chrome\] mask-pii: placeholder embedded in text and in memora\_fill\_form is restored
- ✅ \[chrome\] mask-pii: memora\_wait text with a placeholder matches the real text
- ✅ \[chrome\] mask-pii: dialog messages and console logs are masked
- ✅ \[chrome\] firewall standard (no elicitation): fill is allowed, Enter-submit is refused, no POST sent
- ✅ \[chrome\] firewall standard: click submit / dblclick submit / type &quot;\n&quot; / press Enter without target / upload / download / eval / pdf are gated
- ✅ \[chrome\] firewall standard: harmless actions still run (hover, focus, Tab, scroll, select, navigate back, tabs, wait text, dialog status)
- ✅ \[chrome\] firewall standard: a select whose onchange posts the form is held by the submit gate
- ✅ \[chrome\] firewall standard: firewall status and audit list the refused submit
- ✅ \[chrome\] firewall standard (elicitation accept): Enter-submit runs and the user saw a summary
- ✅ \[chrome\] firewall standard (elicitation decline): Enter-submit is refused and the user saw a summary
- ✅ \[chrome\] bad CLI flags exit non-zero with a message
- ❌ wait: timeouts are tool errors and return in time

</details>

<details>
<summary><b>phase2-units</b> (6): Phase 2 unit tests</summary>

- ✅ RefRegistry keeps ids for the same nodes and for re-parsed equivalent elements
- ✅ SnapshotView: full first, then delta (added / changed / removed / content), full again on a new document
- ✅ NetworkMonitor: filters, latest mock wins, method filter, regex / glob / substring patterns
- ✅ redaction and HAR 1.2: credential headers hidden unless asked; request bodies only with bodies
- ✅ action cache: fingerprints match moved elements, parameters, secrets, names
- ✅ engine fallback: structural app-shell signals, challenges, registrable domains

</details>

<details>
<summary><b>phase2-mcp-native</b> (18): Phase 2 MCP native tests</summary>

- ✅ tools/list has the Phase 2 tools and snapshot options
- ✅ browse returns a full view with iframe content (same- and cross-origin) and a token footer
- ✅ memora\_frames lists both iframes with parent and cross-origin flag
- ✅ @ids are stable across snapshots and when elements are inserted before them
- ✅ memora\_act replies with a delta (changed content, savings in the footer); earlier ids still work
- ✅ memora\_act works inside a same-origin iframe and a cross-origin iframe by @id
- ✅ snapshot options: interactiveOnly, selector, compact, maxDepth
- ✅ network log lists the page fetch with status, type, size and timing; secrets are redacted
- ✅ mock fulfils matching requests, abort fails them, unmock restores the network
- ✅ har writes a HAR 1.2 file in the output folder, redacted, and refuses paths outside it
- ✅ memora\_cache records a login with fingerprints; password values are never stored
- ✅ replay needs the secret parameter, then runs without the model
- ✅ replay self-heals when elements moved and got other @ids
- ✅ replay stops with the page snapshot when an element cannot be found
- ✅ compile writes a parameterised TypeScript and JSON skill without the password
- ✅ classification: network log/clear read, mock/unmock script, har download; cache stop session, compile download
- ✅ replay steps are gated by the firewall like live calls
- ✅ a ToolModule that changes the page (no page content output) gets the page rescanned

</details>

<details>
<summary><b>phase2-mcp-chrome</b> (18): Phase 2 MCP chrome tests</summary>

- ✅ tools/list has the Phase 2 tools and snapshot options
- ✅ browse returns a full view with iframe content (same- and cross-origin) and a token footer
- ✅ memora\_frames lists both iframes with parent and cross-origin flag
- ✅ @ids are stable across snapshots and when elements are inserted before them
- ✅ memora\_act replies with a delta (changed content, savings in the footer); earlier ids still work
- ✅ memora\_act works inside a same-origin iframe and a cross-origin iframe by @id
- ✅ snapshot options: interactiveOnly, selector, compact, maxDepth
- ✅ network log lists the page fetch with status, type, size and timing; secrets are redacted
- ✅ mock fulfils matching requests, abort fails them, unmock restores the network
- ✅ har writes a HAR 1.2 file in the output folder, redacted, and refuses paths outside it
- ✅ memora\_cache records a login with fingerprints; password values are never stored
- ✅ replay needs the secret parameter, then runs without the model
- ✅ replay self-heals when elements moved and got other @ids
- ✅ replay stops with the page snapshot when an element cannot be found
- ✅ compile writes a parameterised TypeScript and JSON skill without the password
- ✅ classification: network log/clear read, mock/unmock script, har download; cache stop session, compile download
- ✅ replay steps are gated by the firewall like live calls
- ✅ a ToolModule that changes the page (no page content output) gets the page rescanned

</details>

<details>
<summary><b>phase2-fallback</b> (6): Phase 2 engine fallback tests</summary>

- ✅ auto starts native; a server-rendered page stays native and is remembered
- ✅ an app shell is re-run in Chrome with the cookies, and Chrome is remembered for the domain
- ✅ a new domain starts native again; actions work on whichever engine is active
- ✅ memora\_engine use switches now, reloads the page and remembers the choice
- ✅ the remembered engine is used directly by a new server (engine-cache.json)
- ✅ with a fixed engine, memora\_engine reports it and refuses to switch

</details>

<details>
<summary><b>phase3-webbotauth</b> (11): Phase 3 Web Bot Auth tests</summary>

- ✅ JWK thumbprint of the RFC 9421 key matches the draft keyid (RFC 8037 A.3)
- ✅ RFC 7638 §3.1 RSA thumbprint example
- ✅ draft Appendix E.2.1 vector: signature base and signature reproduce exactly
- ✅ draft Appendix E.2.1 vector verifies; tampering is rejected
- ✅ draft Appendix E.2.2 legacy sf-string Signature-Agent verifies
- ✅ draft Appendix E.2.3 signed directory response reproduces exactly
- ✅ signer: expiry, nonce, extra components, price headers covered, foreign Signature-Agent members kept
- ✅ key rotation: directory publishes old and new, signer uses newest valid
- ✅ directory handler over node:http, fetched and proof-checked
- ✅ verifier ignores signatures with another tag and rejects unknown keys
- ✅ structured-field dictionary round-trip

</details>

<details>
<summary><b>phase3-webmcp</b> (14): Phase 3 WebMCP tests</summary>

- ✅ native: before the shim the page sees no WebMCP
- ✅ native: shim installs spec-shaped APIs once
- ✅ native: duplicate names are rejected, toolchange fires, abort unregisters
- ✅ native: discovery lists exposed tools with schemas and annotations
- ✅ native: calls run the page's code and return parsed JSON
- ✅ native: memora\_webmcp tool module (list → read, call → interact/submit)
- ✅ native: addInitScript puts the shim in the page and its iframe before their scripts
- ✅ chrome: before the shim the page sees no WebMCP
- ✅ chrome: shim installs spec-shaped APIs once
- ✅ chrome: duplicate names are rejected, toolchange fires, abort unregisters
- ✅ chrome: discovery lists exposed tools with schemas and annotations
- ✅ chrome: calls run the page's code and return parsed JSON
- ✅ chrome: memora\_webmcp tool module (list → read, call → interact/submit)
- ✅ chrome: addInitScript puts the shim in the page and its iframe before their scripts

</details>

<details>
<summary><b>phase3-login</b> (22): Phase 3 login flow tests</summary>

- ✅ RFC 4226 Appendix D HOTP vectors
- ✅ RFC 6238 Appendix B TOTP vectors (SHA1, SHA256, SHA512, 8 digits)
- ✅ base32 round trip and otpauth:// parsing
- ✅ AES-256-GCM + scrypt file: round trip, wrong passphrase and tampering rejected
- ✅ file provider stores entries encrypted, with origin bindings
- ✅ env provider only reaches prefixed variables
- ✅ command provider runs without a shell and hides CLI output on failure
- ✅ origin binding is enforced, unbound refs refused by default
- ✅ redactor scrubs raw, URL-encoded, JSON-escaped and base64 forms
- ✅ code extraction: default digits, custom pattern, sender filter
- ✅ file inbox ignores codes already in the file and picks up the appended one
- ✅ HTTP inbox polls JSON messages and honours &quot;from&quot;
- ✅ memora\_vault\_fill fills username/password; output is masked
- ✅ page content echoing the secret comes back redacted (WebMCP output)
- ✅ memora\_totp fills the current code; without actionId no code is returned
- ✅ memora\_otp waits for the inbox and fills the code
- ✅ listing refs shows names and bindings only; unbound / foreign refs fail without leaking
- ✅ fillSecret hook is preferred when the engine has it
- ✅ classification: fills are interact + session; listing is read
- ✅ no secret in any output or log line
- ✅ memora\_passkey on the native engine explains it needs Chrome
- ✅ enable → site registers a discoverable passkey → list → sign in → remove

</details>

<details>
<summary><b>phase3-live</b> (7): Phase 3 live view tests</summary>

- ✅ token required, wrong Host refused, viewer + status + frame + MJPEG served
- ✅ viewer input maps to CDP Input events
- ✅ frames saved under &lt;output&gt;/video/&lt;name&gt;/, HTML replay without ffmpeg
- ✅ a failing ffmpeg falls back to the HTML replay
- ✅ memora\_live start (take-over) → frames stream → clicks and keys reach the page
- ✅ memora\_record\_video on Chrome while live view runs, then both stop
- ✅ memora\_live on native streams screenshots; take-over is reported as unavailable

</details>

<details>
<summary><b>phase3-payments</b> (10): Phase 3 payments guard tests</summary>

- ✅ x402 v2 spec example header → structured PaymentRequired
- ✅ x402 v1 body (maxAmountRequired) and non-402 responses
- ✅ Cloudflare pay-per-crawl headers, errors and settlement
- ✅ disabled / missing policy refuses everything
- ✅ per-request, per-day, payee, network and scheme rules
- ✅ x402: quote, approval, PAYMENT-SIGNATURE retry, settlement and receipt
- ✅ declined approval pays nothing; no approver configured refuses
- ✅ pay per crawl: signed request, crawler-exact-price covered by the signature, daily cap
- ✅ fake signer never sends crawl prices to non-local hosts
- ❌ intent mandate shape, checks and JWS signing

</details>

<details>
<summary><b>phase3-mcp</b> (3): Phase 3 MCP tests</summary>

- ✅ tools/list includes the Phase 3 tools
- ✅ WebMCP list runs without confirmation; a state-changing call is confirmed
- ✅ vault fill asks for the credential use and never shows the value

</details>

<details>
<summary><b>phase3-e2e</b> (11): Phase 3 E2E tests</summary>

- ✅ native: every request is signed (redirect hop, subresources, fetch(), cross-site iframe) and verifies
- ✅ native: signing coexists with network mocks (mocked requests never leave; the rest still verify)
- ✅ native: WebMCP tools registered at page load are listed and called via tools/call
- ✅ native: vault fill puts the secret in the page, never in output, trace, HAR or cache
- ✅ native: 402 → quote → pay needs a person's approval; paid page comes back wrapped
- ✅ chrome: every request is signed (redirect hop, subresources, fetch(), cross-site iframe) and verifies
- ✅ chrome: signing coexists with network mocks (mocked requests never leave; the rest still verify)
- ✅ chrome: WebMCP tools registered at page load are listed and called via tools/call
- ✅ chrome: vault fill puts the secret in the page, never in output, trace, HAR or cache
- ✅ chrome: 402 → quote → pay needs a person's approval; paid page comes back wrapped
- ✅ auto: after the switch, module tools act on the active (Chrome) engine with the shim installed

</details>


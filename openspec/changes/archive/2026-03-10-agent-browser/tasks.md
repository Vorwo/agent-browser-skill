## 1. Project Setup

- [x] 1.1 Initialize Node.js project with `package.json` (type: module, main: src/index.js)
- [x] 1.2 Add dependencies: `playwright-core`, `@modelcontextprotocol/sdk`
- [x] 1.3 Add dev dependencies: `@types/node`, typescript or jsdoc config for type hints
- [x] 1.4 Install Chromium browser via `playwright install chromium`
- [x] 1.5 Create `src/` directory structure: `index.js`, `browser.js`, `session.js`, `steps.js`, `network.js`

## 2. MCP Server Skeleton

- [x] 2.1 Create `src/index.js` — entry point that instantiates and starts the MCP server over stdio
- [x] 2.2 Register the `browser_session` tool with name, description, and JSON Schema for input parameters (`url`, `steps`, `captureResponseBodies`)
- [x] 2.3 Wire tool call handler to a `runSession()` stub that returns a placeholder response
- [x] 2.4 Verify the server starts, connects to Claude Code via MCP, and the tool appears in agent context

## 3. Browser Lifecycle Manager

- [x] 3.1 Create `src/browser.js` — module that manages a single warm Playwright browser instance
- [x] 3.2 Implement `getBrowser()` — lazily launches Chromium on first call, returns existing instance on subsequent calls
- [x] 3.3 Implement `shutdown()` — closes the browser cleanly; call on `SIGTERM` and `SIGINT`
- [x] 3.4 Register process signal handlers in `src/index.js` to invoke `shutdown()` before exit
- [x] 3.5 Verify: second tool call reuses the browser process (no second Chromium launch in process list)

## 4. Session Isolation

- [x] 4.1 Create `src/session.js` — implements `runSession(input)` using `browser.newContext()` per call
- [x] 4.2 Ensure context is created fresh for every call (no option inheritance that would leak cookies/storage)
- [x] 4.3 Wrap session execution in try/finally so `context.close()` is always called, even on error
- [x] 4.4 Validate `url` input — reject non-HTTP(S) URLs with `success: false` before creating context
- [x] 4.5 Verify: two sequential calls to the same origin do not share cookies or localStorage

## 5. Network Log Capture

- [x] 5.1 Create `src/network.js` — exports `attachNetworkLogger(page)` that returns a log array and detach function
- [x] 5.2 Attach `page.on('request', ...)` listener — push entry with `type`, `url`, `method`, `timestamp`
- [x] 5.3 Attach `page.on('response', ...)` listener — push entry with `type`, `url`, `status`, `contentType`, `timestamp`
- [x] 5.4 When `captureResponseBodies: true`, read response body and truncate to 10KB before storing
- [x] 5.5 Cap total log entries at 500 — discard entries beyond the limit
- [x] 5.6 Verify: network log contains correct entries after navigating to a page with API calls

## 6. Step Execution Engine

- [x] 6.1 Create `src/steps.js` — exports `executeSteps(page, steps)` that iterates and dispatches step types
- [x] 6.2 Implement `navigate` step — call `page.goto(url)` and wait for load
- [x] 6.3 Implement `click` step — use `page.locator(selector).click()` with Playwright's built-in auto-wait
- [x] 6.4 Implement `type` step — focus element via `page.locator(selector)`, then type text
- [x] 6.5 Implement `wait_for` step — `page.waitForSelector(selector, { timeout })` with default 5000ms
- [x] 6.6 Implement `wait_ms` step — `page.waitForTimeout(ms)`
- [x] 6.7 Implement `read_dom` step — extract `innerText` of selector (or `document.body` if no selector); store as current dom output
- [x] 6.8 Implement `screenshot` step — `page.screenshot({ type: 'png' })`, convert buffer to base64
- [x] 6.9 Implement unknown step type handling — throw error with step index and type value
- [x] 6.10 Propagate step errors: catch per-step exceptions, return `{ success: false, error: { step: i, message } }` with accumulated output

## 7. Output Assembly and Truncation

- [x] 7.1 After steps complete, collect `finalUrl` via `page.url()` and `title` via `page.title()`
- [x] 7.2 If no `read_dom` step was executed, capture full body `innerText` as the default `dom` value
- [x] 7.3 Truncate `dom` to 50KB; set `domTruncated: true` if truncation occurred
- [x] 7.4 Assemble final response object: `{ success, finalUrl, title, dom, domTruncated?, screenshot, networkLog, error }`
- [x] 7.5 Verify structured output matches the schema defined in design.md for both success and failure cases

## 8. Claude Code Skill Integration

- [x] 8.1 Create `skill.md` (or equivalent skill config file) defining the `agent-browser` skill for Claude Code
- [x] 8.2 Configure `mcpServers` entry in the skill to launch `src/index.js` via `node` with stdio transport
- [x] 8.3 Write a brief skill description explaining when agents should invoke `browser_session`
- [x] 8.4 Test end-to-end: invoke `browser_session` from a Claude agent session, verify JSON output is returned

## 9. Error Handling and Edge Cases

- [x] 9.1 Handle page navigation timeout (Playwright default 30s) — surface as `success: false` with descriptive message
- [x] 9.2 Handle network errors (DNS failure, connection refused) — return `success: false` rather than crashing the server
- [x] 9.3 Ensure MCP server does not crash on any single bad tool call — errors are returned as tool results, not server exits
- [x] 9.4 Test with a JS-heavy SPA using `wait_for` + `read_dom` to verify content stability

## 10. Manual Smoke Tests

- [x] 10.1 Call with URL only → verify title, finalUrl, dom, empty networkLog returned
- [x] 10.2 Call with `read_dom` selector → verify targeted DOM text extracted correctly
- [x] 10.3 Call with `screenshot` step → verify base64 PNG field present and decodable
- [x] 10.4 Call with `captureResponseBodies: true` → verify network log includes response bodies
- [x] 10.5 Call with invalid selector → verify `success: false`, correct step index in error
- [x] 10.6 Make two calls to cookie-setting page → verify second call has no cookies from first

## Context

The `agent-browser` skill gives Claude agents a headless browser as a callable tool. The project currently has no browser automation infrastructure. This is a new capability built as a Claude Code skill, delivered as a local MCP (Model Context Protocol) server that exposes a single `browser_session` tool. Each invocation of the tool runs in a fully isolated browser context.

The primary consumer is an AI agent that needs to: fetch dynamic pages (JS-rendered), interact with UI elements before reading content, and observe network traffic — all within a single, contained call.

## Goals / Non-Goals

**Goals:**
- One tool call = one isolated browser session (fresh context, no shared cookies/storage)
- Support a fixed set of in-session actions: navigate, click, type, read DOM, wait, screenshot
- Capture network requests/responses per session and return them in structured output
- Deliver as an MCP server runnable locally (`npx` or direct `node` invocation)
- Return structured, machine-readable output agents can reason over

**Non-Goals:**
- Persistent sessions or cross-call state (agents must pass data explicitly)
- Authenticated session reuse (no cookie import/export in v1)
- Full browser automation scripting (no arbitrary JS execution via the tool interface)
- Proxy or VPN routing
- Multi-tab or multi-window workflows within one call

## Decisions

### 1. Browser Engine: Playwright over Puppeteer

**Decision:** Use [Playwright](https://playwright.dev/) (`playwright-core` + Chromium).

**Rationale:** Playwright's `browser.newContext()` provides first-class isolated browser contexts with zero shared state — exactly the isolation primitive we need. Each call creates a context, runs actions, then destroys it. Playwright also has better auto-wait semantics (reduces flakiness from timing), a stable selector engine, and built-in network interception via `page.on('request'/'response')`.

**Alternative considered:** Puppeteer — simpler API surface but context isolation is less ergonomic, and it lacks Playwright's built-in locator stability guarantees.

---

### 2. Delivery: MCP Server (stdio transport)

**Decision:** Implement as an MCP server using stdio transport, invoked by Claude Code as a local tool server.

**Rationale:** Claude Code's skill system integrates with MCP servers natively. A stdio MCP server requires no port management, works offline, and is trivially startable via the skill's `mcpServers` config. The agent sees a single tool (`browser_session`) and the MCP layer handles serialization.

**Alternative considered:** A CLI subprocess called from a skill script — harder to integrate structured JSON I/O and would require custom IPC.

---

### 3. Action Model: Declarative Step List

**Decision:** The tool accepts a `steps` array of typed action objects. Each step has a `type` and type-specific parameters.

```jsonc
{
  "url": "https://example.com",
  "steps": [
    { "type": "wait_for", "selector": "#content" },
    { "type": "click", "selector": "button.submit" },
    { "type": "type", "selector": "input[name=q]", "text": "hello" },
    { "type": "read_dom", "selector": "main" }
  ]
}
```

**Rationale:** A declarative list is auditable, serializable, and constrains what the agent can do (no arbitrary code execution). Each step type has a defined schema, making failures attributable to a specific step. The agent can retry with a modified step list if a step fails.

**Alternative considered:** Passing a JS function body for full scripting power — rejected because it introduces code execution risk, makes output non-deterministic, and is harder to reason about in agent context.

**Supported step types (v1):**
| Type | Parameters | Description |
|------|-----------|-------------|
| `navigate` | `url` | Navigate to URL (default: initial load) |
| `click` | `selector` | Click element matching CSS selector |
| `type` | `selector`, `text` | Type text into element |
| `wait_for` | `selector`, `timeout?` | Wait for element to appear |
| `wait_ms` | `ms` | Fixed delay |
| `read_dom` | `selector?` | Extract text/HTML from element (or full body) |
| `screenshot` | — | Capture current viewport as base64 PNG |

---

### 4. Output Format: Structured JSON

**Decision:** Tool returns a single JSON object:

```jsonc
{
  "success": true,
  "finalUrl": "https://example.com/result",
  "title": "Page Title",
  "dom": "...",           // last read_dom result, or full body text if none
  "screenshot": "...",    // base64 PNG if screenshot step was included, else null
  "networkLog": [
    {
      "type": "request",
      "url": "https://api.example.com/data",
      "method": "GET",
      "timestamp": 1234567890
    },
    {
      "type": "response",
      "url": "https://api.example.com/data",
      "status": 200,
      "contentType": "application/json",
      "body": "..."       // truncated to 10KB per response
    }
  ],
  "error": null           // or { "step": 2, "message": "..." } on failure
}
```

**Rationale:** Agents parse JSON reliably. Separating `dom`, `screenshot`, and `networkLog` into distinct fields lets agents selectively use what they need without parsing a flat text blob.

---

### 5. Session Isolation Implementation

**Decision:** Per-call isolation via `browser.newContext()` + context teardown after steps complete.

```
call arrives → launch browser (or reuse warm instance) → newContext() → new page
→ run steps → collect output → context.close() → return result
```

The browser process itself may be kept warm across calls (avoids Chromium cold-start penalty), but each call gets a fresh `BrowserContext` with no shared cookies, localStorage, IndexedDB, or cache.

**Rationale:** `browser.newContext()` is Playwright's isolation primitive — it is equivalent to a fresh incognito window. Keeping the browser warm cuts ~1–2s from cold start without compromising isolation.

---

### 6. Network Log Scope and Truncation

**Decision:** Capture all requests/responses during the session. Response bodies are truncated at 10KB per entry. Total network log is capped at 500 entries.

**Rationale:** Unbounded log capture would produce outputs too large for context windows. 10KB covers most API response payloads. Agents that need full bodies can make a targeted follow-up call.

## Risks / Trade-offs

- **Selector brittleness** → Agents generating CSS selectors without seeing the DOM may produce selectors that don't match. Mitigation: return a descriptive error with the failed step index so the agent can retry with a corrected selector.

- **JS-heavy SPAs** → Some pages require multiple render cycles before content is stable. Mitigation: `wait_for` step + Playwright's built-in auto-wait on interactions.

- **Chromium cold-start latency (~2s)** → Warm browser process reuse mitigates this, but the MCP server must manage the process lifecycle cleanly (graceful shutdown on SIGTERM).

- **Large DOM output** → Full-body DOM capture on complex pages can be large. Mitigation: agents should use targeted `read_dom` with a specific selector. Full body fallback is truncated at 50KB.

- **No authentication support in v1** → Agents cannot reuse logged-in sessions. This is intentional (isolation guarantee), but limits use cases involving authenticated pages.

## Open Questions

- Should `screenshot` output be included inline in the JSON response, or written to a temp file and path returned? (Inline base64 is simpler but large.)
- Should the MCP server expose a second tool for fetching a single URL with no steps (fast path for simple GET-and-read use cases)?
- Should network response bodies be opt-in (disabled by default to keep output smaller)?

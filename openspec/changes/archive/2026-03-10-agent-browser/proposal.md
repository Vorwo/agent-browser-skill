## Why

Claude agents have no built-in way to browse the web — visiting pages, interacting with DOM elements, or inspecting network traffic — without relying on external services or user-provided tooling. Adding a dedicated `agent-browser` skill gives agents a self-contained, stateless browser tool they can invoke on demand, with each call fully isolated so prior sessions cannot leak cookies, storage, or credentials into subsequent calls.

## What Changes

- Introduce a new Claude skill (`agent-browser`) that exposes a browser as a callable tool
- Each tool invocation launches a fresh, isolated browser context (no shared cookies, localStorage, or session state between calls)
- The tool accepts a target URL and a declarative list of actions (navigate, click, type, read DOM, wait)
- Network request/response logs are captured per-session and returned alongside page content
- Tool returns structured output: page title, final URL, extracted DOM content, and network log

## Capabilities

### New Capabilities
- `agent-browser`: Core browser-as-a-tool capability — isolated session management, page navigation, DOM interaction (click, type, read), and network log capture, all within a single synchronous tool call

### Modified Capabilities
<!-- No existing capabilities are being modified -->

## Impact

- **New dependency**: Playwright (or Puppeteer) for headless browser automation
- **New files**: skill definition, browser session runner, DOM interaction helpers, network log collector
- **No breaking changes** to existing capabilities
- Agents invoking the tool must be aware that state does not persist between calls — any data needed across calls must be passed explicitly

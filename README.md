# agent-browser

A Claude Code skill that gives AI agents a headless browser. Invoke the `browser_session` tool to navigate pages, interact with UI elements, capture DOM content, take screenshots, and inspect network traffic — all in a single, isolated tool call.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## Prerequisites

- **Node.js** ≥ 18
- **npm** (bundled with Node.js)
- A working [Claude Code](https://claude.ai/code) installation

---

## Quick Start

Install the skill into your Claude Code setup:

```bash
# 1. Clone into Claude's skills directory
git clone https://github.com/your-username/agent-browser ~/.claude/skills/agent-browser

# 2. Install dependencies
cd ~/.claude/skills/agent-browser
npm install

# 3. Install the Chromium browser
npx playwright install chromium
```

Claude Code auto-discovers skills placed in `~/.claude/skills/`. After the steps above, restart Claude Code and the `browser_session` tool will be available to your agents.

---

## Installing into Another Claude Project

If you want to add this skill to a specific project (rather than globally):

1. **Clone or copy** this repository into any local directory:
   ```bash
   git clone https://github.com/your-username/agent-browser /path/to/agent-browser
   cd /path/to/agent-browser && npm install && npx playwright install chromium
   ```

2. **Register the skill** in your project's Claude Code settings by adding the skill path. Claude Code will read `skill.md` from the directory and register the MCP server automatically.

3. **Alternatively**, copy the `skill.md` and `src/` directory into an existing Claude project and adjust the MCP server path in `skill.md` to point to your `src/index.js`.

> **Note:** The MCP server is launched with `node src/index.js` using a path relative to the skill directory. Claude Code sets the working directory correctly when it starts the server from the skill's location.

---

## Usage

The skill exposes a single MCP tool: **`browser_session`**.

### Inputs

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `url` | string | Yes | Initial URL to navigate to (must be `http` or `https`) |
| `steps` | array | No | Ordered list of actions to perform after page load |
| `captureResponseBodies` | boolean | No (default: `false`) | Include response body text (truncated to 10KB) in the network log |

### Step types

| Type | Required params | Optional params | Description |
|------|----------------|----------------|-------------|
| `navigate` | `url` | — | Navigate to a new URL |
| `click` | `selector` | — | Click element matching CSS selector |
| `type` | `selector`, `text` | — | Type text into a field |
| `wait_for` | `selector` | `timeout` (ms, default 5000) | Wait for element to appear |
| `wait_ms` | `ms` | — | Fixed delay in milliseconds |
| `read_dom` | — | `selector` | Extract inner text (defaults to `body`) |
| `screenshot` | — | — | Capture viewport as base64 PNG |

### Output schema

```jsonc
{
  "success": true,
  "finalUrl": "https://example.com/result",
  "title": "Page Title",
  "dom": "...",            // Last read_dom result, or full body text if no read_dom step
  "domTruncated": false,   // true if dom exceeded 50KB and was truncated
  "screenshot": "...",     // Base64 PNG if a screenshot step was run, otherwise null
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
      "body": "..."        // Only present when captureResponseBodies: true
    }
  ],
  "error": null            // { "step": 2, "message": "..." } on failure
}
```

On failure, `success` is `false` and `error` contains the 0-based step index and a descriptive message.

### Example: Read a JS-rendered page

```json
{
  "url": "https://example.com",
  "steps": [
    { "type": "wait_for", "selector": "#main-content", "timeout": 8000 },
    { "type": "read_dom", "selector": "article" },
    { "type": "screenshot" }
  ]
}
```

### Example: Fill a form and capture network traffic

```json
{
  "url": "https://example.com/search",
  "steps": [
    { "type": "type", "selector": "input[name=q]", "text": "claude code" },
    { "type": "click", "selector": "button[type=submit]" },
    { "type": "wait_for", "selector": ".results" },
    { "type": "read_dom", "selector": ".results" }
  ],
  "captureResponseBodies": true
}
```

---

## How It Works

- **Warm browser**: A single Chromium process is kept alive between calls (~1–2s cold start, ~300ms warm).
- **Isolated sessions**: Each call creates a fresh `BrowserContext` — no cookies, localStorage, or cache are shared between calls.
- **MCP transport**: The server communicates with Claude Code over stdio (no port management required).
- **Safe by design**: Steps are declarative — no arbitrary JavaScript execution.

---

## License

MIT — see [LICENSE](LICENSE).

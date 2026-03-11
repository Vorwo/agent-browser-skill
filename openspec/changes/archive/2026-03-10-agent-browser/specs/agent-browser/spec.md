## ADDED Requirements

### Requirement: Tool exposes a single browser_session tool via MCP
The system SHALL expose a single MCP tool named `browser_session` via a stdio MCP server. The tool SHALL be invokable by Claude agents through Claude Code's MCP tool integration.

#### Scenario: Tool is available to agent
- **WHEN** the MCP server is running and connected to Claude Code
- **THEN** the agent can call `browser_session` as a tool

#### Scenario: Tool call returns structured JSON
- **WHEN** the agent invokes `browser_session` with valid input
- **THEN** the server responds with a JSON object containing `success`, `finalUrl`, `title`, `dom`, `screenshot`, and `networkLog` fields

---

### Requirement: Each tool call runs in a fully isolated browser context
The system SHALL create a new `BrowserContext` for every `browser_session` invocation. The context SHALL be destroyed after the call completes. No cookies, localStorage, IndexedDB, session storage, or cache SHALL be shared between separate invocations.

#### Scenario: Cookie isolation between calls
- **WHEN** two sequential `browser_session` calls are made to the same origin
- **THEN** cookies set during the first call SHALL NOT be present in the second call

#### Scenario: Context is destroyed after completion
- **WHEN** a `browser_session` call completes (success or failure)
- **THEN** the BrowserContext SHALL be closed and all associated storage cleared

#### Scenario: localStorage isolation between calls
- **WHEN** a page sets a localStorage value during one call
- **THEN** that value SHALL NOT be accessible in a subsequent call to the same origin

---

### Requirement: Tool accepts a URL and an optional ordered list of steps
The `browser_session` tool SHALL accept the following input parameters:
- `url` (string, required): The initial URL to navigate to
- `steps` (array, optional): An ordered list of action objects to execute after page load
- `captureResponseBodies` (boolean, optional, default: false): Whether to include response bodies in the network log

#### Scenario: Call with URL only
- **WHEN** the agent provides only a `url` with no `steps`
- **THEN** the system SHALL navigate to the URL, wait for page load, and return the page title, final URL, and full body DOM text

#### Scenario: Call with URL and steps
- **WHEN** the agent provides a `url` and a non-empty `steps` array
- **THEN** the system SHALL navigate to the URL and execute each step in order before returning output

#### Scenario: Invalid URL is rejected
- **WHEN** the agent provides a malformed or non-HTTP(S) URL
- **THEN** the tool SHALL return `success: false` with a descriptive error message

---

### Requirement: Steps support a defined set of action types
The system SHALL support the following step types in the `steps` array. Unknown step types SHALL cause the session to fail with a descriptive error identifying the invalid step type and its index.

**Supported step types:**

| Type | Required Parameters | Optional Parameters |
|------|-------------------|-------------------|
| `navigate` | `url` | — |
| `click` | `selector` | — |
| `type` | `selector`, `text` | — |
| `wait_for` | `selector` | `timeout` (ms, default 5000) |
| `wait_ms` | `ms` | — |
| `read_dom` | — | `selector` |
| `screenshot` | — | — |

#### Scenario: click step interacts with element
- **WHEN** a `click` step is executed with a valid CSS selector
- **THEN** the system SHALL click the first matching element and wait for any resulting navigation or network activity to settle

#### Scenario: type step fills an input field
- **WHEN** a `type` step is executed with a valid selector and text
- **THEN** the system SHALL focus the element and type the provided text character by character

#### Scenario: read_dom step captures element content
- **WHEN** a `read_dom` step is executed with a `selector`
- **THEN** the system SHALL extract and store the inner text of the first matching element as the session's `dom` output

#### Scenario: read_dom without selector captures full body
- **WHEN** a `read_dom` step is executed without a `selector`
- **THEN** the system SHALL extract the inner text of `document.body` as the session's `dom` output

#### Scenario: screenshot step captures viewport
- **WHEN** a `screenshot` step is executed
- **THEN** the system SHALL capture the current viewport as a PNG and include it as a base64-encoded string in the `screenshot` field of the response

#### Scenario: wait_for step times out
- **WHEN** a `wait_for` step's selector does not appear within the timeout period
- **THEN** the system SHALL return `success: false` with an error identifying the step index and selector

#### Scenario: unknown step type fails with error
- **WHEN** the steps array contains an object with an unrecognized `type` value
- **THEN** the system SHALL return `success: false` with an error message that includes the step index and the invalid type value

---

### Requirement: Step failure halts execution and returns partial output
The system SHALL stop executing steps when any step fails. The response SHALL include `success: false`, an `error` object with `step` (0-based index) and `message` fields, and all output collected up to the point of failure.

#### Scenario: Error on step N returns steps 0..N-1 output
- **WHEN** step N fails during execution
- **THEN** the response SHALL contain `success: false`, the error details, and any DOM/network data captured before step N

#### Scenario: Selector not found causes step failure
- **WHEN** a `click`, `type`, or `wait_for` step references a selector that does not exist in the DOM
- **THEN** the step SHALL fail and execution SHALL halt with a descriptive error

---

### Requirement: Network requests and responses are captured per session
The system SHALL capture all HTTP/HTTPS requests and responses made during a session. The network log SHALL be included in the response as an array of log entries.

Each request entry SHALL include: `type: "request"`, `url`, `method`, `timestamp`.
Each response entry SHALL include: `type: "response"`, `url`, `status`, `contentType`, `timestamp`.
Response `body` SHALL only be included when `captureResponseBodies: true`.

#### Scenario: Network log contains request entries
- **WHEN** a page makes HTTP requests during a session
- **THEN** each request SHALL appear as an entry in `networkLog` with `type: "request"`

#### Scenario: Network log contains response entries
- **WHEN** HTTP responses are received during a session
- **THEN** each response SHALL appear as an entry in `networkLog` with `type: "response"` and the HTTP `status` code

#### Scenario: Response bodies are omitted by default
- **WHEN** `captureResponseBodies` is not set or is `false`
- **THEN** response entries in `networkLog` SHALL NOT include a `body` field

#### Scenario: Response bodies are included when opted in
- **WHEN** `captureResponseBodies: true` is set
- **THEN** response entries SHALL include a `body` field truncated to 10KB per entry

#### Scenario: Network log is capped at 500 entries
- **WHEN** a session generates more than 500 network events
- **THEN** the first 500 entries SHALL be retained and additional entries discarded

---

### Requirement: DOM output is truncated to prevent oversized responses
The system SHALL truncate the `dom` field to a maximum of 50KB. If truncation occurs, the response SHALL include a `domTruncated: true` field.

#### Scenario: DOM within limit is returned in full
- **WHEN** the extracted DOM text is 50KB or less
- **THEN** the full DOM text SHALL be returned and `domTruncated` SHALL be absent or `false`

#### Scenario: DOM exceeding limit is truncated
- **WHEN** the extracted DOM text exceeds 50KB
- **THEN** the `dom` field SHALL contain the first 50KB of text and `domTruncated` SHALL be `true`

---

### Requirement: Browser process is kept warm between calls
The system SHALL maintain a single long-lived Playwright browser process across multiple `browser_session` calls. Each call SHALL create a new `BrowserContext` from this shared process rather than launching a new browser each time.

#### Scenario: Second call does not incur browser launch latency
- **WHEN** a second `browser_session` call is made after the first has completed
- **THEN** the call SHALL reuse the existing browser process and SHALL NOT launch a new Chromium instance

#### Scenario: Browser process shuts down gracefully on server stop
- **WHEN** the MCP server receives SIGTERM or is stopped
- **THEN** the browser process SHALL be closed cleanly before the server exits

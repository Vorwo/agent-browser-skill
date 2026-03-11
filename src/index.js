import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { runSession } from './session.js';
import { shutdown } from './browser.js';

const server = new Server(
  { name: 'agent-browser', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

// Register the browser_session tool
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'browser_session',
      description:
        'Run a headless browser session. Navigate to a URL, interact with the page (click, type, wait, read DOM, screenshot), and capture network traffic. Each call runs in a fully isolated context — no cookies or storage are shared between calls.',
      inputSchema: {
        type: 'object',
        required: ['url'],
        properties: {
          url: {
            type: 'string',
            description: 'The initial URL to navigate to (must be http or https)',
          },
          steps: {
            type: 'array',
            description: 'Ordered list of actions to perform after the initial page load',
            items: {
              type: 'object',
              required: ['type'],
              properties: {
                type: {
                  type: 'string',
                  enum: ['navigate', 'click', 'type', 'wait_for', 'wait_ms', 'read_dom', 'screenshot'],
                },
                url: { type: 'string' },
                selector: { type: 'string' },
                text: { type: 'string' },
                timeout: { type: 'number' },
                ms: { type: 'number' },
              },
            },
          },
          captureResponseBodies: {
            type: 'boolean',
            description: 'Whether to include response body text (truncated to 10KB) in the network log',
            default: false,
          },
        },
      },
    },
  ],
}));

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name !== 'browser_session') {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: { step: -1, message: `Unknown tool: ${request.params.name}` } }) }],
      isError: true,
    };
  }

  try {
    const result = await runSession(request.params.arguments);
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      isError: !result.success,
    };
  } catch (err) {
    // Never crash the server — return error as tool result
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: { step: -1, message: err.message } }) }],
      isError: true,
    };
  }
});

// Graceful shutdown on SIGTERM/SIGINT
async function handleShutdown() {
  await shutdown();
  process.exit(0);
}

process.on('SIGTERM', handleShutdown);
process.on('SIGINT', handleShutdown);

// Start MCP server over stdio
const transport = new StdioServerTransport();
await server.connect(transport);

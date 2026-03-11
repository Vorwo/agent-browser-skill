const MAX_ENTRIES = 500;
const MAX_BODY_BYTES = 10 * 1024; // 10KB

/**
 * Attaches request/response listeners to a Playwright page.
 * @param {import('playwright-core').Page} page
 * @param {boolean} captureResponseBodies
 * @returns {{ log: Array<object>, detach: () => void }}
 */
export function attachNetworkLogger(page, captureResponseBodies = false) {
  const log = [];

  function push(entry) {
    if (log.length < MAX_ENTRIES) {
      log.push(entry);
    }
  }

  function onRequest(request) {
    push({
      type: 'request',
      url: request.url(),
      method: request.method(),
      timestamp: Date.now(),
    });
  }

  async function onResponse(response) {
    const entry = {
      type: 'response',
      url: response.url(),
      status: response.status(),
      contentType: response.headers()['content-type'] || null,
      timestamp: Date.now(),
    };

    if (captureResponseBodies) {
      try {
        const body = await response.body();
        const truncated = body.slice(0, MAX_BODY_BYTES);
        entry.body = truncated.toString('utf8');
      } catch {
        // Body may not be available (e.g. redirects, network errors)
      }
    }

    push(entry);
  }

  page.on('request', onRequest);
  page.on('response', onResponse);

  function detach() {
    page.off('request', onRequest);
    page.off('response', onResponse);
  }

  return { log, detach };
}

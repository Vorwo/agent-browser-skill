import { getBrowser } from './browser.js';
import { attachNetworkLogger } from './network.js';
import { executeSteps } from './steps.js';

const MAX_DOM_BYTES = 50 * 1024; // 50KB

/**
 * Runs a single isolated browser session.
 *
 * @param {{ url: string, steps?: Array<object>, captureResponseBodies?: boolean }} input
 * @returns {Promise<object>} Structured result object
 */
export async function runSession(input) {
  const { url, steps = [], captureResponseBodies = false } = input;

  // Validate URL — only http/https allowed
  let parsedUrl;
  try {
    parsedUrl = new URL(url);
  } catch {
    return { success: false, error: { step: -1, message: `Invalid URL: "${url}"` } };
  }
  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    return {
      success: false,
      error: { step: -1, message: `URL must use http or https, got "${parsedUrl.protocol}"` },
    };
  }

  const browser = await getBrowser();
  // Fresh context — no shared cookies, localStorage, or cache
  const context = await browser.newContext();

  try {
    const page = await context.newPage();
    const { log: networkLog, detach } = attachNetworkLogger(page, captureResponseBodies);

    // Initial navigation — surface timeout and network errors as success: false
    try {
      await page.goto(url, { waitUntil: 'load' });
    } catch (err) {
      detach();
      return {
        success: false,
        finalUrl: page.url() || url,
        title: null,
        dom: null,
        screenshot: null,
        networkLog,
        error: { step: -1, message: `Navigation failed: ${err.message}` },
      };
    }

    // Execute declared steps
    const { dom: stepDom, screenshot, error } = await executeSteps(page, steps);

    detach();

    // Collect final page metadata
    const finalUrl = page.url();
    const title = await page.title();

    // DOM: use step result or fall back to full body
    let dom = stepDom;
    if (dom === null) {
      dom = await page.locator('body').innerText().catch(() => '');
    }

    // Truncate DOM to 50KB
    let domTruncated = false;
    const domBytes = Buffer.byteLength(dom, 'utf8');
    if (domBytes > MAX_DOM_BYTES) {
      dom = Buffer.from(dom, 'utf8').slice(0, MAX_DOM_BYTES).toString('utf8');
      domTruncated = true;
    }

    const result = {
      success: error === null,
      finalUrl,
      title,
      dom,
      ...(domTruncated && { domTruncated: true }),
      screenshot: screenshot ?? null,
      networkLog,
      error: error ?? null,
    };

    return result;
  } finally {
    // Always close context — even on error
    await context.close();
  }
}

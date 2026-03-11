import { chromium } from 'playwright-core';

/** @type {import('playwright-core').Browser | null} */
let _browser = null;

/**
 * Returns the shared warm browser instance, launching Chromium on first call.
 * @returns {Promise<import('playwright-core').Browser>}
 */
export async function getBrowser() {
  if (!_browser || !_browser.isConnected()) {
    _browser = await chromium.launch({ headless: true });
  }
  return _browser;
}

/**
 * Closes the browser cleanly. Call on SIGTERM/SIGINT.
 */
export async function shutdown() {
  if (_browser) {
    await _browser.close();
    _browser = null;
  }
}

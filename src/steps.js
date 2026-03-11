/**
 * Executes an ordered list of steps on a Playwright page.
 *
 * @param {import('playwright-core').Page} page
 * @param {Array<object>} steps
 * @returns {Promise<{ dom: string | null, screenshot: string | null, error: { step: number, message: string } | null }>}
 */
export async function executeSteps(page, steps) {
  let dom = null;
  let screenshot = null;

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    try {
      switch (step.type) {
        case 'navigate':
          await page.goto(step.url, { waitUntil: 'load' });
          break;

        case 'click':
          await page.locator(step.selector).click();
          break;

        case 'type':
          await page.locator(step.selector).fill(step.text);
          break;

        case 'wait_for':
          await page.waitForSelector(step.selector, {
            timeout: step.timeout ?? 5000,
          });
          break;

        case 'wait_ms':
          await page.waitForTimeout(step.ms);
          break;

        case 'read_dom': {
          const selector = step.selector || 'body';
          dom = await page.locator(selector).innerText();
          break;
        }

        case 'screenshot': {
          const buf = await page.screenshot({ type: 'png' });
          screenshot = buf.toString('base64');
          break;
        }

        default:
          throw new Error(`Unknown step type "${step.type}" at index ${i}`);
      }
    } catch (err) {
      return {
        dom,
        screenshot,
        error: { step: i, message: err.message },
      };
    }
  }

  return { dom, screenshot, error: null };
}

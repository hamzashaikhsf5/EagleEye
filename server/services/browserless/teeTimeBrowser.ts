import puppeteer from "puppeteer-core";
import path from "path";
import fs from "fs";

interface BookingPageResult {
  success: boolean;
  pageTitle: string;
  captchaDetected: boolean;
  captchaSolved?: boolean;
  screenshots: {
    beforeCaptcha?: string;
    afterCaptcha?: string;
  };
  error?: string;
}

interface OpenBookingPageOptions {
  courseId: string;
  targetUrl: string;
  screenshotDir?: string;
}

/**
 * Capture screenshots with fallback handling
 */
async function takeScreenshot(
  page: puppeteer.Page,
  filename: string,
  screenshotDir: string
): Promise<string> {
  const filePath = path.join(screenshotDir, filename);

  try {
    const vp = await page.viewport();
    console.log(`[${Date.now()}] Current viewport before screenshot:`, vp);

    await page.screenshot({
      path: filePath,
      fullPage: true,
    });
    console.log(`[${Date.now()}] Screenshot saved: ${filePath}`);
    return filePath;
  } catch (err) {
    console.warn(
      `[${Date.now()}] Full-page screenshot failed (${filename}): ${(err as Error).message}. Trying viewport-only...`
    );

    try {
      await page.screenshot({
        path: filePath,
      });
      console.log(`[${Date.now()}] Viewport-only screenshot saved: ${filePath}`);
      return filePath;
    } catch (err2) {
      console.error(
        `[${Date.now()}] Viewport-only screenshot also failed for ${filename}: ${(err2 as Error).message}`
      );
      throw err2;
    }
  }
}

/**
 * Navigate to a booking page, handle CAPTCHA detection/solving, and return results
 * 
 * @param options - Configuration object with courseId, targetUrl, and optional screenshotDir
 * @returns BookingPageResult with page title, captcha status, and screenshot paths
 * 
 * @example
 * const result = await openBookingPage({
 *   courseId: 'course-123',
 *   targetUrl: 'https://lakeparkpp.ezlinksgolf.com/index.html#/preSearch'
 * });
 */
export async function openBookingPage(
  options: OpenBookingPageOptions
): Promise<BookingPageResult> {
  const {
    courseId,
    targetUrl,
    screenshotDir = path.join(process.cwd(), 'screenshots'),
  } = options;

  // Ensure screenshot directory exists
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }

  const BROWSERLESS_URL =
    process.env.BROWSERLESS_URL ||
    'wss://production-sfo.browserless.io/stealth';
  const BROWSERLESS_TOKEN = process.env.BROWSERLESS_TOKEN;

  let browser: puppeteer.Browser | null = null;

  try {
    // Validate token before proceeding
    if (!BROWSERLESS_TOKEN) {
      throw new Error(
        'BROWSERLESS_TOKEN environment variable is not set. Cannot connect to Browserless.'
      );
    }

    console.log(`[${Date.now()}] Opening booking page for course: ${courseId}`);
    console.log(`[${Date.now()}] Target URL: ${targetUrl}`);
    console.log(`[${Date.now()}] Browserless endpoint: ${BROWSERLESS_URL}`);

    // Connect to Browserless
    browser = await puppeteer.connect({
      browserWSEndpoint: `${BROWSERLESS_URL}?token=${BROWSERLESS_TOKEN}`,
    });
    console.log(`[${Date.now()}] Connected to Browserless successfully`);

    const page = await browser.newPage();
    console.log(`[${Date.now()}] New page created`);

    // Set viewport with graceful fallback
    try {
      await page.setViewport({ width: 1280, height: 720 });
      console.log(`[${Date.now()}] Viewport set to 1280x720`);
    } catch (vpErr) {
      console.warn(
        `[${Date.now()}] Could not set viewport, continuing with default: ${(vpErr as Error).message}`
      );
    }

    // Create CDP session for CAPTCHA detection and solving
    const cdp = await page.createCDPSession();

    let captchaDetected = false;

    // Set up CAPTCHA detection listener
    const waitForCaptcha = () => {
      return new Promise<void>((resolve) => {
        const timeout = setTimeout(() => resolve(), 5000); // 5s timeout if no CAPTCHA
        cdp.on('Browserless.captchaFound', () => {
          console.log(`[${Date.now()}] CAPTCHA detected!`);
          captchaDetected = true;
          clearTimeout(timeout);
          resolve();
        });
      });
    };

    // Start CAPTCHA detection in parallel with navigation
    const captchaPromise = waitForCaptcha();

    console.log(`[${Date.now()}] Navigating to: ${targetUrl}`);
    await page.goto(targetUrl, { waitUntil: 'networkidle0' });

    // Screenshot right after load (shows CAPTCHA if present)
    console.log(`[${Date.now()}] Taking screenshot: before-captcha`);
    const beforeScreenshot = await takeScreenshot(page, `before-captcha-${courseId}.png`, screenshotDir);

    // Wait for CAPTCHA detection to complete
    await captchaPromise;

    let captchaSolved = false;

    // Try solving CAPTCHA if detected (safe even if none present)
    if (captchaDetected) {
      try {
        console.log(`[${Date.now()}] Attempting to solve CAPTCHA...`);
        const { solved, error } = await cdp.send('Browserless.solveCaptcha');
        captchaSolved = solved || false;
        console.log(`[${Date.now()}] solveCaptcha result:`, { solved, error });

        // Wait for page transition after solving
        await new Promise((resolve) => setTimeout(resolve, 3000));
      } catch (solveErr) {
        console.warn(
          `[${Date.now()}] solveCaptcha call failed: ${(solveErr as Error).message}`
        );
      }
    }

    // Get page title and heading
    const pageTitle = await page.title();
    console.log(`[${Date.now()}] Page title: ${pageTitle}`);

    try {
      const heading = await page.$eval('h1', (el: HTMLElement) => el.textContent);
      console.log(`[${Date.now()}] Page heading: ${heading}`);
    } catch {
      console.log(`[${Date.now()}] No <h1> heading found on page`);
    }

    // Screenshot after CAPTCHA resolution
    console.log(`[${Date.now()}] Taking screenshot: after-captcha`);
    const afterScreenshot = await takeScreenshot(page, `after-captcha-${courseId}.png`, screenshotDir);

    return {
      success: true,
      pageTitle,
      captchaDetected,
      captchaSolved: captchaDetected ? captchaSolved : undefined,
      screenshots: {
        beforeCaptcha: beforeScreenshot,
        afterCaptcha: afterScreenshot,
      },
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[${Date.now()}] Error opening booking page: ${errorMessage}`);

    if (errorMessage.includes('token') || errorMessage.includes('401')) {
      console.error(
        'Hint: Make sure your BROWSERLESS_TOKEN is set as an environment variable.'
      );
    }

    return {
      success: false,
      pageTitle: '',
      captchaDetected: false,
      screenshots: {},
      error: errorMessage,
    };
  } finally {
    if (browser) {
      await browser.close();
      console.log(`[${Date.now()}] Browser connection closed`);
    }
  }
}

/**
 * Extension point: After openBookingPage succeeds, future booking logic can:
 * 1. Use page.$(selector) to find elements
 * 2. page.click() to interact with date pickers
 * 3. page.type() to input tee times
 * 4. page.select() for dropdown selections
 * 5. Return updated page state and screenshots
 * 
 * RECOMMENDED PATTERN:
 * - Create selectDate(page, date) function
 * - Create selectTime(page, time) function
 * - Create selectPlayers(page, count) function
 * - Create submitBooking(page) function
 * Each returns step results for logging/error handling
 */

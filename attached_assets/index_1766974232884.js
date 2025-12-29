      import puppeteer from 'puppeteer-core';

      // Default to the recommended stealth endpoint
      const BROWSERLESS_URL =
        process.env.BROWSERLESS_URL ||
        'wss://production-sfo.browserless.io/stealth';
      const BROWSERLESS_TOKEN =
        process.env.BROWSERLESS_TOKEN || 'YOUR_API_TOKEN_HERE';

      async function takeScreenshot(page, filename) {
        try {
          const vp = await page.viewport();
          console.log('Current viewport before screenshot:', vp);

          // Try full-page first
          await page.screenshot({
            path: filename,
            fullPage: true,
          });
          console.log(`Screenshot saved: ${filename}`);
        } catch (err) {
          console.warn(
            `Full-page screenshot failed (${filename}): ${err.message}. Trying viewport-only...`,
          );

          // Fallback: viewport-only screenshot
          try {
            await page.screenshot({
              path: filename,
            });
            console.log(`Viewport-only screenshot saved: ${filename}`);
          } catch (err2) {
            console.error(
              `Viewport-only screenshot also failed for ${filename}: ${err2.message}`,
            );
          }
        }
      }

      async function runTest() {
        console.log('='.repeat(50));
        console.log('Browserless Test Environment (Stealth + CAPTCHA)');
        console.log('='.repeat(50));

        let browser;

        try {
          console.log('\nConnecting to Browserless (stealth route)...');
          console.log(`URL: ${BROWSERLESS_URL}?token=***`);

          browser = await puppeteer.connect({
            browserWSEndpoint: `${BROWSERLESS_URL}?token=${BROWSERLESS_TOKEN}`,
          });

          console.log('Connected successfully!\n');

          const page = await browser.newPage();
          console.log('New page created');

          // Try to set a viewport, but don't crash if Browserless complains
          try {
            await page.setViewport({ width: 1280, height: 720 });
            console.log('Viewport set to 1280x720');
          } catch (vpErr) {
            console.warn(
              'Could not set viewport, continuing with default:',
              vpErr.message,
            );
          }

          // Create CDP session once, reuse for detection + solving
          const cdp = await page.createCDPSession();

          // --- CAPTCHA detection: wait until Browserless reports one, if any ---
          const waitForCaptcha = () => {
            return new Promise((resolve) =>
              cdp.on('Browserless.captchaFound', () => {
                console.log('Found a captcha!');
                return resolve();
              }),
            );
          };

          console.log('Navigating to Lakepark Booking page...');
          const targetUrl = 'https://lakeparkpp.ezlinksgolf.com/index.html#/preSearch';

          // Start waiting for CAPTCHA in parallel with navigation
          const captchaPromise = waitForCaptcha();

          await page.goto(targetUrl, { waitUntil: 'networkidle0' });

          // Screenshot right after load (this will show captcha if it's there)
          await takeScreenshot(page, 'before-captcha.png');

          // If a CAPTCHA is detected, solve it
          await captchaPromise.catch(() => {
            // ignore if never fired, this just means no captcha was seen
            console.log('No captchaFound event fired.');
          });

          // Try solving (safe even if nothing was found – Browserless handles it)
          try {
            const { solved, error } = await cdp.send('Browserless.solveCaptcha');
            console.log('solveCaptcha result:', { solved, error });
          } catch (solveErr) {
            console.warn('solveCaptcha call failed (possibly no captcha present):');
            console.warn(solveErr.message);
          }

          // Give the page a moment to transition after solving
          await new Promise((resolve) => setTimeout(resolve, 3000));

          const title = await page.title();
          console.log(`Page title: ${title}`);

          try {
            const heading = await page.$eval('h1', (el) => el.textContent);
            console.log(`Page heading: ${heading}`);
          } catch {
            console.log('No <h1> heading found on this page.');
          }

          // Screenshot after captcha solving / page transition
          await takeScreenshot(page, 'after-captcha.png');

          console.log('\n--- Test completed successfully! ---\n');
        } catch (error) {
          console.error('\n--- Error during test ---');
          console.error(`Message: ${error.message}`);

          if (error.message.includes('token') || error.message.includes('401')) {
            console.error('\nHint: Make sure your BROWSERLESS_TOKEN is set correctly.');
            console.error(
              'Set it as an environment variable or update the value in index.js',
            );
          }
        } finally {
          if (browser) {
            await browser.close();
            console.log('Browser connection closed');
          }
        }
      }

      runTest();

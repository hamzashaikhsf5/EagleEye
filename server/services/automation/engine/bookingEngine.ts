import puppeteer, { Browser, Page } from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
import {
  BookingRequest,
  BookingResult,
  BookingStep,
  CourseRules,
  EngineOptions,
  RuntimeVariables,
  StepResult
} from './types';
import { courseRegistry } from './registry';

const BROWSERLESS_URL = process.env.BROWSERLESS_URL || 'wss://production-sfo.browserless.io';
const BROWSERLESS_TOKEN = process.env.BROWSERLESS_TOKEN;

const DEFAULT_OPTIONS: EngineOptions = {
  headless: true,
  timeout: 30000,
  screenshotOnError: true,
  screenshotDir: '/tmp/automation-screenshots',
  retryCount: 2,
  retryDelay: 1000,
  debugMode: false
};

async function captureArtifact(page: Page, artifactsDir: string, stepIndex: number, stepName: string): Promise<void> {
  if (!artifactsDir) return;
  try {
    if (!fs.existsSync(artifactsDir)) fs.mkdirSync(artifactsDir, { recursive: true });
    const prefix = String(stepIndex).padStart(2, '0');
    const safeName = stepName.replace(/[^a-zA-Z0-9_-]/g, '_').substring(0, 60);
    const pngPath = path.join(artifactsDir, `${prefix}_${safeName}.png`);
    const htmlPath = path.join(artifactsDir, `${prefix}_${safeName}.html`);
    await page.screenshot({ path: pngPath, fullPage: true });
    const html = await page.content();
    fs.writeFileSync(htmlPath, html, 'utf-8');
    console.log(`[E2E] Captured artifact: ${pngPath} (URL: ${page.url()})`);
  } catch (e) {
    console.warn(`[E2E] Failed to capture artifact for step ${stepIndex}: ${(e as Error).message}`);
  }
}

function interpolateValue(value: string, variables: RuntimeVariables): string {
  return value.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    const val = variables[key];
    return val !== undefined ? String(val) : `{{${key}}}`;
  });
}

async function executeStep(
  page: Page,
  step: BookingStep,
  variables: RuntimeVariables,
  options: EngineOptions
): Promise<StepResult> {
  const startTime = Date.now();
  const result: StepResult = {
    step: 0,
    action: step.action,
    selector: step.selector,
    success: false,
    duration: 0
  };

  try {
    const timeout = step.timeout || options.timeout || 30000;

    switch (step.action) {
      case 'goto':
        const url = interpolateValue(step.url!, variables);
        await page.goto(url, { waitUntil: 'networkidle2', timeout });
        break;

      case 'waitFor':
        await page.waitForSelector(step.selector!, { timeout });
        break;

      case 'click':
        await page.waitForSelector(step.selector!, { timeout });
        // If step has a value, try to click element containing that text (useful for calendar days)
        if (step.value) {
          const interpolatedValue = interpolateValue(step.value, variables);
          const elements = await page.$$(step.selector!);
          let clicked = false;
          for (const el of elements) {
            const text = await el.evaluate(node => node.textContent?.trim() || '');
            if (text === interpolatedValue || text.includes(interpolatedValue)) {
              await el.click();
              clicked = true;
              console.log(`[${Date.now()}] Clicked element with text: ${text}`);
              break;
            }
          }
          if (!clicked) {
            // Fallback: click first matching element
            await page.click(step.selector!);
          }
        } else {
          await page.click(step.selector!);
        }
        break;

      case 'fill':
        const value = interpolateValue(step.value!, variables);
        await page.waitForSelector(step.selector!, { timeout });
        await page.click(step.selector!, { clickCount: 3 });
        await page.type(step.selector!, value);
        break;

      case 'select':
        const selectValue = interpolateValue(step.value!, variables);
        await page.waitForSelector(step.selector!, { timeout });
        await page.select(step.selector!, selectValue);
        break;

      case 'scroll':
        await page.evaluate((sel) => {
          const element = document.querySelector(sel);
          if (element) element.scrollIntoView({ behavior: 'smooth' });
        }, step.selector || 'body');
        break;

      case 'hover':
        await page.waitForSelector(step.selector!, { timeout });
        await page.hover(step.selector!);
        break;

      case 'waitForNavigation':
        await page.waitForNavigation({ waitUntil: 'networkidle2', timeout });
        break;

      case 'screenshot':
        const screenshotPath = path.join(
          options.screenshotDir || '/tmp',
          `${step.value || 'screenshot'}-${Date.now()}.png`
        );
        await page.screenshot({ path: screenshotPath, fullPage: true });
        result.screenshot = screenshotPath;
        break;

      case 'handleCaptcha':
        const captchaFrame = await page.$('iframe[src*="captcha"], iframe[src*="recaptcha"]');
        if (captchaFrame) {
          console.log(`[${Date.now()}] CAPTCHA detected - waiting for auto-solve...`);
          await new Promise(r => setTimeout(r, 8000));
          // Check if CAPTCHA is still present after wait
          const stillHasCaptcha = await page.$('iframe[src*="captcha"], iframe[src*="recaptcha"]');
          if (stillHasCaptcha) {
            console.log(`[${Date.now()}] CAPTCHA may still be present - continuing anyway`);
          } else {
            console.log(`[${Date.now()}] CAPTCHA appears to be solved`);
          }
        }
        break;

      case 'selectDate':
        console.log(`[${Date.now()}] Selecting date: ${variables.BOOKING_DATE}`);
        if (step.selector) {
          await page.waitForSelector(step.selector, { timeout });
          // Try multiple date input methods
          try {
            // Method 1: Direct input for date fields
            await page.click(step.selector, { clickCount: 3 });
            await page.type(step.selector, String(variables.BOOKING_DATE));
          } catch {
            // Method 2: Try clicking and using keyboard
            await page.click(step.selector);
            await page.keyboard.type(String(variables.BOOKING_DATE));
          }
        }
        break;

      case 'selectTeeTime':
        console.log(`[${Date.now()}] Selecting tee time: ${variables.BOOKING_TIME} with strategy: ${step.strategy || 'firstAvailable'}`);
        
        // If selector is provided and strategy is firstAvailable, just click the selector directly
        if (step.selector && (step.strategy === 'firstAvailable' || !step.strategy)) {
          await page.waitForSelector(step.selector, { timeout });
          await page.click(step.selector);
          console.log(`[${Date.now()}] Clicked tee time via provided selector: ${step.selector}`);
        } else if (step.selector) {
          // For other strategies, use the selector to find available time slots
          await page.waitForSelector(step.selector, { timeout });
          const timeSlots = await page.$$(step.selector);
          
          if (timeSlots.length > 0) {
            const targetTime = String(variables.BOOKING_TIME);
            let clicked = false;
            
            for (const slot of timeSlots) {
              const text = await slot.evaluate(el => el.textContent || '');
              if (step.strategy === 'exactTime' && text.includes(targetTime)) {
                await slot.click();
                clicked = true;
                console.log(`[${Date.now()}] Clicked exact time slot: ${text}`);
                break;
              }
            }
            
            if (!clicked) {
              // Fallback: click first time slot
              await timeSlots[0].click();
              console.log(`[${Date.now()}] Clicked first available time slot`);
            }
          }
        } else {
          // No selector provided, try generic selectors
          const genericSelectors = '.tee-time, .time-slot, [data-time], .available-time, li button';
          const timeSlots = await page.$$(genericSelectors);
          if (timeSlots.length > 0) {
            await timeSlots[0].click();
            console.log(`[${Date.now()}] Clicked first generic time slot`);
          }
        }
        break;

      case 'selectPlayers':
        console.log(`[${Date.now()}] Selecting players: ${variables.BOOKING_PLAYERS}`);
        if (step.selector) {
          await page.waitForSelector(step.selector, { timeout });
          const playerCount = String(variables.BOOKING_PLAYERS);
          // EZLinks uses 'string:X' format for player count
          const ezLinksFormat = `string:${playerCount}`;
          
          // Try select dropdown first
          try {
            await page.select(step.selector, ezLinksFormat);
            console.log(`[${Date.now()}] Selected players via dropdown (EZLinks format)`);
          } catch {
            try {
              await page.select(step.selector, playerCount);
              console.log(`[${Date.now()}] Selected players via dropdown (standard)`);
            } catch {
              // Fallback: try input field (clear and type)
              try {
                await page.click(step.selector, { clickCount: 3 });
                await page.type(step.selector, ezLinksFormat);
                console.log(`[${Date.now()}] Typed players into input field`);
              } catch {
                // Last resort: try finding buttons/options
                const playerOptions = await page.$$(`[data-players="${playerCount}"], option[value="${playerCount}"], option[value="${ezLinksFormat}"]`);
                if (playerOptions.length > 0) {
                  await playerOptions[0].click();
                  console.log(`[${Date.now()}] Clicked player option`);
                }
              }
            }
          }
        }
        break;

      case 'submitBooking':
        if (step.selector) {
          await page.waitForSelector(step.selector, { timeout });
          await page.click(step.selector);
          // Wait for navigation or response after submit
          await new Promise(r => setTimeout(r, 2000));
        }
        break;

      case 'login':
        console.log(`[${Date.now()}] Login step - credentials should be filled in subsequent fill steps`);
        break;

      case 'wait':
        const waitTime = step.timeout || 1000;
        console.log(`[${Date.now()}] Waiting for ${waitTime}ms`);
        await new Promise(r => setTimeout(r, waitTime));
        break;

      case 'keyPress':
        const key = step.key || 'Enter';
        console.log(`[${Date.now()}] Pressing key: ${key}`);
        await page.keyboard.press(key as any);
        break;

      default:
        throw new Error(`Unknown action type: ${step.action}`);
    }

    if (step.waitAfter) {
      await new Promise(r => setTimeout(r, step.waitAfter));
    }

    result.success = true;
  } catch (error) {
    result.success = step.optional === true;
    result.error = (error as Error).message;

    if (options.screenshotOnError && !step.optional) {
      try {
        const errorScreenshotPath = path.join(
          options.screenshotDir || '/tmp',
          `error-${step.action}-${Date.now()}.png`
        );
        await page.screenshot({ path: errorScreenshotPath });
        result.screenshot = errorScreenshotPath;
      } catch (e) {
        console.warn(`Failed to capture error screenshot: ${(e as Error).message}`);
      }
    }
  }

  result.duration = Date.now() - startTime;
  return result;
}

export async function bookTeeTime(
  request: BookingRequest,
  options: Partial<EngineOptions> = {}
): Promise<BookingResult> {
  const startTime = Date.now();
  const opts: EngineOptions = { ...DEFAULT_OPTIONS, ...options };

  const result: BookingResult = {
    success: false,
    courseId: request.courseId,
    screenshots: {},
    stepResults: [],
    duration: 0
  };

  if (!fs.existsSync(opts.screenshotDir!)) {
    fs.mkdirSync(opts.screenshotDir!, { recursive: true });
  }

  const rules = courseRegistry.get(request.courseId);
  if (!rules) {
    result.error = `No adapter registered for course: ${request.courseId}`;
    result.duration = Date.now() - startTime;
    return result;
  }

  const dateParts = request.bookingDetails.date.split('-');
  const bookingMonth = dateParts.length >= 2 ? dateParts[1] : '';
  const bookingDay = dateParts.length >= 3 ? dateParts[2] : '';
  
  const variables: RuntimeVariables = {
    BOOKING_DATE: request.bookingDetails.date,
    BOOKING_MONTH: bookingMonth,
    BOOKING_DAY: bookingDay,
    BOOKING_TIME: request.bookingDetails.time,
    BOOKING_PLAYERS: request.bookingDetails.players,
    USER_EMAIL: request.userCredentials?.email,
    USER_PASSWORD: request.userCredentials?.password,
    COURSE_USERNAME: request.courseCredentials?.username,
    COURSE_PASSWORD: request.courseCredentials?.password,
    CARD_NUMBER: request.paymentDetails?.cardNumber,
    CARD_EXPIRY: request.paymentDetails?.expiry,
    CARD_CVV: request.paymentDetails?.cvv,
    CARD_NAME: request.paymentDetails?.name,
    CARD_ZIP: request.paymentDetails?.zip
  };

  let browser: Browser | undefined;
  let page: Page | undefined;

  try {
    console.log(`[${Date.now()}] [BookingEngine] Starting booking for course: ${rules.courseName}`);
    console.log(`[${Date.now()}] [BookingEngine] Date: ${request.bookingDetails.date}, Time: ${request.bookingDetails.time}, Players: ${request.bookingDetails.players}`);

    const browserWSEndpoint = `${BROWSERLESS_URL}/stealth?token=${BROWSERLESS_TOKEN}`;
    browser = await puppeteer.connect({ browserWSEndpoint });
    console.log(`[${Date.now()}] [BookingEngine] Connected to Browserless`);

    page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });

    const beforeScreenshot = path.join(opts.screenshotDir!, `before-${request.courseId}-${Date.now()}.png`);

    let e2eArtifactsDir = process.env.E2E_ARTIFACTS_DIR || '';
    if (!e2eArtifactsDir && process.env.E2E_TEST_MODE === 'true') {
      const now = new Date();
      const ts = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}_${String(now.getHours()).padStart(2,'0')}${String(now.getMinutes()).padStart(2,'0')}${String(now.getSeconds()).padStart(2,'0')}`;
      e2eArtifactsDir = path.resolve(`./artifacts/e2e/${ts}`);
      console.log(`[E2E] Auto-created artifacts dir: ${e2eArtifactsDir}`);
    }

    for (let i = 0; i < rules.steps.length; i++) {
      const step = rules.steps[i];
      const stepLabel = step.description || step.action;
      console.log(`[${Date.now()}] [BookingEngine] Step ${i + 1}/${rules.steps.length}: ${step.action} ${stepLabel}`);

      const stepResult = await executeStep(page, step, variables, opts);
      stepResult.step = i + 1;
      result.stepResults.push(stepResult);

      if (e2eArtifactsDir) {
        await captureArtifact(page, e2eArtifactsDir, i + 1, stepLabel);
      }

      if (!stepResult.success && !step.optional) {
        result.error = `Step ${i + 1} (${step.action}) failed: ${stepResult.error}`;
        result.failureReason = step.description || step.action;
        if (e2eArtifactsDir) {
          await captureArtifact(page, e2eArtifactsDir, i + 1, `ERROR_${stepLabel}`);
        }
        break;
      }

      if (i === 0) {
        await page.screenshot({ path: beforeScreenshot, fullPage: true });
        result.screenshots.beforeBooking = beforeScreenshot;
      }
    }

    const pageContent = await page.content();
    const successFound = rules.successSignals.some(signal => 
      pageContent.toLowerCase().includes(signal.toLowerCase())
    );
    const failureFound = rules.failureSignals.some(signal => 
      pageContent.toLowerCase().includes(signal.toLowerCase())
    );

    if (successFound && !failureFound) {
      result.success = true;
      result.bookedDate = request.bookingDetails.date;
      result.bookedTime = request.bookingDetails.time;
      result.players = request.bookingDetails.players;
      console.log(`[${Date.now()}] [BookingEngine] Booking SUCCESS!`);
    } else if (failureFound) {
      const matchedSignal = rules.failureSignals.find(signal => 
        pageContent.toLowerCase().includes(signal.toLowerCase())
      );
      result.failureReason = matchedSignal || 'Unknown failure';
      console.log(`[${Date.now()}] [BookingEngine] Booking FAILED: ${result.failureReason}`);
    }

    const afterScreenshot = path.join(opts.screenshotDir!, `after-${request.courseId}-${Date.now()}.png`);
    await page.screenshot({ path: afterScreenshot, fullPage: true });
    result.screenshots.afterBooking = afterScreenshot;

  } catch (error) {
    result.error = (error as Error).message;
    console.error(`[${Date.now()}] [BookingEngine] Error: ${result.error}`);

    if (page && opts.screenshotOnError) {
      try {
        const errorScreenshot = path.join(opts.screenshotDir!, `error-${request.courseId}-${Date.now()}.png`);
        await page.screenshot({ path: errorScreenshot });
        result.screenshots.error = errorScreenshot;
      } catch (e) {
        console.warn(`Failed to capture error screenshot`);
      }
    }
  } finally {
    if (browser) {
      await browser.close();
    }
  }

  result.duration = Date.now() - startTime;
  console.log(`[${Date.now()}] [BookingEngine] Completed in ${result.duration}ms`);

  return result;
}

export { courseRegistry };

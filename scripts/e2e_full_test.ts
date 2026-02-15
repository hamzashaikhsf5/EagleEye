import http from 'http';
import https from 'https';
import path from 'path';
import fs from 'fs';
import { URL } from 'url';

const SERVER_BASE = process.env.E2E_SERVER_URL || 'http://localhost:5000';
const WEBHOOK_PATH = '/sms/inbound';
const ARTIFACTS_BASE = path.resolve('./artifacts/e2e');

const TEST_FROM = '+19297660541';
const TEST_BODY = 'book me a tee time for 2 players at lakepark golf course for 11:05am on February 19, 2026';
const TEST_TO = process.env.TWILIO_PHONE_NUMBER || '+10000000000';

const AUTOMATION_WAIT_SECS = 45;

function log(msg: string) {
  console.log(`[E2E ${new Date().toISOString()}] ${msg}`);
}

function postForm(urlStr: string, formData: Record<string, string>): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(urlStr);
    const encoded = new URLSearchParams(formData).toString();
    const isHttps = parsedUrl.protocol === 'https:';
    const lib = isHttps ? https : http;

    const options = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || (isHttps ? 443 : 80),
      path: parsedUrl.pathname + parsedUrl.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(encoded),
      },
    };

    const req = lib.request(options, (res) => {
      let body = '';
      res.on('data', (chunk: Buffer) => { body += chunk.toString(); });
      res.on('end', () => resolve({ status: res.statusCode || 0, body }));
    });
    req.on('error', reject);
    req.write(encoded);
    req.end();
  });
}

function getJson(urlStr: string, token?: string): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(urlStr);
    const isHttps = parsedUrl.protocol === 'https:';
    const lib = isHttps ? https : http;

    const headers: Record<string, string> = { 'Accept': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const options = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || (isHttps ? 443 : 80),
      path: parsedUrl.pathname + parsedUrl.search,
      method: 'GET',
      headers,
    };

    const req = lib.request(options, (res) => {
      let body = '';
      res.on('data', (chunk: Buffer) => { body += chunk.toString(); });
      res.on('end', () => resolve({ status: res.statusCode || 0, body }));
    });
    req.on('error', reject);
    req.end();
  });
}

async function waitForServer(maxWait = 15000): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < maxWait) {
    try {
      const res = await getJson(`${SERVER_BASE}/api/courses`);
      if (res.status === 200) return true;
    } catch { /* retry */ }
    await new Promise(r => setTimeout(r, 1000));
  }
  return false;
}

function getExistingArtifactDirs(): string[] {
  if (!fs.existsSync(ARTIFACTS_BASE)) return [];
  return fs.readdirSync(ARTIFACTS_BASE)
    .filter(d => fs.statSync(path.join(ARTIFACTS_BASE, d)).isDirectory())
    .sort();
}

function findNewArtifactDir(beforeDirs: string[]): string | null {
  const afterDirs = getExistingArtifactDirs();
  const newDirs = afterDirs.filter(d => !beforeDirs.includes(d));
  if (newDirs.length === 0) return null;
  const newest = newDirs[newDirs.length - 1];
  return path.join(ARTIFACTS_BASE, newest);
}

async function main() {
  console.log('='.repeat(70));
  console.log('  EagleEye TeeTime Agent — End-to-End Test');
  console.log('='.repeat(70));
  console.log('');
  log(`Server: ${SERVER_BASE}`);
  log(`Webhook: POST ${WEBHOOK_PATH}`);
  log(`From: ${TEST_FROM}`);
  log(`Body: "${TEST_BODY}"`);
  console.log('');

  log('PREREQUISITES:');
  log('  1. Server must be running with E2E_TEST_MODE=true');
  log('     (set E2E_TEST_MODE env var to "true" in development secrets, then restart)');
  log('  2. BROWSERLESS_URL and BROWSERLESS_TOKEN must be set for browser automation');
  log('  3. The phone number +19297660541 must be registered to a user in the database');
  console.log('');

  log('Step 1: Checking if server is reachable...');
  const serverReady = await waitForServer();
  if (!serverReady) {
    log('ERROR: Server not reachable at ' + SERVER_BASE);
    log('Make sure the app is running (npm run dev).');
    process.exit(1);
  }
  log('Server is up and responding.');

  log('Step 2: Checking BROWSERLESS env vars...');
  const browserlessUrl = process.env.BROWSERLESS_URL;
  const browserlessToken = process.env.BROWSERLESS_TOKEN;
  if (!browserlessUrl && !browserlessToken) {
    log('WARNING: BROWSERLESS_URL / BROWSERLESS_TOKEN not set in this process.');
    log('The server may have them in its own environment. Check server console.');
  } else {
    log(`BROWSERLESS_URL: ${browserlessUrl ? '(set)' : '(not set)'}`);
    log(`BROWSERLESS_TOKEN: ${browserlessToken ? '(set)' : '(not set)'}`);
  }

  const dirsBefore = getExistingArtifactDirs();
  log(`Existing artifact dirs before test: ${dirsBefore.length}`);

  console.log('');
  log('Step 3: Sending simulated Twilio webhook POST...');

  const messageSid = `SM_TEST_${Date.now()}`;
  const formPayload = {
    From: TEST_FROM,
    Body: TEST_BODY,
    To: TEST_TO,
    MessageSid: messageSid,
    AccountSid: 'AC_TEST_ACCOUNT',
    NumMedia: '0',
  };

  log(`MessageSid: ${messageSid}`);

  let bookingConfirmed = false;

  try {
    const webhookRes = await postForm(`${SERVER_BASE}${WEBHOOK_PATH}`, formPayload);
    log(`Webhook HTTP ${webhookRes.status}`);

    if (webhookRes.status !== 200) {
      log(`ERROR: Webhook returned ${webhookRes.status}. Check server logs.`);
      log(`Response: ${webhookRes.body.substring(0, 300)}`);
      process.exit(1);
    }

    const twimlBody = webhookRes.body;
    const messageMatch = twimlBody.match(/<Message>(.*?)<\/Message>/s);
    if (messageMatch) {
      log(`TwiML Reply: "${messageMatch[1]}"`);
    } else {
      log(`Raw response: ${twimlBody.substring(0, 300)}`);
    }

    bookingConfirmed = twimlBody.toLowerCase().includes('got it') || twimlBody.includes('✅');
    if (bookingConfirmed) {
      log('All booking fields parsed. Automation triggered asynchronously on server.');
    } else if (twimlBody.toLowerCase().includes('couldn\'t match')) {
      log('ERROR: User not found for phone number. Register +19297660541 first.');
      process.exit(1);
    } else {
      log('Booking intent incomplete — server asked for more info. Check reply above.');
    }

  } catch (error) {
    log(`ERROR posting to webhook: ${(error as Error).message}`);
    process.exit(1);
  }

  console.log('');
  if (bookingConfirmed) {
    log(`Step 4: Waiting ${AUTOMATION_WAIT_SECS}s for Browserless automation to complete...`);
    log('(Check server console for real-time [BookingEngine] logs)');

    for (let elapsed = 0; elapsed < AUTOMATION_WAIT_SECS; elapsed += 5) {
      await new Promise(r => setTimeout(r, 5000));
      const newDir = findNewArtifactDir(dirsBefore);
      if (newDir) {
        const files = fs.readdirSync(newDir);
        log(`[${elapsed + 5}s] Artifacts dir found: ${newDir} (${files.length} files)`);
      } else {
        log(`[${elapsed + 5}s] Waiting for automation artifacts...`);
      }
    }
  } else {
    log('Step 4: Skipped (no automation triggered - booking was incomplete).');
  }

  console.log('');
  log('Step 5: Collecting results...');

  const newArtifactDir = findNewArtifactDir(dirsBefore);

  const defaultScreenshotDir = '/tmp/automation-screenshots';
  let defaultScreenshots: string[] = [];
  try {
    if (fs.existsSync(defaultScreenshotDir)) {
      defaultScreenshots = fs.readdirSync(defaultScreenshotDir);
    }
  } catch { /* ignore */ }

  console.log('');
  console.log('='.repeat(70));
  console.log('  E2E TEST SUMMARY');
  console.log('='.repeat(70));
  log(`Webhook: POST ${SERVER_BASE}${WEBHOOK_PATH}`);
  log(`MessageSid: ${messageSid}`);
  log(`From: ${TEST_FROM}`);
  log(`Booking confirmed: ${bookingConfirmed ? 'YES' : 'NO'}`);

  if (newArtifactDir) {
    const artifactFiles = fs.readdirSync(newArtifactDir);
    log(`Per-step artifacts: ${newArtifactDir}`);
    log(`  Files: ${artifactFiles.length}`);
    artifactFiles.forEach(f => {
      const stat = fs.statSync(path.join(newArtifactDir, f));
      log(`    ${f} (${(stat.size / 1024).toFixed(1)} KB)`);
    });
  } else {
    log('Per-step artifacts: NONE');
    log('  (Server may not have E2E_TEST_MODE=true, or Browserless not connected)');
  }

  if (defaultScreenshots.length > 0) {
    log(`Default screenshots: ${defaultScreenshotDir} (${defaultScreenshots.length} files)`);
    defaultScreenshots.slice(-6).forEach(f => log(`    ${f}`));
  }

  console.log('');
  log('To view screenshots, open the artifacts folder in the Replit file browser.');
  log('For detailed step-by-step logs, check the server console output.');
  console.log('='.repeat(70));
}

main().catch(err => {
  console.error('E2E test failed:', err);
  process.exit(1);
});

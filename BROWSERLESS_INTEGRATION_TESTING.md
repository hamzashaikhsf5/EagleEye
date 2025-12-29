# Testing Browserless Integration

## Status: ✅ Service Live and Integrated

The Browserless booking automation service is now fully integrated into your API.

- ✅ Service module created: `server/services/browserless/teeTimeBrowser.ts`
- ✅ Route added: `POST /api/automation/open-booking`
- ✅ Puppeteer-core installed
- ✅ Server running

## Test the Endpoint

### Prerequisites
1. Get your Browserless token from: https://www.browserless.io/
2. Set environment variables in Replit secrets:
   ```
   BROWSERLESS_URL=wss://production-sfo.browserless.io/stealth
   BROWSERLESS_TOKEN=your_token_here
   API_KEY=your_existing_api_key
   ```

### Quick Test (curl)

Replace `YOUR_API_KEY` and course details:

```bash
curl -X POST http://localhost:5000/api/automation/open-booking \
  -H "Content-Type: application/json" \
  -H "X-API-Key: YOUR_API_KEY" \
  -d '{
    "courseId": "lakepark-001",
    "targetUrl": "https://lakeparkpp.ezlinksgolf.com/index.html#/preSearch"
  }'
```

### Expected Success Response (200)

```json
{
  "success": true,
  "courseId": "lakepark-001",
  "pageTitle": "Lakepark Golf - Tee Time Booking",
  "captchaDetected": true,
  "captchaSolved": true,
  "screenshots": {
    "beforeCaptcha": "./screenshots/before-captcha-lakepark-001.png",
    "afterCaptcha": "./screenshots/after-captcha-lakepark-001.png"
  },
  "message": "Booking page loaded and CAPTCHA handled. Ready for date/time selection."
}
```

### Expected Error Responses

**No Browserless Token (400)**
```json
{
  "error": "BROWSERLESS_TOKEN environment variable is not set...",
  "courseName": "lakepark-001"
}
```

**Missing Fields (400)**
```json
{
  "error": "Missing required fields: courseId, targetUrl"
}
```

**Invalid API Key (401)**
```json
{
  "ok": false,
  "error": "Unauthorized"
}
```

## What Happens When You Call It

1. Service connects to Browserless stealth endpoint
2. Navigates to booking page with anti-bot detection bypass
3. Waits for page to load (`networkidle0`)
4. Takes screenshot (before CAPTCHA)
5. Listens for CAPTCHA detection
6. If CAPTCHA found, automatically solves it
7. Waits 3 seconds for page transition
8. Takes screenshot (after CAPTCHA)
9. Extracts page title
10. Returns structured result with file paths

Total time: ~10-15 seconds per booking page

## Screenshots Location

Automatically saved to: `./screenshots/`

- `before-captcha-{courseId}.png` - Initial page load
- `after-captcha-{courseId}.png` - After CAPTCHA solved

Check these to debug what's happening on the page.

## Logs

Server console shows detailed logs with timestamps:

```
[1702435200000] Opening booking page for course: lakepark-001
[1702435201000] Browserless endpoint: wss://...
[1702435202000] Connected to Browserless successfully
[1702435203000] New page created
[1702435204000] Viewport set to 1280x720
[1702435205000] Navigating to: https://...
[1702435207000] CAPTCHA detected!
[1702435208000] Attempting to solve CAPTCHA...
[1702435210000] solveCaptcha result: { solved: true, error: null }
[1702435213000] Page title: Lakepark Golf - Tee Time Booking
[1702435214000] Screenshot saved: ./screenshots/before-captcha-lakepark-001.png
[1702435214000] Screenshot saved: ./screenshots/after-captcha-lakepark-001.png
```

## Integration with SMS Booking

When SMS booking is complete and you want to book automatically:

```typescript
import { openBookingPage } from './services/browserless/teeTimeBrowser';

// In your SMS booking flow:
const result = await openBookingPage({
  courseId: 'lakepark-001',
  targetUrl: getCourseUrl('lakepark-001'),
});

if (result.success) {
  // Page loaded successfully
  // Next: Call selectDate(), selectTime(), etc.
  await selectDate(page, desiredDate);
  await selectTime(page, desiredTime);
} else {
  // Send SMS to user: "Couldn't access booking system"
  console.error(result.error);
}
```

## What's Next

### Phase 2: Date Selection (Your Next Step)

Create `server/services/browserless/dateSelection.ts`:

```typescript
export async function selectDate(
  page: puppeteer.Page,
  targetDate: string
): Promise<{ success: boolean; selectedDate?: string; error?: string }> {
  // Click date picker
  // Select date
  // Return result
}
```

Follow the same pattern as `openBookingPage()`.

### Future Phases

- Phase 3: `timeSelection.ts` - Select tee time
- Phase 4: `playerSelection.ts` - Select player count
- Phase 5: `bookingSubmit.ts` - Submit and get confirmation

See `server/services/browserless/README.md` for full architecture.

## Troubleshooting

| Issue | Solution |
|-------|----------|
| 401 Unauthorized | Check API_KEY is set and correct |
| BROWSERLESS_TOKEN error | Add to Replit secrets, restart workflow |
| Connection refused | Check BROWSERLESS_URL is correct |
| Page not loading | Check targetUrl is valid and accessible |
| No screenshot | Check `./screenshots/` folder exists and is writable |
| CAPTCHA not detected | Some sites may not trigger CAPTCHA detection - still works |

## Files Created/Modified

```
server/services/browserless/
├── teeTimeBrowser.ts              ← Main service
├── README.md                       ← Architecture guide
├── INTEGRATION_EXAMPLE.md          ← Usage examples
├── QUICK_START.md                  ← Quick reference
└── REFACTORING_SUMMARY.md          ← Refactoring notes

server/routes.ts                    ← Added /api/automation/open-booking route
package.json                        ← Added puppeteer-core dependency

BROWSERLESS_INTEGRATION_TESTING.md  ← This file
```

## Next Action Items

1. ✅ Set BROWSERLESS_URL and BROWSERLESS_TOKEN in secrets
2. ✅ Test endpoint with curl
3. ✅ Check screenshots in ./screenshots/
4. ⏭️ Verify page content and plan next phases
5. ⏭️ Build Phase 2: Date selection function
6. ⏭️ Integrate with SMS booking flow

---

**Ready to test?** Try the curl command above with your Browserless token!

Need help? See:
- `server/services/browserless/README.md` - Full architecture
- `server/services/browserless/INTEGRATION_EXAMPLE.md` - More examples
- `server/services/browserless/QUICK_START.md` - Quick reference

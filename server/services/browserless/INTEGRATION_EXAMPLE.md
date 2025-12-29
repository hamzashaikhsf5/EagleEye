# Integrating Browserless Booking Service

## Quick Start: Add This Route to Your API

Add this example to `server/routes.ts` to expose the booking automation:

```typescript
import { openBookingPage } from '../services/browserless/teeTimeBrowser';

// In your routes setup:
app.post("/api/automation/open-booking", requireApiKey, async (req, res) => {
  try {
    const { courseId, targetUrl } = req.body;

    if (!courseId || !targetUrl) {
      return res.status(400).json({
        error: "Missing required fields: courseId, targetUrl"
      });
    }

    console.log(`[API] Opening booking for course: ${courseId}`);
    
    const result = await openBookingPage({
      courseId,
      targetUrl,
    });

    if (!result.success) {
      return res.status(400).json({
        error: result.error,
        courseName: courseId
      });
    }

    res.json({
      success: true,
      courseId,
      pageTitle: result.pageTitle,
      captchaHandled: result.captchaDetected && result.captchaSolved,
      screenshots: result.screenshots,
      message: "Booking page loaded and CAPTCHA handled. Ready for date/time selection."
    });
  } catch (error) {
    console.error("Booking open error:", error);
    res.status(500).json({ error: (error as Error).message });
  }
});
```

## How It's Called from SMS Booking Flow

When SMS booking system needs to book a tee time:

```typescript
// In server/sms.ts or sms-parser.ts
import { openBookingPage } from './services/browserless/teeTimeBrowser';

// When booking details are complete:
const bookingUrl = getCourseBookingUrl(courseId); // Get URL from your courses table

const result = await openBookingPage({
  courseId,
  targetUrl: bookingUrl,
});

if (result.success) {
  // Next: Send SMS back to user "Attempting to book..."
  // Then: Call date/time selection functions (future phases)
  
  queue.push({
    courseId,
    userId,
    date,
    time,
    players,
    phase: 'page-loaded',
    pageTitle: result.pageTitle
  });
} else {
  // Send SMS: "Could not access booking system, try again later"
  logError(`Booking failed: ${result.error}`);
}
```

## Environment Setup

Make sure your Replit has these secrets set:

```bash
BROWSERLESS_URL=wss://production-sfo.browserless.io/stealth
BROWSERLESS_TOKEN=<your_browserless_api_key>
```

Get your token from: https://www.browserless.io/

## Testing the Integration

### Curl Test
```bash
curl -X POST http://localhost:5000/api/automation/open-booking \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your_api_key" \
  -d '{
    "courseId": "grapevine-001",
    "targetUrl": "https://lakeparkpp.ezlinksgolf.com/index.html#/preSearch"
  }'
```

### Expected Response (Success)
```json
{
  "success": true,
  "courseId": "grapevine-001",
  "pageTitle": "Lakepark Golf - Tee Time Booking",
  "captchaHandled": true,
  "screenshots": {
    "beforeCaptcha": "./screenshots/before-captcha-grapevine-001.png",
    "afterCaptcha": "./screenshots/after-captcha-grapevine-001.png"
  },
  "message": "Booking page loaded and CAPTCHA handled. Ready for date/time selection."
}
```

### Expected Response (Error)
```json
{
  "error": "BROWSERLESS_TOKEN environment variable is not set.",
  "courseName": "grapevine-001"
}
```

## Next Steps: Date/Time Selection

Once `openBookingPage()` succeeds, you'll need to build the date selection phase:

1. **Create** `server/services/browserless/dateSelection.ts`
   - Accept: `page, targetDate`
   - Find date picker element
   - Click and select date
   - Return: `{ success, selectedDate, screenshot }`

2. **Add API route** `/api/automation/select-date`
   - Takes courseId, date from booking queue
   - Calls `selectDate()` 
   - Updates booking queue status

3. **Repeat for time selection, player count, submit**

See `/server/services/browserless/README.md` for full architecture diagram.

## Debugging Tips

- **Screenshots stored in:** `./screenshots/` directory (auto-created)
- **Before-CAPTCHA image:** Shows initial page load with CAPTCHA if present
- **After-CAPTCHA image:** Shows page after CAPTCHA solved
- **Check console logs** for timestamps showing exact flow: navigate → detect CAPTCHA → solve → continue
- **Common errors:**
  - `BROWSERLESS_TOKEN is not set` → Add env var
  - `Connection refused` → Check Browserless URL is correct
  - `networkidle0 timeout` → Page takes too long to load, may need `waitUntil: 'domcontentloaded'`

## Security Notes

- ✅ BROWSERLESS_TOKEN is read from environment variables only (never logged)
- ✅ Screenshots are saved locally, not sent anywhere
- ✅ API requires `requireApiKey` middleware (only accessible to authenticated automation)
- ✅ Course booking URLs should be stored in database, not hardcoded

## Architecture Summary

```
SMS Booking Message
       ↓
Parse booking details (course, date, time, players)
       ↓
[PHASE 1] ← openBookingPage({ courseId, targetUrl })
  - Navigate to booking URL
  - Detect & solve CAPTCHA
  - Return screenshots
       ↓
[PHASE 2] ← selectDate(page, date)  (TODO)
  - Find date picker
  - Select date
  - Return updated state
       ↓
[PHASE 3] ← selectTime(page, time)  (TODO)
  - Find time slot
  - Select time
  - Return updated state
       ↓
[PHASE 4] ← selectPlayers(page, count)  (TODO)
  - Find player count selector
  - Select count
  - Return updated state
       ↓
[PHASE 5] ← submitBooking(page)  (TODO)
  - Click submit
  - Wait for confirmation
  - Extract booking code
       ↓
Send SMS confirmation to user: "Your booking is confirmed!"
```

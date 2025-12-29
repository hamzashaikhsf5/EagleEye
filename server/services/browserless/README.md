# Browserless Tee Time Booking Service

Reusable Puppeteer + Browserless module for automating golf tee-time booking workflows with CAPTCHA detection and solving.

## Usage

### Basic: Navigate to Booking Page

```typescript
import { openBookingPage } from '../services/browserless/teeTimeBrowser';

// Call from your API route or booking flow
const result = await openBookingPage({
  courseId: 'grapevine-001',
  targetUrl: 'https://lakeparkpp.ezlinksgolf.com/index.html#/preSearch',
  screenshotDir: './screenshots' // optional, defaults to ./screenshots
});

// Returns:
// {
//   success: true,
//   pageTitle: "Lakepark Booking",
//   captchaDetected: true,
//   captchaSolved: true,
//   screenshots: {
//     beforeCaptcha: './screenshots/before-captcha-grapevine-001.png',
//     afterCaptcha: './screenshots/after-captcha-grapevine-001.png'
//   }
// }
```

## Environment Variables Required

```bash
BROWSERLESS_URL=wss://production-sfo.browserless.io/stealth
BROWSERLESS_TOKEN=your_api_token_here
```

## What This Service Does

1. ✅ Connects to Browserless stealth endpoint (avoids anti-bot detection)
2. ✅ Navigates to booking URL with `networkidle0` wait
3. ✅ Detects CAPTCHA presence via Browserless CDP events
4. ✅ Automatically solves detected CAPTCHAs
5. ✅ Captures before/after screenshots
6. ✅ Returns structured result with metadata
7. ✅ Handles errors gracefully with detailed messages

## Architecture: Where Future Booking Logic Lives

### Phase 1: Page Navigation ✅ (Current)
```
openBookingPage() → navigates to URL, handles CAPTCHA
```

### Phase 2: Date Selection (TODO)
Create `selectDate()` function that:
- Takes the puppeteer page object from Phase 1
- Locates date picker element
- Selects desired date
- Returns updated page state

```typescript
// server/services/browserless/dateSelection.ts
export async function selectDate(page: puppeteer.Page, targetDate: string) {
  // Click date picker
  // Type or select date
  // Verify selection
  // Return { success, selectedDate, screenshot }
}
```

### Phase 3: Time Selection (TODO)
```typescript
// server/services/browserless/timeSelection.ts
export async function selectTime(page: puppeteer.Page, targetTime: string) {
  // Similar pattern: click, select, verify
  // Return { success, selectedTime, screenshot }
}
```

### Phase 4: Player Count (TODO)
```typescript
// server/services/browserless/playerSelection.ts
export async function selectPlayerCount(page: puppeteer.Page, count: number) {
  // Select dropdown or increment players
  // Return { success, count, screenshot }
}
```

### Phase 5: Submit Booking (TODO)
```typescript
// server/services/browserless/bookingSubmit.ts
export async function submitBooking(page: puppeteer.Page) {
  // Click submit button
  // Wait for confirmation page
  // Return { success, confirmationCode?, screenshot }
}
```

## Integration Pattern in Routes

```typescript
// In server/routes.ts or a new server/routes/booking.ts

app.post('/api/booking/execute', async (req, res) => {
  try {
    const { courseId, targetUrl, targetDate, targetTime, playerCount } = req.body;

    // Phase 1: Open page & handle CAPTCHA
    const pageResult = await openBookingPage({ courseId, targetUrl });
    if (!pageResult.success) {
      return res.status(400).json({ error: pageResult.error });
    }

    // Phase 2-5: Future steps would chain here
    // const dateResult = await selectDate(page, targetDate);
    // const timeResult = await selectTime(page, targetTime);
    // const playerResult = await selectPlayerCount(page, playerCount);
    // const submitResult = await submitBooking(page);

    res.json({
      phase: 'page-loaded',
      pageTitle: pageResult.pageTitle,
      captchaHandled: pageResult.captchaDetected && pageResult.captchaSolved,
      screenshots: pageResult.screenshots,
    });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});
```

## Error Handling

All functions return structured results:
```typescript
interface BrowserlessFunctionResult {
  success: boolean;
  error?: string;
  // ... additional fields specific to function
}
```

Errors are:
- Logged with timestamps to server console
- Returned in result object (caller decides what to do)
- Bubbled up with clear messages for troubleshooting

## Design Principles

1. **No Auto-Execution** - Functions only run when called explicitly
2. **Pure Logging** - All actions logged with timestamps for debugging
3. **Graceful Degradation** - Missing CAPTCHA? Still returns success
4. **Structured Returns** - Caller always gets consistent result object
5. **Screenshot Everything** - Every major step has a screenshot for debugging
6. **Modular** - Each phase is a separate file/function for testing & reuse

# Quick Start: Browserless Booking Service

## What I Built

Your Puppeteer + Browserless test code has been refactored into a reusable service module:

```
✅ server/services/browserless/
   ├── teeTimeBrowser.ts        (Main service - ready to import)
   ├── README.md                (Architecture & design patterns)
   ├── INTEGRATION_EXAMPLE.md   (How to call it from routes)
   └── QUICK_START.md           (This file)
```

## 3 Files to Know

### 1. Main Service (`teeTimeBrowser.ts`)
**What it exports:**
```typescript
export async function openBookingPage({
  courseId: string,
  targetUrl: string,
  screenshotDir?: string  // optional
}): Promise<BookingPageResult>
```

**What it returns:**
```typescript
{
  success: boolean,
  pageTitle: string,
  captchaDetected: boolean,
  captchaSolved?: boolean,
  screenshots: {
    beforeCaptcha?: string,
    afterCaptcha?: string
  },
  error?: string
}
```

### 2. README.md
Explains architecture for multi-phase booking:
- Phase 1: ✅ Navigate page & handle CAPTCHA (done)
- Phase 2-5: 🚧 Date/Time/Players/Submit (extension points shown)

### 3. INTEGRATION_EXAMPLE.md
Complete code ready to copy-paste into your routes.

## How to Use It

### Option A: Quick Integration (Copy-Paste Ready)
See `INTEGRATION_EXAMPLE.md` - has complete route code to add to `server/routes.ts`

### Option B: Use in SMS Booking Flow
```typescript
import { openBookingPage } from './services/browserless/teeTimeBrowser';

// When SMS booking is complete
const result = await openBookingPage({
  courseId: 'grapevine-001',
  targetUrl: getCourseBookingUrl(courseId),
});

if (result.success) {
  // Page loaded, CAPTCHA handled
  // Ready for next phase (date selection, etc.)
  logBookingProgress(result);
} else {
  // Send SMS: "Couldn't access booking system"
  console.error(result.error);
}
```

## Environment Setup

Add these to your Replit secrets:
```
BROWSERLESS_URL=wss://production-sfo.browserless.io/stealth
BROWSERLESS_TOKEN=your_token_here
```

Get free token at: https://www.browserless.io/

## Key Differences from Original

| Original | Refactored |
|----------|-----------|
| Runs immediately on startup | Only runs when you call it |
| Hardcoded test URL | Takes courseId + targetUrl params |
| Loose output | Structured `BookingPageResult` |
| No timestamp logging | Full timestamp logging for debugging |
| Single use | Reusable module |

## Design Principles Preserved

✅ **No invented logic** - Uses your exact working code  
✅ **Keeps Browserless stealth** - Anti-bot bypass intact  
✅ **Keeps CAPTCHA detection** - Automatic solving intact  
✅ **Keeps screenshots** - before-captcha and after-captcha  
✅ **Environment variables** - Read from process.env  
✅ **Error handling** - Bubbles up to caller  

## Testing

```bash
# Minimal test with curl:
curl -X POST http://localhost:5000/api/automation/open-booking \
  -H "X-API-Key: your_api_key" \
  -H "Content-Type: application/json" \
  -d '{"courseId":"test","targetUrl":"https://example.com"}'
```

Screenshots auto-save to `./screenshots/` folder (created automatically).

## Logs

All actions logged with timestamps:
```
[1702435200000] Opening booking page for course: grapevine-001
[1702435201000] Connected to Browserless successfully
[1702435202000] New page created
[1702435203000] Navigating to: https://...
[1702435205000] CAPTCHA detected!
[1702435206000] solveCaptcha result: { solved: true, error: null }
```

## What's Next

Choose your next step:

### If you want Phase 2 (Date Selection)
See `README.md` → "Architecture: Where Future Booking Logic Lives"  
Create `dateSelection.ts` following the pattern shown

### If you want to test this now
Add the route from `INTEGRATION_EXAMPLE.md` to your `server/routes.ts`

### If you want SMS integration
Modify `server/sms.ts` to call `openBookingPage()` when booking is complete

## Notes

- Service is TypeScript (not JavaScript) for type safety
- Puppeteer-core is already in your package.json
- Screenshots stored locally (not uploaded anywhere)
- Logs include timestamps for debugging workflow
- Error messages are detailed for troubleshooting

---

**Status:** ✅ Ready to use  
**Testing:** Manual (via curl or routes)  
**Next Phase:** Date/time selection functions  
**Maintenance:** See `README.md` for architecture reference

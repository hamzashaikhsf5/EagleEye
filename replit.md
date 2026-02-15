# EagleEye TeeTime Agent

## Overview
Production-ready golf course booking management portal with PostgreSQL database (Neon), dual authentication (JWT for users, API key for automation), Twilio SMS integration, comprehensive admin portal for managing messages, bookings, KPIs, and golf courses. The system automates tee time reservations with CRUD operations, role-based access control, and SMS-based booking via natural language text messages.

## Recent Changes

### February 15, 2026 - E2E Test Harness
- Full end-to-end test script: `scripts/e2e_full_test.ts`
- How to run:
  1. Set `E2E_TEST_MODE=true` as a development env var (so the server picks it up)
  2. Restart the server (`npm run dev`)
  3. Run: `tsx scripts/e2e_full_test.ts`
- Simulates Twilio inbound webhook POST to `/sms/inbound`
- Hardcoded test: +19297660541, Lakepark, Feb 19 2026, 11:05am, 2 players
- When E2E_TEST_MODE=true on server: suppresses Twilio SMS sending, auto-creates artifacts dir
- Booking engine captures PNG screenshot + HTML snapshot for every step in the flow
- ERROR screenshots captured when steps fail
- Artifacts saved to `./artifacts/e2e/<timestamp>/`
- Test script auto-discovers server-created artifacts directory
- Fixed credential decryption in SMS flow (was passing "[encrypted]" to booking engine)
- Requires: BROWSERLESS_URL + BROWSERLESS_TOKEN set for browser automation

### February 15, 2026 - Comprehensive Data Encryption
- AES-256-GCM encryption for all sensitive user data in database
- Credential usernames: encrypted with ciphertext/iv/tag columns, plaintext masked as "[encrypted]"
- Credential passwords: encrypted with ciphertext/iv/tag columns (was plaintext in passwordEncrypted)
- User phone numbers: encrypted with ciphertext/iv/tag, SHA-256 hash for SMS lookup (phoneNumberHash)
- Payment card cardholder names: encrypted with ciphertext/iv/tag columns
- Payment card billing zips: encrypted with ciphertext/iv/tag columns
- Card numbers and CVVs already encrypted (prior implementation)
- Backward compatible: decrypt only if ciphertext columns populated, falls back to legacy data
- Phone number hashing uses E.164 normalization for consistent lookup
- Encryption key derived from SESSION_SECRET environment variable

### February 15, 2026 - Complete UI Redesign (Figma-Based)
- Replaced top navbar with sidebar layout (desktop sidebar + mobile hamburger menu with animations)
- New green color palette: #0E3B2E primary, #F7F9F8 backgrounds, #E6EAE8 borders
- CSS variable-based theming with full dark mode support via `.dark` class overrides
- Rounded cards (24px/32px border radius), bold/black font weights, Inter font
- Redesigned all pages: Dashboard, Courses, Credentials, Payment Cards, Bookings, Auth, 404
- AppLayout component (`client/src/components/app-layout.tsx`) wraps all authenticated pages
- PageShell component updated to use AppLayout with auth guard
- Installed `motion` (for sidebar animations) and `sonner` packages
- All backend functionality preserved: routing (wouter), data hooks (tanstack query), API calls

### February 08, 2026 - Secure Credit Card Management
- ✅ Added `payment_cards` table with AES-256-GCM encrypted card number and CVV
- ✅ Server-side encryption utility (`server/services/encryption.ts`) using SESSION_SECRET
- ✅ Full CRUD API routes: GET/POST/PUT/DELETE `/api/payment-cards`
- ✅ Payment Cards UI page with card grid display, add/edit/delete dialogs
- ✅ Card brand auto-detection (Visa, Mastercard, Amex, Discover)
- ✅ Default card designation with automatic toggle
- ✅ Only last 4 digits stored in plain text; full number never returned to frontend
- ✅ Dashboard integration with payment cards summary widget
- ✅ Navigation updated with "Cards" tab (Wallet icon)

### January 23, 2026 - Scalable Automation Framework v2
- ✅ Built complete Puppeteer Recorder → Browserless automation framework
- ✅ Central Booking Engine (`server/services/automation/engine/bookingEngine.ts`)
- ✅ Course Adapter Registry for scalable course management
- ✅ Rule Schema with standardized step definitions (ActionType, BookingStep, CourseRules)
- ✅ Puppeteer Recorder Parser for converting Chrome DevTools recordings
- ✅ Sensitive data sanitization (replaces credentials with placeholders)
- ✅ Lake Park GC adapter created from attached Puppeteer recording
- ✅ Original recording stored in `server/services/automation/recordings/`
- ✅ SMS flow integrated with booking engine + credential loading from database
- ✅ Added `wait` and `keyPress` action types for complex booking flows
- ✅ Course credentials loaded from `credentials` table by user/course
- **Placeholder Variables:**
  - `{{COURSE_USERNAME}}`, `{{COURSE_PASSWORD}}` - From credentials table
  - `{{BOOKING_DATE}}`, `{{BOOKING_MONTH}}`, `{{BOOKING_DAY}}` - Date components
  - `{{BOOKING_TIME}}`, `{{BOOKING_PLAYERS}}` - Booking details
  - `{{CARD_NUMBER}}`, `{{CARD_EXPIRY}}`, `{{CARD_CVV}}` - Payment (if needed)
- **New API Endpoints:**
  - `GET /api/automation/adapters` - List all registered course adapters
  - `GET /api/automation/adapters/:courseId` - Get specific adapter details
  - `POST /api/automation/book` - Execute booking via automation engine
  - `POST /api/automation/adapters/parse` - Parse and register Puppeteer recording

### January 16, 2026 - SMS → Course Matching → Browserless Integration
- ✅ Added `POST /api/automation/test-lakepark` endpoint for testing Browserless with Lake Park GC
- ✅ Added aliases for Lake Park: "lake park", "lake park gc", "lake park golf"
- ✅ Updated SMS flow to use alias-based course matching (`searchCoursesByName()`)
- ✅ Structured booking payload logged after SMS processing with course.bookingUrl included
- ✅ **SMS → Browserless automation now connected**: When SMS booking is complete, `openBookingPage()` is triggered automatically
- ✅ Automation runs asynchronously (doesn't block SMS response)
- ✅ Booking status updates to "processing" on automation success
- ✅ Added `updateBooking()` method to storage interface

### December 29, 2025 - Browserless Automation Service Integration
- ✅ Refactored Puppeteer + Browserless test code into reusable service module
- ✅ Created `server/services/browserless/teeTimeBrowser.ts` with `openBookingPage()` function
- ✅ Integrated into API routes: `POST /api/automation/open-booking` (API key protected)
- ✅ Installed puppeteer-core dependency
- ✅ Automatic screenshot capture (before/after CAPTCHA)
- ✅ CAPTCHA detection and auto-solving preserved from original working code
- ✅ Full timestamp logging for debugging
- ✅ Structured return values for integration into main booking flow
- ✅ Ready for Phase 2-5 extensions (date/time/players/submit)
- **Documentation:** See `server/services/browserless/README.md` and `BROWSERLESS_INTEGRATION_TESTING.md`

### November 10, 2025 - Inbound SMS Tee Time Booking Feature
- ✅ Implemented complete SMS booking workflow with natural language processing
- ✅ Added database schema for `booking_intents` and `sms_messages` tables
- ✅ Created SMS parsing utilities for extracting booking details (course, date, time, players)
- ✅ Built `/sms/inbound` webhook endpoint for Twilio integration
- ✅ Fixed critical timezone bug in date parser (now correctly uses America/Chicago timezone)
- ✅ Added conversation state management for multi-message bookings
- ✅ Integrated with existing booking queue system
- ✅ Implemented idempotency using Twilio MessageSid
- ✅ Added proper error handling and user-friendly responses

**Testing Results:**
- ✅ Complete booking in one message: "Book Grapevine on December 15 at 2pm for 4 players"
- ✅ Multi-message conversations: Partial request followed by additional details
- ✅ Relative date parsing: "next Saturday", "tomorrow", "today"
- ✅ Time format flexibility: "2pm", "14:00", "9am", "9:00 am"
- ✅ User verification: Rejects unknown phone numbers
- ✅ Idempotency: Duplicate MessageSids are properly handled
- ✅ Booking creation: Successfully creates bookings when all fields are present

### Previous Updates
- Fixed critical admin login issues: removed dotenv dependency causing deployment crashes, added trust proxy configuration for secure cookies behind HTTPS proxies, implemented case-insensitive email matching

## Project Architecture

### Authentication & Security
- **Dual Authentication System:**
  - JWT tokens for API users
  - API key for automation endpoints
  - Session-based auth for admin portal
  - Twilio webhook signature validation
- **Trust Proxy:** Enabled for production HTTPS deployments
- **Case-insensitive email matching** for admin login

### SMS Booking System
- **Natural Language Processing:** Extracts course name, date, time, and player count from SMS messages
- **Conversation State Management:** Tracks multi-message interactions via `booking_intents` table
- **Timezone Handling:** All dates parsed and stored in America/Chicago timezone using `Intl.DateTimeFormat`
- **Smart Follow-up Questions:** Asks for missing information intelligently
- **Idempotency:** Prevents duplicate processing using Twilio MessageSid
- **Integration:** Automatically creates bookings when all required fields are collected

### Database Schema
**Core Tables:**
- `users` - User accounts with phone numbers for SMS verification
- `courses` - Golf course information with booking details
- `bookings` - Tee time reservations linked to users and courses
- `credentials` - Encrypted course login credentials
- `messages` - SMS message audit trail (legacy)
- `booking_intents` - SMS conversation state for multi-message bookings
- `sms_messages` - Complete SMS message history with Twilio integration

**Key Features:**
- PostgreSQL with Neon backend
- Drizzle ORM for type-safe database operations
- AES-GCM encryption for sensitive credentials
- Proper foreign key relations and indexes

### Admin Portal
- Server-side rendering with EJS templates
- KPI dashboard with booking metrics
- Course management (CRUD operations)
- Message history viewing
- Booking queue management
- Trust proxy configuration for production deployments

### API Endpoints
**Public Endpoints:**
- `POST /sms/inbound` - Twilio SMS webhook (signature validated)
- `POST /api/auth/login` - User authentication
- `POST /api/auth/logout` - User logout

**Protected Endpoints (JWT):**
- `/api/courses` - Golf course CRUD
- `/api/bookings` - Booking management
- `/api/credentials` - Encrypted credential storage
- `/api/messages` - SMS message history

**Automation Endpoints (API Key):**
- `POST /api/automation/booking` - Automated booking creation
- `GET /api/automation/queue` - Pending bookings queue

**Admin Portal:**
- `/admin` - Dashboard with KPIs
- `/admin/courses` - Course management
- `/admin/bookings` - Booking overview
- `/admin/messages` - Message history

## User Preferences
- Use TypeScript for all code
- Follow fullstack_js development guidelines
- Prefer in-memory storage for simple data, PostgreSQL for production
- Use Drizzle ORM with type-safe schemas
- Implement proper error handling and user-friendly messages
- Test all critical paths before completion

## Environment Variables
**Required:**
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Session encryption key
- `API_KEY` - Automation endpoint authentication
- `ADMIN_EMAIL` - Admin account email
- `ADMIN_PASSWORD` - Admin account password

**Twilio Integration:**
- `TWILIO_ACCOUNT_SID` - Account identifier (from connector)
- `TWILIO_API_KEY` - API key for sending SMS (from connector)
- `TWILIO_API_KEY_SECRET` - API key secret (from connector)
- `TWILIO_PHONE_NUMBER` - Sending phone number (from connector)
- `TWILIO_AUTH_TOKEN` - Primary auth token for webhook validation (manual secret)

## Known Issues & Future Improvements
1. **Parser Enhancement:** Add pattern for "for 2" without requiring "players" suffix
2. **Testing:** Add unit tests for date parsing around midnight and DST boundaries
3. **Rate Limiting:** Consider adding rate limiting to prevent SMS spam
4. **Course Aliases:** Leverage `course_aliases` table for better course name matching
5. **Admin UI:** Consider adding SMS conversation viewer in admin portal

## Technical Debt
- Remove vestigial `messages` table (replaced by `sms_messages`)
- Consider consolidating SMS message storage patterns
- Add comprehensive logging for SMS parsing decisions
- Document timezone handling for future developers

## Architecture Decisions
- **SMS Conversation State:** Uses `booking_intents` table to track partial bookings across multiple messages
- **Timezone Strategy:** All dates normalized to America/Chicago using `Intl.DateTimeFormat` to avoid UTC conversion bugs
- **Idempotency:** Twilio MessageSid ensures duplicate webhook calls don't create duplicate records
- **Security:** Dual authentication allows both user-facing (JWT) and automation (API key) access patterns
- **Admin Portal:** Server-side rendering for better security and simpler deployment

## Development Workflow
1. Update schema in `shared/schema.ts`
2. Update storage interface in `server/storage.ts`
3. Implement API routes in `server/routes.ts`
4. Test with curl or Postman
5. Verify logs and database state
6. Deploy to production (publishing)

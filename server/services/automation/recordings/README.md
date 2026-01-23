# Puppeteer Recordings Folder

This folder contains Puppeteer Recorder scripts captured from Chrome DevTools. These recordings are converted into course adapters for the Browserless automation framework.

## How to Add a New Course

1. **Record the Booking Flow**
   - Open Chrome DevTools (F12)
   - Go to "Recorder" tab
   - Click "Create new recording"
   - Navigate through the complete booking flow on the golf course website
   - Export the recording as a Puppeteer script (.js file)

2. **Store the Recording**
   - Save the exported file to this folder with naming convention: `{coursename}_login_{timestamp}.js`
   - Example: `lakepark_login_1769191580933.js`

3. **Create the Adapter**
   - Parse the recording to create a rules file in `../adapters/`
   - Replace sensitive data with placeholders (see below)
   - Register the adapter in `../index.ts`

## Placeholder Variables

When converting recordings to adapters, replace sensitive data with these placeholders:

### Login Credentials (from `credentials` table)
- `{{COURSE_USERNAME}}` - Username for the golf course account
- `{{COURSE_PASSWORD}}` - Password for the golf course account

### User Information
- `{{USER_EMAIL}}` - User's email address
- `{{USER_PASSWORD}}` - User's account password

### Payment Information (if required)
- `{{CARD_NUMBER}}` - Credit card number
- `{{CARD_EXPIRY}}` - Card expiration date (MM/YY)
- `{{CARD_CVV}}` - Card security code
- `{{CARD_NAME}}` - Cardholder name
- `{{CARD_ZIP}}` - Billing zip code

### Booking Details (runtime)
- `{{BOOKING_DATE}}` - Full date (YYYY-MM-DD)
- `{{BOOKING_MONTH}}` - Month number (01-12)
- `{{BOOKING_DAY}}` - Day number (01-31)
- `{{BOOKING_TIME}}` - Requested tee time
- `{{BOOKING_PLAYERS}}` - Number of players

## File: lakepark_login_recording.js

**Course:** Lake Park Golf Course
**Provider:** EZLinks Golf
**URL:** https://lakeparkpp.ezlinksgolf.com/index.html#/search
**Recording Date:** January 2026

### Booking Flow Steps:
1. Navigate to booking search page
2. Open date picker and select month
3. Select day from calendar
4. Select number of players
5. Check course type (Lake Park Championship 18)
6. Click Search button
7. Select first available tee time from results
8. Select cart rental option
9. Click Continue to add to cart
10. Enter username (from credentials)
11. Enter password (from credentials)
12. Submit login form
13. Click Continue to complete booking

### Notes:
- Course requires login (no guest checkout)
- Cart rental is $28.00, paid at check-in
- No payment required at booking time
- No CAPTCHA detected during recording

### Credential Storage:
Credentials are stored in the `credentials` table with columns:
- `username` - Plain text username
- `password_encrypted` - Legacy encrypted password
- `password_ciphertext`, `password_iv`, `password_tag` - AES-GCM encrypted password

The booking engine loads credentials by matching `userId` and `courseId`.

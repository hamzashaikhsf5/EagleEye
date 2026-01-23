import { CourseRules } from '../engine/types';

export const lakeparkRules: CourseRules = {
  courseId: 'lakepark-golf-course-gc',
  courseName: 'Lake Park Golf Course',
  bookingUrl: 'https://lakeparkpp.ezlinksgolf.com/index.html#/preSearch',
  provider: 'ezlinks',
  
  capabilities: {
    supportsLogin: true,
    supportsGuestCheckout: false,
    requiresPaymentUpfront: false,
    requiresCaptcha: true,
    supportsMultiplePlayers: true,
    maxPlayers: 4,
    bookingWindowDays: 7
  },
  
  steps: [
    {
      action: 'goto',
      url: 'https://lakeparkpp.ezlinksgolf.com/index.html#/preSearch',
      description: 'Navigate to Lake Park booking page'
    },
    {
      action: 'handleCaptcha',
      description: 'Handle CAPTCHA if present',
      timeout: 10000,
      optional: true
    },
    {
      action: 'waitFor',
      selector: '.date-picker, [data-testid="date-picker"], input[type="date"]',
      timeout: 15000,
      description: 'Wait for booking form to load'
    },
    {
      action: 'selectDate',
      selector: '.date-picker, [data-testid="date-picker"], input[type="date"]',
      value: '{{BOOKING_DATE}}',
      description: 'Select booking date'
    },
    {
      action: 'click',
      selector: '.search-button, button[type="submit"], .btn-search',
      description: 'Search for available times'
    },
    {
      action: 'waitFor',
      selector: '.tee-time-list, .available-times, .time-slot',
      timeout: 20000,
      description: 'Wait for tee times to load'
    },
    {
      action: 'selectTeeTime',
      strategy: 'exactTime',
      value: '{{BOOKING_TIME}}',
      description: 'Select the requested tee time'
    },
    {
      action: 'selectPlayers',
      selector: '.player-count, select[name="players"], .golfer-select',
      value: '{{BOOKING_PLAYERS}}',
      description: 'Select number of players'
    },
    {
      action: 'screenshot',
      value: 'before-submit',
      description: 'Capture state before submission'
    },
    {
      action: 'click',
      selector: '.book-button, .reserve-button, button.confirm',
      description: 'Click book/reserve button'
    },
    {
      action: 'waitFor',
      selector: '.confirmation, .success, .booking-confirmed',
      timeout: 30000,
      description: 'Wait for confirmation'
    },
    {
      action: 'screenshot',
      value: 'confirmation',
      description: 'Capture confirmation screen'
    }
  ],
  
  loginSteps: [
    {
      action: 'click',
      selector: '.login-button, .sign-in, a[href*="login"]',
      description: 'Click login button'
    },
    {
      action: 'fill',
      selector: 'input[type="email"], input[name="email"], #email',
      value: '{{USER_EMAIL}}',
      description: 'Enter email'
    },
    {
      action: 'fill',
      selector: 'input[type="password"], input[name="password"], #password',
      value: '{{USER_PASSWORD}}',
      description: 'Enter password'
    },
    {
      action: 'click',
      selector: 'button[type="submit"], .login-submit',
      description: 'Submit login form'
    },
    {
      action: 'waitForNavigation',
      description: 'Wait for login to complete'
    }
  ],
  
  successSignals: [
    'confirmation',
    'booked',
    'reserved',
    'success',
    'thank you',
    'your tee time'
  ],
  
  failureSignals: [
    'sold out',
    'not available',
    'no times available',
    'error',
    'failed',
    'unable to book',
    'session expired'
  ],
  
  requiredVariables: [
    'BOOKING_DATE',
    'BOOKING_TIME',
    'BOOKING_PLAYERS'
  ],
  
  notes: [
    'EZLinks provider - common across many municipal courses',
    'CAPTCHA is typically solved by Browserless stealth mode',
    'Login may be required for member rates',
    'Booking window is typically 7 days'
  ],
  
  version: '1.0.0',
  lastUpdated: '2026-01-23'
};

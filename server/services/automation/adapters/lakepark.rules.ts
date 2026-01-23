import { CourseRules } from '../engine/types';

export const lakeparkRules: CourseRules = {
  courseId: 'lakepark-golf-course-gc',
  courseName: 'Lake Park Golf Course',
  bookingUrl: 'https://lakeparkpp.ezlinksgolf.com/index.html#/search',
  provider: 'ezlinks',
  
  capabilities: {
    supportsLogin: true,
    supportsGuestCheckout: false,
    requiresPaymentUpfront: false,
    requiresCaptcha: false,
    supportsMultiplePlayers: true,
    maxPlayers: 4,
    bookingWindowDays: 7
  },
  
  steps: [
    {
      action: 'goto',
      url: 'https://lakeparkpp.ezlinksgolf.com/index.html#/search',
      description: 'Navigate to Lake Park booking search page'
    },
    {
      action: 'waitFor',
      selector: '#dateInput',
      timeout: 10000,
      description: 'Wait for date input to load'
    },
    {
      action: 'click',
      selector: '#dateInput',
      description: 'Open date picker'
    },
    {
      action: 'click',
      selector: 'select.ui-datepicker-month',
      description: 'Click month selector'
    },
    {
      action: 'selectDate',
      selector: 'select.ui-datepicker-month',
      value: '{{BOOKING_MONTH}}',
      description: 'Select booking month'
    },
    {
      action: 'click',
      selector: '#ui-datepicker-div table tbody td a',
      value: '{{BOOKING_DAY}}',
      description: 'Select booking day from calendar'
    },
    {
      action: 'click',
      selector: '#pc',
      description: 'Click players dropdown'
    },
    {
      action: 'selectPlayers',
      selector: '#pc',
      value: '{{BOOKING_PLAYERS}}',
      description: 'Select number of players'
    },
    {
      action: 'click',
      selector: 'li.ng-scope li:nth-of-type(1) label',
      description: 'Select Lake Park Championship 18 course'
    },
    {
      action: 'click',
      selector: 'button',
      description: 'Click Search button'
    },
    {
      action: 'wait',
      timeout: 3000,
      description: 'Wait for search results'
    },
    {
      action: 'selectTeeTime',
      selector: 'li:nth-of-type(1) button',
      strategy: 'firstAvailable',
      description: 'Select first available tee time'
    },
    {
      action: 'wait',
      timeout: 2000,
      description: 'Wait for cart options modal'
    },
    {
      action: 'click',
      selector: 'uib-accordion > div > div:nth-of-type(2) p',
      description: 'Select cart option (Public Carts Available)'
    },
    {
      action: 'click',
      selector: '#addToCartBtn',
      description: 'Click Continue to add to cart'
    },
    {
      action: 'wait',
      timeout: 2000,
      description: 'Wait for login form'
    },
    {
      action: 'fill',
      selector: 'form > div:nth-of-type(1) input',
      value: '{{COURSE_USERNAME}}',
      description: 'Enter username from credentials'
    },
    {
      action: 'fill',
      selector: 'form > div:nth-of-type(2) input',
      value: '{{COURSE_PASSWORD}}',
      description: 'Enter password from credentials'
    },
    {
      action: 'keyPress',
      key: 'Enter',
      description: 'Submit login form'
    },
    {
      action: 'wait',
      timeout: 3000,
      description: 'Wait for login to complete'
    },
    {
      action: 'click',
      selector: '#buyTeeTime',
      description: 'Click Continue to complete booking'
    },
    {
      action: 'wait',
      timeout: 3000,
      description: 'Wait for confirmation'
    },
    {
      action: 'screenshot',
      description: 'Capture confirmation screenshot'
    }
  ],
  
  successSignals: [
    'confirmation',
    'booked',
    'success',
    'thank you',
    'confirmed',
    'reservation complete',
    'tee time reserved'
  ],
  
  failureSignals: [
    'sold out',
    'not available',
    'error',
    'failed',
    'unable',
    'no tee times',
    'fully booked',
    'login failed',
    'invalid credentials'
  ],
  
  requiredVariables: [
    'BOOKING_DATE',
    'BOOKING_MONTH',
    'BOOKING_DAY',
    'BOOKING_TIME',
    'BOOKING_PLAYERS',
    'COURSE_USERNAME',
    'COURSE_PASSWORD'
  ],
  
  notes: [
    'Recording source: attached_assets/Lakepark_login_1769191580933.js',
    'Original recording date: January 2026',
    'Login credentials loaded from user credentials table',
    'Uses EZLinks booking platform',
    'Cart rental fee: $28.00 at check-in',
    'Course: Lake Park Championship 18 (6 holes visible in recording)',
    'WARNING: Some selectors use nth-of-type which may be fragile'
  ],
  
  version: '2.0.0',
  lastUpdated: new Date().toISOString()
};

export const LAKEPARK_CREDENTIAL_MAPPING = {
  COURSE_USERNAME: 'username',
  COURSE_PASSWORD: 'password'
};

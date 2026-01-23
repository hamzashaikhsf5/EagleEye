export type ActionType = 
  | 'goto'
  | 'waitFor'
  | 'wait'
  | 'click'
  | 'fill'
  | 'select'
  | 'scroll'
  | 'hover'
  | 'screenshot'
  | 'waitForNavigation'
  | 'selectTeeTime'
  | 'selectDate'
  | 'selectPlayers'
  | 'submitBooking'
  | 'login'
  | 'handleCaptcha'
  | 'keyPress';

export type TeeTimeStrategy = 
  | 'firstAvailable'
  | 'exactTime'
  | 'timeWindow'
  | 'earliest'
  | 'latest';

export interface BookingStep {
  action: ActionType;
  selector?: string;
  url?: string;
  value?: string;
  key?: string;
  timeout?: number;
  optional?: boolean;
  description?: string;
  waitAfter?: number;
  strategy?: TeeTimeStrategy;
  fallbackSelector?: string;
}

export interface CourseCapabilities {
  supportsLogin: boolean;
  supportsGuestCheckout: boolean;
  requiresPaymentUpfront: boolean;
  requiresCaptcha: boolean;
  supportsMultiplePlayers: boolean;
  maxPlayers: number;
  bookingWindowDays: number;
}

export interface CourseRules {
  courseId: string;
  courseName: string;
  bookingUrl: string;
  provider: string;
  capabilities: CourseCapabilities;
  steps: BookingStep[];
  loginSteps?: BookingStep[];
  successSignals: string[];
  failureSignals: string[];
  requiredVariables: string[];
  notes?: string[];
  version: string;
  lastUpdated: string;
}

export interface RuntimeVariables {
  USER_EMAIL?: string;
  USER_PASSWORD?: string;
  CARD_NUMBER?: string;
  CARD_EXPIRY?: string;
  CARD_CVV?: string;
  CARD_NAME?: string;
  CARD_ZIP?: string;
  BOOKING_DATE?: string;
  BOOKING_TIME?: string;
  BOOKING_PLAYERS?: number;
  BOOKING_MONTH?: string;
  BOOKING_DAY?: string;
  COURSE_USERNAME?: string;
  COURSE_PASSWORD?: string;
  [key: string]: string | number | undefined;
}

export interface BookingRequest {
  courseId: string;
  bookingDetails: {
    date: string;
    time: string;
    players: number;
  };
  userCredentials?: {
    email: string;
    password: string;
  };
  courseCredentials?: {
    username: string;
    password: string;
  };
  paymentDetails?: {
    cardNumber: string;
    expiry: string;
    cvv: string;
    name: string;
    zip: string;
  };
}

export interface BookingResult {
  success: boolean;
  courseId: string;
  confirmationNumber?: string;
  bookedTime?: string;
  bookedDate?: string;
  players?: number;
  totalPrice?: string;
  error?: string;
  failureReason?: string;
  screenshots: {
    beforeBooking?: string;
    afterBooking?: string;
    error?: string;
  };
  stepResults: StepResult[];
  duration: number;
}

export interface StepResult {
  step: number;
  action: ActionType;
  selector?: string;
  success: boolean;
  duration: number;
  error?: string;
  screenshot?: string;
}

export interface EngineOptions {
  headless?: boolean;
  timeout?: number;
  screenshotOnError?: boolean;
  screenshotDir?: string;
  retryCount?: number;
  retryDelay?: number;
  debugMode?: boolean;
}

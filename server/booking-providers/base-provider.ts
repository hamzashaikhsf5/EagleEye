import { bookingLogger } from "../logger";

/**
 * Base interface for all booking providers
 * Each golf course booking platform (GolfNow, TeeOff, Direct) implements this interface
 */
export interface IBookingProvider {
  /**
   * Provider name (e.g., "GolfNow", "TeeOff", "Direct")
   */
  readonly name: string;

  /**
   * Search for available tee times at a course
   * @param courseIdentifier - Course ID or name specific to this provider
   * @param date - Date in YYYY-MM-DD format
   * @param players - Number of players
   * @returns Array of available tee times with pricing
   */
  searchTeeTimes(
    courseIdentifier: string,
    date: string,
    players: number
  ): Promise<TeeTime[]>;

  /**
   * Book a tee time
   * @param teeTime - The tee time to book
   * @param credentials - User credentials for the course
   * @param players - Number of players
   * @returns Booking confirmation with reference number
   */
  bookTeeTime(
    teeTime: TeeTime,
    credentials: BookingCredentials,
    players: number
  ): Promise<BookingConfirmation>;

  /**
   * Verify if credentials are valid for this provider
   * @param courseIdentifier - Course ID or name
   * @param credentials - Credentials to verify
   * @returns True if valid, false otherwise
   */
  verifyCredentials(
    courseIdentifier: string,
    credentials: BookingCredentials
  ): Promise<boolean>;

  /**
   * Cancel a booking (if supported)
   * @param bookingRef - Booking reference number
   * @param credentials - User credentials
   * @returns True if successfully cancelled
   */
  cancelBooking?(
    bookingRef: string,
    credentials: BookingCredentials
  ): Promise<boolean>;
}

/**
 * Represents an available tee time slot
 */
export interface TeeTime {
  courseId: string;
  courseName: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  availableSlots: number;
  price?: number;
  providerId?: string; // Provider-specific ID for this tee time
  metadata?: Record<string, any>; // Provider-specific data
}

/**
 * Booking credentials for a course
 */
export interface BookingCredentials {
  username: string;
  password: string;
  additionalFields?: Record<string, string>; // Provider-specific fields
}

/**
 * Booking confirmation response
 */
export interface BookingConfirmation {
  success: boolean;
  bookingRef: string;
  confirmationNumber?: string;
  message: string;
  error?: string;
}

/**
 * Base class that all providers can extend
 * Provides common logging and error handling
 */
export abstract class BaseBookingProvider implements IBookingProvider {
  abstract readonly name: string;

  protected log(level: 'info' | 'warn' | 'error', message: string, data?: any) {
    const logData = {
      provider: this.name,
      ...data
    };

    if (level === 'info') {
      bookingLogger.info(logData, message);
    } else if (level === 'warn') {
      bookingLogger.warn(logData, message);
    } else {
      bookingLogger.error(logData, message);
    }
  }

  abstract searchTeeTimes(
    courseIdentifier: string,
    date: string,
    players: number
  ): Promise<TeeTime[]>;

  abstract bookTeeTime(
    teeTime: TeeTime,
    credentials: BookingCredentials,
    players: number
  ): Promise<BookingConfirmation>;

  abstract verifyCredentials(
    courseIdentifier: string,
    credentials: BookingCredentials
  ): Promise<boolean>;

  /**
   * Helper method to handle API errors consistently
   */
  protected handleError(error: any, operation: string): never {
    const errorMessage = error instanceof Error ? error.message : String(error);
    this.log('error', `${operation} failed`, {
      error: errorMessage,
      stack: error instanceof Error ? error.stack : undefined
    });
    throw new Error(`${this.name} provider error: ${errorMessage}`);
  }
}

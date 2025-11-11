import { BaseBookingProvider, type TeeTime, type BookingCredentials, type BookingConfirmation } from "./base-provider";

/**
 * Direct Provider - for courses without API integration
 * This simulates a booking by:
 * 1. Verifying credentials work (optional)
 * 2. Marking booking as "pending_manual" status
 * 3. Sending notification to admin to manually complete
 * 
 * In production, this could use Puppeteer to automate booking on course websites
 */
export class DirectProvider extends BaseBookingProvider {
  readonly name = "Direct";

  async searchTeeTimes(
    courseIdentifier: string,
    date: string,
    players: number
  ): Promise<TeeTime[]> {
    this.log('info', 'Searching tee times (manual mode)', {
      courseIdentifier,
      date,
      players
    });

    // In manual mode, we can't search for actual availability
    // Return a placeholder tee time that will require manual booking
    return [{
      courseId: courseIdentifier,
      courseName: courseIdentifier,
      date,
      time: "00:00", // Unknown until manual booking
      availableSlots: 1,
      metadata: {
        requiresManualBooking: true
      }
    }];
  }

  async bookTeeTime(
    teeTime: TeeTime,
    credentials: BookingCredentials,
    players: number
  ): Promise<BookingConfirmation> {
    this.log('info', 'Creating manual booking request', {
      course: teeTime.courseName,
      date: teeTime.date,
      time: teeTime.time,
      players
    });

    // For direct bookings, we mark as pending manual completion
    // The admin will need to manually book on the course website
    return {
      success: true,
      bookingRef: `MANUAL-${Date.now()}`,
      message: `Booking request created. Manual booking required at ${teeTime.courseName}.`,
    };
  }

  async verifyCredentials(
    courseIdentifier: string,
    credentials: BookingCredentials
  ): Promise<boolean> {
    this.log('info', 'Verifying credentials (manual mode)', {
      courseIdentifier,
      username: credentials.username
    });

    // For manual bookings, we assume credentials are valid
    // They will be verified during manual booking
    return true;
  }

  /**
   * Future enhancement: Use Puppeteer to automate booking
   * This would:
   * 1. Launch headless browser
   * 2. Navigate to course website
   * 3. Fill in booking form with credentials
   * 4. Submit booking
   * 5. Return confirmation number
   */
  private async automateBookingWithPuppeteer(
    courseUrl: string,
    teeTime: TeeTime,
    credentials: BookingCredentials,
    players: number
  ): Promise<BookingConfirmation> {
    // TODO: Implement Puppeteer automation
    throw new Error('Puppeteer automation not yet implemented');
  }
}

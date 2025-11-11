import { BaseBookingProvider, type TeeTime, type BookingCredentials, type BookingConfirmation } from "./base-provider";

/**
 * GolfNow Provider - Integrates with GolfNow API
 * 
 * API Documentation: https://api.gnsvc.com/
 * Requires: Username and Password headers for authentication
 * 
 * To enable:
 * 1. Sign up for GolfNow Affiliate Program: https://www.golfnow.com/affiliate-program
 * 2. Request API credentials
 * 3. Add credentials as environment variables:
 *    - GOLFNOW_USERNAME
 *    - GOLFNOW_PASSWORD
 * 4. Map your courses to GolfNow facility IDs
 */
export class GolfNowProvider extends BaseBookingProvider {
  readonly name = "GolfNow";
  
  private readonly baseUrl: string;
  private readonly username?: string;
  private readonly password?: string;
  private readonly channelId = "11329"; // Default channel ID

  constructor() {
    super();
    
    // Sandbox for testing, production for live bookings
    const isProduction = process.env.NODE_ENV === 'production';
    this.baseUrl = isProduction 
      ? 'https://api.gnsvc.com/rest'
      : 'https://sandbox.api.gnsvc.com/rest';
    
    this.username = process.env.GOLFNOW_USERNAME;
    this.password = process.env.GOLFNOW_PASSWORD;

    if (!this.username || !this.password) {
      this.log('warn', 'GolfNow credentials not configured - API calls will fail');
    }
  }

  /**
   * Search for available tee times
   * @param facilityId - GolfNow facility ID (must be mapped from your course ID)
   * @param date - YYYY-MM-DD format
   * @param players - Number of players
   */
  async searchTeeTimes(
    facilityId: string,
    date: string,
    players: number
  ): Promise<TeeTime[]> {
    try {
      this.log('info', 'Searching GolfNow tee times', {
        facilityId,
        date,
        players
      });

      // GolfNow API endpoint: GET /rest/channel/{channelId}/facilities/{facilityId}/tee-times
      const url = `${this.baseUrl}/channel/${this.channelId}/facilities/${facilityId}/tee-times`;
      const params = new URLSearchParams({
        date,
        players: players.toString(),
      });

      const response = await fetch(`${url}?${params}`, {
        headers: {
          'Content-Type': 'application/json',
          'UserName': this.username || '',
          'Password': this.password || '',
        }
      });

      if (!response.ok) {
        throw new Error(`GolfNow API returned ${response.status}: ${await response.text()}`);
      }

      const data = await response.json();
      
      // Transform GolfNow response to our TeeTime format
      const teeTimes: TeeTime[] = (data.tee_times || []).map((tt: any) => ({
        courseId: facilityId,
        courseName: data.facility_name || facilityId,
        date,
        time: this.extractTime(tt.time),
        availableSlots: tt.available_slots || 4,
        price: tt.rate?.amount,
        providerId: tt.id,
        metadata: {
          rateId: tt.rate_id,
          source: 'golfnow',
          rawData: tt
        }
      }));

      this.log('info', `Found ${teeTimes.length} tee times on GolfNow`, {
        facilityId,
        date,
        count: teeTimes.length
      });

      return teeTimes;
    } catch (error) {
      this.handleError(error, 'searchTeeTimes');
    }
  }

  /**
   * Book a tee time on GolfNow
   * @param teeTime - The tee time to book (must include providerId)
   * @param credentials - User's GolfNow account credentials
   * @param players - Number of players
   */
  async bookTeeTime(
    teeTime: TeeTime,
    credentials: BookingCredentials,
    players: number
  ): Promise<BookingConfirmation> {
    try {
      this.log('info', 'Booking tee time on GolfNow', {
        courseId: teeTime.courseId,
        date: teeTime.date,
        time: teeTime.time,
        players
      });

      if (!teeTime.providerId) {
        throw new Error('GolfNow tee time requires providerId');
      }

      // GolfNow API endpoint: POST /rest/channel/{channelId}/bookings
      const url = `${this.baseUrl}/channel/${this.channelId}/bookings`;
      
      const bookingData = {
        tee_time_id: teeTime.providerId,
        rate_id: teeTime.metadata?.rateId,
        players,
        customer: {
          username: credentials.username,
          password: credentials.password,
        }
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'UserName': this.username || '',
          'Password': this.password || '',
        },
        body: JSON.stringify(bookingData)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`GolfNow booking failed: ${response.status} - ${errorText}`);
      }

      const result = await response.json();

      this.log('info', '✅ GolfNow booking successful', {
        bookingId: result.booking_id,
        confirmationNumber: result.confirmation_number,
        course: teeTime.courseName,
        date: teeTime.date,
        time: teeTime.time
      });

      return {
        success: true,
        bookingRef: result.booking_id || result.confirmation_number,
        confirmationNumber: result.confirmation_number,
        message: `Successfully booked on GolfNow: ${result.confirmation_number}`
      };
    } catch (error) {
      this.handleError(error, 'bookTeeTime');
    }
  }

  /**
   * Verify user credentials work with GolfNow
   * @param facilityId - GolfNow facility ID
   * @param credentials - User credentials to verify
   */
  async verifyCredentials(
    facilityId: string,
    credentials: BookingCredentials
  ): Promise<boolean> {
    try {
      this.log('info', 'Verifying GolfNow credentials', {
        facilityId,
        username: credentials.username
      });

      // Try to get user profile to verify credentials
      const url = `${this.baseUrl}/user/profile`;
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          'UserName': credentials.username,
          'Password': credentials.password,
        }
      });

      const isValid = response.ok;

      if (isValid) {
        this.log('info', '✅ GolfNow credentials verified');
      } else {
        this.log('warn', '❌ GolfNow credentials invalid');
      }

      return isValid;
    } catch (error) {
      this.log('error', 'Error verifying GolfNow credentials', {
        error: error instanceof Error ? error.message : String(error)
      });
      return false;
    }
  }

  /**
   * Cancel a GolfNow booking
   * @param bookingRef - GolfNow booking ID
   * @param credentials - User credentials
   */
  async cancelBooking(
    bookingRef: string,
    credentials: BookingCredentials
  ): Promise<boolean> {
    try {
      this.log('info', 'Cancelling GolfNow booking', {
        bookingRef
      });

      const url = `${this.baseUrl}/channel/${this.channelId}/bookings/${bookingRef}`;
      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'UserName': credentials.username,
          'Password': credentials.password,
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to cancel: ${response.status}`);
      }

      this.log('info', '✅ GolfNow booking cancelled', {
        bookingRef
      });

      return true;
    } catch (error) {
      this.log('error', 'Error cancelling GolfNow booking', {
        error: error instanceof Error ? error.message : String(error),
        bookingRef
      });
      return false;
    }
  }

  /**
   * Helper to extract HH:mm time from GolfNow time format
   */
  private extractTime(timeString: string): string {
    // GolfNow returns times like "2024-12-25T14:30:00"
    if (timeString.includes('T')) {
      const [, time] = timeString.split('T');
      return time.substring(0, 5); // HH:mm
    }
    return timeString;
  }
}

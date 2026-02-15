import type { Express, Request, Response } from "express";
import { storage } from "./storage";
import { parseCourse, parseDate, parseTime, parsePlayers, formatDateForStorage, formatDateForDisplay, formatTimeForDisplay } from "./sms-parser";
import { getTwilioClient } from "./twilio";
import { smsLogger } from "./logger";
import { openBookingPage } from "./services/browserless/teeTimeBrowser";
import { bookTeeTime, courseRegistry } from "./services/automation";
import { decrypt } from "./services/encryption";

/**
 * Normalize phone number to E.164 format
 * Twilio sends numbers like +1234567890
 */
export function normalizePhoneNumber(phoneNumber: string): string {
  return phoneNumber.replace(/[^\d+]/g, '');
}

/**
 * Generate TwiML response
 */
function generateTwiML(message: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Message>${escapeXml(message)}</Message>
</Response>`;
}

/**
 * Escape XML special characters
 */
function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Send SMS reply via Twilio
 */
async function sendSmsReply(to: string, body: string): Promise<void> {
  if (process.env.E2E_TEST_MODE === 'true') {
    console.log(`[E2E_TEST_MODE] SMS reply suppressed → To: ${to}, Body: ${body}`);
    return;
  }
  try {
    const twilio = await getTwilioClient();
    const fromNumber = process.env.TWILIO_PHONE_NUMBER;
    
    if (!fromNumber) {
      console.warn('TWILIO_PHONE_NUMBER not configured, cannot send SMS reply');
      return;
    }
    
    await twilio.messages.create({
      to,
      from: fromNumber,
      body
    });
  } catch (error) {
    console.error('Error sending SMS reply:', error);
  }
}

/**
 * Handle inbound SMS webhook from Twilio
 */
export function registerSmsRoutes(app: Express) {
  app.post("/sms/inbound", async (req: Request, res: Response) => {
    try {
      // Extract Twilio webhook payload
      const {
        From: fromNumber,
        Body: messageBody,
        MessageSid: twilioMessageSid
      } = req.body;

      if (!fromNumber || !messageBody || !twilioMessageSid) {
        smsLogger.error({ payload: req.body }, 'Invalid Twilio webhook payload');
        return res.status(400).send('Invalid request');
      }

      // Log inbound message
      smsLogger.info({
        from: fromNumber,
        body: messageBody,
        twilioSid: twilioMessageSid
      }, 'Incoming SMS received');


      // Idempotency check: has this message already been processed?
      const existingSmsMessage = await storage.getSmsMessage(twilioMessageSid);
      if (existingSmsMessage) {
        smsLogger.warn({
          twilioSid: twilioMessageSid,
          existingMessageId: existingSmsMessage.id
        }, 'Duplicate message detected (idempotency check)');
        return res.status(200).type('text/xml').send(generateTwiML('Message already processed'));
      }

      // Normalize phone number
      const normalizedPhone = normalizePhoneNumber(fromNumber);

      // Step 1: Verify user
      const user = await storage.getUserByPhoneNumber(normalizedPhone);
      if (!user) {
        smsLogger.warn({
          phoneNumber: normalizedPhone,
          twilioSid: twilioMessageSid
        }, 'User not found for phone number');
        
        // Save SMS message (without user_id)
        await storage.createSmsMessage({
          userId: null,
          bookingIntentId: null,
          fromNumber: normalizedPhone,
          body: messageBody,
          twilioMessageSid,
          direction: 'inbound'
        });
        
        const replyMessage = "We couldn't match this number to an Eagle Eye account. Please sign up or update your profile with this number.";
        return res.status(200).type('text/xml').send(generateTwiML(replyMessage));
      }

      smsLogger.info({
        userId: user.id,
        userEmail: user.email
      }, 'User verified successfully');

      // Step 2: Load or create booking intent
      let bookingIntent = await storage.getActiveBookingIntent(user.id);
      const isNewIntent = !bookingIntent;

      if (!bookingIntent) {
        // Create new booking intent
        bookingIntent = await storage.createBookingIntent({
          userId: user.id,
          courseName: null,
          date: null,
          time: null,
          players: null,
          status: 'PENDING_INFO',
          source: 'sms'
        });
        smsLogger.info({
          intentId: bookingIntent.id,
          userId: user.id
        }, 'Created new booking intent');
      }

      // Save SMS message with booking intent
      await storage.createSmsMessage({
        userId: user.id,
        bookingIntentId: bookingIntent.id,
        fromNumber: normalizedPhone,
        body: messageBody,
        twilioMessageSid,
        direction: 'inbound'
      });

      // Step 3: Parse the message for booking details
      const parsedCourse = await parseCourse(messageBody);
      const parsedDate = parseDate(messageBody);
      const parsedTime = parseTime(messageBody);
      const parsedPlayers = parsePlayers(messageBody);

      smsLogger.info({
        intentId: bookingIntent.id,
        parsing: {
          course: parsedCourse,
          date: parsedDate ? formatDateForStorage(parsedDate) : null,
          time: parsedTime,
          players: parsedPlayers
        }
      }, 'SMS parsed successfully');

      // Step 4: Merge parsed values with existing booking intent
      const updatedCourse = parsedCourse || bookingIntent.courseName;
      const updatedDate = parsedDate ? formatDateForStorage(parsedDate) : bookingIntent.date;
      const updatedTime = parsedTime || bookingIntent.time;
      const updatedPlayers = parsedPlayers || bookingIntent.players;

      // Check if date is in the past
      if (parsedDate) {
        const now = new Date();
        if (parsedDate < now) {
          smsLogger.warn({
            intentId: bookingIntent.id,
            requestedDate: formatDateForStorage(parsedDate)
          }, 'Requested date is in the past');
          const replyMessage = "That date is in the past. Please provide a future date for your tee time.";
          return res.status(200).type('text/xml').send(generateTwiML(replyMessage));
        }
      }

      // Update booking intent with all known values
      await storage.updateBookingIntent(bookingIntent.id, {
        courseName: updatedCourse,
        date: updatedDate,
        time: updatedTime,
        players: updatedPlayers
      });

      // Step 5: Check if all required fields are present
      const hasAllFields = updatedCourse && updatedDate && updatedTime && updatedPlayers;

      if (hasAllFields) {
        // Mark as ready for booking queue
        await storage.updateBookingIntent(bookingIntent.id, {
          status: 'READY_FOR_BOOKING_QUEUE'
        });

        smsLogger.info({
          intentId: bookingIntent.id,
          bookingDetails: {
            course: updatedCourse,
            date: updatedDate,
            time: updatedTime,
            players: updatedPlayers
          }
        }, 'All booking fields collected - ready for queue');

        // Create a booking record - use alias-based search
        const matchedCourses = await storage.searchCoursesByName(updatedCourse!.toLowerCase());
        const matchedCourse = matchedCourses[0]; // Take first match

        if (matchedCourse) {
          const booking = await storage.createBooking({
            userId: user.id,
            courseId: matchedCourse.id,
            date: updatedDate!,
            time: updatedTime!,
            players: updatedPlayers!,
            status: 'pending',
            bookingRef: null
          });
          
          // Log the structured booking payload (ready for Browserless automation)
          const structuredBookingPayload = {
            course: {
              id: matchedCourse.id,
              name: matchedCourse.name.trim(),
              bookingUrl: matchedCourse.bookingSiteUrl || matchedCourse.siteUrl || null,
              city: matchedCourse.city,
              state: matchedCourse.state,
              timezone: matchedCourse.timezone
            },
            booking: {
              id: booking.id,
              date: updatedDate,
              time: updatedTime,
              players: updatedPlayers
            },
            user: {
              id: user.id,
              email: user.email
            },
            intent: {
              id: bookingIntent.id,
              status: 'READY_FOR_BOOKING_QUEUE'
            }
          };

          smsLogger.info({
            bookingId: booking.id,
            userId: user.id,
            courseId: matchedCourse.id,
            courseName: matchedCourse.name.trim(),
            bookingUrl: matchedCourse.bookingSiteUrl || matchedCourse.siteUrl,
            date: updatedDate,
            time: updatedTime,
            players: updatedPlayers
          }, '✅ Booking created and queued successfully');

          // Log full structured payload for automation handoff
          console.log('='.repeat(60));
          console.log('📋 STRUCTURED BOOKING PAYLOAD (Ready for Browserless)');
          console.log('='.repeat(60));
          console.log(JSON.stringify(structuredBookingPayload, null, 2));
          console.log('='.repeat(60));

          // Trigger automation asynchronously (don't block SMS response)
          const bookingUrl = structuredBookingPayload.course.bookingUrl;
          
          // Check if we have a registered adapter for this course
          const courseSlug = matchedCourse.name.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
          const possibleAdapterIds = [
            `${courseSlug}-gc`,
            courseSlug,
            `course-${matchedCourse.id}`
          ];
          
          const registeredAdapter = possibleAdapterIds.find(id => courseRegistry.has(id));
          
          if (registeredAdapter) {
            // Use new booking engine with registered adapter
            (async () => {
              try {
                // Load credentials from database for this user/course combination
                // Note: passwordEncrypted is used directly; for AES-GCM encrypted passwords,
                // implement decryption using passwordCiphertext, passwordIv, passwordTag
                const userCredentials = await storage.getCredentials(user.id);
                const credentials = userCredentials.find(c => c.courseId === matchedCourse.id);
                
                smsLogger.info({
                  bookingId: booking.id,
                  courseId: matchedCourse.id,
                  adapterId: registeredAdapter,
                  courseName: matchedCourse.name.trim(),
                  hasCredentials: !!credentials
                }, '🚀 Starting automation via BookingEngine');

                let decryptedUsername = credentials?.username || '';
                let decryptedPassword = credentials?.passwordEncrypted || '';
                if (credentials?.usernameCiphertext && credentials?.usernameIv && credentials?.usernameTag) {
                  try { decryptedUsername = decrypt(credentials.usernameCiphertext, credentials.usernameIv, credentials.usernameTag); } catch { /* use raw */ }
                }
                if (credentials?.passwordCiphertext && credentials?.passwordIv && credentials?.passwordTag) {
                  try { decryptedPassword = decrypt(credentials.passwordCiphertext, credentials.passwordIv, credentials.passwordTag); } catch { /* use raw */ }
                }

                const engineResult = await bookTeeTime({
                  courseId: registeredAdapter,
                  bookingDetails: {
                    date: updatedDate!,
                    time: updatedTime!,
                    players: updatedPlayers!
                  },
                  courseCredentials: credentials ? {
                    username: decryptedUsername,
                    password: decryptedPassword
                  } : undefined
                });

                if (engineResult.success) {
                  smsLogger.info({
                    bookingId: booking.id,
                    confirmationNumber: engineResult.confirmationNumber,
                    bookedTime: engineResult.bookedTime,
                    screenshots: engineResult.screenshots,
                    duration: engineResult.duration
                  }, '✅ BookingEngine automation completed successfully');

                  await storage.updateBooking(booking.id, {
                    status: 'confirmed',
                    bookingRef: engineResult.confirmationNumber || null
                  });
                } else {
                  smsLogger.error({
                    bookingId: booking.id,
                    error: engineResult.error,
                    failureReason: engineResult.failureReason
                  }, '❌ BookingEngine automation failed');

                  await storage.updateBooking(booking.id, { status: 'pending' });
                }
              } catch (automationError) {
                smsLogger.error({
                  bookingId: booking.id,
                  error: automationError instanceof Error ? automationError.message : String(automationError)
                }, '❌ BookingEngine automation error');
              }
            })();
          } else if (bookingUrl) {
            // Fallback to legacy openBookingPage
            (async () => {
              try {
                smsLogger.info({
                  bookingId: booking.id,
                  courseId: matchedCourse.id,
                  courseName: matchedCourse.name.trim(),
                  bookingUrl
                }, '🚀 Starting Browserless automation (legacy mode)');

                const automationResult = await openBookingPage({
                  courseId: String(matchedCourse.id),
                  targetUrl: bookingUrl
                });

                if (automationResult.success) {
                  smsLogger.info({
                    bookingId: booking.id,
                    pageTitle: automationResult.pageTitle,
                    captchaDetected: automationResult.captchaDetected,
                    captchaSolved: automationResult.captchaSolved,
                    screenshots: automationResult.screenshots
                  }, '✅ Browserless automation completed successfully');

                  await storage.updateBooking(booking.id, { status: 'processing' });
                } else {
                  smsLogger.error({
                    bookingId: booking.id,
                    error: automationResult.error
                  }, '❌ Browserless automation failed');

                  await storage.updateBooking(booking.id, { status: 'pending' });
                }
              } catch (automationError) {
                smsLogger.error({
                  bookingId: booking.id,
                  error: automationError instanceof Error ? automationError.message : String(automationError)
                }, '❌ Browserless automation error');
              }
            })();
          } else {
            smsLogger.warn({
              bookingId: booking.id,
              courseId: matchedCourse.id,
              courseName: matchedCourse.name.trim()
            }, '⚠️ No booking URL or adapter available - skipping automation');
          }
        } else {
          const allCourses = await storage.getCourses();
          smsLogger.warn({
            intentId: bookingIntent.id,
            requestedCourse: updatedCourse,
            availableCourses: allCourses.map(c => c.name.trim())
          }, 'Could not match course name to database');
        }

        // Send confirmation
        const formattedDate = formatDateForDisplay(updatedDate!);
        const formattedTime = formatTimeForDisplay(updatedTime!);
        const replyMessage = `Got it ✅ I'll work on ${updatedPlayers} players at ${updatedCourse} at ${formattedTime} on ${formattedDate}.`;
        
        return res.status(200).type('text/xml').send(generateTwiML(replyMessage));
      } else {
        // Missing fields - ask for them
        const missingFields = [];
        if (!updatedCourse) missingFields.push('course');
        if (!updatedDate) missingFields.push('date');
        if (!updatedTime) missingFields.push('time');
        if (!updatedPlayers) missingFields.push('number of players');

        smsLogger.info({
          intentId: bookingIntent.id,
          missingFields,
          currentState: {
            course: updatedCourse,
            date: updatedDate,
            time: updatedTime,
            players: updatedPlayers
          }
        }, 'Booking incomplete - asking for missing fields');

        let replyMessage = '';
        
        if (isNewIntent && missingFields.length > 2) {
          // First message, multiple missing fields
          if (updatedCourse) {
            replyMessage = `I've got ${updatedCourse}. What ${missingFields.filter(f => f !== 'course').join(' and ')}?`;
          } else if (updatedDate) {
            const formattedDate = formatDateForDisplay(updatedDate!);
            replyMessage = `I've got ${formattedDate}. What ${missingFields.filter(f => f !== 'date').join(' and ')}?`;
          } else {
            replyMessage = `I need the ${missingFields.join(', ')}. Please provide all details (e.g., "2 players at LakePark GC at 9am on Nov 15").`;
          }
        } else if (missingFields.length === 1) {
          // Only one field missing
          if (missingFields[0] === 'course') {
            replyMessage = "What golf course would you like to book at?";
          } else if (missingFields[0] === 'date') {
            replyMessage = "What date would you like to play?";
          } else if (missingFields[0] === 'time') {
            replyMessage = "What time would you like to play?";
          } else if (missingFields[0] === 'number of players') {
            replyMessage = "How many players?";
          }
        } else {
          // Multiple missing fields, provide context
          const knownInfo = [];
          if (updatedCourse) knownInfo.push(updatedCourse);
          if (updatedDate) knownInfo.push(`on ${formatDateForDisplay(updatedDate)}`);
          if (updatedTime) knownInfo.push(`at ${formatTimeForDisplay(updatedTime)}`);
          if (updatedPlayers) knownInfo.push(`for ${updatedPlayers} players`);
          
          if (knownInfo.length > 0) {
            replyMessage = `I've got ${knownInfo.join(' ')}. What ${missingFields.join(' and ')}?`;
          } else {
            replyMessage = `I need the ${missingFields.join(' and ')}. Please provide these details.`;
          }
        }

        return res.status(200).type('text/xml').send(generateTwiML(replyMessage));
      }

    } catch (error) {
      smsLogger.error({
        error: error instanceof Error ? {
          message: error.message,
          stack: error.stack,
          name: error.name
        } : String(error),
        twilioSid: req.body.MessageSid,
        from: req.body.From
      }, '❌ Error processing inbound SMS');
      
      const errorMessage = "Sorry, something went wrong. Please resend your request with course, date, time, and number of players.";
      return res.status(200).type('text/xml').send(generateTwiML(errorMessage));
    }
  });
}

import { db } from "./db";
import { courses } from "@shared/schema";

export async function seedDatabase() {
  try {
    // Check if courses already exist
    const existingCourses = await db.select().from(courses);
    if (existingCourses.length > 0) {
      console.log("Database already seeded");
      return;
    }

    // Insert default courses
    const defaultCourses = [
      {
        name: "Pebble Beach Golf Links",
        city: "Pebble Beach",
        state: "CA",
        bookingSiteUrl: "https://www.pebblebeach.com",
        bookingProvider: "Direct",
        notes: "Opens 24 hours prior at 7:00am PST",
      },
      {
        name: "Augusta National Golf Club",
        city: "Augusta",
        state: "GA",
        bookingSiteUrl: "https://www.masters.com",
        bookingProvider: "Private",
        notes: "Invitation only",
      },
      {
        name: "Torrey Pines Golf Course",
        city: "La Jolla",
        state: "CA",
        bookingSiteUrl: "https://www.sandiego.gov/golf/torrey-pines",
        bookingProvider: "City of San Diego",
        notes: "Book up to 90 days in advance",
      },
      {
        name: "Bethpage Black",
        city: "Farmingdale",
        state: "NY",
        bookingSiteUrl: "https://www.nysparks.com/golf-courses/27/details.aspx",
        bookingProvider: "NYS Parks",
        notes: "Advance reservations required",
      },
      {
        name: "Whistling Straits",
        city: "Sheboygan",
        state: "WI",
        bookingSiteUrl: "https://www.americanclubresort.com/golf/whistling-straits",
        bookingProvider: "American Club Resort",
        notes: "Resort guests get priority booking",
      }
    ];

    await db.insert(courses).values(defaultCourses);
    console.log("Database seeded successfully with", defaultCourses.length, "courses");
  } catch (error) {
    console.error("Error seeding database:", error);
  }
}
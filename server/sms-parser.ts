import { storage } from "./storage";

// SMS parsing utilities for extracting booking details from natural language messages

/**
 * Parse course name from the message body
 * Matches against known courses and their aliases
 */
export async function parseCourse(body: string): Promise<string | null> {
  const lowerBody = body.toLowerCase();
  
  // Get all courses with their names
  const courses = await storage.getCourses();
  
  for (const course of courses) {
    const courseName = course.name.toLowerCase();
    
    // Direct match or partial match
    if (lowerBody.includes(courseName)) {
      return course.name;
    }
    
    // Check for common variations without "golf course" or "GC"
    const nameWithoutSuffix = courseName
      .replace(/\s*golf\s*course\s*$/i, '')
      .replace(/\s*gc\s*$/i, '')
      .trim();
    
    if (lowerBody.includes(nameWithoutSuffix)) {
      return course.name;
    }
  }
  
  // If no exact match, try fuzzy matching for common variations
  // Look for patterns like "lakepark", "lake park", etc.
  const courseWords = lowerBody.match(/(?:at|for|@)\s+([a-z\s]+?)(?:\s+gc|\s+golf|\s+on|\s+for|\s+tomorrow|\s+\d|$)/i);
  if (courseWords && courseWords[1]) {
    const potentialCourse = courseWords[1].trim();
    if (potentialCourse.length > 2) {
      return potentialCourse;
    }
  }
  
  return null;
}

/**
 * Parse date from the message body
 * Handles explicit dates, relative dates (today, tomorrow, this Saturday, next Friday)
 * Timezone: America/Chicago
 */
export function parseDate(body: string, now: Date = new Date()): Date | null {
  const lowerBody = body.toLowerCase();
  
  // Use Intl API to get the correct Chicago date accounting for DST
  const chicagoFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  
  const parts = chicagoFormatter.formatToParts(now);
  const partsMap: { [key: string]: string } = {};
  parts.forEach(p => { partsMap[p.type] = p.value; });
  
  // Create a proper Chicago date by using the formatted parts
  const chicagoNow = new Date(
    parseInt(partsMap.year),
    parseInt(partsMap.month) - 1,
    parseInt(partsMap.day),
    0, 0, 0, 0 // Set to start of day for date comparisons
  );
  
  // Handle "today"
  if (lowerBody.includes('today')) {
    return chicagoNow;
  }
  
  // Handle "tomorrow"
  if (lowerBody.includes('tomorrow')) {
    const tomorrow = new Date(chicagoNow);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow;
  }
  
  // Handle "this Saturday", "this Sunday", etc.
  const thisDayMatch = lowerBody.match(/this\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)/i);
  if (thisDayMatch) {
    const targetDay = thisDayMatch[1].toLowerCase();
    const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const targetDayIndex = daysOfWeek.indexOf(targetDay);
    const currentDayIndex = chicagoNow.getDay();
    
    let daysToAdd = targetDayIndex - currentDayIndex;
    if (daysToAdd <= 0) daysToAdd += 7; // If day has passed this week, go to next week
    
    const result = new Date(chicagoNow);
    result.setDate(result.getDate() + daysToAdd);
    return result;
  }
  
  // Handle "next Saturday", "next Sunday", etc.
  const nextDayMatch = lowerBody.match(/next\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)/i);
  if (nextDayMatch) {
    const targetDay = nextDayMatch[1].toLowerCase();
    const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const targetDayIndex = daysOfWeek.indexOf(targetDay);
    const currentDayIndex = chicagoNow.getDay();
    
    let daysToAdd = targetDayIndex - currentDayIndex + 7;
    if (daysToAdd <= 7) daysToAdd += 7; // Always next week, not this week
    
    const result = new Date(chicagoNow);
    result.setDate(result.getDate() + daysToAdd);
    return result;
  }
  
  // Handle explicit dates like "November 15, 2025", "Nov 15", "11/15/25", "2025-11-15"
  const datePatterns = [
    /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/,  // MM/DD/YY or MM/DD/YYYY
    /(\d{4})-(\d{1,2})-(\d{1,2})/,      // YYYY-MM-DD
    /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2}),?\s*(\d{4})?/i,  // Nov 15, 2025 or Nov 15
  ];
  
  for (const pattern of datePatterns) {
    const match = body.match(pattern);
    if (match) {
      let year, month, day;
      
      if (pattern === datePatterns[0]) {
        // MM/DD/YY or MM/DD/YYYY
        month = parseInt(match[1], 10) - 1; // Month is 0-indexed
        day = parseInt(match[2], 10);
        year = parseInt(match[3], 10);
        if (year < 100) year += 2000; // Convert 2-digit year to 4-digit
      } else if (pattern === datePatterns[1]) {
        // YYYY-MM-DD
        year = parseInt(match[1], 10);
        month = parseInt(match[2], 10) - 1;
        day = parseInt(match[3], 10);
      } else {
        // Month name format
        const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
        month = monthNames.indexOf(match[1].toLowerCase().substring(0, 3));
        day = parseInt(match[2], 10);
        year = match[3] ? parseInt(match[3], 10) : chicagoNow.getFullYear();
      }
      
      const result = new Date(year, month, day);
      
      // Validate it's a valid date and in the future
      if (!isNaN(result.getTime()) && result >= chicagoNow) {
        return result;
      }
    }
  }
  
  return null;
}

/**
 * Parse time from the message body
 * Handles formats like "9am", "09:00", "9:00 am", "9 in the morning"
 */
export function parseTime(body: string): string | null {
  const lowerBody = body.toLowerCase();
  
  // Pattern for times like "9am", "9:00am", "09:00", "9:00 am"
  const timePatterns = [
    /(\d{1,2}):(\d{2})\s*(am|pm)?/i,     // 9:00 am, 09:00, 14:30
    /(\d{1,2})\s*(am|pm)/i,               // 9am, 9 pm
  ];
  
  for (const pattern of timePatterns) {
    const match = body.match(pattern);
    if (match) {
      let hour = parseInt(match[1], 10);
      let minute = 0;
      let meridiem: string | null = null;
      
      // First pattern: "9:00 am", "09:00", "14:30"
      if (pattern === timePatterns[0]) {
        minute = parseInt(match[2], 10);
        meridiem = match[3] ? match[3].toLowerCase() : null;
      } 
      // Second pattern: "9am", "9 pm"
      else if (pattern === timePatterns[1]) {
        minute = 0;
        meridiem = match[2].toLowerCase();
      }
      
      // Convert to 24-hour format if needed
      if (meridiem === 'pm' && hour < 12) {
        hour += 12;
      } else if (meridiem === 'am' && hour === 12) {
        hour = 0;
      }
      
      // Format as HH:mm
      return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
    }
  }
  
  // Handle phrases like "9 in the morning"
  const morningMatch = lowerBody.match(/(\d{1,2})\s+(?:in\s+the\s+)?morning/i);
  if (morningMatch) {
    const hour = parseInt(morningMatch[1], 10);
    return `${hour.toString().padStart(2, '0')}:00`;
  }
  
  // Handle phrases like "2 in the afternoon"
  const afternoonMatch = lowerBody.match(/(\d{1,2})\s+(?:in\s+the\s+)?afternoon/i);
  if (afternoonMatch) {
    let hour = parseInt(afternoonMatch[1], 10);
    if (hour < 12) hour += 12;
    return `${hour.toString().padStart(2, '0')}:00`;
  }
  
  return null;
}

/**
 * Parse number of players from the message body
 * Handles digits and words like "2", "two", "for 4 players"
 */
export function parsePlayers(body: string): number | null {
  const lowerBody = body.toLowerCase();
  
  // Look for patterns like "for 2 players", "2 players", "party of 4"
  const playerPatterns = [
    /(?:for|of)\s+(\d+)\s+players?/i,
    /(\d+)\s+players?/i,
    /party\s+of\s+(\d+)/i,
  ];
  
  for (const pattern of playerPatterns) {
    const match = body.match(pattern);
    if (match) {
      const players = parseInt(match[1], 10);
      if (players >= 1 && players <= 4) {
        return players;
      }
    }
  }
  
  // Look for number words
  const numberWords: { [key: string]: number } = {
    'one': 1, 'two': 2, 'three': 3, 'four': 4,
    'single': 1, 'couple': 2, 'duo': 2, 'pair': 2,
  };
  
  for (const [word, value] of Object.entries(numberWords)) {
    if (lowerBody.includes(word)) {
      return value;
    }
  }
  
  // Look for standalone numbers at the beginning
  const numberMatch = body.match(/^(\d+)\s/);
  if (numberMatch) {
    const players = parseInt(numberMatch[1], 10);
    if (players >= 1 && players <= 4) {
      return players;
    }
  }
  
  return null;
}

/**
 * Format date as YYYY-MM-DD
 */
export function formatDateForStorage(date: Date): string {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Format date for display in SMS
 */
export function formatDateForDisplay(dateStr: string): string {
  const date = new Date(dateStr);
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${monthNames[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

/**
 * Format time for display in SMS
 */
export function formatTimeForDisplay(timeStr: string): string {
  const [hour, minute] = timeStr.split(':').map(Number);
  const meridiem = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  return `${displayHour}:${minute.toString().padStart(2, '0')} ${meridiem}`;
}

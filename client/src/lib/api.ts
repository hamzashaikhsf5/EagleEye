import type { AuthUser, Course, Credential, Booking, InsertAuthUser, InsertCourse, InsertCredential } from "@shared/schema";

// Mock JWT token format
interface MockJWT {
  user: AuthUser;
  exp: number;
}

// Storage keys
const STORAGE_KEYS = {
  AUTH_TOKEN: 'eagleeye_auth_token',
  COURSES: 'eagleeye_courses',
  CREDENTIALS: 'eagleeye_credentials',
  BOOKINGS: 'eagleeye_bookings',
} as const;

// Utility functions
const generateId = () => `${Date.now()}_${Math.random().toString(36).substring(2)}`;
const getCurrentTimestamp = () => new Date().toISOString();

// Auth utilities
export const getStoredToken = (): MockJWT | null => {
  try {
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (!token) return null;
    
    const parsed = JSON.parse(token) as MockJWT;
    if (parsed.exp < Date.now()) {
      localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export const getCurrentUser = (): AuthUser | null => {
  const token = getStoredToken();
  return token?.user || null;
};

// Mock API functions
export const mockApi = {
  // Auth endpoints
  async signIn(credentials: InsertAuthUser): Promise<{ user: AuthUser; token: string }> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // For MVP, any valid email/password combination works
    const user: AuthUser = {
      id: generateId(),
      email: credentials.email,
    };
    
    const token: MockJWT = {
      user,
      exp: Date.now() + (24 * 60 * 60 * 1000), // 24 hours
    };
    
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, JSON.stringify(token));
    return { user, token: JSON.stringify(token) };
  },

  async signUp(credentials: InsertAuthUser): Promise<{ user: AuthUser; token: string }> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const user: AuthUser = {
      id: generateId(),
      email: credentials.email,
    };
    
    const token: MockJWT = {
      user,
      exp: Date.now() + (24 * 60 * 60 * 1000), // 24 hours
    };
    
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, JSON.stringify(token));
    return { user, token: JSON.stringify(token) };
  },

  async signOut(): Promise<void> {
    localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
  },

  async getMe(): Promise<AuthUser | null> {
    return getCurrentUser();
  },

  // Courses endpoints
  async getCourses(): Promise<Course[]> {
    const stored = localStorage.getItem(STORAGE_KEYS.COURSES);
    return stored ? JSON.parse(stored) : getDefaultCourses();
  },

  async createCourse(courseData: InsertCourse): Promise<Course> {
    const courses = await this.getCourses();
    const course: Course = {
      id: generateId(),
      ...courseData,
      createdAt: getCurrentTimestamp(),
      updatedAt: getCurrentTimestamp(),
    };
    
    courses.push(course);
    localStorage.setItem(STORAGE_KEYS.COURSES, JSON.stringify(courses));
    return course;
  },

  async updateCourse(id: string, courseData: Partial<InsertCourse>): Promise<Course> {
    const courses = await this.getCourses();
    const index = courses.findIndex(c => c.id === id);
    if (index === -1) throw new Error('Course not found');
    
    courses[index] = {
      ...courses[index],
      ...courseData,
      updatedAt: getCurrentTimestamp(),
    };
    
    localStorage.setItem(STORAGE_KEYS.COURSES, JSON.stringify(courses));
    return courses[index];
  },

  async deleteCourse(id: string): Promise<void> {
    const courses = await this.getCourses();
    const filtered = courses.filter(c => c.id !== id);
    localStorage.setItem(STORAGE_KEYS.COURSES, JSON.stringify(filtered));
  },

  // Credentials endpoints
  async getCredentials(): Promise<Credential[]> {
    const user = getCurrentUser();
    if (!user) return [];
    
    const stored = localStorage.getItem(STORAGE_KEYS.CREDENTIALS);
    const all: Credential[] = stored ? JSON.parse(stored) : [];
    return all.filter(c => c.userId === user.id);
  },

  async createCredential(credentialData: InsertCredential): Promise<Credential> {
    const user = getCurrentUser();
    if (!user) throw new Error('Not authenticated');
    
    const credentials = JSON.parse(localStorage.getItem(STORAGE_KEYS.CREDENTIALS) || '[]');
    const credential: Credential = {
      id: generateId(),
      userId: user.id,
      ...credentialData,
      status: 'unknown' as const,
      createdAt: getCurrentTimestamp(),
      updatedAt: getCurrentTimestamp(),
    };
    
    credentials.push(credential);
    localStorage.setItem(STORAGE_KEYS.CREDENTIALS, JSON.stringify(credentials));
    return credential;
  },

  async updateCredential(id: string, credentialData: Partial<InsertCredential>): Promise<Credential> {
    const user = getCurrentUser();
    if (!user) throw new Error('Not authenticated');
    
    const credentials = JSON.parse(localStorage.getItem(STORAGE_KEYS.CREDENTIALS) || '[]');
    const index = credentials.findIndex((c: Credential) => c.id === id && c.userId === user.id);
    if (index === -1) throw new Error('Credential not found');
    
    credentials[index] = {
      ...credentials[index],
      ...credentialData,
      updatedAt: getCurrentTimestamp(),
    };
    
    localStorage.setItem(STORAGE_KEYS.CREDENTIALS, JSON.stringify(credentials));
    return credentials[index];
  },

  async deleteCredential(id: string): Promise<void> {
    const user = getCurrentUser();
    if (!user) throw new Error('Not authenticated');
    
    const credentials = JSON.parse(localStorage.getItem(STORAGE_KEYS.CREDENTIALS) || '[]');
    const filtered = credentials.filter((c: Credential) => !(c.id === id && c.userId === user.id));
    localStorage.setItem(STORAGE_KEYS.CREDENTIALS, JSON.stringify(filtered));
  },

  async testCredential(id: string): Promise<{ success: boolean; message: string }> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Random success/failure for demonstration
    const success = Math.random() > 0.3; // 70% success rate
    
    if (success) {
      // Update credential status
      const user = getCurrentUser();
      if (user) {
        const credentials = JSON.parse(localStorage.getItem(STORAGE_KEYS.CREDENTIALS) || '[]');
        const index = credentials.findIndex((c: Credential) => c.id === id && c.userId === user.id);
        if (index !== -1) {
          credentials[index].status = 'connected';
          credentials[index].lastVerifiedAt = getCurrentTimestamp();
          localStorage.setItem(STORAGE_KEYS.CREDENTIALS, JSON.stringify(credentials));
        }
      }
      return { success: true, message: 'Login test successful!' };
    } else {
      // Update credential status
      const user = getCurrentUser();
      if (user) {
        const credentials = JSON.parse(localStorage.getItem(STORAGE_KEYS.CREDENTIALS) || '[]');
        const index = credentials.findIndex((c: Credential) => c.id === id && c.userId === user.id);
        if (index !== -1) {
          credentials[index].status = 'invalid';
          localStorage.setItem(STORAGE_KEYS.CREDENTIALS, JSON.stringify(credentials));
        }
      }
      return { success: false, message: 'Login test failed. Please check your credentials.' };
    }
  },

  // Bookings endpoints
  async getBookings(): Promise<Booking[]> {
    const user = getCurrentUser();
    if (!user) return [];
    
    const stored = localStorage.getItem(STORAGE_KEYS.BOOKINGS);
    const all: Booking[] = stored ? JSON.parse(stored) : getDefaultBookings();
    return all.filter(b => b.userId === user.id);
  },
};

// Default data
function getDefaultCourses(): Course[] {
  const courses = [
    {
      id: "crs_001",
      name: "Torrey Pines South",
      city: "La Jolla",
      state: "CA",
      bookingSiteUrl: "https://example.com/torrey",
      bookingProvider: "EZLinks",
      notes: "Opens 7 days prior at 7:00 AM",
      createdAt: "2025-01-01T00:00:00.000Z",
      updatedAt: "2025-01-01T00:00:00.000Z"
    },
    {
      id: "crs_002",
      name: "Bethpage Black",
      city: "Farmingdale",
      state: "NY",
      bookingSiteUrl: "https://example.com/bethpage",
      bookingProvider: "Lightspeed",
      notes: "Residents have priority windows",
      createdAt: "2025-01-01T00:00:00.000Z",
      updatedAt: "2025-01-01T00:00:00.000Z"
    },
    {
      id: "crs_003",
      name: "Pebble Beach Golf Links",
      city: "Pebble Beach",
      state: "CA",
      bookingSiteUrl: "https://example.com/pebblebeach",
      bookingProvider: "PebbleBeach",
      notes: "Premium course, advance reservations required",
      createdAt: "2025-01-01T00:00:00.000Z",
      updatedAt: "2025-01-01T00:00:00.000Z"
    },
    {
      id: "crs_004",
      name: "Augusta National Golf Club",
      city: "Augusta",
      state: "GA",
      bookingSiteUrl: "https://example.com/augusta",
      bookingProvider: "Augusta",
      notes: "Members and guests only",
      createdAt: "2025-01-01T00:00:00.000Z",
      updatedAt: "2025-01-01T00:00:00.000Z"
    },
    {
      id: "crs_005",
      name: "St. Andrews Old Course",
      city: "St. Andrews",
      state: "Scotland",
      bookingSiteUrl: "https://example.com/standrews",
      bookingProvider: "StAndrews",
      notes: "Ballot system for public access",
      createdAt: "2025-01-01T00:00:00.000Z",
      updatedAt: "2025-01-01T00:00:00.000Z"
    },
    {
      id: "crs_006",
      name: "Whistling Straits",
      city: "Sheboygan",
      state: "WI",
      bookingSiteUrl: "https://example.com/whistling",
      bookingProvider: "Kohler",
      notes: "Links-style course on Lake Michigan",
      createdAt: "2025-01-01T00:00:00.000Z",
      updatedAt: "2025-01-01T00:00:00.000Z"
    },
    {
      id: "crs_007",
      name: "TPC Sawgrass",
      city: "Ponte Vedra Beach",
      state: "FL",
      bookingSiteUrl: "https://example.com/tpcsawgrass",
      bookingProvider: "TPC",
      notes: "Famous island green 17th hole",
      createdAt: "2025-01-01T00:00:00.000Z",
      updatedAt: "2025-01-01T00:00:00.000Z"
    },
    {
      id: "crs_008",
      name: "Bandon Dunes",
      city: "Bandon",
      state: "OR",
      bookingSiteUrl: "https://example.com/bandon",
      bookingProvider: "Bandon",
      notes: "Links-style resort on Oregon coast",
      createdAt: "2025-01-01T00:00:00.000Z",
      updatedAt: "2025-01-01T00:00:00.000Z"
    }
  ];
  
  localStorage.setItem(STORAGE_KEYS.COURSES, JSON.stringify(courses));
  return courses;
}

function getDefaultBookings(): Booking[] {
  // Get current user to create sample bookings
  const user = getCurrentUser();
  if (!user) return [];

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  
  const nextWeek = new Date(today);
  nextWeek.setDate(today.getDate() + 7);
  
  const lastWeek = new Date(today);
  lastWeek.setDate(today.getDate() - 7);
  
  const bookings: Booking[] = [
    {
      id: "bkg_001",
      userId: user.id,
      courseId: "crs_001", // Torrey Pines South
      date: tomorrow.toISOString().split('T')[0],
      time: "10:15",
      players: 4,
      status: "confirmed",
      bookingRef: "TP2024001234",
      createdAt: "2025-01-01T00:00:00.000Z",
      updatedAt: "2025-01-01T00:00:00.000Z"
    },
    {
      id: "bkg_002",
      userId: user.id,
      courseId: "crs_002", // Bethpage Black
      date: nextWeek.toISOString().split('T')[0],
      time: "08:30",
      players: 2,
      status: "pending",
      createdAt: "2025-01-01T00:00:00.000Z",
      updatedAt: "2025-01-01T00:00:00.000Z"
    },
    {
      id: "bkg_003",
      userId: user.id,
      courseId: "crs_003", // Pebble Beach
      date: lastWeek.toISOString().split('T')[0],
      time: "13:00",
      players: 4,
      status: "confirmed",
      bookingRef: "PB2024567890",
      createdAt: "2024-12-15T00:00:00.000Z",
      updatedAt: "2024-12-15T00:00:00.000Z"
    }
  ];
  
  localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(bookings));
  return bookings;
}
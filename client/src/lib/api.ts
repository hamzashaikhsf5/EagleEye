import type { AuthUser, Course, Credential, Booking, InsertAuthUser, InsertCourse, InsertCredential, PaymentCardFormData } from "@shared/schema";
import { signInSchema } from "@shared/schema";
import { z } from "zod";

type SignInCredentials = z.infer<typeof signInSchema>;

// Auth token storage
const AUTH_TOKEN_KEY = 'eagleeye_auth_token';

// API base URL
const API_BASE = '/api';

// Auth utilities
export const getStoredToken = (): string | null => {
  return localStorage.getItem(AUTH_TOKEN_KEY);
};

export const getCurrentUser = (): AuthUser | null => {
  const token = getStoredToken();
  if (!token) return null;
  
  try {
    // Parse JWT payload (simple decode, not verification)
    const payload = JSON.parse(atob(token.split('.')[1]));
    return {
      id: payload.userId.toString(),
      email: payload.email
    };
  } catch {
    return null;
  }
};

// HTTP client with auth headers
const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || 'Request failed');
  }
  
  return response.json();
};

// API functions
export const mockApi = {
  // Auth endpoints
  async signIn(credentials: SignInCredentials): Promise<{ user: AuthUser; token: string }> {
    const response = await apiRequest('/auth/signin', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    
    localStorage.setItem(AUTH_TOKEN_KEY, response.token);
    return response;
  },

  async signUp(credentials: InsertAuthUser): Promise<{ user: AuthUser; token: string }> {
    const response = await apiRequest('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    
    localStorage.setItem(AUTH_TOKEN_KEY, response.token);
    return response;
  },

  async signOut(): Promise<void> {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  },

  // Course management
  async getCourses(): Promise<Course[]> {
    return await apiRequest('/courses');
  },

  async createCourse(course: InsertCourse): Promise<Course> {
    return await apiRequest('/courses', {
      method: 'POST',
      body: JSON.stringify(course),
    });
  },

  async updateCourse(id: string, updates: Partial<InsertCourse>): Promise<Course | null> {
    try {
      return await apiRequest(`/courses/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
    } catch {
      return null;
    }
  },

  async deleteCourse(id: string): Promise<boolean> {
    try {
      await apiRequest(`/courses/${id}`, {
        method: 'DELETE',
      });
      return true;
    } catch {
      return false;
    }
  },

  // Credential management
  async getCredentials(): Promise<Credential[]> {
    return await apiRequest('/credentials');
  },

  async createCredential(credential: InsertCredential): Promise<Credential> {
    return await apiRequest('/credentials', {
      method: 'POST',
      body: JSON.stringify(credential),
    });
  },

  async updateCredential(id: string, updates: Partial<InsertCredential>): Promise<Credential | null> {
    try {
      return await apiRequest(`/credentials/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
    } catch {
      return null;
    }
  },

  async deleteCredential(id: string): Promise<boolean> {
    try {
      await apiRequest(`/credentials/${id}`, {
        method: 'DELETE',
      });
      return true;
    } catch {
      return false;
    }
  },

  async testCredential(id: string): Promise<{ success: boolean; status: string }> {
    return await apiRequest(`/credentials/${id}/test`, {
      method: 'POST',
    });
  },

  // Payment card management
  async getPaymentCards(): Promise<any[]> {
    return await apiRequest('/payment-cards');
  },

  async createPaymentCard(card: PaymentCardFormData): Promise<any> {
    return await apiRequest('/payment-cards', {
      method: 'POST',
      body: JSON.stringify(card),
    });
  },

  async updatePaymentCard(id: string, card: PaymentCardFormData): Promise<any> {
    return await apiRequest(`/payment-cards/${id}`, {
      method: 'PUT',
      body: JSON.stringify(card),
    });
  },

  async deletePaymentCard(id: string): Promise<boolean> {
    try {
      await apiRequest(`/payment-cards/${id}`, {
        method: 'DELETE',
      });
      return true;
    } catch {
      return false;
    }
  },

  // Booking management
  async getBookings(): Promise<Booking[]> {
    return await apiRequest('/bookings');
  }
};

// Export API
export const api = mockApi;

// Export apiRequest for use in query client
export { apiRequest };
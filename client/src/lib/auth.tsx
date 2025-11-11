import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import type { AuthUser } from "@shared/schema";
import { mockApi, getCurrentUser } from "./api";

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<any>;
  signUp: (email: string, password: string, phoneNumber: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check for existing auth on app load
    const currentUser = getCurrentUser();
    setUser(currentUser);
    setIsLoading(false);
  }, []);

  const signIn = async (email: string, password: string) => {
    const response = await mockApi.signIn({ email, password });
    setUser(response.user);
    return response;
  };

  const signUp = async (email: string, password: string, phoneNumber: string) => {
    const { user } = await mockApi.signUp({ email, password, phoneNumber });
    setUser(user);
  };

  const signOut = async () => {
    await mockApi.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export function useRequireAuth() {
  const auth = useAuth();
  
  useEffect(() => {
    if (!auth.isLoading && !auth.user) {
      window.location.href = "/auth";
    }
  }, [auth.isLoading, auth.user]);

  return auth;
}
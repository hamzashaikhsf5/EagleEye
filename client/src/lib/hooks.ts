import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Course, Credential, Booking, InsertCourse, InsertCredential, PaymentCardFormData } from "@shared/schema";
import { mockApi } from "./api";
import { useToast } from "@/hooks/use-toast";

// Query keys
export const QUERY_KEYS = {
  courses: ['courses'] as const,
  credentials: ['credentials'] as const,
  bookings: ['bookings'] as const,
  paymentCards: ['paymentCards'] as const,
} as const;

// Courses hooks
export function useCourses() {
  return useQuery({
    queryKey: QUERY_KEYS.courses,
    queryFn: mockApi.getCourses,
  });
}

export function useCreateCourse() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: (courseData: InsertCourse) => mockApi.createCourse(courseData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.courses });
      toast({
        title: "Course created",
        description: "The course has been added successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useUpdateCourse() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: ({ id, ...courseData }: { id: string } & Partial<InsertCourse>) =>
      mockApi.updateCourse(id, courseData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.courses });
      toast({
        title: "Course updated",
        description: "The course has been updated successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useDeleteCourse() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: (id: string) => mockApi.deleteCourse(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.courses });
      toast({
        title: "Course deleted",
        description: "The course has been removed successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

// Credentials hooks
export function useCredentials() {
  return useQuery({
    queryKey: QUERY_KEYS.credentials,
    queryFn: mockApi.getCredentials,
  });
}

export function useCreateCredential() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: (credentialData: InsertCredential) => mockApi.createCredential(credentialData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.credentials });
      toast({
        title: "Credential added",
        description: "Your course credential has been saved successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useUpdateCredential() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: ({ id, ...credentialData }: { id: string } & Partial<InsertCredential>) =>
      mockApi.updateCredential(id, credentialData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.credentials });
      toast({
        title: "Credential updated",
        description: "Your course credential has been updated successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useDeleteCredential() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: (id: string) => mockApi.deleteCredential(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.credentials });
      toast({
        title: "Credential removed",
        description: "Your course credential has been deleted successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useTestCredential() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: (id: string) => mockApi.testCredential(id),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.credentials });
      toast({
        title: result.success ? "Test successful" : "Test failed",
        description: result.message,
        variant: result.success ? "default" : "destructive",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

// Payment Cards hooks
export function usePaymentCards() {
  return useQuery({
    queryKey: QUERY_KEYS.paymentCards,
    queryFn: mockApi.getPaymentCards,
  });
}

export function useCreatePaymentCard() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: (cardData: PaymentCardFormData) => mockApi.createPaymentCard(cardData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.paymentCards });
      toast({
        title: "Card added",
        description: "Your payment card has been securely saved.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useUpdatePaymentCard() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: ({ id, ...cardData }: { id: string } & PaymentCardFormData) =>
      mockApi.updatePaymentCard(id, cardData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.paymentCards });
      toast({
        title: "Card updated",
        description: "Your payment card has been updated.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useDeletePaymentCard() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: (id: string) => mockApi.deletePaymentCard(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.paymentCards });
      toast({
        title: "Card removed",
        description: "Your payment card has been deleted.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

// Bookings hooks
export function useBookings() {
  return useQuery({
    queryKey: QUERY_KEYS.bookings,
    queryFn: mockApi.getBookings,
  });
}
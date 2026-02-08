import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth";
import AuthPage from "@/pages/auth";
import DashboardPage from "@/pages/dashboard";
import CoursesPage from "@/pages/courses";
import CredentialsPage from "@/pages/credentials";
import BookingsPage from "@/pages/bookings";
import AdminPage from "@/pages/admin";
import PaymentCardsPage from "@/pages/payment-cards";
import NotFound from "@/pages/not-found";

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return <div className="min-h-screen bg-gray-50 dark:bg-gray-900" />; // Loading state
  }
  
  if (!user) {
    return <Redirect to="/auth" />;
  }
  
  return <>{children}</>;
}

function Router() {
  return (
    <Switch>
      {/* Redirect root to appropriate page */}
      <Route path="/" component={RootRedirect} />
      
      {/* Auth page - only accessible when not logged in */}
      <Route path="/auth" component={AuthRoute} />
      
      {/* Protected routes */}
      <Route path="/dashboard">
        <AuthGuard>
          <DashboardPage />
        </AuthGuard>
      </Route>
      
      <Route path="/courses">
        <AuthGuard>
          <CoursesPage />
        </AuthGuard>
      </Route>
      
      <Route path="/credentials">
        <AuthGuard>
          <CredentialsPage />
        </AuthGuard>
      </Route>
      
      <Route path="/bookings">
        <AuthGuard>
          <BookingsPage />
        </AuthGuard>
      </Route>
      
      <Route path="/payment-cards">
        <AuthGuard>
          <PaymentCardsPage />
        </AuthGuard>
      </Route>
      
      <Route path="/admin">
        <AuthGuard>
          <AdminPage />
        </AuthGuard>
      </Route>
      
      {/* Logout route */}
      <Route path="/logout" component={() => <Redirect to="/auth" />} />
      
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function RootRedirect() {
  const { user } = useAuth();
  return <Redirect to={user ? "/dashboard" : "/auth"} />;
}

function AuthRoute() {
  const { user } = useAuth();
  return user ? <Redirect to="/dashboard" /> : <AuthPage />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;

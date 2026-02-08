import { Link } from "wouter";
import { PageShell } from "@/components/page-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useCredentials, useBookings, useCourses, usePaymentCards } from "@/lib/hooks";
import { Calendar, MapPin, CreditCard, Plus, ArrowRight, Wallet } from "lucide-react";
import { format, parseISO } from "date-fns";

export default function DashboardPage() {
  const { data: credentials, isLoading: credentialsLoading } = useCredentials();
  const { data: bookings, isLoading: bookingsLoading } = useBookings();
  const { data: courses, isLoading: coursesLoading } = useCourses();
  const { data: paymentCards, isLoading: cardsLoading } = usePaymentCards();

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "pending":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "failed":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "connected":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "invalid":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  const upcomingBookings = bookings?.filter(booking => {
    const bookingDate = parseISO(booking.date);
    return bookingDate >= new Date();
  }).slice(0, 3) || [];

  const connectedCredentials = credentials?.filter(cred => cred.status === "connected").length || 0;

  return (
    <PageShell title="Dashboard">
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Upcoming Bookings Card */}
        <Card className="md:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle className="text-lg font-medium">Upcoming Bookings</CardTitle>
              <CardDescription>Your next tee times</CardDescription>
            </div>
            <Calendar className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {bookingsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                    <Skeleton className="h-6 w-16" />
                  </div>
                ))}
              </div>
            ) : upcomingBookings.length > 0 ? (
              <div className="space-y-3">
                {upcomingBookings.map((booking) => {
                  const course = courses?.find(c => c.id === booking.courseId);
                  return (
                    <div key={booking.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg" data-testid={`booking-card-${booking.id}`}>
                      <div className="space-y-1">
                        <p className="font-medium text-sm" data-testid={`booking-course-${booking.id}`}>
                          {course?.name || "Unknown Course"}
                        </p>
                        <p className="text-xs text-muted-foreground" data-testid={`booking-datetime-${booking.id}`}>
                          {format(parseISO(booking.date), "MMM dd, yyyy")} at {booking.time} • {booking.players} players
                        </p>
                      </div>
                      <Badge className={getStatusColor(booking.status)} data-testid={`booking-status-${booking.id}`}>
                        {booking.status}
                      </Badge>
                    </div>
                  );
                })}
                <Link href="/bookings">
                  <Button variant="outline" size="sm" className="w-full mt-2" data-testid="link-view-all-bookings">
                    View All Bookings <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="text-center py-6">
                <Calendar className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">No upcoming bookings</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Your future tee times will appear here.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Credentials Summary Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle className="text-lg font-medium">Credentials</CardTitle>
              <CardDescription>Connected courses</CardDescription>
            </div>
            <CreditCard className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {credentialsLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary" data-testid="connected-credentials-count">
                    {connectedCredentials}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    of {credentials?.length || 0} courses connected
                  </p>
                </div>
                <div className="space-y-2">
                  <Link href="/credentials">
                    <Button variant="outline" size="sm" className="w-full" data-testid="link-manage-credentials">
                      Manage Credentials <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href="/credentials?add=true">
                    <Button size="sm" className="w-full" data-testid="link-add-credential">
                      <Plus className="mr-2 h-4 w-4" />
                      Add Credential
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Payment Cards Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle className="text-lg font-medium">Payment Cards</CardTitle>
              <CardDescription>Cards on file</CardDescription>
            </div>
            <Wallet className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {cardsLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">
                    {paymentCards?.length || 0}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {paymentCards?.some((c: any) => c.isDefault) ? "Default card set" : "No default card"}
                  </p>
                </div>
                <div className="space-y-2">
                  <Link href="/payment-cards">
                    <Button variant="outline" size="sm" className="w-full">
                      Manage Cards <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href="/payment-cards">
                    <Button size="sm" className="w-full">
                      <Plus className="mr-2 h-4 w-4" />
                      Add Card
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Supported Courses Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardTitle className="text-lg font-medium">Supported Courses</CardTitle>
              <CardDescription>Available for booking</CardDescription>
            </div>
            <MapPin className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {coursesLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary" data-testid="total-courses-count">
                    {courses?.length || 0}
                  </div>
                  <p className="text-sm text-muted-foreground">courses available</p>
                </div>
                <Link href="/courses">
                  <Button variant="outline" size="sm" className="w-full" data-testid="link-browse-courses">
                    Browse All Courses <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Stats Card */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg font-medium">Quick Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-xl font-bold text-primary" data-testid="stat-total-bookings">
                  {bookings?.length || 0}
                </div>
                <p className="text-xs text-muted-foreground">Total Bookings</p>
              </div>
              <div>
                <div className="text-xl font-bold text-primary" data-testid="stat-total-credentials">
                  {credentials?.length || 0}
                </div>
                <p className="text-xs text-muted-foreground">Total Credentials</p>
              </div>
              <div>
                <div className="text-xl font-bold text-green-600" data-testid="stat-connected-credentials">
                  {connectedCredentials}
                </div>
                <p className="text-xs text-muted-foreground">Connected</p>
              </div>
              <div>
                <div className="text-xl font-bold text-primary" data-testid="stat-upcoming-bookings">
                  {upcomingBookings.length}
                </div>
                <p className="text-xs text-muted-foreground">Upcoming</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}
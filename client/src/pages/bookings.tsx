import { useMemo } from "react";
import { PageShell } from "@/components/page-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBookings, useCourses } from "@/lib/hooks";
import { Calendar, MapPin, Users, Hash, Info } from "lucide-react";
import { format, parseISO, isAfter, isBefore, startOfDay } from "date-fns";
import type { Booking } from "@shared/schema";

function BookingCard({ booking, courseName }: { booking: Booking; courseName: string }) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "pending":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "failed":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "confirmed":
        return "✓";
      case "pending":
        return "⏳";
      case "failed":
        return "✗";
      default:
        return "?";
    }
  };

  return (
    <Card className="hover:shadow-md transition-shadow" data-testid={`booking-card-${booking.id}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg flex items-center gap-2">
              <MapPin className="w-4 h-4 text-gray-500" />
              {courseName}
            </CardTitle>
            <CardDescription className="flex items-center gap-4 mt-2">
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {format(parseISO(booking.date), "EEEE, MMMM dd, yyyy")}
              </span>
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3" />
                {booking.players} player{booking.players !== 1 ? 's' : ''}
              </span>
            </CardDescription>
          </div>
          <Badge className={getStatusColor(booking.status)} data-testid={`booking-status-${booking.id}`}>
            {getStatusIcon(booking.status)} {booking.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-2">
          <div className="text-2xl font-bold text-primary" data-testid={`booking-time-${booking.id}`}>
            {booking.time}
          </div>
          {booking.bookingRef && (
            <div className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
              <Hash className="w-3 h-3" />
              <span data-testid={`booking-ref-${booking.id}`}>Ref: {booking.bookingRef}</span>
            </div>
          )}
          <div className="text-xs text-gray-500 dark:text-gray-400">
            Booked on {format(parseISO(booking.createdAt), "MMM dd, yyyy")}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function BookingsPage() {
  const { data: bookings, isLoading } = useBookings();
  const { data: courses } = useCourses();

  const categorizedBookings = useMemo(() => {
    if (!bookings) return { upcoming: [], past: [] };

    const today = startOfDay(new Date());
    
    const upcoming: Booking[] = [];
    const past: Booking[] = [];

    bookings.forEach(booking => {
      const bookingDate = parseISO(booking.date);
      if (isAfter(bookingDate, today) || format(bookingDate, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd')) {
        upcoming.push(booking);
      } else {
        past.push(booking);
      }
    });

    // Sort upcoming by date/time ascending, past by date/time descending
    upcoming.sort((a, b) => {
      const dateA = parseISO(a.date);
      const dateB = parseISO(b.date);
      if (dateA.getTime() === dateB.getTime()) {
        return a.time.localeCompare(b.time);
      }
      return dateA.getTime() - dateB.getTime();
    });

    past.sort((a, b) => {
      const dateA = parseISO(a.date);
      const dateB = parseISO(b.date);
      if (dateA.getTime() === dateB.getTime()) {
        return b.time.localeCompare(a.time);
      }
      return dateB.getTime() - dateA.getTime();
    });

    return { upcoming, past };
  }, [bookings]);

  const getCourseName = (courseId: string) => {
    return courses?.find(c => c.id === courseId)?.name || "Unknown Course";
  };

  if (isLoading) {
    return (
      <PageShell title="Your Bookings">
        <div className="space-y-6">
          <Skeleton className="h-10 w-96" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <Skeleton className="h-8 w-20" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell title="Your Bookings">
      <div className="space-y-6">
        <p className="text-gray-600 dark:text-gray-400">
          View all your tee time bookings across supported golf courses.
        </p>

        <Tabs defaultValue="upcoming" className="w-full">
          <TabsList className="grid w-full grid-cols-2 max-w-md">
            <TabsTrigger value="upcoming" data-testid="tab-upcoming">
              Upcoming ({categorizedBookings.upcoming.length})
            </TabsTrigger>
            <TabsTrigger value="past" data-testid="tab-past">
              Past ({categorizedBookings.past.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="space-y-4">
            {categorizedBookings.upcoming.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {categorizedBookings.upcoming.map((booking) => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    courseName={getCourseName(booking.courseId)}
                  />
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <Calendar className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">
                    No upcoming bookings
                  </h3>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Your future tee times will appear here when you make bookings.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="past" className="space-y-4">
            {categorizedBookings.past.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {categorizedBookings.past.map((booking) => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    courseName={getCourseName(booking.courseId)}
                  />
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <Calendar className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">
                    No past bookings
                  </h3>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Your booking history will appear here.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* Information Box */}
        <div className="mt-8 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-start space-x-3">
            <Info className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-blue-800 dark:text-blue-200">
                About Your Bookings
              </h3>
              <p className="mt-1 text-sm text-blue-700 dark:text-blue-300">
                This page shows read-only information about your tee time bookings. Bookings are automatically 
                made by the TeeTime Agent based on your preferences and course availability. Status updates 
                reflect the current state of each booking attempt.
              </p>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
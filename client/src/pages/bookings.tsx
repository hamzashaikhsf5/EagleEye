import { useMemo } from "react";
import { PageShell } from "@/components/page-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBookings, useCourses } from "@/lib/hooks";
import { Calendar, MapPin, Users, Hash } from "lucide-react";
import { format, parseISO, isAfter, startOfDay } from "date-fns";
import type { Booking } from "@shared/schema";

function BookingCard({
  booking,
  courseName,
}: {
  booking: Booking;
  courseName: string;
}) {
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "confirmed":
        return "bg-emerald-100 text-emerald-700";
      case "pending":
        return "bg-amber-100 text-amber-700";
      case "failed":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  return (
    <div className="bg-card p-6 rounded-[24px] border border-[var(--eagle-border)] hover:shadow-md hover:border-[var(--eagle-green)]/20 transition-all">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[var(--eagle-text-muted)]" />
            {courseName}
          </h3>
          <div className="flex items-center gap-4 mt-2 text-xs text-[var(--eagle-text-muted)]">
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {format(parseISO(booking.date), "EEEE, MMMM dd, yyyy")}
            </span>
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3" />
              {booking.players} player{booking.players !== 1 ? "s" : ""}
            </span>
          </div>
        </div>
        <span
          className={`text-xs font-bold px-3 py-1 rounded-full ${getStatusBadge(booking.status)}`}
        >
          {booking.status}
        </span>
      </div>
      <div className="space-y-2">
        <p className="text-2xl font-black text-[var(--eagle-green)]">
          {booking.time}
        </p>
        {booking.bookingRef && (
          <div className="flex items-center gap-1 text-xs text-[var(--eagle-text-muted)]">
            <Hash className="w-3 h-3" />
            <span>Ref: {booking.bookingRef}</span>
          </div>
        )}
        <p className="text-[10px] text-[var(--eagle-text-muted)] uppercase tracking-wider font-bold">
          Booked {format(parseISO(booking.createdAt), "MMM dd, yyyy")}
        </p>
      </div>
    </div>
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
    bookings.forEach((booking) => {
      const bookingDate = parseISO(booking.date);
      if (
        isAfter(bookingDate, today) ||
        format(bookingDate, "yyyy-MM-dd") === format(today, "yyyy-MM-dd")
      ) {
        upcoming.push(booking);
      } else {
        past.push(booking);
      }
    });
    upcoming.sort((a, b) => {
      const dateA = parseISO(a.date);
      const dateB = parseISO(b.date);
      return dateA.getTime() === dateB.getTime()
        ? a.time.localeCompare(b.time)
        : dateA.getTime() - dateB.getTime();
    });
    past.sort((a, b) => {
      const dateA = parseISO(a.date);
      const dateB = parseISO(b.date);
      return dateA.getTime() === dateB.getTime()
        ? b.time.localeCompare(a.time)
        : dateB.getTime() - dateA.getTime();
    });
    return { upcoming, past };
  }, [bookings]);

  const getCourseName = (courseId: string) => {
    return courses?.find((c) => c.id === courseId)?.name || "Unknown Course";
  };

  return (
    <PageShell title="My Bookings">
      <div className="space-y-8">
        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-card rounded-[24px] border border-[var(--eagle-border)] p-6"
              >
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2 mb-4" />
                <Skeleton className="h-8 w-20 mb-2" />
                <Skeleton className="h-3 w-32" />
              </div>
            ))}
          </div>
        ) : (
          <Tabs defaultValue="upcoming" className="w-full">
            <TabsList className="bg-card border border-[var(--eagle-border)] rounded-2xl p-1 h-auto w-full max-w-md">
              <TabsTrigger
                value="upcoming"
                className="rounded-xl py-2.5 font-bold text-sm data-[state=active]:bg-[var(--eagle-green)] data-[state=active]:text-white flex-1"
              >
                Upcoming ({categorizedBookings.upcoming.length})
              </TabsTrigger>
              <TabsTrigger
                value="past"
                className="rounded-xl py-2.5 font-bold text-sm data-[state=active]:bg-[var(--eagle-green)] data-[state=active]:text-white flex-1"
              >
                Past ({categorizedBookings.past.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upcoming" className="mt-6">
              {categorizedBookings.upcoming.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {categorizedBookings.upcoming.map((booking) => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      courseName={getCourseName(booking.courseId)}
                    />
                  ))}
                </div>
              ) : (
                <div className="bg-card rounded-[32px] border border-[var(--eagle-border)] p-20 text-center">
                  <div className="w-20 h-20 bg-[var(--eagle-green-light)] rounded-3xl flex items-center justify-center mx-auto mb-6 text-[var(--eagle-text)]/10">
                    <Calendar size={48} />
                  </div>
                  <h2 className="text-2xl font-bold mb-2">
                    The Fairways are Waiting
                  </h2>
                  <p className="text-[var(--eagle-text-muted)] font-medium">
                    Your booking history and upcoming games will be listed here.
                  </p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="past" className="mt-6">
              {categorizedBookings.past.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {categorizedBookings.past.map((booking) => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      courseName={getCourseName(booking.courseId)}
                    />
                  ))}
                </div>
              ) : (
                <div className="bg-card rounded-[32px] border border-[var(--eagle-border)] p-20 text-center">
                  <div className="w-20 h-20 bg-[var(--eagle-green-light)] rounded-3xl flex items-center justify-center mx-auto mb-6 text-[var(--eagle-text)]/10">
                    <Calendar size={48} />
                  </div>
                  <h2 className="text-2xl font-bold mb-2">No Past Bookings</h2>
                  <p className="text-[var(--eagle-text-muted)] font-medium">
                    Your booking history will appear here.
                  </p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </PageShell>
  );
}

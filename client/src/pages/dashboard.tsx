import { Link } from "wouter";
import { PageShell } from "@/components/page-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { useCredentials, useBookings, useCourses, usePaymentCards } from "@/lib/hooks";
import {
  Calendar,
  Key,
  CreditCard,
  Globe,
  Plus,
  ChevronRight,
  ArrowUpRight,
} from "lucide-react";
import { format, parseISO } from "date-fns";
import type { Booking } from "@shared/schema";

function DashboardCard({
  title,
  subtitle,
  icon: Icon,
  children,
  actions,
  className,
}: {
  title: string;
  subtitle?: string;
  icon: any;
  children: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`bg-card border border-[var(--eagle-border)] rounded-[24px] p-8 shadow-sm hover:shadow-md transition-shadow flex flex-col h-full ${className || ""}`}
    >
      <div className="flex justify-between items-start mb-6">
        <div>
          <h3 className="text-xl font-bold text-[var(--eagle-text)] leading-tight">
            {title}
          </h3>
          {subtitle && (
            <p className="text-sm text-[var(--eagle-text-muted)] font-medium mt-1">
              {subtitle}
            </p>
          )}
        </div>
        <div className="p-3 bg-[var(--eagle-green-light)] rounded-2xl text-[var(--eagle-green)]">
          <Icon size={20} />
        </div>
      </div>
      <div className="flex-1">{children}</div>
      {actions && <div className="mt-8 space-y-4">{actions}</div>}
    </div>
  );
}

function PrimaryButton({
  label,
  icon: Icon,
  href,
  variant = "primary",
}: {
  label: string;
  icon?: any;
  href?: string;
  variant?: "primary" | "secondary";
}) {
  const className =
    variant === "primary"
      ? "w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer bg-[var(--eagle-green)] text-white hover:bg-[var(--eagle-green-hover)] shadow-sm active:scale-[0.98]"
      : "w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer bg-card border border-[var(--eagle-border)] text-[var(--eagle-text)] hover:bg-[var(--eagle-green-light)] active:scale-[0.98]";

  const content = (
    <>
      {Icon && <Icon size={18} />}
      {label}
    </>
  );

  if (href) {
    return (
      <Link href={href}>
        <button className="w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer bg-card border border-[var(--eagle-border)] text-[var(--eagle-text)] hover:bg-[var(--eagle-green-light)] active:scale-[0.98] pl-[20px] pr-[20px]">{content}</button>
      </Link>
    );
  }

  return <button className={className}>{content}</button>;
}

function EmptyState({
  message,
  description,
}: {
  message: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 opacity-60">
      <div className="w-16 h-16 bg-[var(--eagle-green-light)] rounded-full flex items-center justify-center mb-4">
        <Calendar size={32} className="text-[var(--eagle-green)]/20" />
      </div>
      <h4 className="font-bold text-[var(--eagle-text)] mb-1">{message}</h4>
      <p className="text-sm text-[var(--eagle-text-muted)] max-w-[240px] leading-relaxed">
        {description}
      </p>
    </div>
  );
}

function StatItem({
  label,
  value,
  colorClass,
}: {
  label: string;
  value: string | number;
  colorClass?: string;
}) {
  return (
    <div className="text-center px-4 border-r border-[var(--eagle-border)] last:border-0">
      <p className={`text-2xl font-black mb-0.5 ${colorClass || "text-[var(--eagle-text)]"}`}>
        {value}
      </p>
      <p className="text-[11px] font-bold text-[var(--eagle-text-muted)] uppercase tracking-widest">
        {label}
      </p>
    </div>
  );
}

export default function DashboardPage() {
  const { data: credentials, isLoading: credentialsLoading } = useCredentials();
  const { data: bookings, isLoading: bookingsLoading } = useBookings();
  const { data: courses, isLoading: coursesLoading } = useCourses();
  const { data: paymentCards, isLoading: cardsLoading } = usePaymentCards();

  const upcomingBookings =
    bookings
      ?.filter((booking: Booking) => {
        const bookingDate = parseISO(booking.date);
        return bookingDate >= new Date();
      })
      .slice(0, 3) || [];

  const connectedCredentials =
    credentials?.filter((cred) => cred.status === "connected").length || 0;

  const isLoading = credentialsLoading || bookingsLoading || coursesLoading || cardsLoading;

  return (
    <PageShell
      title="User Dashboard"
      subtitle="Manage your agents, credentials, and payments."
    >
      <div className="flex gap-3 mb-2">
        <div className="bg-[var(--eagle-green)]/5 px-4 py-2 rounded-xl flex items-center gap-2 border border-[var(--eagle-green)]/10">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-bold text-[var(--eagle-green)]">
            System Active
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8">
          <DashboardCard
            title="Upcoming Bookings"
            subtitle="Your next tee times"
            icon={Calendar}
          >
            {bookingsLoading ? (
              <div className="space-y-3 py-6">
                <Skeleton className="h-12 w-full rounded-xl" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
            ) : upcomingBookings.length > 0 ? (
              <div className="space-y-3">
                {upcomingBookings.map((booking: Booking) => {
                  const course = courses?.find((c) => c.id === booking.courseId);
                  return (
                    <div
                      key={booking.id}
                      className="flex items-center justify-between p-4 bg-[var(--eagle-green-light)] rounded-2xl"
                    >
                      <div className="space-y-1">
                        <p className="font-bold text-sm">
                          {course?.name || "Unknown Course"}
                        </p>
                        <p className="text-xs text-[var(--eagle-text-muted)]">
                          {format(parseISO(booking.date), "MMM dd, yyyy")} at{" "}
                          {booking.time} - {booking.players} players
                        </p>
                      </div>
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full ${
                          booking.status === "confirmed"
                            ? "bg-emerald-100 text-emerald-700"
                            : booking.status === "pending"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {booking.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                message="No upcoming bookings"
                description="Your future tee times will appear here as the agent secures them."
              />
            )}
          </DashboardCard>
        </div>

        <div className="lg:col-span-4">
          <DashboardCard
            title="Credentials"
            subtitle="Connected courses"
            icon={Key}
            actions={
              <>
                <PrimaryButton
                  label="Manage Credentials"
                  variant="secondary"
                  href="/credentials"
                  icon={ChevronRight}
                />
                <PrimaryButton
                  label="Add Credential"
                  icon={Plus}
                  href="/credentials?add=true"
                />
              </>
            }
          >
            {credentialsLoading ? (
              <div className="flex flex-col items-center justify-center py-6">
                <Skeleton className="h-10 w-10 rounded-xl mb-2" />
                <Skeleton className="h-4 w-32" />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-6">
                <p className="text-4xl font-black text-[var(--eagle-green)]">
                  {connectedCredentials}
                </p>
                <p className="text-sm font-medium text-[var(--eagle-text-muted)] mt-1">
                  of {credentials?.length || 0} courses connected
                </p>
              </div>
            )}
          </DashboardCard>
        </div>

        <div className="lg:col-span-6">
          <DashboardCard
            title="Payment Cards"
            subtitle="Cards on file"
            icon={CreditCard}
            actions={
              <>
                <PrimaryButton
                  label="Manage Cards"
                  variant="secondary"
                  href="/payment-cards"
                  icon={ChevronRight}
                />
                <PrimaryButton
                  label="Add Card"
                  icon={Plus}
                  href="/payment-cards"
                />
              </>
            }
          >
            {cardsLoading ? (
              <div className="flex flex-col items-center justify-center py-6">
                <Skeleton className="h-10 w-10 rounded-xl mb-2" />
                <Skeleton className="h-4 w-32" />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-6">
                <p className="text-4xl font-black text-[var(--eagle-text)]">
                  {paymentCards?.length || 0}
                </p>
                <p className="text-sm font-medium text-[var(--eagle-text-muted)] mt-1">
                  {paymentCards?.some((c: any) => c.isDefault)
                    ? "Default card set"
                    : "No default card found"}
                </p>
              </div>
            )}
          </DashboardCard>
        </div>

        <div className="lg:col-span-6">
          <DashboardCard
            title="Supported Courses"
            subtitle="Available for booking"
            icon={Globe}
            actions={
              <PrimaryButton
                label="Browse All Courses"
                variant="secondary"
                href="/courses"
                icon={ArrowUpRight}
              />
            }
          >
            {coursesLoading ? (
              <div className="flex flex-col items-center justify-center py-6">
                <Skeleton className="h-10 w-10 rounded-xl mb-2" />
                <Skeleton className="h-4 w-32" />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-6">
                <p className="text-4xl font-black text-emerald-600">
                  {courses?.length || 0}
                </p>
                <p className="text-sm font-medium text-[var(--eagle-text-muted)] mt-1">
                  courses currently available
                </p>
              </div>
            )}
          </DashboardCard>
        </div>

        <div className="lg:col-span-12">
          <div className="bg-card border border-[var(--eagle-border)] rounded-[32px] p-8 shadow-sm">
            <h3 className="text-sm font-bold text-[var(--eagle-text-muted)] uppercase tracking-widest mb-8 text-center">
              Quick Overview
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-y-8">
              <StatItem
                label="Total Bookings"
                value={bookings?.length || 0}
              />
              <StatItem
                label="Total Credentials"
                value={credentials?.length || 0}
              />
              <StatItem
                label="Connected"
                value={connectedCredentials}
                colorClass="text-emerald-600"
              />
              <StatItem
                label="Upcoming"
                value={upcomingBookings.length}
              />
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}

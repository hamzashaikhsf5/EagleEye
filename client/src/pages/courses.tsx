import { useState } from "react";
import { useLocation } from "wouter";
import { PageShell } from "@/components/page-shell";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useCourses } from "@/lib/hooks";
import { Search, Map, ExternalLink, Plus, Info } from "lucide-react";
import type { Course } from "@shared/schema";

function CourseDetail({ course }: { course: Course }) {
  const [, setLocation] = useLocation();

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button className="w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer bg-card border border-[var(--eagle-border)] text-[var(--eagle-text)] hover:bg-[var(--eagle-green-light)] active:scale-[0.98]">
          View Details
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-lg rounded-[24px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">{course.name}</DialogTitle>
          <DialogDescription>
            {course.city && course.state && `${course.city}, ${course.state}`}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="font-bold text-xs text-[var(--eagle-text-muted)] uppercase tracking-wider mb-1">
                Location
              </h4>
              <p className="text-sm font-medium">
                {course.city && course.state
                  ? `${course.city}, ${course.state}`
                  : "Not specified"}
              </p>
            </div>
            <div>
              <h4 className="font-bold text-xs text-[var(--eagle-text-muted)] uppercase tracking-wider mb-1">
                Provider
              </h4>
              <p className="text-sm font-medium">
                {course.bookingProvider || "Not specified"}
              </p>
            </div>
          </div>

          {course.bookingSiteUrl && (
            <div>
              <h4 className="font-bold text-xs text-[var(--eagle-text-muted)] uppercase tracking-wider mb-1">
                Booking Website
              </h4>
              <a
                href={course.bookingSiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-[var(--eagle-green)] hover:underline flex items-center gap-1 font-medium"
              >
                {course.bookingSiteUrl}
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          {course.notes && (
            <div>
              <h4 className="font-bold text-xs text-[var(--eagle-text-muted)] uppercase tracking-wider mb-1">
                Notes
              </h4>
              <p className="text-sm">{course.notes}</p>
            </div>
          )}

          <div className="pt-4 border-t border-[var(--eagle-border)]">
            <button
              onClick={() =>
                setLocation(`/credentials?courseId=${course.id}&add=true`)
              }
              className="w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer bg-[var(--eagle-green)] text-white hover:bg-[var(--eagle-green-hover)] shadow-sm active:scale-[0.98]"
            >
              <Plus size={18} />
              Connect Credential
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function CoursesPage() {
  const { data: courses, isLoading } = useCourses();
  const [searchQuery, setSearchQuery] = useState("");

  const filteredCourses =
    courses?.filter((course) => {
      const query = searchQuery.toLowerCase();
      return (
        course.name.toLowerCase().includes(query) ||
        course.city?.toLowerCase().includes(query) ||
        course.state?.toLowerCase().includes(query) ||
        course.bookingProvider?.toLowerCase().includes(query)
      );
    }) || [];

  return (
    <PageShell title="Supported Courses">
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="relative flex-1 max-w-md group">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--eagle-text-muted)] group-focus-within:text-[var(--eagle-green)] transition-colors"
            />
            <input
              type="text"
              placeholder="Search courses..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-card border border-[var(--eagle-border)] rounded-2xl py-2.5 pl-11 pr-4 text-sm focus:ring-2 focus:ring-[var(--eagle-green)]/10 outline-none transition-all"
            />
          </div>
          <span className="text-sm font-bold text-[var(--eagle-text-muted)]">
            {filteredCourses.length} course
            {filteredCourses.length !== 1 ? "s" : ""} found
          </span>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-card p-6 rounded-[24px] border border-[var(--eagle-border)]"
              >
                <Skeleton className="w-12 h-12 rounded-xl mb-4" />
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2 mb-6" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
            ))}
          </div>
        ) : filteredCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course) => (
              <div
                key={course.id}
                className="bg-card p-6 rounded-[24px] border border-[var(--eagle-border)] hover:border-[var(--eagle-green)]/30 hover:shadow-md transition-all"
              >
                <div className="w-12 h-12 bg-[var(--eagle-green-light)] rounded-xl flex items-center justify-center text-[var(--eagle-green)] mb-4">
                  <Map size={24} />
                </div>
                <h3 className="font-bold text-lg mb-1">{course.name}</h3>
                <p className="text-sm text-[var(--eagle-text-muted)] mb-2">
                  {course.city && course.state
                    ? `${course.city}, ${course.state}`
                    : "Location not specified"}
                </p>
                {course.bookingProvider && (
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider bg-[var(--eagle-green-light)] text-[var(--eagle-green)] px-3 py-1 rounded-full mb-6">
                    {course.bookingProvider}
                  </span>
                )}
                <CourseDetail course={course} />
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-card rounded-[32px] border border-[var(--eagle-border)] p-20 text-center">
            <div className="w-20 h-20 bg-[var(--eagle-green-light)] rounded-3xl flex items-center justify-center mx-auto mb-6 text-[var(--eagle-text-muted)]">
              <Map size={48} />
            </div>
            <h2 className="text-2xl font-bold mb-2">
              {searchQuery ? "No courses found" : "No courses available"}
            </h2>
            <p className="text-[var(--eagle-text-muted)] font-medium">
              {searchQuery
                ? `No courses match "${searchQuery}". Try adjusting your search.`
                : "There are no supported courses at the moment."}
            </p>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="mt-6 px-6 py-3 rounded-xl font-bold text-sm bg-card border border-[var(--eagle-border)] hover:bg-[var(--eagle-green-light)] transition-all"
              >
                Clear Search
              </button>
            )}
          </div>
        )}

        <div className="bg-[var(--eagle-green-light)] p-6 border-t border-[var(--eagle-border)] rounded-[24px] flex flex-col sm:flex-row items-center justify-center gap-8">
          <div className="flex items-center gap-2 text-[10px] font-bold text-[var(--eagle-text-muted)] uppercase tracking-widest">
            <Info size={14} /> Click a course to connect credentials
          </div>
          <div className="flex items-center gap-2 text-[10px] font-bold text-[var(--eagle-text-muted)] uppercase tracking-widest">
            <Map size={14} /> AES-256 encrypted storage
          </div>
        </div>
      </div>
    </PageShell>
  );
}

import { useState } from "react";
import { useLocation } from "wouter";
import { PageShell } from "@/components/page-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useCourses } from "@/lib/hooks";
import { Search, MapPin, ExternalLink, Plus, Info } from "lucide-react";
import type { Course } from "@shared/schema";

interface CourseDetailProps {
  course: Course;
  trigger: React.ReactNode;
}

function CourseDetail({ course, trigger }: CourseDetailProps) {
  const [, setLocation] = useLocation();

  const handleConnectCredential = () => {
    setLocation(`/credentials?courseId=${course.id}&add=true`);
  };

  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{course.name}</DialogTitle>
          <DialogDescription>
            {course.city && course.state && `${course.city}, ${course.state}`}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium text-sm text-gray-500 dark:text-gray-400 mb-1">Location</h4>
              <p className="text-sm">
                {course.city && course.state ? `${course.city}, ${course.state}` : "Not specified"}
              </p>
            </div>
            <div>
              <h4 className="font-medium text-sm text-gray-500 dark:text-gray-400 mb-1">Booking Provider</h4>
              <p className="text-sm">{course.bookingProvider || "Not specified"}</p>
            </div>
          </div>
          
          {course.bookingSiteUrl && (
            <div>
              <h4 className="font-medium text-sm text-gray-500 dark:text-gray-400 mb-1">Booking Website</h4>
              <a
                href={course.bookingSiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary hover:underline flex items-center gap-1"
                data-testid="course-booking-link"
              >
                {course.bookingSiteUrl}
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
          
          {course.notes && (
            <div>
              <h4 className="font-medium text-sm text-gray-500 dark:text-gray-400 mb-1">Notes</h4>
              <p className="text-sm text-gray-700 dark:text-gray-300">{course.notes}</p>
            </div>
          )}
          
          <div className="pt-4 border-t">
            <Button onClick={handleConnectCredential} className="w-full" data-testid="button-connect-credential">
              <Plus className="mr-2 h-4 w-4" />
              Connect Credential for {course.name}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CourseCard({ course }: { course: Course }) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg">{course.name}</CardTitle>
            <CardDescription className="flex items-center gap-1 mt-1">
              <MapPin className="w-3 h-3" />
              {course.city && course.state ? `${course.city}, ${course.state}` : "Location not specified"}
            </CardDescription>
          </div>
          <CourseDetail
            course={course}
            trigger={
              <Button variant="ghost" size="sm" data-testid={`button-course-detail-${course.id}`}>
                <Info className="w-4 h-4" />
              </Button>
            }
          />
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-2">
          {course.bookingProvider && (
            <Badge variant="outline" className="text-xs">
              {course.bookingProvider}
            </Badge>
          )}
          {course.notes && (
            <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
              {course.notes}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function CoursesPage() {
  const { data: courses, isLoading } = useCourses();
  const [searchQuery, setSearchQuery] = useState("");

  const filteredCourses = courses?.filter(course => {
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
      <div className="space-y-6">
        {/* Search Bar */}
        <div className="flex items-center space-x-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search courses..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-search-courses"
            />
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            {filteredCourses.length} course{filteredCourses.length !== 1 ? 's' : ''} found
          </div>
        </div>

        {/* Course Grid */}
        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredCourses.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((course) => (
              <div key={course.id} data-testid={`course-card-${course.id}`}>
                <CourseCard course={course} />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <MapPin className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {searchQuery ? "No courses found" : "No courses available"}
            </h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {searchQuery 
                ? `No courses match "${searchQuery}". Try adjusting your search.`
                : "There are no supported courses at the moment."
              }
            </p>
            {searchQuery && (
              <Button
                variant="outline"
                onClick={() => setSearchQuery("")}
                className="mt-4"
                data-testid="button-clear-search"
              >
                Clear Search
              </Button>
            )}
          </div>
        )}

        {/* Info Box */}
        <div className="mt-8 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-start space-x-3">
            <Info className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-blue-800 dark:text-blue-200">
                About Course Credentials
              </h3>
              <p className="mt-1 text-sm text-blue-700 dark:text-blue-300">
                To book tee times at these courses, you'll need to add your login credentials. 
                Click on any course to view details and connect your account credentials.
                Your credentials are stored encrypted for security.
              </p>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
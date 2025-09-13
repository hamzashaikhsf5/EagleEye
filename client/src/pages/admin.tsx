import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { courseSchema, type InsertCourse } from "@shared/schema";
import { PageShell } from "@/components/page-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCourses, useCreateCourse, useUpdateCourse, useDeleteCourse } from "@/lib/hooks";
import { Plus, Edit, Trash2, Settings, Shield, AlertTriangle } from "lucide-react";
import { format, parseISO } from "date-fns";
import type { Course } from "@shared/schema";

interface CourseFormProps {
  course?: Course;
  trigger: React.ReactNode;
  onSuccess?: () => void;
}

function CourseForm({ course, trigger, onSuccess }: CourseFormProps) {
  const [open, setOpen] = useState(false);
  const createCourse = useCreateCourse();
  const updateCourse = useUpdateCourse();

  const form = useForm<InsertCourse>({
    resolver: zodResolver(courseSchema),
    defaultValues: {
      name: course?.name || "",
      city: course?.city || "",
      state: course?.state || "",
      bookingSiteUrl: course?.bookingSiteUrl || "",
      bookingProvider: course?.bookingProvider || "",
      notes: course?.notes || "",
    },
  });

  const onSubmit = async (data: InsertCourse) => {
    try {
      if (course) {
        await updateCourse.mutateAsync({ id: course.id, ...data });
      } else {
        await createCourse.mutateAsync(data);
      }
      setOpen(false);
      form.reset();
      onSuccess?.();
    } catch (error) {
      // Error handling is done in the mutation hooks
    }
  };

  const isLoading = createCourse.isPending || updateCourse.isPending;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {course ? "Edit Course" : "Add Course"}
          </DialogTitle>
          <DialogDescription>
            {course 
              ? "Update the course information."
              : "Add a new supported golf course to the system."
            }
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Course Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Torrey Pines South"
                      data-testid="input-course-name"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>City</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., La Jolla"
                        data-testid="input-course-city"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="state"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>State</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., CA"
                        data-testid="input-course-state"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="bookingSiteUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Booking Website URL</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="https://example.com/booking"
                      type="url"
                      data-testid="input-course-url"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="bookingProvider"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Booking Provider</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., EZLinks, Lightspeed, Custom"
                      data-testid="input-course-provider"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="e.g., Opens 7 days prior at 7:00 AM"
                      className="resize-none"
                      rows={3}
                      data-testid="textarea-course-notes"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full"
              data-testid="button-save-course"
            >
              {isLoading ? "Saving..." : (course ? "Update" : "Add") + " Course"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminPage() {
  const { data: courses, isLoading } = useCourses();
  const deleteCourse = useDeleteCourse();

  // Check if admin mode is enabled
  const isAdminMode = import.meta.env.VITE_ADMIN_MODE === "true" || 
                     new URLSearchParams(window.location.search).get("admin") === "1";

  const handleDelete = async (id: string) => {
    await deleteCourse.mutateAsync(id);
  };

  if (!isAdminMode) {
    return (
      <PageShell title="Access Denied">
        <Card>
          <CardContent className="text-center py-12">
            <Shield className="mx-auto h-12 w-12 text-red-500" />
            <h3 className="mt-2 text-lg font-medium text-gray-900 dark:text-gray-100">
              Admin Access Required
            </h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              This page is only accessible in admin mode. Please contact your administrator.
            </p>
          </CardContent>
        </Card>
      </PageShell>
    );
  }

  return (
    <PageShell title="Admin Panel">
      <div className="space-y-6">
        {/* Warning Banner */}
        <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-amber-800 dark:text-amber-200">
                Admin Mode Enabled
              </h3>
              <p className="mt-1 text-sm text-amber-700 dark:text-amber-300">
                You are in admin mode. Changes made here will affect all users. Use caution when 
                modifying or deleting courses, as this may impact existing user credentials and bookings.
              </p>
            </div>
          </div>
        </div>

        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Course Management
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              Manage the list of supported golf courses.
            </p>
          </div>
          <CourseForm
            trigger={
              <Button data-testid="button-add-course">
                <Plus className="mr-2 h-4 w-4" />
                Add Course
              </Button>
            }
          />
        </div>

        {/* Courses Table */}
        {isLoading ? (
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-96" />
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center justify-between p-4 border rounded">
                    <div className="space-y-1">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                    <div className="flex items-center space-x-2">
                      <Skeleton className="h-8 w-8" />
                      <Skeleton className="h-8 w-8" />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : courses && courses.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Supported Courses
              </CardTitle>
              <CardDescription>
                Manage golf courses available for booking
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Course Name</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Provider</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {courses.map((course) => (
                    <TableRow key={course.id} data-testid={`admin-course-row-${course.id}`}>
                      <TableCell className="font-medium">
                        {course.name}
                      </TableCell>
                      <TableCell>
                        {course.city && course.state 
                          ? `${course.city}, ${course.state}` 
                          : "Not specified"
                        }
                      </TableCell>
                      <TableCell>
                        {course.bookingProvider || "Not specified"}
                      </TableCell>
                      <TableCell>
                        {format(parseISO(course.createdAt), "MMM dd, yyyy")}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end space-x-1">
                          <CourseForm
                            course={course}
                            trigger={
                              <Button variant="ghost" size="sm" data-testid={`button-edit-course-${course.id}`}>
                                <Edit className="h-4 w-4" />
                              </Button>
                            }
                          />
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm" data-testid={`button-delete-course-${course.id}`}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Course</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete "{course.name}"? This will also remove 
                                  any associated user credentials and may affect existing bookings. 
                                  This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(course.id)}
                                  className="bg-red-600 hover:bg-red-700"
                                  data-testid={`button-confirm-delete-course-${course.id}`}
                                >
                                  Delete Course
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <Settings className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">
                No courses configured
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Add your first supported golf course to get started.
              </p>
              <CourseForm
                trigger={
                  <Button className="mt-4" data-testid="button-add-first-course">
                    <Plus className="mr-2 h-4 w-4" />
                    Add First Course
                  </Button>
                }
              />
            </CardContent>
          </Card>
        )}

        {/* Admin Info */}
        <div className="mt-8 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-start space-x-3">
            <Settings className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-blue-800 dark:text-blue-200">
                Admin Access Instructions
              </h3>
              <p className="mt-1 text-sm text-blue-700 dark:text-blue-300">
                Admin mode can be enabled by setting the VITE_ADMIN_MODE environment variable to "true" 
                or by adding "?admin=1" to the URL. In production, this should be properly secured 
                with authentication and authorization controls.
              </p>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
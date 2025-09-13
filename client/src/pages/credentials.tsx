import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { credentialSchema, type InsertCredential } from "@shared/schema";
import { PageShell } from "@/components/page-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { useCredentials, useCreateCredential, useUpdateCredential, useDeleteCredential, useTestCredential, useCourses } from "@/lib/hooks";
import { Plus, Edit, Trash2, TestTube, Eye, EyeOff, CheckCircle2, XCircle, Clock, CreditCard } from "lucide-react";
import { format, parseISO } from "date-fns";
import type { Credential } from "@shared/schema";

interface CredentialFormProps {
  credential?: Credential;
  courseId?: string;
  trigger: React.ReactNode;
  onSuccess?: () => void;
}

function CredentialForm({ credential, courseId, trigger, onSuccess }: CredentialFormProps) {
  const [open, setOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { data: courses } = useCourses();
  const createCredential = useCreateCredential();
  const updateCredential = useUpdateCredential();
  const testCredential = useTestCredential();

  const form = useForm<InsertCredential>({
    resolver: zodResolver(credentialSchema),
    defaultValues: {
      courseId: courseId || credential?.courseId || "",
      username: credential?.username || "",
      passwordEncrypted: "", // Always start empty for security
      notes: credential?.notes || "",
    },
  });

  useEffect(() => {
    if (courseId) {
      form.setValue("courseId", courseId);
    }
  }, [courseId, form]);

  const onSubmit = async (data: InsertCredential) => {
    try {
      if (credential) {
        await updateCredential.mutateAsync({ id: credential.id, ...data });
      } else {
        await createCredential.mutateAsync(data);
      }
      setOpen(false);
      form.reset();
      onSuccess?.();
    } catch (error) {
      // Error handling is done in the mutation hooks
    }
  };

  const handleTestLogin = async () => {
    if (!credential) return;
    await testCredential.mutateAsync(credential.id);
  };

  const isLoading = createCredential.isPending || updateCredential.isPending;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {credential ? "Edit Credential" : "Add Credential"}
          </DialogTitle>
          <DialogDescription>
            {credential 
              ? "Update your login credentials for this course."
              : "Add your login credentials to enable automatic bookings."
            }
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="courseId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Course</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    defaultValue={field.value}
                    disabled={!!courseId || !!credential}
                  >
                    <FormControl>
                      <SelectTrigger data-testid="select-course">
                        <SelectValue placeholder="Select a course" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {courses?.map((course) => (
                        <SelectItem key={course.id} value={course.id}>
                          {course.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Username</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Your course login username"
                      data-testid="input-username"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="passwordEncrypted"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder={credential ? "Leave blank to keep current password" : "Your course login password"}
                        data-testid="input-password"
                        {...field}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                        data-testid="button-toggle-password"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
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
                  <FormLabel>Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Any additional notes about this credential"
                      className="resize-none"
                      rows={3}
                      data-testid="textarea-notes"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex gap-2 pt-4">
              <Button
                type="submit"
                disabled={isLoading}
                className="flex-1"
                data-testid="button-save-credential"
              >
                {isLoading ? "Saving..." : (credential ? "Update" : "Add") + " Credential"}
              </Button>
              {credential && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleTestLogin}
                  disabled={testCredential.isPending}
                  data-testid="button-test-login"
                >
                  {testCredential.isPending ? <Clock className="h-4 w-4 animate-spin" /> : <TestTube className="h-4 w-4" />}
                </Button>
              )}
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function CredentialsPage() {
  const { data: credentials, isLoading } = useCredentials();
  const { data: courses } = useCourses();
  const deleteCredential = useDeleteCredential();
  const testCredential = useTestCredential();

  // Check URL params for auto-opening add form
  const urlParams = new URLSearchParams(window.location.search);
  const courseId = urlParams.get("courseId");
  const shouldShowAdd = urlParams.get("add") === "true";

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "connected":
        return <CheckCircle2 className="h-4 w-4 text-green-600" />;
      case "invalid":
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "connected":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "invalid":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  const maskPassword = (password?: string) => {
    return password ? "•".repeat(8) : "Not set";
  };

  const handleDelete = async (id: string) => {
    await deleteCredential.mutateAsync(id);
  };

  const handleTest = async (id: string) => {
    await testCredential.mutateAsync(id);
  };

  return (
    <PageShell title="Course Credentials">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <p className="text-gray-600 dark:text-gray-400">
            Manage your login credentials for golf course booking systems.
          </p>
          <CredentialForm
            courseId={courseId || undefined}
            trigger={
              <Button data-testid="button-add-credential">
                <Plus className="mr-2 h-4 w-4" />
                Add Credential
              </Button>
            }
          />
        </div>

        {/* Credentials Table */}
        {isLoading ? (
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-96" />
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center justify-between p-4 border rounded">
                    <div className="space-y-1">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                    <div className="flex items-center space-x-2">
                      <Skeleton className="h-6 w-16" />
                      <Skeleton className="h-8 w-8" />
                      <Skeleton className="h-8 w-8" />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : credentials && credentials.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Your Credentials</CardTitle>
              <CardDescription>
                Login credentials for course booking systems
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Course</TableHead>
                    <TableHead>Username</TableHead>
                    <TableHead>Password</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Verified</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {credentials.map((credential) => {
                    const course = courses?.find(c => c.id === credential.courseId);
                    return (
                      <TableRow key={credential.id} data-testid={`credential-row-${credential.id}`}>
                        <TableCell className="font-medium">
                          {course?.name || "Unknown Course"}
                        </TableCell>
                        <TableCell data-testid={`credential-username-${credential.id}`}>
                          {credential.username}
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {maskPassword(credential.passwordEncrypted)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            {getStatusIcon(credential.status)}
                            <Badge className={getStatusColor(credential.status)} data-testid={`credential-status-${credential.id}`}>
                              {credential.status}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          {credential.lastVerifiedAt 
                            ? format(parseISO(credential.lastVerifiedAt), "MMM dd, yyyy")
                            : "Never"
                          }
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end space-x-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleTest(credential.id)}
                              disabled={testCredential.isPending}
                              data-testid={`button-test-${credential.id}`}
                            >
                              {testCredential.isPending ? (
                                <Clock className="h-4 w-4 animate-spin" />
                              ) : (
                                <TestTube className="h-4 w-4" />
                              )}
                            </Button>
                            <CredentialForm
                              credential={credential}
                              trigger={
                                <Button variant="ghost" size="sm" data-testid={`button-edit-${credential.id}`}>
                                  <Edit className="h-4 w-4" />
                                </Button>
                              }
                            />
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="sm" data-testid={`button-delete-${credential.id}`}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete Credential</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to delete the credential for {course?.name}? 
                                    This action cannot be undone.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDelete(credential.id)}
                                    className="bg-red-600 hover:bg-red-700"
                                    data-testid={`button-confirm-delete-${credential.id}`}
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <CreditCard className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">
                No credentials yet
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Add your course login credentials to enable automated booking.
              </p>
              <CredentialForm
                courseId={courseId || undefined}
                trigger={
                  <Button className="mt-4" data-testid="button-add-first-credential">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Your First Credential
                  </Button>
                }
              />
            </CardContent>
          </Card>
        )}

        {/* Security Notice */}
        <div className="mt-8 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
          <div className="flex items-start space-x-3">
            <CheckCircle2 className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-amber-800 dark:text-amber-200">
                Security Information
              </h3>
              <p className="mt-1 text-sm text-amber-700 dark:text-amber-300">
                Your login credentials are stored encrypted at rest using AES-256 encryption. 
                The backend uses these credentials to automatically log into course booking systems 
                and secure tee times on your behalf.
              </p>
            </div>
          </div>
        </div>

        {/* Auto-open add form if URL params indicate */}
        {shouldShowAdd && (
          <CredentialForm
            courseId={courseId || undefined}
            trigger={<div />} // Hidden trigger
            onSuccess={() => {
              // Clear URL params after success
              const url = new URL(window.location.href);
              url.searchParams.delete("add");
              url.searchParams.delete("courseId");
              window.history.replaceState({}, "", url.toString());
            }}
          />
        )}
      </div>
    </PageShell>
  );
}
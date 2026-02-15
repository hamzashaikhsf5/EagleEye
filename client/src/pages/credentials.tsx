import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { credentialSchema, type InsertCredential } from "@shared/schema";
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
import { Button } from "@/components/ui/button";
import {
  useCredentials,
  useCreateCredential,
  useUpdateCredential,
  useDeleteCredential,
  useTestCredential,
  useCourses,
} from "@/lib/hooks";
import {
  Plus,
  Edit,
  Trash2,
  TestTube,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  Key,
} from "lucide-react";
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
      passwordEncrypted: "",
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
    } catch (error) {}
  };

  const isLoading = createCredential.isPending || updateCredential.isPending;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md rounded-[24px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            {credential ? "Edit Credential" : "Add Credential"}
          </DialogTitle>
          <DialogDescription>
            {credential
              ? "Update your login credentials for this course."
              : "Add your login credentials to enable automatic bookings."}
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
                      <SelectTrigger>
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
                    <Input placeholder="Your course login username" {...field} />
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
                        placeholder={
                          credential
                            ? "Leave blank to keep current"
                            : "Your course login password"
                        }
                        {...field}
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--eagle-text-muted)] hover:text-[var(--eagle-text)]"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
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
                      placeholder="Any additional notes"
                      className="resize-none"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer bg-[var(--eagle-green)] text-white hover:bg-[var(--eagle-green-hover)] shadow-sm active:scale-[0.98] disabled:opacity-50"
            >
              {isLoading
                ? "Saving..."
                : (credential ? "Update" : "Add") + " Credential"}
            </button>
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

  const urlParams = new URLSearchParams(window.location.search);
  const courseId = urlParams.get("courseId");
  const shouldShowAdd = urlParams.get("add") === "true";

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "connected":
        return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
      case "invalid":
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-[var(--eagle-text-muted)]" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "connected":
        return "bg-emerald-100 text-emerald-700";
      case "invalid":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  return (
    <PageShell title="Course Credentials">
      <div className="max-w-4xl space-y-8">
        {isLoading ? (
          <div className="bg-card rounded-[32px] border border-[var(--eagle-border)] p-12">
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-20 w-full rounded-2xl" />
              ))}
            </div>
          </div>
        ) : credentials && credentials.length > 0 ? (
          <>
            <div className="flex justify-between items-center">
              <p className="text-[var(--eagle-text-muted)] font-medium">
                Manage your login credentials for course booking systems.
              </p>
              <CredentialForm
                courseId={courseId || undefined}
                trigger={
                  <button className="px-5 py-3 rounded-xl font-bold text-sm flex items-center gap-2 bg-[var(--eagle-green)] text-white hover:bg-[var(--eagle-green-hover)] shadow-sm transition-all active:scale-[0.98]">
                    <Plus size={18} />
                    Add Credential
                  </button>
                }
              />
            </div>
            <div className="bg-card rounded-[32px] border border-[var(--eagle-border)] overflow-hidden">
              <div className="divide-y divide-[var(--eagle-border)]">
                {credentials.map((credential) => {
                  const course = courses?.find(
                    (c) => c.id === credential.courseId
                  );
                  return (
                    <div
                      key={credential.id}
                      className="p-6 hover:bg-[var(--eagle-green-light)]/50 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                          <div className="w-10 h-10 bg-[var(--eagle-green-light)] rounded-xl flex items-center justify-center text-[var(--eagle-green)] shrink-0">
                            <Key size={18} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-sm truncate">
                              {course?.name || "Unknown Course"}
                            </p>
                            <p className="text-xs text-[var(--eagle-text-muted)] mt-0.5">
                              {credential.username} - {"•".repeat(8)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1.5">
                            {getStatusIcon(credential.status)}
                            <span
                              className={`text-xs font-bold px-2.5 py-1 rounded-full ${getStatusBadge(credential.status)}`}
                            >
                              {credential.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 ml-2">
                            <button
                              onClick={() =>
                                testCredential.mutateAsync(credential.id)
                              }
                              disabled={testCredential.isPending}
                              className="p-2 rounded-lg hover:bg-[var(--eagle-green-light)] transition-colors text-[var(--eagle-text-muted)] hover:text-[var(--eagle-green)]"
                              title="Test credential"
                            >
                              {testCredential.isPending ? (
                                <Clock className="h-4 w-4 animate-spin" />
                              ) : (
                                <TestTube className="h-4 w-4" />
                              )}
                            </button>
                            <CredentialForm
                              credential={credential}
                              trigger={
                                <button className="p-2 rounded-lg hover:bg-[var(--eagle-green-light)] transition-colors text-[var(--eagle-text-muted)] hover:text-[var(--eagle-text)]">
                                  <Edit className="h-4 w-4" />
                                </button>
                              }
                            />
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <button className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-[var(--eagle-text-muted)] hover:text-red-500">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    Delete Credential
                                  </AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to delete the
                                    credential for {course?.name}? This action
                                    cannot be undone.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() =>
                                      deleteCredential.mutateAsync(
                                        credential.id
                                      )
                                    }
                                    className="bg-red-600 hover:bg-red-700"
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </div>
                      </div>
                      {credential.lastVerifiedAt && (
                        <p className="text-[10px] text-[var(--eagle-text-muted)] mt-2 ml-14 uppercase tracking-wider font-bold">
                          Last verified:{" "}
                          {format(
                            parseISO(credential.lastVerifiedAt),
                            "MMM dd, yyyy"
                          )}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          <div className="bg-card rounded-[32px] border border-[var(--eagle-border)] overflow-hidden">
            <div className="p-12 text-center">
              <div className="w-20 h-20 bg-emerald-50 dark:bg-emerald-900/20 text-[var(--eagle-green)] rounded-3xl flex items-center justify-center mx-auto mb-6">
                <ShieldCheck size={40} />
              </div>
              <h2 className="text-2xl font-bold mb-3">Secure Your Portals</h2>
              <p className="text-[var(--eagle-text-muted)] max-w-md mx-auto mb-10 leading-relaxed">
                Add your course portal credentials to allow TeeTime Agent to
                browse and book tee times autonomously on your behalf.
              </p>
              <CredentialForm
                courseId={courseId || undefined}
                trigger={
                  <button className="px-8 py-3.5 rounded-xl font-bold text-sm inline-flex items-center gap-2 bg-[var(--eagle-green)] text-white hover:bg-[var(--eagle-green-hover)] shadow-sm transition-all active:scale-[0.98]">
                    <Plus size={18} />
                    Add First Credential
                  </button>
                }
              />
            </div>
            <div className="bg-[var(--eagle-green-light)] p-6 border-t border-[var(--eagle-border)] flex flex-col sm:flex-row items-center justify-center gap-8">
              <div className="flex items-center gap-2 text-[10px] font-bold text-[var(--eagle-text-muted)] uppercase tracking-widest">
                <ShieldCheck size={14} /> AES-256 Encryption
              </div>
              <div className="flex items-center gap-2 text-[10px] font-bold text-[var(--eagle-text-muted)] uppercase tracking-widest">
                <Clock size={14} /> Zero-Knowledge Storage
              </div>
            </div>
          </div>
        )}

        {shouldShowAdd && (
          <CredentialForm
            courseId={courseId || undefined}
            trigger={<div />}
            onSuccess={() => {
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

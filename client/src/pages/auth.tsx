import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { authUserSchema, signInSchema, type InsertAuthUser } from "@shared/schema";
import { z } from "zod";
import { useAuth } from "@/lib/auth";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

type SignInForm = z.infer<typeof signInSchema>;

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const { signIn, signUp } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [countryCode, setCountryCode] = useState("+1");

  const signInForm = useForm<SignInForm>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  const signUpForm = useForm<InsertAuthUser>({
    resolver: zodResolver(authUserSchema),
    defaultValues: { email: "", password: "", phoneNumber: "" },
  });

  const handleSignIn = async (data: SignInForm) => {
    try {
      setIsLoading(true);
      const result = await signIn(data.email, data.password);
      if (result && (result as any).isAdmin) {
        toast({ title: "Welcome, Admin!", description: "Redirecting to admin portal..." });
        window.location.href = "/admin";
      } else {
        toast({ title: "Welcome back!", description: "You have successfully signed in." });
        setLocation("/dashboard");
      }
    } catch (error) {
      toast({
        title: "Sign in failed",
        description: "Please check your credentials and try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (data: InsertAuthUser) => {
    try {
      setIsLoading(true);
      const fullPhoneNumber = `${countryCode}${data.phoneNumber}`;
      await signUp(data.email, data.password, fullPhoneNumber);
      toast({ title: "Account created!", description: "Your account has been created successfully." });
      setLocation("/dashboard");
    } catch (error) {
      toast({
        title: "Sign up failed",
        description: "There was an error creating your account. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--eagle-green-light)] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-14 h-14 bg-[var(--eagle-green)] rounded-2xl flex items-center justify-center">
              <svg viewBox="0 0 24 24" fill="none" className="w-8 h-8 text-white" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </div>
          </div>
          <h1 className="text-3xl font-black text-[var(--eagle-text)] tracking-tight">Eagle Eye</h1>
          <p className="text-[10px] font-bold text-[var(--eagle-text-muted)] uppercase tracking-[0.2em] mt-1">TeeTime Agent AI</p>
        </div>

        <div className="bg-card rounded-[32px] border border-[var(--eagle-border)] p-8 shadow-sm">
          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="bg-[var(--eagle-green-light)] border border-[var(--eagle-border)] rounded-2xl p-1 h-auto w-full mb-6">
              <TabsTrigger
                value="signin"
                className="rounded-xl py-2.5 font-bold text-sm data-[state=active]:bg-[var(--eagle-green)] data-[state=active]:text-white flex-1"
                data-testid="tab-signin"
              >
                Sign In
              </TabsTrigger>
              <TabsTrigger
                value="signup"
                className="rounded-xl py-2.5 font-bold text-sm data-[state=active]:bg-[var(--eagle-green)] data-[state=active]:text-white flex-1"
                data-testid="tab-signup"
              >
                Create Account
              </TabsTrigger>
            </TabsList>

            <TabsContent value="signin" className="space-y-4">
              <Form {...signInForm}>
                <form onSubmit={signInForm.handleSubmit(handleSignIn)} className="space-y-4">
                  <FormField
                    control={signInForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-bold text-[var(--eagle-text-muted)] uppercase tracking-wider">Email</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter your email"
                            type="email"
                            className="rounded-xl bg-[var(--eagle-green-light)] border-[var(--eagle-border)]"
                            data-testid="input-signin-email"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={signInForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-bold text-[var(--eagle-text-muted)] uppercase tracking-wider">Password</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter your password"
                            type="password"
                            className="rounded-xl bg-[var(--eagle-green-light)] border-[var(--eagle-border)]"
                            data-testid="input-signin-password"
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
                    className="w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer bg-[var(--eagle-green)] text-white hover:bg-[var(--eagle-green-hover)] shadow-sm active:scale-[0.98] disabled:opacity-50 mt-2"
                    data-testid="button-signin"
                  >
                    {isLoading ? "Signing in..." : "Sign In"}
                  </button>
                </form>
              </Form>
            </TabsContent>

            <TabsContent value="signup" className="space-y-4">
              <Form {...signUpForm}>
                <form onSubmit={signUpForm.handleSubmit(handleSignUp)} className="space-y-4">
                  <FormField
                    control={signUpForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-bold text-[var(--eagle-text-muted)] uppercase tracking-wider">Email</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter your email"
                            type="email"
                            className="rounded-xl bg-[var(--eagle-green-light)] border-[var(--eagle-border)]"
                            data-testid="input-signup-email"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={signUpForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-bold text-[var(--eagle-text-muted)] uppercase tracking-wider">Password</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Choose a password (min 6 characters)"
                            type="password"
                            className="rounded-xl bg-[var(--eagle-green-light)] border-[var(--eagle-border)]"
                            data-testid="input-signup-password"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={signUpForm.control}
                    name="phoneNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs font-bold text-[var(--eagle-text-muted)] uppercase tracking-wider">Phone Number</FormLabel>
                        <FormControl>
                          <div className="flex gap-2">
                            <Select value={countryCode} onValueChange={setCountryCode}>
                              <SelectTrigger className="w-24 rounded-xl bg-[var(--eagle-green-light)] border-[var(--eagle-border)]" data-testid="select-country-code">
                                <SelectValue placeholder="Code" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="+1">+1 (US)</SelectItem>
                                <SelectItem value="+44">+44 (UK)</SelectItem>
                                <SelectItem value="+61">+61 (AU)</SelectItem>
                              </SelectContent>
                            </Select>
                            <Input
                              placeholder="10-digit phone number"
                              type="tel"
                              maxLength={10}
                              className="rounded-xl bg-[var(--eagle-green-light)] border-[var(--eagle-border)]"
                              data-testid="input-signup-phone"
                              {...field}
                              onChange={(e) => {
                                field.onChange(e.target.value.replace(/\D/g, ""));
                              }}
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer bg-[var(--eagle-green)] text-white hover:bg-[var(--eagle-green-hover)] shadow-sm active:scale-[0.98] disabled:opacity-50 mt-2"
                    data-testid="button-signup"
                  >
                    {isLoading ? "Creating account..." : "Create Account"}
                  </button>
                </form>
              </Form>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

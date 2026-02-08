import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { paymentCardSchema, type PaymentCardFormData } from "@shared/schema";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { usePaymentCards, useCreatePaymentCard, useUpdatePaymentCard, useDeletePaymentCard } from "@/lib/hooks";
import { Plus, Edit, Trash2, CreditCard, Shield, Star } from "lucide-react";

interface PaymentCardDisplay {
  id: string;
  userId: string;
  label: string;
  cardholderName: string;
  lastFour: string;
  expiryMonth: string;
  expiryYear: string;
  brand: string | null;
  billingZip: string | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

function getBrandColor(brand: string | null) {
  switch (brand) {
    case "Visa":
      return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
    case "Mastercard":
      return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300";
    case "Amex":
      return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
    case "Discover":
      return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300";
    default:
      return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
  }
}

function formatCardNumber(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 19);
  return digits;
}

const currentYear = new Date().getFullYear();
const years = Array.from({ length: 12 }, (_, i) => (currentYear + i).toString());
const months = Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, "0"));

interface PaymentCardFormProps {
  card?: PaymentCardDisplay;
  trigger: React.ReactNode;
}

function PaymentCardForm({ card, trigger }: PaymentCardFormProps) {
  const [open, setOpen] = useState(false);
  const createCard = useCreatePaymentCard();
  const updateCard = useUpdatePaymentCard();

  const form = useForm<PaymentCardFormData>({
    resolver: zodResolver(paymentCardSchema),
    defaultValues: {
      label: card?.label || "",
      cardholderName: card?.cardholderName || "",
      cardNumber: "",
      expiryMonth: card?.expiryMonth || "",
      expiryYear: card?.expiryYear || "",
      cvv: "",
      billingZip: card?.billingZip || "",
      isDefault: card?.isDefault || false,
    },
  });

  const onSubmit = async (data: PaymentCardFormData) => {
    try {
      if (card) {
        await updateCard.mutateAsync({ id: card.id, ...data });
      } else {
        await createCard.mutateAsync(data);
      }
      setOpen(false);
      form.reset();
    } catch (error) {
    }
  };

  const isLoading = createCard.isPending || updateCard.isPending;

  return (
    <Dialog open={open} onOpenChange={(v) => {
      setOpen(v);
      if (!v) form.reset();
    }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-green-600" />
            {card ? "Update Payment Card" : "Add Payment Card"}
          </DialogTitle>
          <DialogDescription>
            {card
              ? "Update your card details. All information is encrypted with AES-256."
              : "Add a credit card for EagleEye booking charges. All data is encrypted with AES-256."
            }
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="label"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Card Label</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Personal Visa, Golf Card" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="cardholderName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cardholder Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Name as it appears on card" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="cardNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Card Number</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={card ? "Enter new card number" : "1234567890123456"}
                      {...field}
                      onChange={(e) => field.onChange(formatCardNumber(e.target.value))}
                      maxLength={19}
                      inputMode="numeric"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-3 gap-3">
              <FormField
                control={form.control}
                name="expiryMonth"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Month</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="MM" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {months.map((m) => (
                          <SelectItem key={m} value={m}>{m}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="expiryYear"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Year</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="YYYY" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {years.map((y) => (
                          <SelectItem key={y} value={y}>{y}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="cvv"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CVV</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="***"
                        maxLength={4}
                        inputMode="numeric"
                        {...field}
                        onChange={(e) => field.onChange(e.target.value.replace(/\D/g, "").slice(0, 4))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="billingZip"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Billing Zip Code (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="12345" maxLength={10} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="isDefault"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                  <div className="space-y-0.5">
                    <FormLabel>Default Card</FormLabel>
                    <p className="text-sm text-muted-foreground">
                      Use this card for all bookings by default
                    </p>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <Button type="submit" disabled={isLoading} className="w-full">
              {isLoading ? "Saving..." : (card ? "Update Card" : "Add Card")}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function PaymentCardsPage() {
  const { data: cards, isLoading } = usePaymentCards();
  const deleteCard = useDeletePaymentCard();

  const handleDelete = async (id: string) => {
    await deleteCard.mutateAsync(id);
  };

  return (
    <PageShell title="Payment Cards">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <p className="text-gray-600 dark:text-gray-400">
            Manage your credit cards for EagleEye tee time booking charges.
          </p>
          <PaymentCardForm
            trigger={
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Card
              </Button>
            }
          />
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-48" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-12 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : cards && cards.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {(cards as PaymentCardDisplay[]).map((card) => (
              <Card key={card.id} className={`relative ${card.isDefault ? "ring-2 ring-primary" : ""}`}>
                {card.isDefault && (
                  <div className="absolute top-3 right-3">
                    <Badge className="bg-primary text-primary-foreground">
                      <Star className="h-3 w-3 mr-1" />
                      Default
                    </Badge>
                  </div>
                )}
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    {card.label}
                  </CardTitle>
                  <CardDescription>{card.cardholderName}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Badge className={getBrandColor(card.brand)}>
                          {card.brand || "Card"}
                        </Badge>
                        <span className="font-mono text-lg tracking-wider text-gray-700 dark:text-gray-300">
                          **** {card.lastFour}
                        </span>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {card.expiryMonth}/{card.expiryYear.slice(-2)}
                      </span>
                    </div>
                    {card.billingZip && (
                      <p className="text-sm text-muted-foreground">
                        Billing ZIP: {card.billingZip}
                      </p>
                    )}
                    <div className="flex items-center gap-2 pt-2 border-t">
                      <PaymentCardForm
                        card={card}
                        trigger={
                          <Button variant="outline" size="sm">
                            <Edit className="h-4 w-4 mr-1" />
                            Edit
                          </Button>
                        }
                      />
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20">
                            <Trash2 className="h-4 w-4 mr-1" />
                            Delete
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Payment Card</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete the card ending in {card.lastFour}?
                              This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(card.id)}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <CreditCard className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">
                No payment cards yet
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Add a credit card to enable automated booking charges by EagleEye.
              </p>
              <PaymentCardForm
                trigger={
                  <Button className="mt-4">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Your First Card
                  </Button>
                }
              />
            </CardContent>
          </Card>
        )}

        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <div className="flex items-start space-x-3">
            <Shield className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-green-800 dark:text-green-200">
                Your card data is secure
              </h3>
              <p className="mt-1 text-sm text-green-700 dark:text-green-300">
                Card numbers and CVVs are encrypted with AES-256-GCM before being stored.
                Only the last 4 digits of your card number are kept in plain text for display.
                EagleEye uses your card to complete tee time booking charges on your behalf.
              </p>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}

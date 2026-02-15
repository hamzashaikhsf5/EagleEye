import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { paymentCardSchema, type PaymentCardFormData } from "@shared/schema";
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
import {
  usePaymentCards,
  useCreatePaymentCard,
  useUpdatePaymentCard,
  useDeletePaymentCard,
} from "@/lib/hooks";
import {
  Plus,
  Edit,
  Trash2,
  CreditCard,
  Shield,
  ShieldCheck,
  Clock,
  Star,
} from "lucide-react";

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

function formatCardNumber(value: string) {
  return value.replace(/\D/g, "").slice(0, 19);
}

const currentYear = new Date().getFullYear();
const years = Array.from({ length: 12 }, (_, i) =>
  (currentYear + i).toString()
);
const months = Array.from({ length: 12 }, (_, i) =>
  (i + 1).toString().padStart(2, "0")
);

function PaymentCardForm({
  card,
  trigger,
}: {
  card?: PaymentCardDisplay;
  trigger: React.ReactNode;
}) {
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
    } catch (error) {}
  };

  const isLoading = createCard.isPending || updateCard.isPending;

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) form.reset();
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md rounded-[24px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            <Shield className="h-5 w-5 text-emerald-600" />
            {card ? "Update Payment Card" : "Add Payment Card"}
          </DialogTitle>
          <DialogDescription>
            {card
              ? "Update your card details. All data encrypted with AES-256."
              : "Add a credit card for EagleEye booking charges. Encrypted with AES-256."}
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
                    <Input
                      placeholder="e.g. Personal Visa, Golf Card"
                      {...field}
                    />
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
                    <Input
                      placeholder="Name as it appears on card"
                      {...field}
                    />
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
                      placeholder={
                        card ? "Enter new card number" : "1234567890123456"
                      }
                      {...field}
                      onChange={(e) =>
                        field.onChange(formatCardNumber(e.target.value))
                      }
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
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="MM" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {months.map((m) => (
                          <SelectItem key={m} value={m}>
                            {m}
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
                name="expiryYear"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Year</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="YYYY" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {years.map((y) => (
                          <SelectItem key={y} value={y}>
                            {y}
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
                        onChange={(e) =>
                          field.onChange(
                            e.target.value.replace(/\D/g, "").slice(0, 4)
                          )
                        }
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
                <FormItem className="flex flex-row items-center justify-between rounded-2xl border border-[var(--eagle-border)] p-4">
                  <div className="space-y-0.5">
                    <FormLabel>Default Card</FormLabel>
                    <p className="text-sm text-[var(--eagle-text-muted)]">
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
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer bg-[var(--eagle-green)] text-white hover:bg-[var(--eagle-green-hover)] shadow-sm active:scale-[0.98] disabled:opacity-50"
            >
              {isLoading ? "Saving..." : card ? "Update Card" : "Add Card"}
            </button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function PaymentCardsPage() {
  const { data: cards, isLoading } = usePaymentCards();
  const deleteCard = useDeletePaymentCard();

  return (
    <PageShell title="Cards & Billing">
      <div className="max-w-4xl space-y-8">
        {isLoading ? (
          <div className="bg-card rounded-[32px] border border-[var(--eagle-border)] p-12">
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <Skeleton key={i} className="h-24 w-full rounded-2xl" />
              ))}
            </div>
          </div>
        ) : cards && cards.length > 0 ? (
          <>
            <div className="flex justify-between items-center">
              <p className="text-[var(--eagle-text-muted)] font-medium">
                Manage your credit cards for automated booking charges.
              </p>
              <PaymentCardForm
                trigger={
                  <button className="px-5 py-3 rounded-xl font-bold text-sm flex items-center gap-2 bg-[var(--eagle-green)] text-white hover:bg-[var(--eagle-green-hover)] shadow-sm transition-all active:scale-[0.98]">
                    <Plus size={18} />
                    Add Card
                  </button>
                }
              />
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {(cards as PaymentCardDisplay[]).map((card) => (
                <div
                  key={card.id}
                  className={`bg-card border rounded-[24px] p-6 hover:shadow-md transition-all relative ${
                    card.isDefault
                      ? "border-[var(--eagle-green)] ring-1 ring-[var(--eagle-green)]/20"
                      : "border-[var(--eagle-border)]"
                  }`}
                >
                  {card.isDefault && (
                    <div className="absolute top-4 right-4">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-[var(--eagle-green)] text-white px-3 py-1 rounded-full flex items-center gap-1">
                        <Star size={10} />
                        Default
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-[var(--eagle-green-light)] rounded-xl flex items-center justify-center text-[var(--eagle-green)]">
                      <CreditCard size={18} />
                    </div>
                    <div>
                      <p className="font-bold text-sm">{card.label}</p>
                      <p className="text-xs text-[var(--eagle-text-muted)]">
                        {card.cardholderName}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-[var(--eagle-green-light)] text-[var(--eagle-green)] px-3 py-1 rounded-full">
                        {card.brand || "Card"}
                      </span>
                      <span className="font-mono text-lg tracking-wider text-[var(--eagle-text)]">
                        **** {card.lastFour}
                      </span>
                    </div>
                    <span className="text-sm text-[var(--eagle-text-muted)] font-medium">
                      {card.expiryMonth}/{card.expiryYear.slice(-2)}
                    </span>
                  </div>
                  {card.billingZip && (
                    <p className="text-xs text-[var(--eagle-text-muted)] mb-4">
                      Billing ZIP: {card.billingZip}
                    </p>
                  )}
                  <div className="flex items-center gap-2 pt-4 border-t border-[var(--eagle-border)]">
                    <PaymentCardForm
                      card={card}
                      trigger={
                        <button className="flex-1 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 border border-[var(--eagle-border)] hover:bg-[var(--eagle-green-light)] transition-all">
                          <Edit size={14} />
                          Edit
                        </button>
                      }
                    />
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <button className="flex-1 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 border border-[var(--eagle-border)] text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all">
                          <Trash2 size={14} />
                          Delete
                        </button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Delete Payment Card
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete the card ending in{" "}
                            {card.lastFour}? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteCard.mutateAsync(card.id)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="bg-card rounded-[32px] border border-[var(--eagle-border)] overflow-hidden">
            <div className="p-12 text-center">
              <div className="w-20 h-20 bg-[var(--eagle-green)]/5 text-[var(--eagle-green)] rounded-3xl flex items-center justify-center mx-auto mb-6">
                <CreditCard size={40} />
              </div>
              <h2 className="text-2xl font-bold mb-3">No Payment Method</h2>
              <p className="text-[var(--eagle-text-muted)] max-w-md mx-auto mb-10 leading-relaxed">
                Add a credit card to enable automated bookings. Most high-demand
                courses require a card on file to secure a tee time.
              </p>
              <PaymentCardForm
                trigger={
                  <button className="px-8 py-3.5 rounded-xl font-bold text-sm inline-flex items-center gap-2 bg-[var(--eagle-green)] text-white hover:bg-[var(--eagle-green-hover)] shadow-sm transition-all active:scale-[0.98]">
                    <Plus size={18} />
                    Add Credit Card
                  </button>
                }
              />
            </div>
            <div className="bg-[var(--eagle-green-light)] p-6 border-t border-[var(--eagle-border)] flex flex-col sm:flex-row items-center justify-center gap-8">
              <div className="flex items-center gap-2 text-[10px] font-bold text-[var(--eagle-text-muted)] uppercase tracking-widest">
                <ShieldCheck size={14} /> AES-256 Encryption
              </div>
              <div className="flex items-center gap-2 text-[10px] font-bold text-[var(--eagle-text-muted)] uppercase tracking-widest">
                <Clock size={14} /> Secure Card Storage
              </div>
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
}

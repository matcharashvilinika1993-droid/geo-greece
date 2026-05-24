import { useLanguage } from "@/lib/language-context";
import { useCreateShopperOrder, useGetShopperOrders } from "@workspace/api-client-react";
import { BackButton } from "@/components/back-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { ShoppingBag, Search, CreditCard, Truck } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const formSchema = z.object({
  brandName: z.string().min(2),
  itemDescription: z.string().min(10),
  size: z.string().optional(),
  budget: z.coerce.number().min(10),
  shippingAddress: z.string().min(5),
});

export default function Shopper() {
  const { t } = useLanguage();
  const createOrder = useCreateShopperOrder();
  const { data: orders } = useGetShopperOrders({ userId: 1 });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      brandName: "",
      itemDescription: "",
      size: "",
      budget: 0,
      shippingAddress: "",
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    createOrder.mutate(
      { data: { userId: 1, ...values } },
      {
        onSuccess: () => {
          form.reset();
          alert(t("Το αίτημα υποβλήθηκε!", "მოთხოვნა წარმატებით გაიგზავნა!"));
        },
      }
    );
  };

  return (
    <div className="container mx-auto px-4 py-12">
      <BackButton className="mb-4" />

      {/* Hero */}
      <section className="text-center mb-16 max-w-3xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-bold mb-6 text-transparent bg-clip-text bg-gradient-to-r from-primary to-yellow-200">
          {t("Personal Shopper", "პირადი მყიდველი")}
        </h1>
        <p className="text-xl text-muted-foreground mb-12">
          {t(
            "Παραγγείλτε από επίσημα καταστήματα στην Ελλάδα — Εμείς ψωνίζουμε, Εσείς παραλαμβάνετε",
            "შეუკვეთეთ ოფიციალური ბრენდების მაღაზიებიდან საბერძნეთში — ჩვენ ვყიდულობთ, თქვენ იღებთ"
          )}
        </p>

        {/* Steps */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-secondary text-primary flex items-center justify-center mb-4">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <div className="font-semibold text-sm">
              1. {t("Υποβολή Αιτήματος", "მოთხოვნის გაგზავნა")}
            </div>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-secondary text-primary flex items-center justify-center mb-4">
              <Search className="w-8 h-8" />
            </div>
            <div className="font-semibold text-sm">
              2. {t("Το Βρίσκουμε", "ვპოულობთ")}
            </div>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-secondary text-primary flex items-center justify-center mb-4">
              <CreditCard className="w-8 h-8" />
            </div>
            <div className="font-semibold text-sm">
              3. {t("Έγκριση & Πληρωμή", "დამტკიცება და გადახდა")}
            </div>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-secondary text-primary flex items-center justify-center mb-4">
              <Truck className="w-8 h-8" />
            </div>
            <div className="font-semibold text-sm">
              4. {t("Αποστολή", "გაგზავნა")}
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-5xl mx-auto">
        {/* Request Form */}
        <div className="bg-card p-8 rounded-2xl border border-border">
          <h2 className="text-2xl font-bold mb-6">
            {t("Αίτημα Προϊόντος", "მოითხოვე ნივთი")}
          </h2>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">
                {t("Όνομα Μάρκας", "ბრენდის სახელი")}
              </label>
              <Input
                placeholder={t("Nike, Gucci, Apple...", "Nike, Gucci, Apple...")}
                {...form.register("brandName")}
                className="bg-background"
              />
              {form.formState.errors.brandName && (
                <p className="text-destructive text-xs mt-1">
                  {t("Απαιτείται μάρκα", "ბრენდი სავალდებულოა")}
                </p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">
                {t("Περιγραφή Προϊόντος", "ნივთის აღწერა")}
              </label>
              <Textarea
                placeholder={t(
                  "Συγκεκριμένο μοντέλο, χρώμα, σύνδεσμος αν έχετε...",
                  "კონკრეტული მოდელი, ფერი, ბმული თუ გაქვთ..."
                )}
                {...form.register("itemDescription")}
                className="bg-background min-h-[100px]"
              />
              {form.formState.errors.itemDescription && (
                <p className="text-destructive text-xs mt-1">
                  {t("Τουλάχιστον 10 χαρακτήρες", "მინიმუმ 10 სიმბოლო")}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">
                  {t("Μέγεθος (Προαιρετικό)", "ზომა (არასავალდებულო)")}
                </label>
                <Input
                  placeholder={t("M, 42, κλπ.", "M, 42 და სხვ.")}
                  {...form.register("size")}
                  className="bg-background"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">
                  {t("Προϋπολογισμός (EUR)", "ბიუჯეტი (EUR)")}
                </label>
                <Input
                  type="number"
                  placeholder="200"
                  {...form.register("budget")}
                  className="bg-background"
                />
                {form.formState.errors.budget && (
                  <p className="text-destructive text-xs mt-1">
                    {t("Ελάχιστο 10€", "მინიმუმ 10€")}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">
                {t("Διεύθυνση Αποστολής", "მიწოდების მისამართი")}
              </label>
              <Textarea
                placeholder={t(
                  "Πλήρης διεύθυνση στην Ελλάδα ή τη Γεωργία",
                  "სრული მისამართი საბერძნეთში ან საქართველოში"
                )}
                {...form.register("shippingAddress")}
                className="bg-background"
              />
              {form.formState.errors.shippingAddress && (
                <p className="text-destructive text-xs mt-1">
                  {t("Απαιτείται διεύθυνση", "მისამართი სავალდებულოა")}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={createOrder.isPending}
              className="w-full bg-primary text-black font-bold h-12 mt-4 shadow-[0_0_15px_rgba(212,168,67,0.3)]"
            >
              {createOrder.isPending
                ? t("Αποστολή...", "იგზავნება...")
                : t("Υποβολή Αιτήματος", "მოთხოვნის გაგზავნა")}
            </Button>
          </form>
        </div>

        {/* My Orders */}
        <div>
          <h2 className="text-2xl font-bold mb-6">
            {t("Οι Παραγγελίες μου", "ჩემი შეკვეთები")}
          </h2>
          <div className="space-y-4">
            {orders?.length === 0 && (
              <div className="p-8 text-center text-muted-foreground border border-border border-dashed rounded-xl">
                {t(
                  "Δεν υπάρχουν παραγγελίες. Υποβάλτε ένα αίτημα για να ξεκινήσετε!",
                  "შეკვეთები არ არის. გამოაგზავნეთ მოთხოვნა დასაწყებად!"
                )}
              </div>
            )}
            {orders?.map((order) => (
              <Card key={order.id} className="border-border">
                <CardContent className="p-5">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-lg">{order.brandName}</h3>
                    <div className="text-primary font-semibold">€{order.budget}</div>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                    {order.itemDescription}
                  </p>
                  <div className="bg-secondary/50 rounded-lg p-3 text-sm">
                    {t("Κατάσταση", "სტატუსი")}:{" "}
                    <span className="font-bold uppercase tracking-wider">
                      {order.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  {order.status === "found_in_store" && (
                    <Button className="w-full mt-4 bg-primary text-black hover:bg-primary/90">
                      {t("Έγκριση και Πληρωμή", "დამტკიცება და გადახდა")}
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

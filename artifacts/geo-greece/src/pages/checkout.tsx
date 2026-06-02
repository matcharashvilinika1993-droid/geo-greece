import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useLanguage } from "@/lib/language-context";
import {
  useGetListing,
  useCreateOrder,
  useGetPaymentStatus,
  getGetPaymentStatusQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Banknote, CreditCard, ShieldCheck, AlertTriangle, Loader2, FlaskConical } from "lucide-react";
import { BackButton } from "@/components/back-button";
import { RequireAuth, useCurrentUser } from "@/components/require-auth";

// Top-level route. RequireAuth blocks guests from EVER seeing checkout —
// they see a login/register card instead. Everything below the guard runs
// only when /auth/me confirmed a real session cookie.
export default function Checkout() {
  return (
    <RequireAuth intent="checkout">
      <CheckoutContent />
    </RequireAuth>
  );
}

type CheckoutState = "ready" | "processing" | "failed";

function CheckoutContent() {
  const { t } = useLanguage();
  const [, params] = useRoute("/checkout/:listingId");
  const [, setLocation] = useLocation();
  const { data: me } = useCurrentUser();
  const listingId = params?.listingId ? parseInt(params.listingId, 10) : 0;

  const { data: listing, isLoading } = useGetListing(listingId, {
    query: { enabled: !!listingId, queryKey: ["/api/listings", listingId] },
  });
  const { data: payments } = useGetPaymentStatus({ query: { queryKey: getGetPaymentStatusQueryKey() } });

  const [selectedMethod, setSelectedMethod] = useState<"cash" | "card" | "escrow">("escrow");
  const [state, setState] = useState<CheckoutState>("ready");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const createOrder = useCreateOrder();

  // Block obvious illegal cases on the client too (the server is the real gate).
  const isOwnListing = !!(me && listing && listing.userId === me.userId);
  const isInactive = !!(listing && listing.status !== "approved");
  const hasNoPrice = !!(listing && (listing.price == null || listing.price <= 0));

  const handlePlaceOrder = () => {
    if (!listing) return;
    setState("processing");
    setErrorMsg(null);
    createOrder.mutate(
      {
        // buyerId/sellerId/totalAmount are IGNORED by the server — it derives
        // them from the session + live listing. We still send placeholders so
        // the generated body shape passes through.
        data: {
          listingId,
          buyerId: me?.userId ?? 0,
          sellerId: listing.userId,
          totalAmount: listing.price ?? 0,
          paymentMethod: selectedMethod,
        },
      },
      {
        onSuccess: (order) => {
          // Navigate to a separate success route. The success page re-validates
          // the order on the server before rendering — direct URL access without
          // a real order will 404.
          setLocation(`/checkout/success/${order.id}`);
        },
        onError: (err: unknown) => {
          const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
            ?? t("Δεν μπορέσαμε να ολοκληρώσουμε την παραγγελία σας. Προσπαθήστε ξανά.", "თქვენი შეკვეთა ვერ შესრულდა. სცადეთ თავიდან.");
          setErrorMsg(msg);
          setState("failed");
        },
      },
    );
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-24 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }
  if (!listing) {
    return <div className="container mx-auto px-4 py-16 text-center text-muted-foreground">{t("Η αγγελία δεν βρέθηκε", "განცხადება ვერ მოიძებნა")}</div>;
  }

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="max-w-3xl mx-auto">
        <BackButton className="mb-6" />
        <h1 className="text-3xl font-bold mb-3">{t("Ταμείο", "გადახდა")}</h1>
        <p className="text-sm text-muted-foreground mb-6">
          {t("Συνδεδεμένος ως", "შესული ხართ როგორც")} <span className="text-primary font-medium">{me?.name}</span>
        </p>

        {/* TEST MODE banner — sourced from server, not a client flag */}
        {payments?.testMode && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-950/30 p-4 text-amber-100">
            <FlaskConical className="w-5 h-5 mt-0.5 flex-shrink-0 text-amber-300" />
            <div className="text-sm">
              <div className="font-bold text-amber-200 mb-1">{t("ΔΟΚΙΜΑΣΤΙΚΗ ΛΕΙΤΟΥΡΓΙΑ", "სატესტო რეჟიმი")}</div>
              {payments.message}
            </div>
          </div>
        )}

        {/* Hard-blocked illegal states */}
        {isOwnListing && <Blocker icon={AlertTriangle} title={t("Δεν μπορείτε να αγοράσετε τη δική σας αγγελία", "ვერ შეიძენთ საკუთარ განცხადებას")} />}
        {isInactive && <Blocker icon={AlertTriangle} title={t("Η αγγελία δεν είναι ενεργή", "განცხადება არ არის აქტიური")} />}
        {hasNoPrice && <Blocker icon={AlertTriangle} title={t("Η αγγελία δεν έχει τιμή αγοράς", "განცხადებას არ აქვს ფასი")} />}

        {/* Listing summary */}
        <div className="flex gap-6 items-center p-6 bg-card border border-border rounded-2xl mb-8">
          <div className="w-24 h-24 rounded-lg bg-secondary overflow-hidden">
            {listing.imageUrl
              ? <img src={listing.imageUrl} alt="" className="w-full h-full object-cover" />
              : <div className="w-full h-full bg-muted" />}
          </div>
          <div>
            <h2 className="text-xl font-semibold mb-1">{t(listing.title, listing.titleGe || listing.title)}</h2>
            <div className="text-2xl font-bold text-primary">€{listing.price}</div>
          </div>
        </div>

        <h2 className="text-xl font-semibold mb-4">{t("Επιλέξτε τρόπο πληρωμής", "აირჩიეთ გადახდის მეთოდი")}</h2>

        <div className="space-y-4 mb-6">
          <MethodCard selected={selectedMethod === "escrow"} onSelect={() => setSelectedMethod("escrow")}
            icon={ShieldCheck}
            title={t("Ασφαλής μεσεγγύηση μέσω πλατφόρμας", "უსაფრთხო ესქროუ პლატფორმის გავლით")}
            subtitle={t("(ασφαλής διαμεσολάβηση)", "(საიტის შუამავლობით — უსაფრთხო)")}
            description={t("Η πληρωμή σας κρατείται με ασφάλεια από το GEO GREECE. Τα χρήματα αποδεσμεύονται στον πωλητή μόνο αφού επιβεβαιώσετε την παραλαβή.", "თქვენი თანხა უსაფრთხოდ ინახება GEO GREECE-ის მიერ. თანხა გამყიდველს გადაერიცხება მხოლოდ მიღების დადასტურების შემდეგ.")}
            recommendedLabel={t("ΠΡΟΤΕΙΝΟΜΕΝΟ", "რეკომენდებული")}
            recommended highlight />
          <MethodCard selected={selectedMethod === "card"} onSelect={() => setSelectedMethod("card")}
            icon={CreditCard}
            title={t("Μεταφορά με κάρτα", "ბარათით გადარიცხვა")}
            subtitle={t("(τραπεζική μεταφορά)", "(საბარათე ანგარიშსწორება)")}
            description={t("Άμεση πληρωμή με κάρτα μέσω τραπεζικής μεταφοράς μεταξύ των μερών.", "პირდაპირი გადახდა ბარათით საბანკო გადარიცხვის გზით.")} />
          <MethodCard selected={selectedMethod === "cash"} onSelect={() => setSelectedMethod("cash")}
            icon={Banknote}
            title={t("Μετρητά", "ნაღდი ანგარიშსწორება")}
            subtitle={t("(πληρωμή με μετρητά)", "(ხელზე ანგარიშსწორება)")}
            description={t("Άμεση συναλλαγή με μετρητά. Συναντηθείτε με τον πωλητή και πληρώστε αυτοπροσώπως.", "პირდაპირი ნაღდი გადახდა. შეხვდით გამყიდველს და გადაიხადეთ პირადად.")} />
        </div>

        {state === "failed" && errorMsg && (
          <div className="mb-4 flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-950/30 p-4 text-red-100">
            <AlertTriangle className="w-5 h-5 mt-0.5 flex-shrink-0 text-red-300" />
            <div className="text-sm">
              <div className="font-bold text-red-200 mb-1">{t("Η παραγγελία απέτυχε", "შეკვეთა ვერ შესრულდა")}</div>
              {errorMsg}
            </div>
          </div>
        )}

        <Button
          onClick={handlePlaceOrder}
          disabled={state === "processing" || isOwnListing || isInactive || hasNoPrice}
          className="w-full h-14 text-lg bg-primary text-black hover:bg-primary/90 shadow-[0_0_20px_rgba(212,168,67,0.3)] gap-2"
        >
          {state === "processing"
            ? <><Loader2 className="w-5 h-5 animate-spin" />{t("Επεξεργασία...", "მუშავდება...")}</>
            : payments?.testMode
              ? t("Δοκιμαστική Παραγγελία", "სატესტო შეკვეთის შექმნა")
              : t("Επιβεβαίωση Παραγγελίας", "შეკვეთის დადასტურება")}
        </Button>
      </div>
    </div>
  );
}

function MethodCard({ selected, onSelect, icon: Icon, title, subtitle, description, recommended, recommendedLabel, highlight }: {
  selected: boolean; onSelect: () => void; icon: React.ElementType;
  title: string; subtitle: string; description: string; recommended?: boolean; recommendedLabel?: string; highlight?: boolean;
}) {
  const ring = selected
    ? highlight ? "border-primary shadow-[0_0_15px_rgba(212,168,67,0.3)] bg-primary/5" : "border-primary/50 bg-primary/5"
    : "border-border";
  return (
    <Card className={`cursor-pointer transition-all ${ring}`} onClick={onSelect}>
      <CardContent className="p-6 flex gap-4">
        <div className={`p-3 rounded-full h-fit ${selected ? "bg-primary text-black" : "bg-secondary"}`}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h3 className="font-bold text-lg">{title}</h3>
            {recommended && <span className="text-xs bg-primary text-black px-2 py-0.5 rounded-full font-bold">{recommendedLabel}</span>}
          </div>
          <div className="text-sm text-primary mb-2">{subtitle}</div>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function Blocker({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
  return (
    <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/40 bg-red-950/30 p-4 text-red-100">
      <Icon className="w-5 h-5 text-red-300 flex-shrink-0" />
      <div className="text-sm font-medium">{title}</div>
    </div>
  );
}

import { useRoute, useLocation } from "wouter";
import { useGetOrder, useGetPaymentStatus, getGetPaymentStatusQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ShieldCheck, AlertTriangle, Loader2, FlaskConical } from "lucide-react";
import { motion } from "framer-motion";
import { useLanguage } from "@/lib/language-context";
import { RequireAuth, useCurrentUser } from "@/components/require-auth";

// Standalone success route. Wrapped in RequireAuth so the success page itself
// is never rendered to guests, and the order fetch (which is also server-gated
// to buyer/seller) verifies the order actually exists and belongs to the user.
export default function CheckoutSuccess() {
  return (
    <RequireAuth intent="checkout">
      <SuccessContent />
    </RequireAuth>
  );
}

function SuccessContent() {
  const { t } = useLanguage();
  const [, params] = useRoute("/checkout/success/:orderId");
  const [, setLocation] = useLocation();
  const { data: me } = useCurrentUser();
  const orderId = params?.orderId ? parseInt(params.orderId, 10) : 0;

  const { data: order, isLoading, isError, error } = useGetOrder(orderId, {
    query: { enabled: !!orderId, queryKey: ["/api/orders", orderId], retry: false },
  });
  const { data: payments } = useGetPaymentStatus({ query: { queryKey: getGetPaymentStatusQueryKey() } });

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-24 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // If the order doesn't exist, or doesn't belong to the current user, the
  // server returns 404/403. We show a generic "not found" rather than render
  // a fake success — this is the fix for the original "guest can access
  // /success directly" bug.
  // Success page is the BUYER's confirmation — sellers should not see "Order
  // Placed" semantics for a listing they sold. They see their sold orders
  // elsewhere (e.g. Messages / Profile). Limiting to the buyer here also
  // prevents accidental cross-account UI leaks.
  if (isError || !order || !me || order.buyerId !== me.userId) {
    const errMsg = (error as { response?: { data?: { error?: string } } })?.response?.data?.error
      ?? t("Δεν υπάρχει παραγγελία με αυτό το ID ή δεν έχετε πρόσβαση.", "ამ ID-ით შეკვეთა არ არსებობს, ან თქვენ არ გაქვთ წვდომა.");
    return (
      <div className="container mx-auto px-4 py-16 max-w-xl">
        <Card className="bg-card border-red-500/40">
          <CardContent className="p-8 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-red-500/10 border border-red-500/40 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-red-400" />
            </div>
            <h1 className="text-2xl font-bold">{t("Η παραγγελία δεν βρέθηκε", "შეკვეთა ვერ მოიძებნა")}</h1>
            <p className="text-muted-foreground text-sm">{errMsg}</p>
            <Button onClick={() => setLocation("/")} variant="outline">{t("Επιστροφή στην αρχική", "მთავარ გვერდზე დაბრუნება")}</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isTestHold = order.escrowStatus === "test_hold";
  const isFundsHeld = order.escrowStatus === "funds_held";

  return (
    <div className="container mx-auto px-4 py-16 text-center">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="max-w-md mx-auto">
        <div className="w-20 h-20 bg-primary/10 text-primary border border-primary/40 rounded-full flex items-center justify-center mx-auto mb-6 shadow-[0_0_25px_rgba(212,168,67,0.3)]">
          <ShieldCheck className="w-10 h-10" />
        </div>
        <h1 className="text-3xl font-bold mb-2">
          {isTestHold ? t("Δοκιμαστική Παραγγελία Καταχωρήθηκε", "სატესტო შეკვეთა შეიქმნა") : t("Η παραγγελία καταχωρήθηκε!", "შეკვეთა მიღებულია!")}
        </h1>
        <p className="text-sm text-muted-foreground mb-6">
          {t("Παραγγελία", "შეკვეთა")} <span className="font-mono text-primary">#{order.id}</span> · €{order.totalAmount}
        </p>

        {payments?.testMode && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-950/30 p-4 text-amber-100 text-left">
            <FlaskConical className="w-5 h-5 mt-0.5 flex-shrink-0 text-amber-300" />
            <div className="text-sm">
              <div className="font-bold text-amber-200 mb-1">{t("ΔΟΚΙΜΑΣΤΙΚΗ ΛΕΙΤΟΥΡΓΙΑ — δεν έγινε καμία πληρωμή", "სატესტო რეჟიმი — გადახდა არ განხორციელებულა")}</div>
              {payments.message}
            </div>
          </div>
        )}

        <p className="text-muted-foreground mb-8">
          {isFundsHeld
            ? t("Τα χρήματά σας κρατούνται με ασφάλεια. Μόλις παραλάβετε, πατήστε «Παρέλαβα» για αποδέσμευση πληρωμής.", "თქვენი თანხა უსაფრთხოდ ინახება. მიღების შემდეგ დააჭირეთ „მივიღე“ თანხის გადარიცხვისთვის.")
            : isTestHold
              ? t("Δοκιμαστικός λογαριασμός μεσεγγύησης ενεργοποιήθηκε. Καμία πραγματική χρέωση.", "სატესტო ესქროუ ჩაირთო. რეალური თანხის გადარიცხვა არ მომხდარა.")
              : t("Επικοινωνήστε με τον πωλητή για να κανονίσετε τη συναλλαγή.", "დაუკავშირდით გამყიდველს გარიგების მოსაგვარებლად.")}
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <Button onClick={() => setLocation("/messages")} className="flex-1 bg-primary text-black hover:bg-primary/90">
            {t("Μηνύματα", "შეტყობინებები")}
          </Button>
          <Button onClick={() => setLocation("/")} variant="outline" className="flex-1">
            {t("Αρχική", "მთავარი")}
          </Button>
        </div>
      </motion.div>
    </div>
  );
}

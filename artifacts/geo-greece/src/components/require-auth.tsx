import { useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import { useGetAuthMe, getGetAuthMeQueryKey } from "@workspace/api-client-react";
import AuthModal from "@/components/auth-modal";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, ShieldCheck, Lock } from "lucide-react";
import { useLanguage } from "@/lib/language-context";

// Reusable route guard. Wraps any subtree that requires a real, server-verified
// user session. Until /auth/me confirms a session cookie, the protected content
// is hidden — localStorage state is never sufficient.
export function RequireAuth({ children, intent = "secure" }: { children: ReactNode; intent?: "checkout" | "secure" | "messages" }) {
  const { t } = useLanguage();
  const [, setLocation] = useLocation();
  const [authOpen, setAuthOpen] = useState(false);

  const { data: me, isLoading, isError, refetch } = useGetAuthMe({
    query: {
      queryKey: getGetAuthMeQueryKey(),
      retry: false,
      refetchOnWindowFocus: true,
      staleTime: 30_000,
    },
  });

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-24 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !me) {
    const headline = intent === "checkout"
      ? t("Συνδεθείτε για να ολοκληρώσετε την παραγγελία", "შესვლა საჭიროა შესყიდვის დასასრულებლად")
      : t("Απαιτείται σύνδεση", "საჭიროა ავტორიზაცია");
    const sub = intent === "checkout"
      ? t("Πρέπει να συνδεθείτε ή να δημιουργήσετε λογαριασμό για να συνεχίσετε στο ταμείο.", "შესასყიდად საჭიროა შესვლა ან რეგისტრაცია.")
      : t("Αυτή η σελίδα είναι μόνο για συνδεδεμένα μέλη.", "ეს გვერდი მხოლოდ ავტორიზებული წევრებისთვისაა.");

    return (
      <div className="container mx-auto px-4 py-16 max-w-xl">
        <Card className="bg-card border-primary/30">
          <CardContent className="p-8 text-center space-y-5">
            <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 border border-primary/40 flex items-center justify-center">
              <Lock className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-2xl font-bold text-primary">{headline}</h1>
            <p className="text-muted-foreground">{sub}</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <Button
                className="bg-primary text-black hover:bg-primary/90 shadow-[0_0_15px_rgba(212,168,67,0.3)] gap-2"
                onClick={() => setAuthOpen(true)}
              >
                <ShieldCheck className="w-4 h-4" />
                {t("Σύνδεση / Εγγραφή", "შესვლა / რეგისტრაცია")}
              </Button>
              <Button variant="outline" onClick={() => setLocation("/")}>
                {t("Επιστροφή στην αρχική", "მთავარ გვერდზე დაბრუნება")}
              </Button>
            </div>
          </CardContent>
        </Card>
        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          onSuccess={() => {
            setAuthOpen(false);
            // Refetch /auth/me so the guard re-renders with the authenticated subtree.
            refetch();
          }}
        />
      </div>
    );
  }

  return <>{children}</>;
}

// Lightweight read-only hook for components inside a protected subtree.
export function useCurrentUser() {
  return useGetAuthMe({
    query: { queryKey: getGetAuthMeQueryKey(), retry: false, staleTime: 30_000 },
  });
}

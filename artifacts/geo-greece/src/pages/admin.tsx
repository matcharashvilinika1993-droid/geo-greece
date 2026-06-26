import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetAdminStats,
  useAdminLogin,
  useAdminMe,
  useAdminLogout,
  getAdminMeQueryKey,
  getGetAdminStatsQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Lock,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import { useLanguage } from "@/lib/language-context";
import { UsersTab } from "@/components/admin/users-tab";
import { ListingsTab } from "@/components/admin/listings-tab";
import { MessagingTab } from "@/components/admin/messaging-tab";
import { ReportsTab } from "@/components/admin/reports-tab";
import { EscrowTab } from "@/components/admin/escrow-tab";
import { ContentTab } from "@/components/admin/content-tab";
import { SettingsTab } from "@/components/admin/settings-tab";
import { AnalyticsTab } from "@/components/admin/analytics-tab";
import { OverviewCharts } from "@/components/admin/overview-charts";

export default function Admin() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const {
    data: session,
    isLoading,
    isError,
  } = useAdminMe({
    query: {
      queryKey: getAdminMeQueryKey(),
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 60_000,
    },
  });

  const logoutMutation = useAdminLogout({
    mutation: {
      onSettled: () => {
        queryClient.setQueryData(getAdminMeQueryKey(), undefined);
        queryClient.invalidateQueries({ queryKey: getAdminMeQueryKey() });
      },
    },
  });

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !session) {
    return <AdminLoginPage />;
  }

  return (
    <div className="flex flex-1 min-h-[calc(100vh-4rem)]">
      <aside className="w-64 border-r border-primary/10 bg-card/50 p-4 space-y-2 hidden md:flex md:flex-col">
        <div className="font-bold text-xl mb-6 text-primary flex items-center gap-2">
          <ShieldCheck className="w-5 h-5" />{" "}
          {t("Πίνακας Διαχείρισης", "ადმინ პანელი")}
        </div>
        <div className="space-y-1 flex-1">
          <div className="p-2 bg-secondary text-primary rounded-lg font-medium flex items-center gap-2">
            <LayoutDashboard className="w-4 h-4" />{" "}
            {t("Επισκόπηση", "მიმოხილვა")}
          </div>
        </div>
        <div className="border-t border-primary/10 pt-4 space-y-3">
          <div className="text-xs text-muted-foreground px-2">
            <div className="font-medium text-foreground">{session.name}</div>
            <div className="truncate">{session.phone}</div>
          </div>
          <Button
            variant="outline"
            className="w-full justify-start gap-2 border-primary/30 hover:bg-primary/10 hover:text-primary"
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
          >
            <LogOut className="w-4 h-4" />
            {logoutMutation.isPending
              ? t("Αποσύνδεση…", "გასვლა…")
              : t("Αποσύνδεση", "გასვლა")}
          </Button>
        </div>
      </aside>

      <div className="flex-1 p-6 lg:p-8 overflow-y-auto">
        <div className="flex md:hidden items-center justify-between mb-6">
          <div className="font-bold text-xl text-primary flex items-center gap-2">
            <ShieldCheck className="w-5 h-5" /> {t("Διαχειριστής", "ადმინი")}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="gap-2 border-primary/30"
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
          >
            <LogOut className="w-4 h-4" /> {t("Αποσύνδεση", "გასვლა")}
          </Button>
        </div>
        <AdminContent />
      </div>
    </div>
  );
}

function AdminLoginPage() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const loginMutation = useAdminLogin({
    mutation: {
      onSuccess: (data) => {
        queryClient.setQueryData(getAdminMeQueryKey(), data);
      },
      onError: (err: unknown) => {
        const message =
          err &&
          typeof err === "object" &&
          "data" in err &&
          err.data &&
          typeof err.data === "object" &&
          "error" in err.data
            ? String((err.data as { error: unknown }).error)
            : t(
                "Η σύνδεση απέτυχε. Δοκιμάστε ξανά.",
                "შესვლა ვერ მოხერხდა. სცადეთ თავიდან.",
              );
        setError(message);
      },
    },
  });

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!phone.trim() || !password) {
      setError(
        t(
          "Απαιτούνται τηλέφωνο και κωδικός",
          "ტელეფონი და პაროლი სავალდებულოა",
        ),
      );
      return;
    }
    loginMutation.mutate({ data: { phone: phone.trim(), password } });
  };

  return (
    <div className="flex-1 flex items-center justify-center p-4 min-h-[calc(100vh-4rem)]">
      <Card className="w-full max-w-md border-primary/30 bg-card/90 backdrop-blur shadow-[0_0_60px_-15px_rgba(212,175,55,0.35)]">
        <CardHeader className="text-center space-y-3">
          <div className="mx-auto w-14 h-14 rounded-full bg-primary/10 border border-primary/40 flex items-center justify-center">
            <Lock className="w-7 h-7 text-primary" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">
            <span className="text-primary">GEO GREECE</span>
            <span className="text-foreground"> Admin</span>
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            {t(
              "Συνδεθείτε με τα διαπιστευτήρια διαχειριστή σας",
              "შედით ადმინისტრატორის მონაცემებით",
            )}
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("Τηλέφωνο", "ტელეფონი")}
              </label>
              <Input
                type="tel"
                placeholder="+995 000 000 001"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="username"
                className="bg-secondary/50 border-primary/20 focus-visible:ring-primary"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("Κωδικός", "პაროლი")}
              </label>
              <Input
                type="password"
                placeholder={t("Εισάγετε κωδικό", "შეიყვანეთ პაროლი")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="bg-secondary/50 border-primary/20 focus-visible:ring-primary"
              />
            </div>

            {error && (
              <div className="text-sm text-red-400 bg-red-950/30 border border-red-900/50 rounded-md px-3 py-2">
                {error}
              </div>
            )}

            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-primary to-primary/80 text-black font-semibold hover:opacity-90"
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />{" "}
                  {t("Σύνδεση…", "შესვლა…")}
                </>
              ) : (
                t("Σύνδεση", "შესვლა")
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function AdminContent() {
  const { t } = useLanguage();
  const { data: stats } = useGetAdminStats({
    query: {
      queryKey: getGetAdminStatsQueryKey(),
      refetchOnWindowFocus: true,
      refetchInterval: 15_000,
    },
  });

  return (
    <Tabs defaultValue="overview" className="w-full">
      <TabsList className="grid w-full grid-cols-2 md:grid-cols-5 lg:grid-cols-10 mb-8 bg-secondary/50 p-1">
        <TabsTrigger value="overview">
          {t("Επισκόπηση", "მიმოხილვა")}
        </TabsTrigger>
        <TabsTrigger value="users">{t("Χρήστες", "მომხმარებლები")}</TabsTrigger>
        <TabsTrigger value="listings">
          {t("Αγγελίες", "განცხადებები")}
        </TabsTrigger>
        <TabsTrigger value="messaging">
          {t("Μηνύματα", "შეტყობინებები")}
        </TabsTrigger>
        <TabsTrigger value="reports">{t("Αναφορές", "რეპორტები")}</TabsTrigger>
        <TabsTrigger value="escrow">
          {t("Μεσεγγύηση", "საიტზე დაკავებული თანხა")}
        </TabsTrigger>
        <TabsTrigger value="shopper">{t("Αγοραστής", "მყიდველი")}</TabsTrigger>
        <TabsTrigger value="content">
          {t("Περιεχόμενο", "კონტენტი")}
        </TabsTrigger>
        <TabsTrigger value="analytics">
          {t("Στατιστικά", "ანალიტიკა")}
        </TabsTrigger>
        <TabsTrigger value="settings">
          {t("Ρυθμίσεις", "პარამეტრები")}
        </TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {t("Σύνολο Χρηστών", "სულ მომხმარებლები")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary">
                {stats?.totalUsers ?? 0}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {t("Σύνολο Αγγελιών", "სულ განცხადებები")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary">
                {stats?.totalListings ?? 0}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {t("Σύνολο Παραγγελιών", "სულ შეკვეთები")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary">
                {stats?.totalOrders ?? 0}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card border-primary/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-primary">
                {t(
                  "Κρατημένη Μεσεγγύηση (EUR)",
                  "რა მოცულობის თანხაა ამ წუთას საიტზე გაყინული (EUR)",
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary">
                €{stats?.escrowHeld ?? 0}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {t(
                  "Εκκρεμή Αιτήματα Αγοραστή",
                  "მოლოდინში მყიდველის მოთხოვნა.",
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {stats?.pendingShopperOrders ?? 0}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {t("Νέοι Χρήστες Σήμερα", "ახალი მომხმარებლები დღეს")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {stats?.newUsersToday ?? 0}
              </div>
            </CardContent>
          </Card>
        </div>
        <OverviewCharts />
      </TabsContent>

      <TabsContent value="users">
        <UsersTab />
      </TabsContent>
      <TabsContent value="listings">
        <ListingsTab />
      </TabsContent>
      <TabsContent value="messaging">
        <MessagingTab />
      </TabsContent>
      <TabsContent value="reports">
        <ReportsTab />
      </TabsContent>
      <TabsContent value="escrow">
        <EscrowTab />
      </TabsContent>
      <TabsContent value="shopper">
        <Card>
          <CardHeader>
            <CardTitle>
              {t("Παραγγελίες Αγοραστή", "მყიდველის შეკვეთები")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              {t(
                "Οι παραγγελίες αγοραστή έρχονται σύντομα.",
                "მყიდველის შეკვეთები მალე დაემატება.",
              )}
            </p>
          </CardContent>
        </Card>
      </TabsContent>
      <TabsContent value="content">
        <ContentTab />
      </TabsContent>
      <TabsContent value="analytics">
        <AnalyticsTab />
      </TabsContent>
      <TabsContent value="settings">
        <SettingsTab />
      </TabsContent>
    </Tabs>
  );
}

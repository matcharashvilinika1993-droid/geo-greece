import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/lib/language-context";
import { Layout } from "@/components/layout";
import { SiteStatusBanner } from "@/components/site-status-banner";
import { useVisitorPing } from "@/hooks/use-visitor-ping";
import NotFound from "@/pages/not-found";

import Home from "@/pages/home";
import Listings from "@/pages/listings";
import ListingDetail from "@/pages/listing-detail";
import Profile from "@/pages/profile";
import Messages from "@/pages/messages";
import PostListing from "@/pages/post-listing";
import Admin from "@/pages/admin";
import Checkout from "@/pages/checkout";
import CheckoutSuccess from "@/pages/checkout-success";
import Shopper from "@/pages/shopper";
import SearchResults from "@/pages/search";
import About from "@/pages/about";
// Global query defaults cut redundant refetches during in-app navigation:
// data stays fresh for 30s and we don't refetch on every window focus. Queries
// that need different behaviour (e.g. /auth/me re-checks on focus, banners poll
// on an interval) override these per-hook.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function Router() {
  useVisitorPing();
  return (
    <Layout>
      <SiteStatusBanner />
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/listings" component={Listings} />
        <Route path="/listings/:id" component={ListingDetail} />
        <Route path="/profile/:id" component={Profile} />
        <Route path="/messages" component={Messages} />
        <Route path="/post" component={PostListing} />
        <Route path="/admin" component={Admin} />
        <Route path="/checkout/success/:orderId" component={CheckoutSuccess} />
        <Route path="/checkout/:listingId" component={Checkout} />
        <Route path="/shopper" component={Shopper} />
        <Route path="/search" component={SearchResults} />
        <Route path="/about" component={About} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  // Enforce dark mode on mount
  if (typeof window !== "undefined") {
    document.documentElement.classList.add("dark");
  }

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;

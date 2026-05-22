import { useState } from "react";
import { useLanguage } from "@/lib/language-context";
import { useGetAdminStats, useGetAdminUsers, useGetAdminListings, useGetAdminOrders, useGetAdminShopperOrders, useGetBanners, useCreateBanner, useUpdateBanner, useDeleteBanner, useAdminVerifyUser, useAdminBanUser, useDeleteListing, useAdminReleaseEscrow, useUpdateShopperOrder } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Lock, LayoutDashboard, Users, Grid, ShoppingBag, ShieldCheck, Image as ImageIcon } from "lucide-react";

export default function Admin() {
  const { t } = useLanguage();
  const [isAuthenticated, setIsAuthenticated] = useState(() => localStorage.getItem("adminAuth") === "true");
  const [password, setPassword] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === "admin2024") {
      setIsAuthenticated(true);
      localStorage.setItem("adminAuth", "true");
    } else {
      alert("Invalid password");
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
          <Card className="w-full max-w-md border-primary/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl justify-center">
                <Lock className="w-6 h-6 text-primary" />
                Admin Access
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <Input 
                    type="password" 
                    placeholder="Enter password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full"
                  />
                </div>
                <Button type="submit" className="w-full bg-primary text-black">Login</Button>
              </form>
            </CardContent>
          </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-1">
        <div className="w-64 border-r border-border/40 p-4 space-y-2 hidden md:block">
          <div className="font-bold text-xl mb-6 text-primary">Admin Panel</div>
          <div className="space-y-1">
            <div className="p-2 bg-secondary text-primary rounded-lg font-medium flex items-center gap-2 cursor-pointer">
              <LayoutDashboard className="w-4 h-4" /> Overview
            </div>
            {/* We can use state or wouter nested routes for full tabs, but using Radix Tabs is easier for a single page */}
          </div>
        </div>
        <div className="flex-1 p-6 lg:p-8 overflow-y-auto">
          <AdminContent />
        </div>
    </div>
  );
}

function AdminContent() {
  const { data: stats } = useGetAdminStats();

  return (
    <Tabs defaultValue="overview" className="w-full">
      <TabsList className="grid w-full grid-cols-2 md:grid-cols-6 mb-8 bg-secondary/50 p-1">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="users">Users</TabsTrigger>
        <TabsTrigger value="listings">Listings</TabsTrigger>
        <TabsTrigger value="escrow">Escrow</TabsTrigger>
        <TabsTrigger value="shopper">Shopper</TabsTrigger>
        <TabsTrigger value="banners">Banners</TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-card border-border">
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Users</CardTitle></CardHeader>
            <CardContent><div className="text-3xl font-bold text-primary">{stats?.totalUsers || 0}</div></CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Listings</CardTitle></CardHeader>
            <CardContent><div className="text-3xl font-bold text-primary">{stats?.totalListings || 0}</div></CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Orders</CardTitle></CardHeader>
            <CardContent><div className="text-3xl font-bold text-primary">{stats?.totalOrders || 0}</div></CardContent>
          </Card>
          <Card className="bg-card border-primary/30">
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-primary">Escrow Held (EUR)</CardTitle></CardHeader>
            <CardContent><div className="text-3xl font-bold text-primary">€{stats?.escrowHeld || 0}</div></CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Pending Shopper Req</CardTitle></CardHeader>
            <CardContent><div className="text-3xl font-bold">{stats?.pendingShopperOrders || 0}</div></CardContent>
          </Card>
        </div>
      </TabsContent>

      <TabsContent value="users">
        <Card>
          <CardHeader><CardTitle>Users Management</CardTitle></CardHeader>
          <CardContent>
            {/* Table placeholder for brevity */}
            <p className="text-muted-foreground">User moderation coming soon.</p>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="listings">
        <Card>
          <CardHeader><CardTitle>Listings Moderation</CardTitle></CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Listing moderation coming soon.</p>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="escrow">
        <Card>
          <CardHeader><CardTitle>Escrow Management</CardTitle></CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Escrow management coming soon.</p>
          </CardContent>
        </Card>
      </TabsContent>
      
      <TabsContent value="shopper">
        <Card>
          <CardHeader><CardTitle>Shopper Orders</CardTitle></CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Shopper orders coming soon.</p>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="banners">
        <Card>
          <CardHeader><CardTitle>Banners Management</CardTitle></CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Banner management coming soon.</p>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}

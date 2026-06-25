import { useRoute } from "wouter";
import { useLanguage } from "@/lib/language-context";
import { useAuth } from "@/lib/use-auth";
import { useGetUser, useGetUserListings } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  MapPin,
  Star,
  ShieldCheck,
  Grid,
  Users,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/back-button";

export default function Profile() {
  const { t } = useLanguage();
  const { user: currentUser } = useAuth();
  const [, params] = useRoute("/profile/:id");
  const id = params?.id ? parseInt(params.id, 10) : 1;
  const isOwnProfile = !!currentUser && currentUser.userId === id;

  const { data: user, isLoading: isUserLoading } = useGetUser(id, {
    query: { enabled: !!id, queryKey: ["/api/users", id] },
  });

  const { data: listings, isLoading: isListingsLoading } = useGetUserListings(
    id,
    {
      query: { enabled: !!id, queryKey: ["/api/users", id, "listings"] },
    },
  );

  if (isUserLoading)
    return (
      <div className="container mx-auto p-8 text-center">
        {t("Φόρτωση προφίλ...", "პროფილის ჩატვირთვა...")}
      </div>
    );
  if (!user)
    return (
      <div className="container mx-auto p-8 text-center">
        {t("Ο χρήστης δεν βρέθηκε", "მომხმარებელი ვერ მოიძებნა")}
      </div>
    );

  return (
    <div className="container mx-auto px-4 py-8">
      <BackButton className="mb-6" />
      {/* Profile Header */}
      <div className="bg-card border border-border rounded-2xl p-8 mb-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-r from-primary/20 to-background"></div>
        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-end gap-6 pt-12">
          <Avatar className="w-32 h-32 border-4 border-card bg-secondary">
            <AvatarImage
              src={user.avatar || "/user.png"}
              className="object-cover"
            />
            <AvatarFallback>
              <img
                src="/user.png"
                alt={user.name}
                className="w-full h-full object-cover"
              />
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 text-center md:text-left">
            <h1 className="text-3xl font-bold flex items-center justify-center md:justify-start gap-2">
              {user.name}
              {user.isVerified && (
                <ShieldCheck className="text-primary w-6 h-6" />
              )}
              {user.membershipType === "vip" && (
                <span className="bg-primary text-primary-foreground text-xs px-2 py-1 rounded-full uppercase tracking-wider">
                  VIP
                </span>
              )}
            </h1>
            <div className="flex items-center justify-center md:justify-start gap-4 text-muted-foreground mt-2 text-sm">
              <span className="flex items-center gap-1">
                <MapPin className="w-4 h-4" /> {user.city || "Greece"}
              </span>
              <span className="flex items-center gap-1">
                <Star className="w-4 h-4 text-primary" />{" "}
                {user.rating?.toFixed(1) || "5.0"} ({user.reviewsCount || 0}{" "}
                {t("κριτικές", "შეფასება")})
              </span>
              {user.isOnline && (
                <span className="flex items-center gap-1 text-green-500">
                  <span className="w-2 h-2 rounded-full bg-green-500"></span>{" "}
                  {t("Σε σύνδεση", "ხაზზე")}
                </span>
              )}
            </div>
            {user.bio && <p className="mt-4 text-sm max-w-2xl">{user.bio}</p>}
          </div>

          <div className="flex gap-4 w-full md:w-auto mt-4 md:mt-0">
            {isOwnProfile ? (
              <Button variant="outline" className="flex-1 md:flex-none">
                {t("Επεξεργασία προφίλ", "პროფილის რედაქტირება")}
              </Button>
            ) : (
              <>
                <Button className="flex-1 md:flex-none">
                  <img
                    src="/chat.png"
                    alt=""
                    className="w-4 h-4 mr-2 object-contain"
                  />
                  {t("Μήνυμα", "შეტყობინება")}
                </Button>
                <Button variant="outline" className="flex-1 md:flex-none">
                  {t("Ακολουθήστε", "გამოწერა")}
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-8 pt-8 border-t border-border/50 max-w-2xl">
          <div className="text-center">
            <div className="text-2xl font-bold text-primary">
              {listings?.length ?? 0}
            </div>
            <div className="text-xs text-muted-foreground uppercase">
              {t("Αγγελίες", "განცხადება")}
            </div>
          </div>
          <div className="text-center border-l border-border/50">
            <div className="text-2xl font-bold text-primary">
              {user.followersCount || 0}
            </div>
            <div className="text-xs text-muted-foreground uppercase">
              {t("Ακόλουθοι", "გამომწერი")}
            </div>
          </div>
          <div className="text-center border-l border-border/50">
            <div className="text-2xl font-bold text-primary">
              {user.followingCount || 0}
            </div>
            <div className="text-xs text-muted-foreground uppercase">
              {t("Ακολουθεί", "იწერს")}
            </div>
          </div>
        </div>
      </div>

      {/* Active Listings */}
      <div>
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <Grid className="w-5 h-5 text-primary" />
          {t("Ενεργές Αγγελίες", "აქტიური განცხადებები")}
        </h2>

        {isListingsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-64 bg-card animate-pulse rounded-xl border border-border"
              ></div>
            ))}
          </div>
        ) : listings && listings.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {listings.map((listing) => (
              <Card
                key={listing.id}
                className="bg-card overflow-hidden group cursor-pointer border-border"
              >
                <div className="relative aspect-[4/3] bg-secondary">
                  {listing.imageUrl ? (
                    <img
                      src={listing.imageUrl}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      {t("Χωρίς εικόνα", "სურათის გარეშე")}
                    </div>
                  )}
                </div>
                <CardContent className="p-4">
                  <div className="font-bold text-lg text-primary mb-1">
                    €{listing.price}
                  </div>
                  <h3 className="font-medium line-clamp-2 text-sm text-foreground/90 leading-tight">
                    {t(listing.title, listing.titleGe || listing.title)}
                  </h3>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-xl">
            {t("Δεν υπάρχουν ενεργές αγγελίες", "აქტიური განცხადებები არ არის")}
          </div>
        )}
      </div>
    </div>
  );
}

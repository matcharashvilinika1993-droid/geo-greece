import { useEffect, useState } from "react";
import { useRoute, useLocation, useSearch } from "wouter";
import { useLanguage } from "@/lib/language-context";
import {
  useGetListing,
  useGetAuthMe,
  getGetAuthMeQueryKey,
  useDeleteListing,
  useCreateConversation,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  MapPin, Phone, ShieldCheck, Heart, Share2, ShoppingCart,
  Pencil, Trash2, Crown, BarChart3, Loader2, AlertTriangle,
  CheckCircle2, X,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BackButton } from "@/components/back-button";
import AuthModal from "@/components/auth-modal";

export default function ListingDetail() {
  const { t } = useLanguage();
  const [, params] = useRoute("/listings/:id");
  const [, setLocation] = useLocation();
  const search = useSearch();
  const id = params?.id ? parseInt(params.id, 10) : 0;

  // ?published=1 means "you just published this listing" — show a persistent
  // success banner at the top of the page. Dismissible. Survives until the
  // user navigates away or clicks ×.
  const [showPublished, setShowPublished] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(search);
    if (q.get("published") === "1") setShowPublished(true);
  }, [search]);

  // Gallery: which image is shown in the large viewer. Stored as the image URL
  // (not an index) so it stays correct even if the gallery list changes.
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // Auth gate + pending intents for guest-restricted actions.
  const [authOpen, setAuthOpen] = useState(false);
  const [pendingMsg, setPendingMsg] = useState(false);
  const [pendingPhone, setPendingPhone] = useState(false);
  const [phoneRevealed, setPhoneRevealed] = useState(false);

  const { data: listing, isLoading, refetch: refetchListing } = useGetListing(id, {
    query: { enabled: !!id, queryKey: ["/api/listings", id] },
  });

  // SERVER-TRUSTED current user. The `retry: false` is important: a 401 here
  // simply means "guest" and we render the buyer UI; we do NOT pop the auth
  // gate just for visiting a listing.
  const { data: me, refetch: refetchMe } = useGetAuthMe({
    query: { queryKey: getGetAuthMeQueryKey(), retry: false, staleTime: 30_000 },
  });

  const createConv = useCreateConversation();

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-16 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }
  if (!listing) {
    return (
      <div className="container mx-auto px-4 py-16 text-center text-muted-foreground">
        {t("Η αγγελία δεν βρέθηκε", "განცხადება ვერ მოიძებნა")}
      </div>
    );
  }

  // Ownership is decided ONLY by comparing the listing.userId we just got
  // from the server against the userId resolved from /auth/me (which itself
  // is read from the session cookie). No localStorage, no client state.
  const isOwner = !!me && me.userId === listing.userId;

  // Buyer → seller chat: find-or-create a conversation for this listing, then
  // deep-link into the messages page with it open. Guests are auth-gated first.
  const startConversation = () => {
    createConv.mutate(
      { data: { listingId: id, sellerId: listing.userId } },
      { onSuccess: (conv) => setLocation(`/messages?c=${conv.id}`) },
    );
  };
  const handleMessage = () => {
    if (!me) {
      setPendingMsg(true);
      setAuthOpen(true);
      return;
    }
    startConversation();
  };
  const handlePhone = () => {
    if (!me) {
      setPendingPhone(true);
      setAuthOpen(true);
      return;
    }
    setPhoneRevealed(true);
  };

  return (
    <div className="container mx-auto px-4 py-6 sm:py-8">
      <BackButton className="mb-4 sm:mb-6" />

      {showPublished && (
        <div role="status" aria-live="polite"
          className="mb-5 sm:mb-6 flex items-start gap-3 rounded-2xl border border-emerald-500/40 bg-gradient-to-r from-emerald-950/40 to-emerald-900/20 p-4 sm:p-5 text-emerald-100 shadow-[0_0_25px_rgba(16,185,129,0.18)] animate-in fade-in slide-in-from-top-2 duration-500">
          <CheckCircle2 className="w-6 h-6 sm:w-7 sm:h-7 flex-shrink-0 text-emerald-300" />
          <div className="flex-1 min-w-0">
            <div className="font-bold text-emerald-100 text-base sm:text-lg">
              {t("✓ Η αγγελία δημοσιεύτηκε με επιτυχία", "✓ განცხადება წარმატებით გამოქვეყნდა")}
            </div>
            <div className="text-xs sm:text-sm text-emerald-100/80 mt-1">
              {isOwner
                ? t("Η αγγελία σας είναι πλέον ενεργή και ορατή σε όλους.",
                    "თქვენი განცხადება აქტიურია და ხილულია ყველასთვის.")
                : t("Η αγγελία είναι πλέον ζωντανή.", "განცხადება უკვე ცოცხალია.")}
            </div>
          </div>
          <button type="button" onClick={() => setShowPublished(false)}
            aria-label={t("Κλείσιμο", "დახურვა")}
            className="w-7 h-7 rounded-full hover:bg-emerald-500/20 flex items-center justify-center text-emerald-200 transition-colors flex-shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
        {/* Main column */}
        <div className="flex-1 space-y-6">
          {(() => {
            // Unified gallery: main image first, then any additional images,
            // de-duplicated and emptied of falsy entries. The large viewer
            // shows the selected image (defaulting to the first).
            const gallery = Array.from(
              new Set(
                [listing.imageUrl, ...(listing.imageUrls ?? [])].filter(
                  (u): u is string => !!u,
                ),
              ),
            );
            // Only honor the selection if it belongs to THIS listing's gallery.
            // After client-side navigation to another listing the stale
            // selection is ignored and we fall back to the first image.
            const mainImage =
              selectedImage && gallery.includes(selectedImage)
                ? selectedImage
                : (gallery[0] ?? null);

            return (
              <div className="bg-card border border-border rounded-2xl overflow-hidden">
                <div className="aspect-video bg-secondary relative">
                  {mainImage
                    ? <img src={mainImage} alt={listing.title} className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        {t("Χωρίς εικόνα", "სურათი არ არის")}
                      </div>}
                </div>

                {gallery.length > 1 && (
                  <div className="flex gap-2 p-4 overflow-x-auto">
                    {gallery.map((url, i) => {
                      const isActive = url === mainImage;
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setSelectedImage(url)}
                          aria-label={t("Εμφάνιση εικόνας", "სურათის ჩვენება") + ` ${i + 1}`}
                          aria-pressed={isActive}
                          className={`w-20 h-20 sm:w-24 sm:h-24 rounded-lg bg-secondary flex-shrink-0 overflow-hidden border transition-all ${
                            isActive
                              ? "border-primary ring-2 ring-primary"
                              : "border-border hover:border-primary/60"
                          }`}
                        >
                          <img src={url} className="w-full h-full object-cover" alt="" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          <div className="bg-card border border-border rounded-2xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-4">
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold mb-2 text-foreground break-words">
                  {t(listing.title, listing.titleGe || listing.title)}
                </h1>
                <div className="flex flex-wrap items-center text-muted-foreground gap-x-4 gap-y-1 text-sm">
                  <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> {listing.city}</span>
                  <span>{new Date(listing.createdAt).toLocaleDateString()}</span>
                  <span>{listing.viewsCount} {t("Προβολές", "ნახვა")}</span>
                </div>
              </div>
              {/* Heart/Share are non-buyer; safe for everyone including owner */}
              <div className="flex gap-2 self-start">
                <Button variant="outline" size="icon" aria-label={t("Αγαπημένα", "ფავორიტი")}><Heart className="w-4 h-4" /></Button>
                <Button variant="outline" size="icon" aria-label={t("Κοινοποίηση", "გაზიარება")}><Share2 className="w-4 h-4" /></Button>
              </div>
            </div>

            <div className="text-2xl sm:text-3xl font-bold text-primary mb-6 sm:mb-8">€{listing.price}</div>

            <div className="space-y-3">
              <h3 className="font-semibold text-lg">{t("Περιγραφή", "აღწერა")}</h3>
              <p className="text-muted-foreground whitespace-pre-wrap leading-relaxed">
                {t(listing.description || "", listing.descriptionGe || listing.description || "")}
              </p>
            </div>
          </div>
        </div>

        {/* Sidebar — owner vs visitor split */}
        <aside className="w-full lg:w-80 space-y-6">
          <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 lg:sticky lg:top-24">
            {isOwner
              ? <OwnerPanel listingId={id} listingType={listing.listingType ?? "regular"} viewsCount={listing.viewsCount ?? 0} favoritesCount={listing.favoritesCount ?? 0} />
              : <VisitorPanel listing={listing} onBuy={() => setLocation(`/checkout/${id}`)} onMessage={handleMessage} messaging={createConv.isPending} onPhone={handlePhone} phoneRevealed={phoneRevealed} />}
          </div>
        </aside>
      </div>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={() => {
          setAuthOpen(false);
          refetchMe();
          if (pendingMsg) {
            setPendingMsg(false);
            startConversation();
          }
          if (pendingPhone) {
            setPendingPhone(false);
            // The guest fetch returned userPhone=null; refetch as an
            // authenticated user so the number is present before revealing.
            void refetchListing();
            setPhoneRevealed(true);
          }
        }}
      />
    </div>
  );
}

/* ───────── owner-only sidebar ───────── */
function OwnerPanel({ listingId, listingType, viewsCount, favoritesCount }: {
  listingId: number; listingType: string; viewsCount: number; favoritesCount: number;
}) {
  const { t } = useLanguage();
  const [, setLocation] = useLocation();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const del = useDeleteListing();

  const handleDelete = () => {
    setError(null);
    del.mutate(
      { id: listingId },
      {
        onSuccess: () => setLocation("/profile/me"),
        onError: (err: unknown) => {
          const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
          setError(msg ?? t("Αποτυχία διαγραφής", "წაშლა ვერ მოხერხდა"));
          setConfirmDelete(false);
        },
      },
    );
  };

  return (
    <div className="space-y-4">
      {/* Ownership badge */}
      <div className="rounded-xl border border-primary/40 bg-primary/10 px-4 py-3 text-center">
        <Crown className="w-5 h-5 text-primary mx-auto mb-1" />
        <div className="text-sm font-bold text-primary">
          {t("Αυτή είναι η αγγελία σας", "ეს თქვენი განცხადებაა")}
        </div>
      </div>

      {/* Quick stats */}
      <Card className="bg-background border-border">
        <CardContent className="p-4 grid grid-cols-2 gap-3 text-center">
          <Stat icon={BarChart3} label={t("Προβολές", "ნახვები")} value={viewsCount} />
          <Stat icon={Heart} label={t("Αγαπημένα", "ფავორიტი")} value={favoritesCount} />
        </CardContent>
      </Card>

      {/* Owner actions */}
      <div className="space-y-3">
        <Button onClick={() => setLocation(`/post?edit=${listingId}`)} variant="outline" className="w-full h-11 gap-2" size="lg">
          <Pencil className="w-4 h-4" />
          {t("Επεξεργασία", "რედაქტირება")}
        </Button>

        {listingType !== "vip" && (
          <Button onClick={() => setLocation(`/post?promote=${listingId}`)}
            className="w-full h-11 bg-primary text-black hover:bg-primary/90 shadow-[0_0_15px_rgba(212,168,67,0.25)] gap-2 font-bold" size="lg">
            <Crown className="w-4 h-4" />
            {t("Προώθηση σε VIP", "VIP-ში აწევა")}
          </Button>
        )}

        <Button onClick={() => setLocation(`/profile/me?tab=stats&listing=${listingId}`)} variant="outline" className="w-full h-11 gap-2" size="lg">
          <BarChart3 className="w-4 h-4" />
          {t("Προβολή Στατιστικών", "სტატისტიკის ნახვა")}
        </Button>

        {confirmDelete ? (
          <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-3 space-y-2">
            <p className="text-sm text-red-100">
              {t("Είστε σίγουρος; Αυτή η ενέργεια δεν αναιρείται.", "დარწმუნებული ხართ? ეს ქმედება შეუქცევადია.")}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" onClick={() => setConfirmDelete(false)} disabled={del.isPending}>
                {t("Άκυρο", "გაუქმება")}
              </Button>
              <Button size="sm" onClick={handleDelete} disabled={del.isPending}
                className="bg-red-600 hover:bg-red-500 text-white gap-1">
                {del.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                {t("Διαγραφή", "წაშლა")}
              </Button>
            </div>
          </div>
        ) : (
          <Button onClick={() => setConfirmDelete(true)} variant="outline" className="w-full h-11 gap-2 border-red-500/40 text-red-300 hover:text-red-200 hover:bg-red-950/30" size="lg">
            <Trash2 className="w-4 h-4" />
            {t("Διαγραφή", "წაშლა")}
          </Button>
        )}

        {error && (
          <div className="flex items-center gap-2 text-xs text-red-300 bg-red-950/30 border border-red-500/40 rounded-lg p-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: number }) {
  return (
    <div>
      <Icon className="w-4 h-4 text-primary mx-auto mb-1" />
      <div className="text-lg font-bold text-foreground">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

/* ───────── visitor/buyer sidebar ───────── */
function VisitorPanel({ listing, onBuy, onMessage, messaging, onPhone, phoneRevealed }: {
  listing: { userName?: string | null; userAvatar?: string | null; userVerified?: boolean; userPhone?: string | null };
  onBuy: () => void;
  onMessage: () => void;
  messaging?: boolean;
  onPhone: () => void;
  phoneRevealed: boolean;
}) {
  const { t } = useLanguage();
  return (
    <>
      <h3 className="font-semibold mb-4 text-foreground">{t("Στοιχεία Πωλητή", "გამყიდველის მონაცემები")}</h3>

      <div className="flex items-center gap-4 mb-6">
        <Avatar className="w-14 h-14 sm:w-16 sm:h-16 border-2 border-primary/20">
          <AvatarImage src={listing.userAvatar || "/user.png"} className="object-cover" />
          <AvatarFallback>
            <img src="/user.png" alt="user" className="w-full h-full object-cover" />
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <div className="font-semibold flex items-center gap-1 truncate">
            {listing.userName || t("Πωλητής", "გამყიდველი")}
            {listing.userVerified && <ShieldCheck className="w-4 h-4 text-primary flex-shrink-0" />}
          </div>
          <div className="text-xs text-muted-foreground">{t("Μέλος από", "წევრია")} 2024</div>
        </div>
      </div>

      <div className="space-y-3">
        <Button onClick={onBuy} className="w-full h-11 bg-primary text-black hover:bg-primary/90 font-bold gap-2" size="lg">
          <ShoppingCart className="w-4 h-4" />
          {t("Αγορά τώρα", "ყიდვა ახლავე")}
        </Button>
        {phoneRevealed && listing.userPhone ? (
          <div className="w-full h-11 flex items-center justify-center gap-2 rounded-lg border border-primary/40 bg-primary/10 text-primary font-bold text-sm px-4">
            <Phone className="w-4 h-4 flex-shrink-0" />
            <span className="truncate">{listing.userPhone}</span>
          </div>
        ) : (
          <Button onClick={onPhone} className="w-full h-11 bg-primary text-primary-foreground hover:bg-primary/90 gap-2" size="lg">
            <Phone className="w-4 h-4" />
            {t("Εμφάνιση Τηλεφώνου", "ტელეფონის ჩვენება")}
          </Button>
        )}
        <Button variant="outline" onClick={onMessage} disabled={messaging} className="w-full h-11 gap-2" size="lg">
          {messaging
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : <img src="/chat.png" alt="" className="w-4 h-4 object-contain" />}
          {t("Αποστολή Μηνύματος", "შეტყობინების გაგზავნა")}
        </Button>
      </div>

      <div className="mt-6 pt-6 border-t border-border/50 text-xs text-muted-foreground text-center">
        {t("Προσοχή στις ηλεκτρονικές απάτες.", "ფრთხილად იყავით ონლაინ თაღლითობებთან.")}
      </div>
    </>
  );
}

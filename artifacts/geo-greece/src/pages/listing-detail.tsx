import { useRoute } from "wouter";
import { useLanguage } from "@/lib/language-context";
import { useGetListing } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { MapPin, MessageSquare, Phone, ShieldCheck, Heart, Share2, ShoppingCart } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useLocation } from "wouter";
import { BackButton } from "@/components/back-button";

export default function ListingDetail() {
  const { t } = useLanguage();
  const [, params] = useRoute("/listings/:id");
  const [, setLocation] = useLocation();
  const id = params?.id ? parseInt(params.id, 10) : 0;
  
  const { data: listing, isLoading } = useGetListing(id, {
    query: { enabled: !!id, queryKey: ["/api/listings", id] }
  });

  if (isLoading) return <div className="container mx-auto px-4 py-12 text-center text-muted-foreground">Loading...</div>;
  if (!listing) return <div className="container mx-auto px-4 py-12 text-center text-muted-foreground">Listing not found</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      <BackButton className="mb-6" />
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Main Content */}
        <div className="flex-1 space-y-6">
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="aspect-video bg-secondary relative">
              {listing.imageUrl ? (
                <img src={listing.imageUrl} alt={listing.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">No image available</div>
              )}
            </div>
            
            {listing.imageUrls && listing.imageUrls.length > 0 && (
              <div className="flex gap-2 p-4 overflow-x-auto">
                {listing.imageUrls.map((url, i) => (
                  <div key={i} className="w-24 h-24 rounded-lg bg-secondary flex-shrink-0 overflow-hidden border border-border cursor-pointer">
                    <img src={url} className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-card border border-border rounded-2xl p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold mb-2 text-foreground">
                  {t(listing.title, listing.titleGe || listing.title)}
                </h1>
                <div className="flex items-center text-muted-foreground gap-4 text-sm">
                  <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> {listing.city}</span>
                  <span>{new Date(listing.createdAt).toLocaleDateString()}</span>
                  <span>{listing.viewsCount} {t("Προβολές", "ნახვა")}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="icon"><Heart className="w-4 h-4" /></Button>
                <Button variant="outline" size="icon"><Share2 className="w-4 h-4" /></Button>
              </div>
            </div>

            <div className="text-3xl font-bold text-primary mb-8">€{listing.price}</div>

            <div className="space-y-4">
              <h3 className="font-semibold text-lg">{t("Περιγραφή", "აღწერა")}</h3>
              <p className="text-muted-foreground whitespace-pre-wrap leading-relaxed">
                {t(listing.description || "", listing.descriptionGe || listing.description || "")}
              </p>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-full lg:w-80 space-y-6">
          <div className="bg-card border border-border rounded-2xl p-6 sticky top-24">
            <h3 className="font-semibold mb-4 text-foreground">{t("Στοιχεία Πωλητή", "გამყიდველის მონაცემები")}</h3>
            
            <div className="flex items-center gap-4 mb-6">
              <Avatar className="w-16 h-16 border-2 border-primary/20">
                <AvatarImage src={listing.userAvatar || "/user.png"} className="object-cover" />
                <AvatarFallback>
                  <img src="/user.png" alt="user" className="w-full h-full object-cover" />
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="font-semibold flex items-center gap-1">
                  {listing.userName} 
                  {listing.userVerified && <ShieldCheck className="w-4 h-4 text-primary" />}
                </div>
                <div className="text-xs text-muted-foreground">{t("Μέλος από", "წევრია")} 2024</div>
              </div>
            </div>

            <div className="space-y-3">
              <Button 
                onClick={() => setLocation(`/checkout/${id}`)}
                className="w-full bg-[#d4a843] text-black hover:bg-[#c29633] font-bold" 
                size="lg"
              >
                <ShoppingCart className="w-4 h-4 mr-2" />
                {t("Αγορά τώρα", "ყიდვა ახლავე")}
              </Button>
              <Button className="w-full bg-primary text-primary-foreground hover:bg-primary/90" size="lg">
                <Phone className="w-4 h-4 mr-2" />
                {t("Εμφάνιση Τηλεφώνου", "ტელეფონის ჩვენება")}
              </Button>
              <Button variant="outline" className="w-full" size="lg">
                <img src="/chat.png" alt="" className="w-4 h-4 mr-2 object-contain" />
                {t("Αποστολή Μηνύματος", "შეტყობინების გაგზავნა")}
              </Button>
            </div>

            <div className="mt-6 pt-6 border-t border-border/50 text-xs text-muted-foreground text-center">
              {t("Προσοχή στις ηλεκτρονικές απάτες.", "ფრთხილად იყავით ონლაინ თაღლითობებთან.")}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

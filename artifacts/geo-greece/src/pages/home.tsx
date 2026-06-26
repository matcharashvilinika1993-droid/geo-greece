import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useLanguage } from "@/lib/language-context";
import {
  useGetVipListings,
  useGetRecentListings,
  useGetCategories,
  useGetPlatformStats,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Search,
  MapPin,
  Grid,
  ShieldCheck,
  Crown,
  MessageSquare,
  Clock,
  ShoppingBag,
  PlusCircle,
  Briefcase,
  Home as HomeIcon,
  Wrench,
  Truck,
  Car,
  Tv,
  Shirt,
  Utensils,
} from "lucide-react";
import { motion } from "framer-motion";

const BRAND_LOGOS = [
  { name: "ZARA" },
  { name: "NIKE" },
  { name: "ADIDAS" },
  { name: "PUMA" },
  { name: "MASSIMO DUTTI" },
  { name: "BERSHKA" },
  { name: "PULL&BEAR" },
  { name: "STRADIVARIUS" },
  { name: "H&M" },
  { name: "MANGO" },
  { name: "TOMMY HILFIGER" },
  { name: "HUGO BOSS" },
  { name: "LOUIS VUITTON" },
  { name: "GUCCI" },
  { name: "PRADA" },
  { name: "CHANEL" },
  { name: "ATTICA" },
  { name: "JUMBO" },
  { name: "KOTSOVOLOS" },
  // duplicate set for seamless loop
  { name: "ZARA" },
  { name: "NIKE" },
  { name: "ADIDAS" },
  { name: "PUMA" },
  { name: "MASSIMO DUTTI" },
  { name: "BERSHKA" },
  { name: "PULL&BEAR" },
  { name: "STRADIVARIUS" },
  { name: "H&M" },
  { name: "MANGO" },
  { name: "TOMMY HILFIGER" },
  { name: "HUGO BOSS" },
  { name: "LOUIS VUITTON" },
  { name: "GUCCI" },
  { name: "PRADA" },
  { name: "CHANEL" },
  { name: "ATTICA" },
  { name: "JUMBO" },
  { name: "KOTSOVOLOS" },
];

// ფუნქცია შესაბამისი იკონკის დასასმელად სახელიდან გამომდინარე
function getCategoryIcon(nameGe: string) {
  const name = nameGe?.toLowerCase() || "";
  if (name.includes("სამუშაო") || name.includes("ვაკანსია"))
    return <Briefcase className="w-5 h-5" />;
  if (
    name.includes("უძრავი") ||
    name.includes("ბინა") ||
    name.includes("სახლი")
  )
    return <HomeIcon className="w-5 h-5" />;
  if (name.includes("სერვის") || name.includes("მომსახურება"))
    return <Wrench className="w-5 h-5" />;
  if (name.includes("გადაზიდვა") || name.includes("ამანათ"))
    return <Truck className="w-5 h-5" />;
  if (name.includes("ავტო") || name.includes("მანქანა"))
    return <Car className="w-5 h-5" />;
  if (name.includes("ტექნიკა") || name.includes("ელექტრო"))
    return <Tv className="w-5 h-5" />;
  if (name.includes("ტანსაცმელი") || name.includes("ნივთები"))
    return <Shirt className="w-5 h-5" />;
  if (name.includes("საკვები") || name.includes("პროდუქტი"))
    return <Utensils className="w-5 h-5" />;
  return <Grid className="w-5 h-5" />;
}

export default function Home() {
  const { t } = useLanguage();
  const [, setLocation] = useLocation();
  const { data: vipListings } = useGetVipListings();
  const { data: recentListings } = useGetRecentListings({ limit: 8 });
  const { data: categories } = useGetCategories();
  const { data: stats } = useGetPlatformStats();

  const [heroQ, setHeroQ] = useState("");
  const [heroCity, setHeroCity] = useState("");

  function handleHeroSearch(e: React.FormEvent) {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (heroQ.trim()) sp.set("q", heroQ.trim());
    if (heroCity) sp.set("city", heroCity);
    setLocation(`/search?${sp.toString()}`);
  }

  // ვფილტრავთ არასასურველ კატეგორიებს (მაგ. ცხოველები, ავეჯი და ა.შ.)
  const filteredCategories =
    categories?.filter((cat) => {
      const name = cat.nameGe?.toLowerCase() || "";
      return !name.includes("ცხოველები") && !name.includes("ავეჯი");
    }) || [];

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section
        className="relative pt-16 pb-5 overflow-hidden border-b border-border/40"
        style={{
          backgroundImage: "url(/hero-bg.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-0 bg-black/65 pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent pointer-events-none" />
        <div className="container mx-auto px-4 relative z-10 flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/50 border border-primary/20 text-primary mb-6 text-sm font-medium"
          >
            <Crown className="w-4 h-4" />
            {t(
              "Κορυφαία Πλατφόρμα σε Ελλάδα",
              "წამყვანი პლატფორმა საბერძნეთში",
            )}
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-2xl md:text-6xl font-bold tracking-tight mb-6 max-w-4xl"
          >
            {t(",Αγοράστε, Πουλήστε & Συνδεθείτε", " იურთერთეთ ერთ სივრცეში.")}{" "}
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-yellow-200">
              {t("Στην Ελλάδα", "საბერძნეთის ქართველობა")}
            </span>
          </motion.h1>

          <motion.form
            onSubmit={handleHeroSearch}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="w-full max-w-4xl mt-8 bg-card rounded-2xl p-4 border border-border shadow-2xl flex flex-col md:flex-row gap-4"
          >
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <input
                type="text"
                value={heroQ}
                onChange={(e) => setHeroQ(e.target.value)}
                placeholder={t("Τι ψάχνετε;", "რას ეძებთ?")}
                className="w-full h-14 pl-12 pr-4 bg-background border border-border rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none"
              />
            </div>
            <div className="flex-1 relative">
              <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <select
                value={heroCity}
                onChange={(e) => setHeroCity(e.target.value)}
                className="w-full h-14 pl-12 pr-4 bg-background border border-border rounded-xl focus:border-primary focus:ring-1 focus:ring-primary outline-none appearance-none"
              >
                <option value="">
                  {t("Όλη η Ελλάδα", "მთელი საბერძნეთი")}
                </option>
                <option value="athens">{t("Αθήνα", "ათენი")}</option>
                <option value="thessaloniki">
                  {t("Θεσσαλονίκη", "სალონიკი")}
                </option>
                <option value="patras">{t("Πάτρα", "პატრა")}</option>
                <option value="larissa">{t("Λάρισα", "ლარისა")}</option>
                <option value="volos">{t("Βόλος", "ვოლოსი")}</option>
                <option value="ioannina">{t("Ιωάννινα", "იოანინა")}</option>
                <option value="crete">{t("Κρήτη", "კრეტა")}</option>
                <option value="santorini">{t("Σαντορίνη", "σαντορίνι")}</option>
                <option value="mykonos">{t("Μύκονος", "მიკონოსი")}</option>
                <option value="corfu">{t("Κέρκυρα", "კორფუ")}</option>
                <option value="rhodes">{t("Ρόδος", "როδოსი")}</option>
                <option value="zakynthos">{t("Ζάκυνθος", "ზაკინთΟΣი")}</option>
                <option value="kefalonia">{t("Κεφαλονιά", "კეფალონია")}</option>
                <option value="thassos">{t("Θάσος", "თასოსი")}</option>
                <option value="georgia">{t("Γεωργία", "საქართველო")}</option>
              </select>
            </div>
            <Button
              type="submit"
              className="h-14 px-8 text-lg font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_0_15px_rgba(212,168,67,0.3)]"
            >
              {t("Αναζήτηση", "ძებნა")}
            </Button>
          </motion.form>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="flex flex-wrap justify-center gap-4 mt-1"
          >
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="w-4 h-4 text-primary" />{" "}
              {t("Ασφαλείς Συναλλαγές", "უსაფრთხო გარიგებები")}
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MessageSquare className="w-4 h-4 text-primary" />{" "}
              {t("Άμεση Επικοινωνία", "პირდაპირი კონტაქტი")}
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="w-4 h-4 text-primary" />{" "}
              {t("24/7 Υποστήριξη", "24/7 მხარდაჭერა")}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 container mx-auto px-4 py-8 space-y-12">
        {/* VIP Listings */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl md:text-2xl font-bold flex items-center gap-2">
              <Crown className="text-primary w-5 h-5" />
              {t("VIP Αγγελίες", "VIP განცხადებები")}
            </h2>
            <Link
              href="/listings?type=vip"
              className="text-primary hover:underline text-xs md:text-sm font-medium"
            >
              {t("Προβολή όλων", "ყველას ნახვა")}
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {vipListings?.slice(0, 4).map((listing, i) => (
              <motion.div
                key={listing.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <Link href={`/listings/${listing.id}`}>
                  <Card className="vip-glow bg-card overflow-hidden group cursor-pointer border-primary/30">
                    <div className="relative aspect-[4/3] bg-secondary">
                      {listing.imageUrl ? (
                        <img
                          src={listing.imageUrl}
                          alt={listing.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                          {t("Χωρίς εικόνα", "სურათის გარეშე")}
                        </div>
                      )}
                      <div className="absolute top-1.5 left-1.5 bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded">
                        VIP
                      </div>
                      <div className="absolute bottom-1.5 right-1.5 bg-background/90 backdrop-blur px-1.5 py-0.5 rounded text-xs font-bold">
                        €{listing.price}
                      </div>
                    </div>
                    <CardContent className="p-3">
                      <h3 className="font-semibold text-sm line-clamp-1 group-hover:text-primary transition-colors">
                        {t(listing.title, listing.titleGe || listing.title)}
                      </h3>
                      <div className="flex items-center text-muted-foreground text-[11px] mt-1 gap-1">
                        <MapPin className="w-3 h-3" /> {listing.city}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Promo Carousel */}
        <section>
          <div
            className="promo-carousel flex gap-4 overflow-x-auto pb-2"
            style={{
              scrollSnapType: "x mandatory",
              WebkitOverflowScrolling: "touch",
            }}
          >
            {/* Card 1 – Personal Shopper */}
            <div
              className="promo-card flex-shrink-0 bg-card border border-primary/30 rounded-2xl p-5 relative overflow-hidden shadow-[0_0_24px_rgba(212,168,67,0.08)]"
              style={{ scrollSnapAlign: "start", width: "min(85vw, 440px)" }}
            >
              <div className="absolute top-0 right-0 w-40 h-40 bg-primary/15 rounded-full blur-3xl pointer-events-none" />
              <div className="relative z-10">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/20 text-primary mb-3 text-xs font-medium border border-primary/30">
                  <ShoppingBag className="w-3.5 h-3.5" />
                  {t("Νέα Υπηρεσία", "ახალი სერვისი")}
                </div>
                <h2 className="text-lg font-bold mb-1 leading-tight">
                  {t("Personal Shopper", "პირადი მყიდველი")}
                </h2>
                <p className="text-muted-foreground text-xs mb-3 leading-relaxed">
                  {t(
                    "Αγοράστε από επίσημα καταστήματα στην Ελλάδα. Εμείς ψωνίζουμε για εσάς.",
                    "შეუკვეთეთ ბრენდული ნივთები საბერძნეთიდან. ჩვენ ვყიდულობთ და გიგზავნით.",
                  )}
                </p>

                {/* Brand logos marquee */}
                <div className="relative overflow-hidden h-6 mb-3 rounded-md">
                  <div className="marquee-track flex items-center gap-6 absolute whitespace-nowrap">
                    {BRAND_LOGOS.map((b, i) => (
                      <span
                        key={i}
                        className="text-[10px] font-black select-none text-foreground/40"
                        style={{ letterSpacing: "0.15em" }}
                      >
                        {b.name}
                      </span>
                    ))}
                  </div>
                </div>

                <Link href="/shopper">
                  <Button
                    size="sm"
                    className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs px-4 h-8 shadow-[0_0_14px_rgba(212,168,67,0.35)]"
                  >
                    {t("Ξεκινήστε τώρα", "დაიწყეთ ახლა")}
                  </Button>
                </Link>
              </div>
            </div>

            {/* Card 2 – Community */}
            <div
              className="promo-card flex-shrink-0 bg-card border border-border rounded-2xl p-5 relative overflow-hidden"
              style={{ scrollSnapAlign: "start", width: "min(85vw, 440px)" }}
            >
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-secondary/40 rounded-full blur-2xl pointer-events-none" />
              <div className="relative z-10">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary text-foreground mb-3 text-xs font-medium border border-border">
                  <Grid className="w-3.5 h-3.5 text-primary" />
                  {t("Κοινότητα", "საზოგადოება")}
                </div>
                <h2 className="text-lg font-bold mb-1 leading-tight">
                  {t("Συνδεθείτε με την κοινότητα", "ყველაფერი ერთ სივრცεში")}
                </h2>
                <p className="text-muted-foreground text-xs mb-3 leading-relaxed">
                  {t(
                    "Η μεγαλύτερη πλατφόρμα για Έλληνες και Γεωργιανούς. Βρείτε δουλειά, σπίτι, υπηρεσίες.",
                    "უდიდესი პლატფორმა ქართველებისთვის. იპოვეთ სამუშაო, სახლი, სერვისები ერთ სივრცეში.",
                  )}
                </p>
                <div className="flex gap-2 flex-wrap">
                  <Link href="/post">
                    <Button
                      size="sm"
                      className="bg-primary text-primary-foreground text-xs px-3 h-8"
                    >
                      <PlusCircle className="w-3.5 h-3.5 mr-1" />
                      {t("Προσθήκη", "განცხადება")}
                    </Button>
                  </Link>
                  <Link href="/listings">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs px-3 h-8"
                    >
                      {t("Αναζήτηση", "ძებნა")}
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── მობილურზე სქროლვადი კატეგორიები (UPDATED) ── */}
        <section>
          <h2 className="text-xl font-bold mb-4">
            {t("Κατηγορίες", "კატეგორიები")}
          </h2>

          {/* მობილურზე გვერდზე სქროლვადი, დესკტოპზე ჩვეულებრივი გრიდი */}
          <div className="flex md:grid md:grid-cols-4 lg:grid-cols-6 gap-4 overflow-x-auto md:overflow-x-visible pb-3 md:pb-0 scrollbar-none snap-x snap-mandatory">
            {filteredCategories.map((cat) => (
              <Link
                key={cat.id}
                href={`/listings?category=${cat.id}`}
                className="snap-start min-w-[105px] md:min-w-0 flex-shrink-0"
              >
                <div className="flex flex-col items-center justify-center p-4 md:p-6 bg-card rounded-2xl border border-border hover:border-primary transition-all active:scale-95 group">
                  <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center group-hover:bg-primary/20 group-hover:text-primary transition-colors mb-2.5">
                    {getCategoryIcon(cat.nameGe)}
                  </div>
                  <span className="text-xs font-semibold text-center line-clamp-1 px-1 text-foreground/90">
                    {t(cat.name, cat.nameGe)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Recent Listings */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl md:text-2xl font-bold">
              {t("Πρόσφατες Αγγελίες", "ბოლო განცხადებები")}
            </h2>
            <Link
              href="/listings"
              className="text-primary hover:underline text-xs md:text-sm font-medium"
            >
              {t("Προβολή όλων", "ყველას ნახვა")}
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {recentListings?.map((listing) => (
              <Link key={listing.id} href={`/listings/${listing.id}`}>
                <Card
                  className={`bg-card overflow-hidden group cursor-pointer transition-all active:scale-98 md:hover:-translate-y-1 md:hover:shadow-lg ${listing.listingType === "top" ? "top-border" : "border-border"}`}
                >
                  <div className="relative aspect-[4/3] bg-secondary">
                    {listing.imageUrl ? (
                      <img
                        src={listing.imageUrl}
                        alt={listing.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                        {t("Χωρίς εικόνα", "სურათის გარეშე")}
                      </div>
                    )}
                    {listing.listingType === "top" && (
                      <div className="absolute top-1.5 left-1.5 bg-secondary text-foreground border border-primary text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm">
                        TOP
                      </div>
                    )}
                  </div>
                  <CardContent className="p-3">
                    <div className="font-bold text-base text-primary mb-0.5">
                      €{listing.price}
                    </div>
                    <h3 className="font-medium line-clamp-2 text-xs md:text-sm text-foreground/90 leading-tight min-h-[32px]">
                      {t(listing.title, listing.titleGe || listing.title)}
                    </h3>
                    <div className="flex items-center text-muted-foreground text-[10px] mt-2 gap-1">
                      <MapPin className="w-3 h-3" /> {listing.city}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

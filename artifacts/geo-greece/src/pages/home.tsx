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
            {t(
              ",Αγοράστε, Πουλήστε & Συνδεθείτε",
              "იყიდეთ, გაყიდეთ, იურთერთეთ ერთ სივრცეში.",
            )}{" "}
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

                <option value="santorini">{t("Σαντορίνη", "სანტორინი")}</option>

                <option value="mykonos">{t("Μύκονος", "მიკონოსი")}</option>

                <option value="corfu">{t("Κέρκυρα", "კორფუ")}</option>

                <option value="rhodes">{t("Ρόδος", "როდოსი")}</option>

                <option value="zakynthos">{t("Ζάκυνθος", "ზაკინთოსი")}</option>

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
      <main className="flex-1 container mx-auto px-4 py-12 space-y-16">
        {/* VIP Listings */}
        <section>
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Crown className="text-primary w-6 h-6" />
              {t("VIP Αγγελίες", "VIP განცხადებები")}
            </h2>
            <Link
              href="/listings?type=vip"
              className="text-primary hover:underline text-sm font-medium"
            >
              {t("Προβολή όλων", "ყველას ნახვა")}
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-6">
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
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                          {t("Χωρίς εικόνα", "სურათის გარეშე")}
                        </div>
                      )}
                      <div className="absolute top-2 left-2 bg-primary text-primary-foreground text-xs font-bold px-2 py-1 rounded">
                        VIP
                      </div>
                      <div className="absolute bottom-2 right-2 bg-background/90 backdrop-blur px-2 py-1 rounded text-sm font-bold">
                        €{listing.price}
                      </div>
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold line-clamp-1 group-hover:text-primary transition-colors">
                        {t(listing.title, listing.titleGe || listing.title)}
                      </h3>
                      <div className="flex items-center text-muted-foreground text-xs mt-2 gap-1">
                        <MapPin className="w-3 h-3" /> {listing.city}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ── Promo Carousel ── placed just above categories */}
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
              className="promo-card flex-shrink-0 bg-card border border-primary/30 rounded-2xl p-6 relative overflow-hidden shadow-[0_0_24px_rgba(212,168,67,0.08)]"
              style={{ scrollSnapAlign: "start", width: "min(85vw, 480px)" }}
            >
              <div className="absolute top-0 right-0 w-40 h-40 bg-primary/15 rounded-full blur-3xl pointer-events-none" />
              <div className="relative z-10">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/20 text-primary mb-3 text-xs font-medium border border-primary/30">
                  <ShoppingBag className="w-3.5 h-3.5" />
                  {t("Νέα Υπηρεσία", "ახალი სერვისი")}
                </div>
                <h2 className="text-xl font-bold mb-2 leading-tight">
                  {t("Personal Shopper", "პირადი მყიდველი")}
                </h2>
                <p className="text-muted-foreground text-sm mb-4 leading-relaxed">
                  {t(
                    "Αγοράστε από επίσημα καταστήματα στην Ελλάδα. Εμείς ψωνίζουμε για εσάς.",
                    "შეუკვეთეთ ბრენდული ნივთები საბერძნეთიდან. ჩვენ ვყიდულობთ და გიგზავნით.",
                  )}
                </p>

                {/* Brand logos marquee */}
                <div className="relative overflow-hidden h-7 mb-4 rounded-md">
                  <div className="marquee-track flex items-center gap-8 absolute whitespace-nowrap">
                    {BRAND_LOGOS.map((b, i) => (
                      <span
                        key={i}
                        className="text-[11px] font-black select-none text-foreground/40"
                        style={{ letterSpacing: "0.18em" }}
                      >
                        {b.name}
                      </span>
                    ))}
                  </div>
                </div>

                <Link href="/shopper">
                  <Button
                    size="sm"
                    className="bg-primary text-primary-foreground hover:bg-primary/90 text-sm px-5 h-9 shadow-[0_0_14px_rgba(212,168,67,0.35)]"
                  >
                    {t("Ξεκινήστε τώρα", "დაიწყეთ ახლა")}
                  </Button>
                </Link>
              </div>
            </div>

            {/* Card 2 – Community */}
            <div
              className="promo-card flex-shrink-0 bg-card border border-border rounded-2xl p-6 relative overflow-hidden"
              style={{ scrollSnapAlign: "start", width: "min(85vw, 480px)" }}
            >
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-secondary/40 rounded-full blur-2xl pointer-events-none" />
              <div className="relative z-10">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary text-foreground mb-3 text-xs font-medium border border-border">
                  <Grid className="w-3.5 h-3.5 text-primary" />
                  {t("Κοινότητα", "საზოგადოება")}
                </div>
                <h2 className="text-xl font-bold mb-2 leading-tight">
                  {t("Συνδεθείτε με την κοινότητα", "ყველაფერი ერთ სივრცეში")}
                </h2>
                <p className="text-muted-foreground text-sm mb-4 leading-relaxed">
                  {t(
                    "Η μεγαλύτερη πλατφόρμα για Έλληνες και Γεωργιανούς. Βρείτε δουλειά, σπίτι, υπηρεσίες.",
                    "უდიდესი პლატფორმა ქართველებისთვის. იპოვეთ სამუშაო, სახლი, სერვისები ერთ სივრცეში.",
                  )}
                </p>
                <div className="flex gap-2 flex-wrap">
                  <Link href="/post">
                    <Button
                      size="sm"
                      className="bg-primary text-primary-foreground text-sm px-4 h-9"
                    >
                      <PlusCircle className="w-3.5 h-3.5 mr-1" />
                      {t("Προσθήκη", "განცხადება")}
                    </Button>
                  </Link>
                  <Link href="/listings">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-sm px-4 h-9"
                    >
                      {t("Αναζήτηση", "ძებნა")}
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Categories Grid */}
        <section>
          <h2 className="text-2xl font-bold mb-8">
            {t("Κατηγορίες", "კატეგორიები")}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {categories?.slice(0, 12).map((cat) => (
              <Link key={cat.id} href={`/listings?category=${cat.id}`}>
                <div className="flex flex-col items-center justify-center p-6 bg-card rounded-xl border border-border hover:border-primary transition-colors group">
                  <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center group-hover:bg-primary/20 group-hover:text-primary transition-colors mb-3">
                    <Grid className="w-6 h-6 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                  <span className="text-sm font-medium text-center">
                    {t(cat.name, cat.nameGe)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Recent Listings */}
        <section>
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold">
              {t("Πρόσφατες Αγγελίες", "ბოლო განცხადებები")}
            </h2>
            <Link
              href="/listings"
              className="text-primary hover:underline text-sm font-medium"
            >
              {t("Προβολή όλων", "ყველას ნახვა")}
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentListings?.map((listing) => (
              <Link key={listing.id} href={`/listings/${listing.id}`}>
                <Card
                  className={`bg-card overflow-hidden group cursor-pointer transition-all hover:-translate-y-1 hover:shadow-lg ${listing.listingType === "top" ? "top-border" : "border-border"}`}
                >
                  <div className="relative aspect-[4/3] bg-secondary">
                    {listing.imageUrl ? (
                      <img
                        src={listing.imageUrl}
                        alt={listing.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        {t("Χωρίς εικόνα", "სურათის გარეშე")}
                      </div>
                    )}
                    {listing.listingType === "top" && (
                      <div className="absolute top-2 left-2 bg-secondary text-foreground border border-primary text-xs font-bold px-2 py-1 rounded shadow-sm">
                        TOP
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
                    <div className="flex items-center text-muted-foreground text-xs mt-3 gap-1">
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

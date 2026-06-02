import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { useLanguage } from "@/lib/language-context";
import { useGetListings, useGetCategories } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MapPin, Search, SlidersHorizontal, Crown } from "lucide-react";
import { BackButton } from "@/components/back-button";

function parseSearch(search: string) {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  return {
    q: params.get("q") ?? "",
    city: params.get("city") ?? "",
    category: params.get("category") ?? "",
  };
}

export default function SearchResults() {
  const { t } = useLanguage();
  const [location, setLocation] = useLocation();
  const params = parseSearch(typeof window !== "undefined" ? window.location.search : "");

  const [query, setQuery] = useState(params.q);
  const [city, setCity] = useState(params.city);
  const [category, setCategory] = useState(params.category);

  const { data: categories } = useGetCategories();
  const { data: listings, isLoading } = useGetListings({
    search: params.q || undefined,
    city: params.city || undefined,
    category: params.category || undefined,
  });

  useEffect(() => {
    const p = parseSearch(typeof window !== "undefined" ? window.location.search : "");
    setQuery(p.q);
    setCity(p.city);
    setCategory(p.category);
  }, [location]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (query) sp.set("q", query);
    if (city) sp.set("city", city);
    if (category) sp.set("category", category);
    setLocation(`/search?${sp.toString()}`);
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <BackButton />

      {/* Search bar */}
      <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 mt-4 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={t("Τι ψάχνετε;", "რას ეძებთ?")}
            className="pl-10 h-12 bg-card"
          />
        </div>
        <select
          value={city}
          onChange={e => setCity(e.target.value)}
          className="h-12 px-3 rounded-md bg-card border border-border text-sm outline-none min-w-[160px]"
        >
          <option value="">{t("Όλη η Ελλάδα", "მთელი საბერძნეთი")}</option>
          <option value="athens">Αθήνα / ათენი</option>
          <option value="thessaloniki">Θεσσαλονίκη / სალონიკი</option>
          <option value="patras">Πάτρα / პატრა</option>
          <option value="heraklion">Ηράκλειο / ჰერაკლიონი</option>
        </select>
        <select
          value={category}
          onChange={e => setCategory(e.target.value)}
          className="h-12 px-3 rounded-md bg-card border border-border text-sm outline-none min-w-[160px]"
        >
          <option value="">{t("Όλες οι κατηγορίες", "ყველა კატეგორია")}</option>
          {categories?.map(c => (
            <option key={c.id} value={c.id}>{t(c.name, c.nameGe)}</option>
          ))}
        </select>
        <Button type="submit" className="h-12 px-6 bg-primary text-primary-foreground">
          <Search className="w-4 h-4 mr-2" />
          {t("Αναζήτηση", "ძებნა")}
        </Button>
      </form>

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">
            {params.q
              ? t(`Αποτελέσματα για "${params.q}"`, `ძიების შედეგები: "${params.q}"`)
              : t("Αποτελέσματα Αναζήτησης", "ძიების შედეგები")}
          </h1>
          {!isLoading && (
            <p className="text-sm text-muted-foreground mt-1">
              {listings?.length ?? 0} {t("αγγελίες βρέθηκαν", "განცხადება მოიძებნა")}
            </p>
          )}
        </div>
        <SlidersHorizontal className="w-5 h-5 text-muted-foreground" />
      </div>

      {/* Results grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1,2,3,4,5,6,7,8].map(i => (
            <div key={i} className="animate-pulse bg-card rounded-xl h-64 border border-border" />
          ))}
        </div>
      ) : listings?.length === 0 ? (
        <div className="py-24 text-center">
          <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-40" />
          <p className="text-xl font-semibold mb-2">{t("Δεν βρέθηκαν αγγελίες", "განცხადება ვერ მოიძებნა")}</p>
          <p className="text-muted-foreground text-sm">
            {t("Δοκιμάστε άλλη λέξη κλειδί ή αφαιρέστε φίλτρα.", "სცადეთ სხვა საკვანძო სიტყვა ან წაშალეთ ფილტრები.")}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {listings?.map(listing => (
            <Link key={listing.id} href={`/listings/${listing.id}`}>
              <Card className={`bg-card overflow-hidden group cursor-pointer transition-all hover:-translate-y-1 hover:shadow-lg h-full flex flex-col ${listing.listingType === "vip" ? "vip-glow" : listing.listingType === "top" ? "top-border" : "border-border"}`}>
                <div className="relative aspect-[4/3] bg-secondary flex-shrink-0">
                  {listing.imageUrl ? (
                    <img src={listing.imageUrl} alt={listing.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">{t("Χωρίς εικόνα", "სურათის გარეშე")}</div>
                  )}
                  {listing.listingType === "vip" && (
                    <div className="absolute top-2 left-2 bg-primary text-primary-foreground text-xs font-bold px-2 py-1 rounded flex items-center gap-1">
                      <Crown className="w-3 h-3" /> VIP
                    </div>
                  )}
                  {listing.listingType === "top" && (
                    <div className="absolute top-2 left-2 bg-secondary border border-primary text-xs font-bold px-2 py-1 rounded">TOP</div>
                  )}
                </div>
                <CardContent className="p-4 flex-1 flex flex-col">
                  <div className="font-bold text-lg text-primary mb-1">€{listing.price}</div>
                  <h3 className="font-medium line-clamp-2 text-sm text-foreground/90 leading-tight flex-1">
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
      )}
    </div>
  );
}

import { useLocation } from "wouter";
import { useLanguage } from "@/lib/language-context";
import { useGetListings, useGetCategories } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MapPin, Search, Filter } from "lucide-react";

export default function Listings() {
  const { t } = useLanguage();
  const [, setLocation] = useLocation();
  const { data: listings, isLoading } = useGetListings({});
  const { data: categories } = useGetCategories();

  return (
    <div className="container mx-auto px-4 py-8 flex flex-col md:flex-row gap-8">
      {/* Sidebar Filters */}
      <aside className="w-full md:w-64 space-y-6 flex-shrink-0">
        <div>
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Filter className="w-4 h-4" /> {t("Φίλτρα", "ფილტრები")}
          </h3>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-2 block">{t("Αναζήτηση", "ძებნა")}</label>
              <Input placeholder={t("Λέξη κλειδί...", "საკვანძო სიტყვა...")} className="bg-card" />
            </div>
            
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-2 block">{t("Κατηγορία", "კატეგორია")}</label>
              <select className="w-full h-10 px-3 rounded-md bg-card border border-border text-sm outline-none">
                <option value="">{t("Όλες οι κατηγορίες", "ყველა კატეგორია")}</option>
                {categories?.map(c => (
                  <option key={c.id} value={c.id}>{t(c.name, c.nameGe)}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground mb-2 block">{t("Περιοχή", "რეგიონი")}</label>
              <select className="w-full h-10 px-3 rounded-md bg-card border border-border text-sm outline-none">
                <option value="">{t("Όλη η Ελλάδα", "მთელი საბერძნეთი")}</option>
                <option value="athens">Αθήνα / ათენი</option>
              </select>
            </div>

            <Button className="w-full">{t("Εφαρμογή Φίλτρων", "ფილტრების გამოყენება")}</Button>
          </div>
        </div>
      </aside>

      {/* Listings Grid */}
      <main className="flex-1">
        <div className="mb-6 flex justify-between items-center">
          <h1 className="text-2xl font-bold">{t("Όλες οι Αγγελίες", "ყველა განცხადება")}</h1>
          <span className="text-muted-foreground text-sm">{listings?.length || 0} {t("Αποτελέσματα", "შედეგი")}</span>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1,2,3,4,5,6].map(i => (
              <div key={i} className="animate-pulse bg-card rounded-xl h-64 border border-border" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings?.map((listing) => (
              <div key={listing.id} onClick={() => setLocation(`/listings/${listing.id}`)}>
                <Card className={`bg-card overflow-hidden group cursor-pointer h-full flex flex-col ${listing.listingType === 'vip' ? 'vip-glow' : listing.listingType === 'top' ? 'top-border' : 'border-border'}`}>
                  <div className="relative aspect-[4/3] bg-secondary flex-shrink-0">
                    {listing.imageUrl ? (
                      <img src={listing.imageUrl} alt={listing.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">{t("Χωρίς εικόνα", "სურათის გარეშე")}</div>
                    )}
                    {listing.listingType === 'vip' && <div className="absolute top-2 left-2 bg-primary text-primary-foreground text-xs font-bold px-2 py-1 rounded">VIP</div>}
                    {listing.listingType === 'top' && <div className="absolute top-2 left-2 bg-secondary border border-primary text-xs font-bold px-2 py-1 rounded">TOP</div>}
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
              </div>
            ))}
            {listings?.length === 0 && (
              <div className="col-span-full py-20 text-center text-muted-foreground">
                {t("Δεν βρέθηκαν αγγελίες", "განცხადებები ვერ მოიძებნა")}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

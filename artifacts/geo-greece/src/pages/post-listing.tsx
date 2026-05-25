import { useLanguage } from "@/lib/language-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { ImagePlus, Crown } from "lucide-react";
import { useCreateListing, useGetCategories, useGetPublicSettings } from "@workspace/api-client-react";
import { BackButton } from "@/components/back-button";

export default function PostListing() {
  const { t } = useLanguage();
  const { data: categories } = useGetCategories();
  const { data: settings } = useGetPublicSettings();
  const vipPriceLabel = settings
    ? new Intl.NumberFormat("en-EU", { style: "currency", currency: settings.vipCurrency }).format(settings.vipPrice)
    : "—";
  
  // Note: Since no react-hook-form was explicitly asked, we'll build a standard controlled UI form structure
  // In a real app we'd use react-hook-form here.

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <BackButton className="mb-6" />
      <h1 className="text-3xl font-bold mb-8">{t("Νέα Αγγελία", "ახალი განცხადება")}</h1>
      
      <div className="space-y-8">
        {/* Category & Type */}
        <Card className="bg-card border-border">
          <CardContent className="p-6 space-y-6">
            <h3 className="font-semibold text-lg">{t("Βασικές Πληροφορίες", "ძირითადი ინფორმაცია")}</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("Τίτλος (Ελληνικά)", "სათაური (ბერძნულად)")}</label>
                <Input placeholder="π.χ. Ενοικιάζεται Διαμέρισμα" className="bg-background" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("Τίτλος (Γεωργιανά)", "სათაური (ქართულად)")}</label>
                <Input placeholder="მაგ. ქირავდება ბინა" className="bg-background" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("Κατηγορία", "კატეგორია")}</label>
                <select className="w-full h-10 px-3 rounded-md bg-background border border-border outline-none">
                  <option value="">{t("Επιλέξτε", "აირჩიეთ")}</option>
                  {categories?.map(c => (
                    <option key={c.id} value={c.id}>{t(c.name, c.nameGe)}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t("Τιμή (€)", "ფასი (€)")}</label>
                <Input type="number" placeholder="0.00" className="bg-background" />
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("Περιοχή", "რეგიონი")}</label>
              <select className="w-full h-10 px-3 rounded-md bg-background border border-border outline-none">
                <option value="">{t("Επιλέξτε", "აირჩიეთ")}</option>
                <option value="athens">Αθήνα / ათენი</option>
                <option value="thessaloniki">Θεσσαλονίκη / სალონიკი</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Photos */}
        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <h3 className="font-semibold text-lg mb-4">{t("Φωτογραφίες", "ფოტოები")}</h3>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
              <div className="aspect-square rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center text-muted-foreground hover:border-primary hover:text-primary transition-colors cursor-pointer bg-background">
                <ImagePlus className="w-8 h-8 mb-2" />
                <span className="text-xs font-medium">{t("Προσθήκη", "დამატება")}</span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-4">{t("Μπορείτε να ανεβάσετε έως 10 φωτογραφίες. (Max 5MB/photo)", "შეგიძლიათ ატვირთოთ 10-მდე ფოტო. (მაქს. 5MB/ფოტო)")}</p>
          </CardContent>
        </Card>

        {/* Description */}
        <Card className="bg-card border-border">
          <CardContent className="p-6 space-y-4">
            <h3 className="font-semibold text-lg">{t("Περιγραφή", "აღწერა")}</h3>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("Περιγραφή (Ελληνικά)", "აღწერა (ბერძნულად)")}</label>
              <Textarea placeholder={t("Περιγράψτε...", "აღწერეთ...")} className="min-h-[120px] bg-background" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("Περιγραφή (Γεωργιανά)", "აღწერა (ქართულად)")}</label>
              <Textarea placeholder={t("Περιγράψτε...", "აღწერეთ...")} className="min-h-[120px] bg-background" />
            </div>
          </CardContent>
        </Card>

        {/* Promotion */}
        <Card className="bg-card border-border border-primary/50 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
            <Crown className="w-32 h-32 text-primary" />
          </div>
          <CardContent className="p-6 relative z-10 space-y-6">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Crown className="w-5 h-5 text-primary" />
              {t("Προώθηση Αγγελίας", "განცხადების პოპულარიზაცია")}
            </h3>
            
            <div className="grid gap-4">
              <label className="flex items-start gap-4 p-4 rounded-xl border border-border bg-background cursor-pointer hover:border-primary transition-colors">
                <input type="radio" name="listingType" value="regular" className="mt-1 w-4 h-4 text-primary" defaultChecked />
                <div className="flex-1">
                  <div className="font-medium">{t("Απλή Αγγελία", "ჩვეულებრივი განცხადება")}</div>
                  <div className="text-sm text-muted-foreground">{t("Δωρεάν προβολή", "უფასო ჩვენება")}</div>
                </div>
                <div className="font-bold">€0</div>
              </label>

              <label className="flex items-start gap-4 p-4 rounded-xl border border-primary/50 bg-primary/5 cursor-pointer hover:border-primary transition-colors">
                <input type="radio" name="listingType" value="vip" className="mt-1 w-4 h-4 text-primary" />
                <div className="flex-1">
                  <div className="font-bold text-primary flex items-center gap-2">
                    VIP {t("Αγγελία", "განცხადება")} <Crown className="w-4 h-4" />
                  </div>
                  <div className="text-sm text-muted-foreground">{t("Εμφάνιση στην αρχική σελίδα με χρυσό πλαίσιο. 10x περισσότερες προβολές.", "ჩვენება მთავარ გვერდზე ოქროსფერი ჩარჩოთი. 10x მეტი ნახვა.")}</div>
                </div>
                <div className="font-bold">{vipPriceLabel}</div>
              </label>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-4">
          <Button variant="outline" size="lg">{t("Ακύρωση", "გაუქმება")}</Button>
          <Button size="lg" className="bg-primary text-primary-foreground px-8 font-bold">{t("Δημοσίευση", "გამოქვეყნება")}</Button>
        </div>
      </div>
    </div>
  );
}

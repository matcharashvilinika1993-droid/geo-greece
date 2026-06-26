import { useState } from "react";
import { useLocation } from "wouter";
import { useLanguage } from "@/lib/language-context";
import { useGetListings } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MapPin, Filter } from "lucide-react";

// ზუსტად იგივე ახალი სტრუქტურა, რაც home.tsx-შია
const CATEGORIES_DATA = [
  {
    id: "real-estate",
    nameEl: "Ακίνητα",
    nameGe: "უძრავი ქონება",
    subs: [
      {
        id: "1_1",
        el: "Ενοικιάσεις Μακροχρόνιες",
        ge: "გრძელვადიანი გაქირავება",
      },
      { id: "1_2", el: "Φοιτητικά Σπίτια", ge: "სტუდენტური ბინები" },
      {
        id: "1_3",
        el: "Συγκατοίκηση / Ενοικίαση Δωματίου",
        ge: "ოთახის გაქირავება / თანამობინადრეები",
      },
      {
        id: "1_4",
        el: "Ενοικιάσεις Μικρής Διάρκειας / Εξοχικά",
        ge: "მოკλევადიანი / საზაფხულო გაქირავება",
      },
      {
        id: "1_5",
        el: "Πωλήσεις Ακινήτων",
        ge: "უძრავი ქონების ყიდვა / გაყიდვა",
      },
      {
        id: "1_6",
        el: "Επαγγελματικοί Χώροι & Καταστήματα",
        ge: "კომერციული ფართები და მაღაზიები",
      },
      { id: "1_7", el: "Οικόπεδα & Αγροτεμάχια", ge: "მიწის ნაკვეთები" },
    ],
  },
  {
    id: "jobs",
    nameEl: "Θέσεις Εργασίας",
    nameGe: "დასაქმება და ვაკანსიები",
    subs: [
      {
        id: "2_1",
        el: "Τουρισμός & Εστίαση",
        ge: "ტურიზმი, სასტუმროები და რესტორნები",
      },
      {
        id: "2_2",
        el: "Οικόδομη, Τεχνίτες & Χειρώνακτες",
        ge: "მშენებლობა, რემონტი და ხელოსნები",
      },
      {
        id: "2_3",
        el: "Οικιακή Φροντίδα (Γηροκόμοι, Μπέιμπι σίτερ)",
        ge: "საოჯახო საქმეები და მოვლა",
      },
      { id: "2_4", el: "Καθαρισμός & Υγιεινή", ge: "დასუფთავება და ჰიგიენა" },
      {
        id: "2_5",
        el: "Εξ Αποστάσεως Εργασία & Call Centers",
        ge: "დისტანციური სამუშაო და ქოლ-ცენტრები",
      },
      { id: "2_6", el: "Διανομείς & Οδηγοί", ge: "კურიერები და მძღოლები" },
      {
        id: "2_7",
        el: "Κλάδος Ομορφιάς (Κομμωτές, Αισθητικοί)",
        ge: "სილამაზის სფერო (სალონები)",
      },
      {
        id: "2_8",
        el: "Μερική Απασχόληση / Φοιτητική Εργασία",
        ge: "ნახევარ განაკვეთზე / სტუდენტური სამუშაო",
      },
      {
        id: "2_9",
        el: "Αναζήτηση Εργασίας (Βιογραφικά)",
        ge: "ვეძებ სამუშაოს (რეზიუმეები)",
      },
    ],
  },
  {
    id: "services",
    nameEl: "Υπηρεσίες & Τεχνικοί",
    nameGe: "მომსახურება და საყოფაცხოვრებო ხელოსნები",
    subs: [
      {
        id: "3_1",
        el: "Κλιματισμός & Θέρμανση",
        ge: "კონდიციონერები და გათბობა",
      },
      {
        id: "3_2",
        el: "Ηλεκτρολόγοι & Υδραυλικοί",
        ge: "ელექტრიკოსები და სანტექნიკოსები",
      },
      {
        id: "3_3",
        el: "Μετακομίσεις & Μεταφορές",
        ge: "ბინის გადასახლება და გადაზიდვები",
      },
      {
        id: "3_4",
        el: "Ταξί & Ιδιωτικές Μεταφορές",
        ge: "ტაქსი და კერძო გადაყვანა",
      },
      {
        id: "3_5",
        el: "Ανακαινίσεις & Οικοδομικές Εργασίες",
        ge: "რემონტი და მშენებლობა (მომსახურება)",
      },
      {
        id: "3_6",
        el: "Περιποίηση στο Σπίτι (Μακιγιάζ, Νύχια)",
        ge: "სილამაზე და მოვლა (სახლში გამოძახებით)",
      },
    ],
  },
  {
    id: "education",
    nameEl: "Γραφειοκρατία, Έγγραφα & Εκπαίδευση",
    nameGe: "ბიუროკრატია, საბუთები და განათლება",
    subs: [
      {
        id: "4_1",
        el: "Μεταφράσεις & Συμβολαιογράφοι",
        ge: "თარგმნა და ნოტარიუსი",
      },
      {
        id: "4_2",
        el: "Δικηγορικές & Νομικές Υπηρεσίες",
        ge: "საადვოკატო და იურიდიული მომსახურება",
      },
      {
        id: "4_3",
        el: "Λογιστικά & Φοροτεχνικά",
        ge: "ბუღალტერია და საგადასახადო",
      },
      { id: "4_4", el: "Μαθήματα Ελληνικών", ge: "ბერძნული ენის შესწავლა" },
      {
        id: "4_5",
        el: "Ξένες Γλώσσες & Ιδιαίτερα Μαθήματα",
        ge: "უცხო ენები და რეპეტიტორები",
      },
      {
        id: "4_6",
        el: "Φροντιστήρια & Σεμινάρια",
        ge: "სასკოლო მომზადება და კურსები",
      },
    ],
  },
  {
    id: "electronics",
    nameEl: "Κινητά, Υπολογιστές & Ηλεκτρονικά",
    nameGe: "ტელეფონები, კომპიუტერები და ელექტრონიკა",
    subs: [
      {
        id: "5_1",
        el: "Κινητά Τηλέφωνα & Αξεσουάρ",
        ge: "ტელეფონები და აქსესუარები",
      },
      {
        id: "5_2",
        el: "Υπολογιστές & Λάπτοπ",
        ge: "კომპიუტერული ტექნიკა და ლეპტოპები",
      },
      {
        id: "5_3",
        el: "Τηλεοράσεις, Ήχος & Φωτογραφία",
        ge: "ტλεვიზორები, აუდიო და ფოტო",
      },
      { id: "5_4", el: "Κονσόλες & Gaming", ge: "კონსოლები და გეიმინგი" },
      {
        id: "5_5",
        el: "Έξυπνες Συσκευές & Gadgets",
        ge: "სმარტ მოწყობილობები და გაჯეტები",
      },
    ],
  },
  {
    id: "appliances",
    nameEl: "Ηλεκτρικές Συσκευές",
    nameGe: "საყოფაცხოვრებო ტექნიკა",
    subs: [
      {
        id: "6_1",
        el: "Μεγάλες Οικιακές Συσκευές",
        ge: "მსხვილი ტექნიკა (მაცივრები, სარეცხი მანქანები)",
      },
      { id: "6_2", el: "Κουζίνες & Φούρνοι", ge: "ქურები და ღუმელები" },
      {
        id: "6_3",
        el: "Μικροσυσκευές",
        ge: "წვრილი ტექნიკა (მტვერსასრუტები, უთოები)",
      },
      { id: "6_4", el: "Συσκευές Κουζίνας", ge: "სამზარეულოს წვრილი ტექნიკა" },
    ],
  },
  {
    id: "fashion",
    nameEl: "Ρούχα, Παπούτσια & Μόδα",
    nameGe: "ტანსაცმელი, ფეხსაცმელი და მოდა",
    subs: [
      {
        id: "7_1",
        el: "Γυναικεία Ρούχα & Παπούτσια",
        ge: "ქალის ტანსაცმელი და ფეხსაცმელი",
      },
      {
        id: "7_2",
        el: "Ανδρικά Ρούχα & Παπούτσια",
        ge: "მამაკაცის ტანსაცმელი და ფეხსაცმელი",
      },
      {
        id: "7_3",
        el: "Τσάντες, Πορτοφόλια & Αξεσουάρ",
        ge: "ჩანთები, საფულეები და აქსესუარები",
      },
      { id: "7_4", el: "Ρολόγια & Γυαλιά", ge: "საათები და სათვალეები" },
      {
        id: "7_5",
        el: "Παιδικά Ρούχα & Παπούτσια",
        ge: "საბავშვო ტანსაცმელი და ფეხსაცმელი",
      },
    ],
  },
  {
    id: "home-furniture",
    nameEl: "Σπίτι, Έπιπλα & Διακόσμηση",
    nameGe: "სახლი, ავეჯი და დეკორი",
    subs: [
      {
        id: "8_1",
        el: "Έπιπλα Εσωτερικού Χώρου",
        ge: "შიდა ავეჯი (მისაღები, საძინებელი)",
      },
      {
        id: "8_2",
        el: "Λευκά Είδη & Χαλιά",
        ge: "სახლის ტექსტილი და ხალიჩები",
      },
      {
        id: "8_3",
        el: "Είδη Κουζίνας & Πιάτα",
        ge: "სამზარეულოს ჭურჭელი და ნივთები",
      },
      {
        id: "8_4",
        el: "Φωτισμός & Διακόσμηση",
        ge: "განათება და დეკორატიული ნივთები",
      },
      {
        id: "8_5",
        el: "Κήπος, Βεράντα & Μπάρμπεκιου",
        ge: "ეზო, ბაღი და გრილი",
      },
    ],
  },
  {
    id: "beauty",
    nameEl: "Ομορφιά & Υγεία",
    nameGe: "სილამაზე და ჯანმრთელობა",
    subs: [
      {
        id: "9_1",
        el: "Περιποίηση Σώματος & Υγιεινή",
        ge: "თავის მოვლა და ჰიგიენა",
      },
      {
        id: "9_2",
        el: "Περιποίηση Μαλλιών",
        ge: "თმის მოვლა და საλონის პროდუქტები",
      },
      {
        id: "9_3",
        el: "Καλλυντικά & Μακιγιάζ",
        ge: "დეკორატიული კოსმეტიკა და მაკიაჟი",
      },
      { id: "9_4", el: "Αρώματα", ge: "პარფიუმერია და სუნამოები" },
      {
        id: "9_5",
        el: "Βιταμίνες & Προϊόντα Υγείας",
        ge: "ვიტამინები და ჯანმრთელობის პროდუქტები",
      },
    ],
  },
  {
    id: "vehicles",
    nameEl: "Αυτοκίνητα & Μοτοσυκλέτες",
    nameGe: "ავტო-მოტო და ტრანსპორტი",
    subs: [
      {
        id: "10_1",
        el: "Πωλήσεις Αυτοκινήτων",
        ge: "ავტომობილების ყიდვა / გაყიდვა",
      },
      {
        id: "10_2",
        el: "Μοτοσυκλέτες & Σκούτερ",
        ge: "მოტოციკლეტები და სკუტერები",
      },
      {
        id: "10_3",
        el: "Ανταλλακτικά & Αξεσουάρ",
        ge: "ავტო ნაწილები და აქსესუარები",
      },
      {
        id: "10_4",
        el: "Συνεργεία & Service",
        ge: "ავტოტექმომსახურება და სერვისი",
      },
      { id: "10_5", el: "Συνταξιδιώτες", ge: "მგზავრობის გაზიარება" },
    ],
  },
  {
    id: "kids",
    nameEl: "Παιδικά Είδη & Παιχνίδια",
    nameGe: "საბავშვო პროდუქტები და სათამაშოები",
    subs: [
      { id: "11_1", el: "Παιχνίδια", ge: "სათამაშოები და თამაშები" },
      {
        id: "11_2",
        el: "Φροντίδα Μωρού & Πάνες",
        ge: "ბავშვის მოვლა და საფენები",
      },
      {
        id: "11_3",
        el: "Βρεφική Διατροφή",
        ge: "ბავშვის კვება და აქსესუარები",
      },
      {
        id: "11_4",
        el: "Καρότσια & Καθίσματα Αυτοκινήτου",
        ge: "ეტლები და მანქანის სავარძლები",
      },
    ],
  },
  {
    id: "hobbies",
    nameEl: "Αθλητισμός, Κάμπινγκ & Χόμπι",
    nameGe: "სპორტი, კემპინგი და ნადირობა/თევზაობა",
    subs: [
      {
        id: "12_1",
        el: "Όργανα Γυμναστικής & Αθλητισμός",
        ge: "სპორტული ინვენტარი და ფიტნესი",
      },
      {
        id: "12_2",
        el: "Εξοπλισμός Κάμπινγκ & Εξοχή",
        ge: "ტურიზმი, კემპინგი და ბუნება",
      },
      {
        id: "12_3",
        el: "Σκάφη & Θαλάσσια Σπορ",
        ge: "ნავები და საზღვაო ინვენტარი",
      },
      {
        id: "12_4",
        el: "Είδη Ψαρέματος & Κυνηγιού",
        ge: "სათევზაო და სანადირო ნივთები",
      },
    ],
  },
  {
    id: "books",
    nameEl: "Βιβλία, Σχολικά & Τέχνη",
    nameGe: "წიგნები, საკანცელარიო და ხელოვნება",
    subs: [
      { id: "13_1", el: "Βιβλία", ge: "ლიტერატურა და წიგნები" },
      {
        id: "13_2",
        el: "Σχολικά & Είδη Γραφείου",
        ge: "საკანცელარიო და საოფისე ნივთები",
      },
      {
        id: "13_3",
        el: "Είδη Ζωγραφικής & Χειροτεχνία",
        ge: "ხელოვნება, ხელსაქმე და ჰობი",
      },
    ],
  },
  {
    id: "community",
    nameEl: "Κοινότητα, Εκδηλώσεις & Χαρίζονται",
    nameGe: "საზოგადოება, ივენთები და უფასო ნივთები",
    subs: [
      {
        id: "14_1",
        el: "Χαρίζονται (Χωρίς Κόστος)",
        ge: "უფასოდ გაცემა / ჩუქება",
      },
      {
        id: "14_2",
        el: "Ερωτήσεις & Απαντήσεις / Συζητήσεις",
        ge: "კითხვა-პასუხი / განხილვები",
      },
      {
        id: "14_3",
        el: "Συναυλίες & Εισιτήρια",
        ge: "კონცერტები, ფεσტივალები და ბილეთები",
      },
      {
        id: "14_4",
        el: "Συναντήσεις & Εκδηλώσεις",
        ge: "ადგილობრივი შეხვედρები და ივენთები",
      },
    ],
  },
];

export default function Listings() {
  const { t, language } = useLanguage();
  const [, setLocation] = useLocation();
  const { data: listings, isLoading } = useGetListings({});

  // ფილტრების ივენთისთვის სელექთების სტეიტები
  const [selectedCatId, setSelectedCatId] = useState("");
  const [selectedSubId, setSelectedSubId] = useState("");

  const isGeorgian =
    (language as string) === "ka" || (language as string) === "ge";

  // აქტიური კატეგორიის პოვნა, რომ მისი ქვეკატეგორიები გამოვაჩინოთ
  const activeCategory = CATEGORIES_DATA.find((c) => c.id === selectedCatId);

  return (
    <div className="container mx-auto px-4 py-8 flex flex-col md:flex-row gap-8">
      {/* Sidebar Filters */}
      <aside className="w-full md:w-64 space-y-6 flex-shrink-0">
        <div>
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Filter className="w-4 h-4" /> {t("Φίλτρα", "φილტრები")}
          </h3>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-2 block">
                {t("Αναζήτηση", "ძებნა")}
              </label>
              <Input
                placeholder={t("Λέξη κλειδί...", "საკვανძო სიტყვა...")}
                className="bg-card"
              />
            </div>

            {/* მთავარი კატეგორიების სელექთი */}
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-2 block">
                {t("Κατηγορία", "კატეგორია")}
              </label>
              <select
                value={selectedCatId}
                onChange={(e) => {
                  setSelectedCatId(e.target.value);
                  setSelectedSubId(""); // კატეგორიის შეცვლისას ქვეკატეგორია ჩამოიყაროს
                }}
                className="w-full h-10 px-3 rounded-md bg-card border border-border text-sm outline-none cursor-pointer"
              >
                <option value="">
                  {t("Όλες οι κατηγορίες", "ყველა კატეგორია")}
                </option>
                {CATEGORIES_DATA.map((c) => (
                  <option key={c.id} value={c.id}>
                    {isGeorgian ? c.nameGe : c.nameEl}
                  </option>
                ))}
              </select>
            </div>

            {/* ქვეკატეგორიების დინამიური სელექთი - ჩნდება მხოლოდ მაშინ, როცა კატეგორია არჩეულია */}
            {activeCategory && (
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">
                  {t("Υποκατηγορία", "ქვეკატეგორია")}
                </label>
                <select
                  value={selectedSubId}
                  onChange={(e) => setSelectedSubId(e.target.value)}
                  className="w-full h-10 px-3 rounded-md bg-card border border-border text-sm outline-none cursor-pointer"
                >
                  <option value="">
                    {t("Όλες οι υποκατηγορίες", "ყველა ქვეკატეგორია")}
                  </option>
                  {activeCategory.subs.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {isGeorgian ? sub.ge : sub.el}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="text-sm font-medium text-muted-foreground mb-2 block">
                {t("Περιοχή", "რეგიონი")}
              </label>
              <select className="w-full h-10 px-3 rounded-md bg-card border border-border text-sm outline-none">
                <option value="">
                  {t("Όλη η Ελλάδα", "მთელი საბერძნეთი")}
                </option>
                <option value="athens">Αθήνα / ათენი</option>
                <option value="thessaloniki">Θεσσαλονίκη / სალონიკი</option>
              </select>
            </div>

            <Button className="w-full">
              {t("Εφαρμογή Φίλτρων", "ფილტრების გამოყენება")}
            </Button>
          </div>
        </div>
      </aside>

      {/* Listings Grid */}
      <main className="flex-1">
        <div className="mb-6 flex justify-between items-center">
          <h1 className="text-2xl font-bold">
            {t("Όλες οι Αγγελίες", "ყველა განცხადება")}
          </h1>
          <span className="text-muted-foreground text-sm">
            {listings?.length || 0} {t("Αποτελέσματα", "შედეგი")}
          </span>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="animate-pulse bg-card rounded-xl h-64 border border-border"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings?.map((listing) => (
              <div
                key={listing.id}
                onClick={() => setLocation(`/listings/${listing.id}`)}
              >
                <Card
                  className={`bg-card overflow-hidden group cursor-pointer h-full flex flex-col ${listing.listingType === "vip" ? "vip-glow" : listing.listingType === "top" ? "top-border" : "border-border"}`}
                >
                  <div className="relative aspect-[4/3] bg-secondary flex-shrink-0">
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
                    {listing.listingType === "vip" && (
                      <div className="absolute top-2 left-2 bg-primary text-primary-foreground text-xs font-bold px-2 py-1 rounded">
                        VIP
                      </div>
                    )}
                    {listing.listingType === "top" && (
                      <div className="absolute top-2 left-2 bg-secondary border border-primary text-xs font-bold px-2 py-1 rounded">
                        TOP
                      </div>
                    )}
                  </div>
                  <CardContent className="p-4 flex-1 flex flex-col">
                    <div className="font-bold text-lg text-primary mb-1">
                      €{listing.price}
                    </div>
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

import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useLanguage } from "@/lib/language-context";
import {
  useGetVipListings,
  useGetRecentListings,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Search,
  MapPin,
  ShieldCheck,
  Crown,
  MessageSquare,
  Clock,
  ShoppingBag,
  PlusCircle,
  Briefcase,
  Home as HomeIcon,
  Wrench,
  FileText,
  Smartphone,
  Tv,
  Shirt,
  Armchair,
  HeartPulse,
  Car,
  Baby,
  Dumbbell,
  BookOpen,
  Users,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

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
];

const CATEGORIES_DATA = [
  {
    id: "real-estate",
    nameEl: "Ακίνητα",
    nameGe: "უძრავი ქონება",
    icon: <HomeIcon className="w-5 h-5" />,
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
    icon: <Briefcase className="w-5 h-5" />,
    subs: [
      {
        id: "2_1",
        el: "Τουρισμός & Εστίαση",
        ge: "ტურიზმი, სასτუმროები და რესტორნები",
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
    icon: <Wrench className="w-5 h-5" />,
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
    icon: <FileText className="w-5 h-5" />,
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
    icon: <Smartphone className="w-5 h-5" />,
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
        ge: "ტელევიზორები, აუდიო და ფოტო",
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
    icon: <Tv className="w-5 h-5" />,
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
    icon: <Shirt className="w-5 h-5" />,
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
        ge: "ჩანθები, საფულეები და აქსესუარები",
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
    icon: <Armchair className="w-5 h-5" />,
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
    icon: <HeartPulse className="w-5 h-5" />,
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
    icon: <Car className="w-5 h-5" />,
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
    icon: <Baby className="w-5 h-5" />,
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
    icon: <Dumbbell className="w-5 h-5" />,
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
    icon: <BookOpen className="w-5 h-5" />,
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
    icon: <Users className="w-5 h-5" />,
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
        ge: "კონცერτები, ფεσტივალები და ბილეთები",
      },
      {
        id: "14_4",
        el: "Συναντήσεις & Εκδηλώσεις",
        ge: "ადგილობრივი შეხვედρები და ივენთები",
      },
    ],
  },
];

export default function Home() {
  const { t, language } = useLanguage();
  const [, setLocation] = useLocation();
  const { data: vipListings } = useGetVipListings();
  const { data: recentListings } = useGetRecentListings({ limit: 8 });

  const [heroQ, setHeroQ] = useState("");
  const [heroCity, setHeroCity] = useState("");
  const [activeMobileCat, setActiveMobileCat] = useState<string | null>(null);

  function handleHeroSearch(e: React.FormEvent) {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (heroQ.trim()) sp.set("q", heroQ.trim());
    if (heroCity) sp.set("city", heroCity);
    setLocation(`/search?${sp.toString()}`);
  }

  // აქ სწორდება 'ka' ენის კოდის აღქმა
  const isGeorgian =
    (language as string) === "ka" || (language as string) === "ge";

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
              "წამყვანი პλატფორმა საბერძნეთში",
            )}
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-2xl md:text-6xl font-bold tracking-tight mb-6 max-w-4xl"
          >
            {t("Αγοράστε, Πουλήστε & Συνδεθείτε", "იურთიერთეთ ერთ სივრცეში.")}{" "}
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
            className="flex flex-wrap justify-center gap-4 mt-4"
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
                  {t("Προσωπικός Αγοραστής", "პირადი მყიდველი")}
                </h2>
                <p className="text-muted-foreground text-xs mb-3 leading-relaxed">
                  {t(
                    "Αγοράστε από επίσημα καταστήματα στην Ελλάδα. Εμείς ψωνίζουμε για εσάς.",
                    "შეუკვეთეთ ბრენდული ნივთები საბერძნეთიდან. ჩვენ ვყიდულობთ და გიგზავნით.",
                  )}
                </p>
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

            <div
              className="promo-card flex-shrink-0 bg-card border border-border rounded-2xl p-5 relative overflow-hidden"
              style={{ scrollSnapAlign: "start", width: "min(85vw, 440px)" }}
            >
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-secondary/40 rounded-full blur-2xl pointer-events-none" />
              <div className="relative z-10">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary text-foreground mb-3 text-xs font-medium border border-border">
                  <Briefcase className="w-3.5 h-3.5 text-primary" />
                  {t("Κοινότητα", "საზოგადოება")}
                </div>
                <h2 className="text-lg font-bold mb-1 leading-tight">
                  {t("Συνδεθείτε με την κοινότητα", "ყველაფერი ერთ სივრცეში")}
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

        {/* Categories Section */}
        <section>
          <h2 className="text-xl font-bold mb-6">
            {t("Κατηγορίες", "კატეგორიები")}
          </h2>

          {/* მობილური ვერსია (ვერტიკალური აკორდეონი) */}
          <div className="md:hidden space-y-2">
            {CATEGORIES_DATA.map((cat) => {
              const isOpen = activeMobileCat === cat.id;
              const title = isGeorgian ? cat.nameGe : cat.nameEl;

              return (
                <div
                  key={cat.id}
                  className="border border-border bg-card rounded-xl overflow-hidden transition-all duration-200"
                >
                  <button
                    type="button"
                    onClick={() => setActiveMobileCat(isOpen ? null : cat.id)}
                    className="w-full flex items-center justify-between p-4 text-left active:bg-secondary/40"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-primary">
                        {cat.icon}
                      </div>
                      <span className="text-sm font-semibold text-foreground/95">
                        {title}
                      </span>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    )}
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="bg-secondary/20 border-t border-border/50"
                      >
                        <div className="p-2 space-y-1">
                          {cat.subs.map((sub) => (
                            <Link
                              key={sub.id}
                              href={`/listings?category=${cat.id}&subcategory=${sub.id}`}
                            >
                              <span className="w-full p-3 text-xs font-medium text-muted-foreground rounded-lg active:bg-primary/10 active:text-primary transition-colors block cursor-pointer">
                                {isGeorgian ? sub.ge : sub.el}
                              </span>
                            </Link>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          {/* დესკტოპ ვერსია (გრიდი) */}
          <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {CATEGORIES_DATA.map((cat) => {
              const mainTitle = isGeorgian ? cat.nameGe : cat.nameEl;
              return (
                <Card
                  key={cat.id}
                  className="bg-card border border-border rounded-2xl p-5 shadow-sm hover:border-primary/50 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                        {cat.icon}
                      </div>
                      <h3 className="font-bold text-sm tracking-tight text-foreground/90">
                        {mainTitle}
                      </h3>
                    </div>
                    <div className="space-y-2">
                      {cat.subs.slice(0, 5).map((sub) => (
                        <Link
                          key={sub.id}
                          href={`/listings?category=${cat.id}&subcategory=${sub.id}`}
                        >
                          <span className="text-xs text-muted-foreground hover:text-primary cursor-pointer block transition-colors truncate">
                            • {isGeorgian ? sub.ge : sub.el}
                          </span>
                        </Link>
                      ))}
                      {cat.subs.length > 5 && (
                        <Link href={`/listings?category=${cat.id}`}>
                          <span className="text-[11px] text-primary/80 hover:underline font-medium block mt-2 cursor-pointer">
                            {t("Προβολή όλων...", "ყველას ნახვა...")}
                          </span>
                        </Link>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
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
                  className={`bg-card overflow-hidden group cursor-pointer transition-all active:scale-98 md:hover:-translate-y-1 md:hover:shadow-lg border-border`}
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

import { useLanguage } from "@/lib/language-context";

export function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="hidden md:block border-t border-border/40 bg-card py-12 mt-20">
      <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <div className="flex flex-col items-start leading-none mb-4">
            <span className="text-xl font-bold tracking-wider text-primary">
              GEO GREECE
            </span>
            <span className="text-[10px] text-muted-foreground uppercase tracking-widest">
              {t(
                "Συνδεθείτε • Αγοράστε • Πουλήστε",
                "იურთიერთეთ • იყიდეთ • გაყიდეთ",
              )}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            {t(
              "Μια premium πλατφόρμα για δικτύωση, εξοικονόμηση χρόνου και αγοραπωλησίες. Ασφαλής και διαφανής εσωτερική συνεργασία στην Ελλάδα!",
              "პრემიუმ პლატფორმა კავშირისთვის, დროის დაზოგვისა და ყიდვა-გაყიდვისთვის. უსაფრთხო და გამჭვირვალე შიდა თანამშრომლობა საბერძნეთში!",
            )}
          </p>
        </div>
        <div>
          <h4 className="font-semibold mb-4 text-foreground">
            {t("Πλατφόρμα", "პლატფორმა")}
          </h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              <a href="/about" className="hover:text-primary transition-colors">
                {t("Σχετικά με εμάς", "ჩვენს შესახებ")}
              </a>
            </li>
            <li>
              <a href="#" className="hover:text-primary transition-colors">
                {t("Επικοινωνία", "კონტაქტი")}
              </a>
            </li>
            <li>
              <a href="#" className="hover:text-primary transition-colors">
                {t("Όροι χρήσης", "მოხმარების წესები")}
              </a>
            </li>
            <li>
              <a href="#" className="hover:text-primary transition-colors">
                {t("Πολιτική Απορρήτου", "კონფიდენციალურობა")}
              </a>
            </li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-4 text-foreground">
            {t("Υποστήριξη", "მხარდაჭერა")}
          </h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              <a href="#" className="hover:text-primary transition-colors">
                {t("Συχνές Ερωτήσεις", "ხშირად დასმული კითხვები")}
              </a>
            </li>
            <li>
              <a href="#" className="hover:text-primary transition-colors">
                {t("Ασφάλεια", "უსაფრთხოება")}
              </a>
            </li>
            <li>
              <a href="#" className="hover:text-primary transition-colors">
                {t("Οδηγός πωλητή", "გამყიდველის სახელმძღვანელო")}
              </a>
            </li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-4 text-foreground">
            {t("Πληρωμές", "გადახდები")}
          </h4>
          <div className="flex gap-2 flex-wrap">
            <div className="w-10 h-6 bg-secondary/50 rounded flex items-center justify-center text-[10px] font-bold text-muted-foreground">
              VISA
            </div>
            <div className="w-10 h-6 bg-secondary/50 rounded flex items-center justify-center text-[10px] font-bold text-muted-foreground">
              MC
            </div>
            <div className="w-10 h-6 bg-secondary/50 rounded flex items-center justify-center text-[10px] font-bold text-muted-foreground">
              PAY
            </div>
          </div>
        </div>
      </div>
      <div className="container mx-auto px-4 mt-8 pt-8 border-t border-border/40 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} GEO GREECE. All rights reserved.
      </div>
    </footer>
  );
}

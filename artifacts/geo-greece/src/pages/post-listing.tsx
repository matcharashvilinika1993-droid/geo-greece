import { useState } from "react";
import { useLocation } from "wouter";
import { useLanguage } from "@/lib/language-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import {
  Crown, AlertTriangle, Loader2, CheckCircle2,
  ImagePlus, X, Image as ImageIcon,
} from "lucide-react";
import {
  useCreateListing,
  useGetCategories,
  useGetPublicSettings,
} from "@workspace/api-client-react";
import { useUpload } from "@workspace/object-storage-web";
import { BackButton } from "@/components/back-button";
import { RequireAuth, useCurrentUser } from "@/components/require-auth";

const CITIES = [
  { value: "athens", el: "Αθήνα", ka: "ათენი" },
  { value: "thessaloniki", el: "Θεσσαλονίκη", ka: "სალონიკი" },
  { value: "patras", el: "Πάτρα", ka: "პატრა" },
  { value: "heraklion", el: "Ηράκλειο", ka: "ჰერაკლიონი" },
  { value: "larissa", el: "Λάρισα", ka: "ლარისა" },
];

const MAX_IMAGES = 8;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB per image

export default function PostListing() {
  return (
    <RequireAuth intent="secure">
      <PostListingForm />
    </RequireAuth>
  );
}

interface FormState {
  title: string;
  description: string;
  category: string;
  city: string;
  price: string;
  listingType: "regular" | "vip";
  images: string[]; // server object paths like "/objects/uploads/<uuid>"
}

function PostListingForm() {
  const { t, language } = useLanguage();
  const [, setLocation] = useLocation();
  const { data: me } = useCurrentUser();
  const { data: categories } = useGetCategories();
  const { data: settings } = useGetPublicSettings();
  const createListing = useCreateListing();

  const [form, setForm] = useState<FormState>({
    title: "", description: "", category: "", city: "", price: "",
    listingType: "regular", images: [],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Upload errors are translated to local strings — never raw English from the SDK.
  const [uploadError, setUploadError] = useState<string | null>(null);
  const upload = useUpload({
    onError: () =>
      setUploadError(t("Η μεταφόρτωση απέτυχε", "ფოტოს ატვირთვა ვერ მოხერხდა")),
  });

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => { const { [k]: _, ...rest } = e; void _; return rest; });
    setSubmitError(null);
  };

  // Convert object path (`/objects/uploads/uuid`) → public-serving URL.
  const serveUrl = (objectPath: string) => `/api/storage${objectPath}`;

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError(null);

    const slotsLeft = MAX_IMAGES - form.images.length;
    if (slotsLeft <= 0) {
      setUploadError(t(
        `Μέγιστο ${MAX_IMAGES} εικόνες`,
        `მაქსიმუმ ${MAX_IMAGES} სურათი`,
      ));
      return;
    }

    const queue = Array.from(files).slice(0, slotsLeft);
    const accepted: string[] = [];

    for (const file of queue) {
      if (!file.type.startsWith("image/")) {
        setUploadError(t("Επιτρέπονται μόνο εικόνες", "მხოლოდ სურათების ატვირთვაა შესაძლებელი"));
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setUploadError(t(
          "Η εικόνα είναι πολύ μεγάλη (μέγ. 8MB)",
          "სურათი ძალიან დიდია (მაქს. 8MB)",
        ));
        continue;
      }
      const result = await upload.uploadFile(file);
      if (result?.objectPath) accepted.push(result.objectPath);
    }

    if (accepted.length > 0) {
      setForm((f) => ({ ...f, images: [...f.images, ...accepted] }));
    }
  };

  const removeImage = (idx: number) => {
    setForm((f) => ({ ...f, images: f.images.filter((_, i) => i !== idx) }));
  };

  // Single, language-aware validation. We do NOT require both languages.
  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!form.title.trim()) next.title = t("Συμπληρώστε τον τίτλο", "შეავსეთ სათაური");
    if (!form.category) next.category = t("Επιλέξτε κατηγορία", "აირჩიეთ კატეგორია");
    if (!form.city) next.city = t("Επιλέξτε πόλη", "აირჩიეთ ქალაქი");
    if (form.price && (isNaN(Number(form.price)) || Number(form.price) < 0)) {
      next.price = t("Μη έγκυρη τιμή", "არასწორი ფასი");
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const vipPriceLabel = settings
    ? new Intl.NumberFormat(language === "el" ? "el-GR" : "ka-GE", {
        style: "currency", currency: settings.vipCurrency,
      }).format(settings.vipPrice)
    : "—";

  const handleSubmit = () => {
    setSubmitError(null);
    if (!validate()) return;

    // SINGLE-LANGUAGE FORM. The schema still has separate title/titleGe and
    // description/descriptionGe columns for future bilingual content, so we
    // mirror the user's one input into both. Owner can edit later to add a
    // translation; for now the listing shows the same text in both languages
    // (better than showing an empty cell).
    const title = form.title.trim();
    const description = form.description.trim() || undefined;
    const primary = form.images[0];
    const rest = form.images.slice(1);

    // userId is NOT sent — server derives it from the session.
    createListing.mutate(
      {
        data: {
          title,
          titleGe: title,
          description,
          descriptionGe: description,
          category: form.category,
          city: form.city,
          price: form.price ? Number(form.price) : undefined,
          listingType: form.listingType,
          imageUrl: primary ? serveUrl(primary) : undefined,
          imageUrls: form.images.length > 0 ? form.images.map(serveUrl) : undefined,
        },
      },
      {
        onSuccess: (listing) => {
          // Quick local banner is shown via createListing.isSuccess; we also
          // append ?published=1 so the LISTING page can render its own
          // long-lived success state (the new owner is the most likely viewer
          // immediately after publish). Redirect only fires AFTER the API
          // returned a real listing object — a failed publish can never land
          // on a fake "success".
          window.setTimeout(() => setLocation(`/listings/${listing.id}?published=1`), 800);
        },
        onError: (err: unknown) => {
          const e = err as { response?: { data?: { error?: string } }; message?: string };
          setSubmitError(
            e?.response?.data?.error ??
            e?.message ??
            t("Σφάλμα κατά την αποθήκευση", "შენახვის შეცდომა")
          );
          void rest;
        },
      },
    );
  };

  return (
    <div className="container mx-auto px-4 py-6 sm:py-8 max-w-3xl">
      <BackButton className="mb-4 sm:mb-6" />
      <h1 className="text-2xl sm:text-3xl font-bold mb-2">{t("Νέα Αγγελία", "ახალი განცხადება")}</h1>
      <p className="text-sm text-muted-foreground mb-6 sm:mb-8">
        {t("Δημοσίευση ως", "გამოქვეყნება როგორც")}{" "}
        <span className="text-primary font-medium">{me?.name}</span>
      </p>

      <div className="space-y-6">
        {/* Photos — UPLOAD comes FIRST. Visual sells the listing. */}
        <Card className="bg-card border-border">
          <CardContent className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-primary" />
                {t("Φωτογραφίες", "ფოტოები")}
              </h3>
              <span className="text-xs text-muted-foreground">
                {form.images.length}/{MAX_IMAGES}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {form.images.map((path, i) => (
                <div key={path}
                  className="relative aspect-square rounded-xl overflow-hidden border border-border bg-secondary group">
                  <img src={serveUrl(path)} alt="" className="w-full h-full object-cover" />
                  {i === 0 && (
                    <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-primary text-black text-[10px] font-bold">
                      {t("Κύρια", "მთავარი")}
                    </div>
                  )}
                  <button type="button" onClick={() => removeImage(i)}
                    aria-label={t("Αφαίρεση", "წაშლა")}
                    className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/70 hover:bg-red-600 text-white flex items-center justify-center transition-colors">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {form.images.length < MAX_IMAGES && (
                <label className={`aspect-square rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 text-center text-xs px-2 cursor-pointer transition-colors ${
                  upload.isUploading
                    ? "border-primary/40 bg-primary/5 cursor-wait"
                    : "border-border bg-background hover:border-primary/60 hover:bg-primary/5"
                }`}>
                  <input type="file" accept="image/*" multiple
                    className="hidden" disabled={upload.isUploading}
                    onChange={(e) => {
                      void handleFiles(e.target.files);
                      e.target.value = "";
                    }} />
                  {upload.isUploading ? (
                    <>
                      <Loader2 className="w-6 h-6 text-primary animate-spin" />
                      <span className="text-primary font-medium">
                        {t("Μεταφόρτωση...", "იტვირთება...")} {upload.progress}%
                      </span>
                    </>
                  ) : (
                    <>
                      <ImagePlus className="w-7 h-7 text-primary" />
                      <span className="text-muted-foreground font-medium">
                        {t("Προσθήκη φωτογραφιών", "ფოტოს დამატება")}
                      </span>
                    </>
                  )}
                </label>
              )}
            </div>

            {uploadError && (
              <div className="flex items-center gap-2 text-xs text-red-300 bg-red-950/30 border border-red-500/40 rounded-lg p-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              {t(
                "Η πρώτη φωτογραφία είναι η κύρια. Μέγ. 8MB ανά εικόνα.",
                "პირველი ფოტო არის მთავარი. მაქს. 8MB ერთ სურათზე.",
              )}
            </p>
          </CardContent>
        </Card>

        {/* Basics — SINGLE language form, label reflects current UI language */}
        <Card className="bg-card border-border">
          <CardContent className="p-5 sm:p-6 space-y-5">
            <h3 className="font-semibold text-lg">{t("Βασικές Πληροφορίες", "ძირითადი ინფორმაცია")}</h3>

            <Field label={t("Τίτλος", "სათაური")} error={errors.title}>
              <Input value={form.title} onChange={(e) => update("title", e.target.value)}
                placeholder={t("π.χ. Ενοικιάζεται Διαμέρισμα", "მაგ. ქირავდება ბინა")}
                className="bg-background h-11" inputMode="text" autoComplete="off"
                maxLength={120} />
            </Field>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label={t("Κατηγορία", "კატეგორია")} error={errors.category}>
                <select value={form.category} onChange={(e) => update("category", e.target.value)}
                  className="w-full h-11 px-3 rounded-md bg-background border border-border outline-none focus:border-primary">
                  <option value="">{t("Επιλέξτε", "აირჩიეთ")}</option>
                  {categories?.map((c) => (
                    <option key={c.id} value={c.id}>{t(c.name, c.nameGe)}</option>
                  ))}
                </select>
              </Field>
              <Field label={t("Τιμή (€)", "ფასი (€)")} error={errors.price}>
                <Input type="number" min="0" inputMode="decimal" value={form.price}
                  onChange={(e) => update("price", e.target.value)} placeholder="0.00"
                  className="bg-background h-11" />
              </Field>
            </div>

            <Field label={t("Πόλη", "ქალაქი")} error={errors.city}>
              <select value={form.city} onChange={(e) => update("city", e.target.value)}
                className="w-full h-11 px-3 rounded-md bg-background border border-border outline-none focus:border-primary">
                <option value="">{t("Επιλέξτε", "აირჩიეთ")}</option>
                {CITIES.map((c) => (
                  <option key={c.value} value={c.value}>{language === "el" ? c.el : c.ka}</option>
                ))}
              </select>
            </Field>
          </CardContent>
        </Card>

        {/* Description — ONE textarea, no duplicated language blocks */}
        <Card className="bg-card border-border">
          <CardContent className="p-5 sm:p-6 space-y-4">
            <h3 className="font-semibold text-lg">{t("Περιγραφή", "აღწერა")}</h3>
            <Field label={t("Περιγραφή", "აღწერა")}>
              <Textarea value={form.description}
                onChange={(e) => update("description", e.target.value)}
                placeholder={t(
                  "Περιγράψτε την κατάσταση, χαρακτηριστικά, παραδοτέα…",
                  "აღწერეთ მდგომარეობა, მახასიათებლები, კომპლექტი…",
                )}
                className="min-h-[140px] bg-background"
                maxLength={2000} />
            </Field>
          </CardContent>
        </Card>

        {/* Promotion */}
        <Card className="bg-card border-border border-primary/40 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
            <Crown className="w-24 h-24 sm:w-32 sm:h-32 text-primary" />
          </div>
          <CardContent className="p-5 sm:p-6 relative z-10 space-y-5">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Crown className="w-5 h-5 text-primary" />
              {t("Προώθηση Αγγελίας", "განცხადების პოპულარიზაცია")}
            </h3>

            <div className="grid gap-3">
              <PromoOption checked={form.listingType === "regular"} onSelect={() => update("listingType", "regular")}
                title={t("Απλή Αγγελία", "ჩვეულებრივი განცხადება")}
                subtitle={t("Δωρεάν προβολή", "უფასო ჩვენება")} price="€0" />
              <PromoOption checked={form.listingType === "vip"} onSelect={() => update("listingType", "vip")}
                title={t("VIP Αγγελία", "VIP განცხადება")}
                subtitle={t("Χρυσό πλαίσιο. 10x προβολές.", "ოქროსფერი ჩარჩო. 10x ნახვა.")}
                price={vipPriceLabel} highlight />
            </div>
          </CardContent>
        </Card>

        {submitError && (
          <div className="flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-950/30 p-4 text-red-100">
            <AlertTriangle className="w-5 h-5 mt-0.5 flex-shrink-0 text-red-300" />
            <div className="text-sm break-words">
              <div className="font-bold text-red-200 mb-1">
                {t("Η δημοσίευση απέτυχε", "გამოქვეყნება ვერ მოხერხდა")}
              </div>
              {submitError}
            </div>
          </div>
        )}

        {createListing.isSuccess && (
          <div className="flex items-center gap-3 rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-4 text-emerald-100 shadow-[0_0_15px_rgba(16,185,129,0.15)]">
            <CheckCircle2 className="w-6 h-6 flex-shrink-0 text-emerald-300" />
            <div>
              <div className="font-bold text-emerald-200">
                {t("Η αγγελία δημοσιεύτηκε με επιτυχία", "✓ განცხადება წარმატებით გამოქვეყნდა")}
              </div>
              <div className="text-xs text-emerald-100/80 mt-0.5 flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" />
                {t("Ανακατεύθυνση...", "გადამისამართება...")}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pb-8">
          <Button variant="outline" size="lg" className="sm:w-auto" onClick={() => setLocation("/")}>
            {t("Ακύρωση", "გაუქმება")}
          </Button>
          <Button size="lg" onClick={handleSubmit}
            disabled={createListing.isPending || upload.isUploading}
            className="bg-primary text-black hover:bg-primary/90 px-8 font-bold shadow-[0_0_15px_rgba(212,168,67,0.25)] gap-2">
            {createListing.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {createListing.isPending
              ? t("Δημοσίευση...", "ქვეყნდება...")
              : t("Δημοσίευση", "გამოქვეყნება")}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium block">{label}</label>
      {children}
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  );
}

function PromoOption({ checked, onSelect, title, subtitle, price, highlight }: {
  checked: boolean; onSelect: () => void; title: string; subtitle: string; price: string; highlight?: boolean;
}) {
  const border = checked
    ? "border-primary bg-primary/10 shadow-[0_0_15px_rgba(212,168,67,0.2)]"
    : highlight ? "border-primary/40 bg-primary/5" : "border-border bg-background";
  return (
    <label className={`flex items-start gap-3 sm:gap-4 p-4 rounded-xl border cursor-pointer transition-colors ${border}`}>
      <input type="radio" checked={checked} onChange={onSelect} className="mt-1 w-4 h-4 accent-primary" />
      <div className="flex-1 min-w-0">
        <div className="font-bold text-sm sm:text-base">{title}</div>
        <div className="text-xs sm:text-sm text-muted-foreground">{subtitle}</div>
      </div>
      <div className="font-bold whitespace-nowrap">{price}</div>
    </label>
  );
}

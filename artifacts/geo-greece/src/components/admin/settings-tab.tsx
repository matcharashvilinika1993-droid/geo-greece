import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetAdminSettings,
  useUpdateAdminSetting,
  getGetAdminSettingsQueryKey,
  getGetPublicSettingsQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Loader2, Save, Crown, Globe, Wrench, Megaphone } from "lucide-react";
import { useLanguage } from "@/lib/language-context";

type SiteMeta = { siteName: string; tagline?: string; supportEmail?: string; defaultLanguage: string };
type VipPrice = { amount: number; currency: string };
type Maint = { enabled: boolean; message?: string };
type Announcement = { active: boolean; message: string; severity: "info" | "warning" | "critical"; updatedAt?: string } | null;

export function SettingsTab() {
  const qc = useQueryClient();
  const { data: settings, isLoading } = useGetAdminSettings({
    query: { queryKey: getGetAdminSettingsQueryKey() },
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: getGetAdminSettingsQueryKey() });
    qc.invalidateQueries({ queryKey: getGetPublicSettingsQueryKey() });
  };
  const save = useUpdateAdminSetting({ mutation: { onSuccess: invalidate } });

  if (isLoading || !settings) {
    return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <SiteMetaCard meta={settings["site_meta"] as SiteMeta} onSave={(v) => save.mutate({ key: "site_meta", data: v })} pending={save.isPending} />
      <VipPriceCard vip={settings["vip_price"] as VipPrice} onSave={(v) => save.mutate({ key: "vip_price", data: v })} pending={save.isPending} />
      <MaintenanceCard maint={settings["maintenance_mode"] as Maint} onSave={(v) => save.mutate({ key: "maintenance_mode", data: v })} pending={save.isPending} />
      <AnnouncementCard ann={settings["announcement"] as Announcement} onSave={(v) => save.mutate({ key: "announcement", data: v ?? { active: false, message: "", severity: "info" } })} pending={save.isPending} />
    </div>
  );
}

function SectionCard({ icon: Icon, title, description, children, accent }: { icon: React.ElementType; title: string; description: string; children: React.ReactNode; accent?: "danger" | "warn" | "default" }) {
  const border = accent === "danger" ? "border-red-500/40" : accent === "warn" ? "border-amber-500/40" : "border-primary/20";
  return (
    <Card className={`bg-card ${border}`}>
      <CardHeader>
        <CardTitle className="text-base text-primary flex items-center gap-2"><Icon className="w-4 h-4" /> {title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

function SiteMetaCard({ meta, onSave, pending }: { meta: SiteMeta; onSave: (v: SiteMeta) => void; pending: boolean }) {
  const { t } = useLanguage();
  const [form, setForm] = useState(meta);
  useEffect(() => setForm(meta), [meta]);
  return (
    <SectionCard icon={Globe} title={t("Μεταδεδομένα ιστότοπου", "საიტის მეტამონაცემები")} description={t("Επωνυμία, επικοινωνία υποστήριξης και προεπιλεγμένη γλώσσα.", "ბრენდინგი, მხარდაჭერის კონტაქტი და ნაგულისხმევი ენა.")}>
      <Field label={t("Όνομα ιστότοπου", "საიტის სახელი")}><Input value={form.siteName} onChange={(e) => setForm({ ...form, siteName: e.target.value })} className="bg-secondary/50 border-primary/20" /></Field>
      <Field label={t("Σύνθημα", "სლოგანი")}><Input value={form.tagline ?? ""} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className="bg-secondary/50 border-primary/20" /></Field>
      <Field label={t("Email υποστήριξης", "მხარდაჭერის ელფოსტა")}><Input type="email" value={form.supportEmail ?? ""} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} className="bg-secondary/50 border-primary/20" /></Field>
      <Field label={t("Προεπιλεγμένη γλώσσα", "ნაგულისხმევი ენა")}>
        <Select value={form.defaultLanguage} onValueChange={(v) => setForm({ ...form, defaultLanguage: v })}>
          <SelectTrigger className="bg-secondary/50 border-primary/20"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="el">Ελληνικά (Greek)</SelectItem>
            <SelectItem value="ka">ქართული (Georgian)</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <SaveButton onClick={() => onSave(form)} pending={pending} />
    </SectionCard>
  );
}

function VipPriceCard({ vip, onSave, pending }: { vip: VipPrice; onSave: (v: VipPrice) => void; pending: boolean }) {
  const { t } = useLanguage();
  const [form, setForm] = useState(vip);
  useEffect(() => setForm(vip), [vip]);
  return (
    <SectionCard icon={Crown} title={t("Τιμή αγγελίας VIP", "VIP განცხადების ფასი")} description={t("Ορίζει το τέλος που εμφανίζεται στη σελίδα δημοσίευσης όταν οι χρήστες επιλέγουν προβολή VIP.", "ადგენს საფასურს, რომელიც ჩანს განცხადების გვერდზე VIP პრომოუშენის არჩევისას.")}>
      <div className="rounded-lg bg-primary/10 border border-primary/30 p-4">
        <div className="text-xs uppercase tracking-wider text-primary mb-1">{t("Τρέχουσα τιμή", "მიმდინარე ფასი")}</div>
        <div className="text-3xl font-bold text-primary">{new Intl.NumberFormat("en-EU", { style: "currency", currency: vip.currency }).format(vip.amount)}</div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("Ποσό", "თანხა")}><Input type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} className="bg-secondary/50 border-primary/20" /></Field>
        <Field label={t("Νόμισμα", "ვალუტა")}>
          <Select value={form.currency} onValueChange={(v) => setForm({ ...form, currency: v })}>
            <SelectTrigger className="bg-secondary/50 border-primary/20"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="EUR">EUR</SelectItem>
              <SelectItem value="USD">USD</SelectItem>
              <SelectItem value="GEL">GEL</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>
      <SaveButton onClick={() => onSave({ amount: Number(form.amount), currency: form.currency })} pending={pending} />
    </SectionCard>
  );
}

function MaintenanceCard({ maint, onSave, pending }: { maint: Maint; onSave: (v: Maint) => void; pending: boolean }) {
  const { t } = useLanguage();
  const [form, setForm] = useState(maint);
  useEffect(() => setForm(maint), [maint]);
  return (
    <SectionCard icon={Wrench} title={t("Λειτουργία συντήρησης", "ტექნიკური რეჟიმი")} description={t("Θέτει τον δημόσιο ιστότοπο εκτός λειτουργίας. Οι σελίδες διαχείρισης παραμένουν προσβάσιμες.", "გამორთავს საჯარო საიტს. ადმინ გვერდები ხელმისაწვდომი რჩება.")} accent={form.enabled ? "danger" : "default"}>
      <div className="flex items-center justify-between rounded-lg bg-secondary/40 border border-border p-4">
        <div>
          <div className="font-medium">{form.enabled ? t("Η λειτουργία συντήρησης είναι ΕΝΕΡΓΗ", "ტექნიკური რეჟიმი ჩართულია") : t("Η λειτουργία συντήρησης είναι ΑΝΕΝΕΡΓΗ", "ტექნიკური რეჟიმი გამორთულია")}</div>
          <div className="text-xs text-muted-foreground">{form.enabled ? t("Οι επισκέπτες βλέπουν ένα banner 503.", "ვიზიტორები ხედავენ 503 ბანერს.") : t("Οι επισκέπτες περιηγούνται κανονικά.", "ვიზიტორები ნორმალურად ათვალიერებენ.")}</div>
        </div>
        <Switch checked={form.enabled} onCheckedChange={(v) => setForm({ ...form, enabled: v })} />
      </div>
      <Field label={t("Μήνυμα προς τους επισκέπτες", "ვიზიტორებისთვის ნაჩვენები შეტყობინება")}>
        <Textarea value={form.message ?? ""} onChange={(e) => setForm({ ...form, message: e.target.value })} rows={2} className="bg-secondary/50 border-primary/20" />
      </Field>
      <SaveButton onClick={() => onSave(form)} pending={pending} />
    </SectionCard>
  );
}

function AnnouncementCard({ ann, onSave, pending }: { ann: Announcement; onSave: (v: Announcement) => void; pending: boolean }) {
  const { t } = useLanguage();
  const [form, setForm] = useState<NonNullable<Announcement>>(ann ?? { active: false, message: "", severity: "info" });
  useEffect(() => { if (ann) setForm(ann); }, [ann]);
  return (
    <SectionCard icon={Megaphone} title={t("Ανακοίνωση σε όλο τον ιστότοπο", "საიტის მასშტაბის განცხადება")} description={t("Δημοσιεύει ένα banner στην κορυφή του ιστότοπου για κάθε επισκέπτη.", "ათავსებს ბანერს საიტის თავში ყველა ვიზიტორისთვის.")} accent={form.severity === "critical" ? "danger" : form.severity === "warning" ? "warn" : "default"}>
      <div className="flex items-center justify-between rounded-lg bg-secondary/40 border border-border p-4">
        <div className="flex items-center gap-2">
          <div className="font-medium">{t("Ενεργό", "აქტიური")}</div>
          {form.active && <Badge className="bg-primary/20 text-primary border-primary/40">LIVE</Badge>}
        </div>
        <Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} />
      </div>
      <Field label={t("Σοβαρότητα", "მნიშვნელობა")}>
        <Select value={form.severity} onValueChange={(v) => setForm({ ...form, severity: v as typeof form.severity })}>
          <SelectTrigger className="bg-secondary/50 border-primary/20"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="info">{t("Πληροφορία (χρυσό)", "ინფო (ოქროსფერი)")}</SelectItem>
            <SelectItem value="warning">{t("Προειδοποίηση (κεχριμπάρι)", "გაფრთხილება (ქარვისფერი)")}</SelectItem>
            <SelectItem value="critical">{t("Κρίσιμο (κόκκινο)", "კრიტიკული (წითელი)")}</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <Field label={t("Μήνυμα", "შეტყობინება")}><Textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} rows={3} className="bg-secondary/50 border-primary/20" placeholder={t("π.χ. Νέα υπηρεσία shopper ξεκινά αυτό το Σαββατοκύριακο!", "მაგ. ახალი შოპერ სერვისი ამ შაბათ-კვირას იწყება!")} /></Field>
      {form.updatedAt && <p className="text-xs text-muted-foreground">{t("Τελευταία ενημέρωση", "ბოლო განახლება")}: {new Date(form.updatedAt).toLocaleString()}</p>}
      <SaveButton onClick={() => onSave(form)} pending={pending} disabled={form.active && !form.message.trim()} />
    </SectionCard>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function SaveButton({ onClick, pending, disabled }: { onClick: () => void; pending: boolean; disabled?: boolean }) {
  const { t } = useLanguage();
  return (
    <Button className="bg-gradient-to-r from-primary to-primary/80 text-black font-semibold gap-2 w-full" onClick={onClick} disabled={pending || disabled}>
      <Save className="w-4 h-4" /> {pending ? t("Αποθήκευση…", "ინახება…") : t("Αποθήκευση αλλαγών", "ცვლილებების შენახვა")}
    </Button>
  );
}

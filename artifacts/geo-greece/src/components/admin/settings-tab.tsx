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
  const [form, setForm] = useState(meta);
  useEffect(() => setForm(meta), [meta]);
  return (
    <SectionCard icon={Globe} title="Site metadata" description="Branding, support contact and default site language.">
      <Field label="Site name"><Input value={form.siteName} onChange={(e) => setForm({ ...form, siteName: e.target.value })} className="bg-secondary/50 border-primary/20" /></Field>
      <Field label="Tagline"><Input value={form.tagline ?? ""} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className="bg-secondary/50 border-primary/20" /></Field>
      <Field label="Support email"><Input type="email" value={form.supportEmail ?? ""} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} className="bg-secondary/50 border-primary/20" /></Field>
      <Field label="Default language">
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
  const [form, setForm] = useState(vip);
  useEffect(() => setForm(vip), [vip]);
  return (
    <SectionCard icon={Crown} title="VIP listing price" description="Sets the fee shown on the post-listing page when users pick VIP promotion.">
      <div className="rounded-lg bg-primary/10 border border-primary/30 p-4">
        <div className="text-xs uppercase tracking-wider text-primary mb-1">Currently advertised</div>
        <div className="text-3xl font-bold text-primary">{new Intl.NumberFormat("en-EU", { style: "currency", currency: vip.currency }).format(vip.amount)}</div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Amount"><Input type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} className="bg-secondary/50 border-primary/20" /></Field>
        <Field label="Currency">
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
  const [form, setForm] = useState(maint);
  useEffect(() => setForm(maint), [maint]);
  return (
    <SectionCard icon={Wrench} title="Maintenance mode" description="Take the public site offline. Admin pages stay reachable." accent={form.enabled ? "danger" : "default"}>
      <div className="flex items-center justify-between rounded-lg bg-secondary/40 border border-border p-4">
        <div>
          <div className="font-medium">{form.enabled ? "Maintenance mode is ON" : "Maintenance mode is OFF"}</div>
          <div className="text-xs text-muted-foreground">{form.enabled ? "Visitors see a 503 banner." : "Visitors browse normally."}</div>
        </div>
        <Switch checked={form.enabled} onCheckedChange={(v) => setForm({ ...form, enabled: v })} />
      </div>
      <Field label="Message shown to visitors">
        <Textarea value={form.message ?? ""} onChange={(e) => setForm({ ...form, message: e.target.value })} rows={2} className="bg-secondary/50 border-primary/20" />
      </Field>
      <SaveButton onClick={() => onSave(form)} pending={pending} />
    </SectionCard>
  );
}

function AnnouncementCard({ ann, onSave, pending }: { ann: Announcement; onSave: (v: Announcement) => void; pending: boolean }) {
  const [form, setForm] = useState<NonNullable<Announcement>>(ann ?? { active: false, message: "", severity: "info" });
  useEffect(() => { if (ann) setForm(ann); }, [ann]);
  return (
    <SectionCard icon={Megaphone} title="Site-wide announcement" description="Posts a top-of-site banner for every visitor." accent={form.severity === "critical" ? "danger" : form.severity === "warning" ? "warn" : "default"}>
      <div className="flex items-center justify-between rounded-lg bg-secondary/40 border border-border p-4">
        <div className="flex items-center gap-2">
          <div className="font-medium">Active</div>
          {form.active && <Badge className="bg-primary/20 text-primary border-primary/40">LIVE</Badge>}
        </div>
        <Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} />
      </div>
      <Field label="Severity">
        <Select value={form.severity} onValueChange={(v) => setForm({ ...form, severity: v as typeof form.severity })}>
          <SelectTrigger className="bg-secondary/50 border-primary/20"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="info">Info (gold)</SelectItem>
            <SelectItem value="warning">Warning (amber)</SelectItem>
            <SelectItem value="critical">Critical (red)</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <Field label="Message"><Textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} rows={3} className="bg-secondary/50 border-primary/20" placeholder="e.g. New shopper service launching this weekend!" /></Field>
      {form.updatedAt && <p className="text-xs text-muted-foreground">Last updated: {new Date(form.updatedAt).toLocaleString()}</p>}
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
  return (
    <Button className="bg-gradient-to-r from-primary to-primary/80 text-black font-semibold gap-2 w-full" onClick={onClick} disabled={pending || disabled}>
      <Save className="w-4 h-4" /> {pending ? "Saving…" : "Save changes"}
    </Button>
  );
}

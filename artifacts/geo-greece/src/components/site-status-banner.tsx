import { useGetPublicSettings, getGetPublicSettingsQueryKey } from "@workspace/api-client-react";
import { AlertTriangle, Megaphone, Lock } from "lucide-react";
import { useLanguage } from "@/lib/language-context";

// Sits above the layout. Shows maintenance-mode banner OR active announcement.
// Maintenance applies only to non-admin pages — admins can still navigate.
export function SiteStatusBanner() {
  const { t } = useLanguage();
  const { data } = useGetPublicSettings({ query: { queryKey: getGetPublicSettingsQueryKey(), refetchInterval: 60_000 } });
  if (!data) return null;
  const isAdminRoute = typeof window !== "undefined" && window.location.pathname.startsWith("/admin");

  if (data.maintenanceMode?.enabled && !isAdminRoute) {
    return (
      <div className="bg-red-950/80 border-b border-red-500/50 text-red-100">
        <div className="container mx-auto px-4 py-3 flex items-center gap-3">
          <Lock className="w-5 h-5 text-red-300 flex-shrink-0" />
          <div className="text-sm">
            <strong className="text-red-200">{t("Λειτουργία συντήρησης:", "ტექნიკური სამუშაოები:")}</strong> {data.maintenanceMode.message ?? t("Είμαστε προσωρινά εκτός λειτουργίας.", "ჩვენ დროებით ხაზგარეშე ვართ.")}
          </div>
        </div>
      </div>
    );
  }

  const ann = data.announcement;
  if (ann?.active && ann?.message) {
    const palette =
      ann.severity === "critical" ? "bg-red-950/70 border-red-500/40 text-red-100"
      : ann.severity === "warning" ? "bg-amber-950/70 border-amber-500/40 text-amber-100"
      : "bg-primary/10 border-primary/40 text-primary";
    const Icon = ann.severity === "critical" ? AlertTriangle : Megaphone;
    return (
      <div className={`border-b ${palette}`}>
        <div className="container mx-auto px-4 py-2.5 flex items-center gap-3">
          <Icon className="w-4 h-4 flex-shrink-0" />
          <div className="text-sm">{ann.message}</div>
        </div>
      </div>
    );
  }
  return null;
}

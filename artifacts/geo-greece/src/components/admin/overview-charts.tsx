import { useGetAnalyticsTraffic, getGetAnalyticsTrafficQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, TrendingUp, Users, Package } from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
  BarChart, Bar,
} from "recharts";

const GOLD = "#d4af37";
const GOLD_SOFT = "#f1d680";
const EMERALD = "#34d399";

export function OverviewCharts() {
  const { data = [], isLoading } = useGetAnalyticsTraffic(
    { days: 14 },
    { query: { queryKey: getGetAnalyticsTrafficQueryKey({ days: 14 }), refetchInterval: 60_000 } },
  );

  if (isLoading) return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  const short = data.map((d) => ({ ...d, label: d.date.slice(5) /* MM-DD */ }));
  const totalVisits = data.reduce((a, d) => a + d.visits, 0);
  const totalSignups = data.reduce((a, d) => a + d.signups, 0);
  const totalListings = data.reduce((a, d) => a + d.listings, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <ChartCard
        title="Daily traffic"
        subtitle={`${totalVisits} unique visits in last 14 days`}
        icon={TrendingUp}
      >
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={short} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
            <defs>
              <linearGradient id="gradVisits" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={GOLD} stopOpacity={0.7} />
                <stop offset="100%" stopColor={GOLD} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
            <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} tickLine={false} />
            <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} allowDecimals={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Area type="monotone" dataKey="visits" stroke={GOLD} strokeWidth={2} fill="url(#gradVisits)" />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="User growth"
        subtitle={`${totalSignups} new signups in last 14 days`}
        icon={Users}
      >
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={short} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
            <defs>
              <linearGradient id="gradSignups" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={EMERALD} stopOpacity={0.7} />
                <stop offset="100%" stopColor={EMERALD} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
            <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} tickLine={false} />
            <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} allowDecimals={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Area type="monotone" dataKey="signups" stroke={EMERALD} strokeWidth={2} fill="url(#gradSignups)" />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Listings created"
        subtitle={`${totalListings} new listings in last 14 days`}
        icon={Package}
      >
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={short} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
            <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} tickLine={false} />
            <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} allowDecimals={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Bar dataKey="listings" fill={GOLD_SOFT} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <Card className="bg-card border-primary/20 lg:col-span-3">
        <CardHeader>
          <CardTitle className="text-base text-primary">Combined activity</CardTitle>
          <CardDescription>All three metrics overlaid for easy comparison.</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={short} margin={{ top: 5, right: 20, bottom: 0, left: -10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
              <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="visits" stroke={GOLD} fill={GOLD} fillOpacity={0.18} strokeWidth={2} />
              <Area type="monotone" dataKey="signups" stroke={EMERALD} fill={EMERALD} fillOpacity={0.18} strokeWidth={2} />
              <Area type="monotone" dataKey="listings" stroke={GOLD_SOFT} fill={GOLD_SOFT} fillOpacity={0.18} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}

const tooltipStyle = {
  background: "#0f172acc",
  border: "1px solid #d4af3744",
  borderRadius: 8,
  color: "#f8fafc",
  fontSize: 12,
};

function ChartCard({ title, subtitle, icon: Icon, children }: { title: string; subtitle: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <Card className="bg-card border-primary/20">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2 text-primary"><Icon className="w-4 h-4" /> {title}</CardTitle>
        <CardDescription className="text-xs">{subtitle}</CardDescription>
      </CardHeader>
      <CardContent className="pt-2">{children}</CardContent>
    </Card>
  );
}

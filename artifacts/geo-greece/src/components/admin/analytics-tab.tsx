import { useMemo } from "react";
import {
  useGetOnlineVisitors,
  useGetLoginAttempts,
  getGetOnlineVisitorsQueryKey,
  getGetLoginAttemptsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Activity, Wifi, ShieldAlert, Smartphone, Monitor, Loader2, MapPin } from "lucide-react";

function deviceFromUA(ua: string | null | undefined): { kind: "Mobile" | "Tablet" | "Desktop" | "Bot"; browser: string; os: string } {
  if (!ua) return { kind: "Desktop", browser: "—", os: "—" };
  const u = ua.toLowerCase();
  const kind: "Mobile" | "Tablet" | "Desktop" | "Bot" = /bot|spider|crawl|curl/.test(u) ? "Bot" : /ipad|tablet/.test(u) ? "Tablet" : /mobile|iphone|android/.test(u) ? "Mobile" : "Desktop";
  const browser = /edg\//i.test(ua) ? "Edge" : /chrome|crios/i.test(ua) ? "Chrome" : /firefox|fxios/i.test(ua) ? "Firefox" : /safari/i.test(ua) ? "Safari" : "Unknown";
  const os = /windows/i.test(ua) ? "Windows" : /mac os|macintosh/i.test(ua) ? "macOS" : /android/i.test(ua) ? "Android" : /iphone|ipad|ipod/i.test(ua) ? "iOS" : /linux/i.test(ua) ? "Linux" : "—";
  return { kind, browser, os };
}

export function AnalyticsTab() {
  const { data: online = [], isLoading: loadingOnline } = useGetOnlineVisitors({
    query: { queryKey: getGetOnlineVisitorsQueryKey(), refetchInterval: 5_000 },
  });
  const { data: attempts = [], isLoading: loadingAttempts } = useGetLoginAttempts(undefined, {
    query: { queryKey: getGetLoginAttemptsQueryKey(undefined), refetchInterval: 15_000 },
  });

  // Fraud heuristic: cluster login attempts by IP and flag any IP with >=3 failures in window.
  const suspiciousIPs = useMemo(() => {
    const m = new Map<string, { fails: number; success: number; identifiers: Set<string> }>();
    for (const a of attempts) {
      if (!a.ip) continue;
      const e = m.get(a.ip) ?? { fails: 0, success: 0, identifiers: new Set() };
      if (a.success) e.success++; else e.fails++;
      e.identifiers.add(a.identifier);
      m.set(a.ip, e);
    }
    return new Set([...m.entries()].filter(([, v]) => v.fails >= 3).map(([ip]) => ip));
  }, [attempts]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <SummaryTile label="Online now" value={online.length} cls="border-primary/40 text-primary" icon={Wifi} />
        <SummaryTile label="Logged-in admins" value={online.filter((v) => v.userId).length} cls="border-emerald-500/40 text-emerald-300" icon={ShieldAlert} />
        <SummaryTile label="Failed logins (recent)" value={attempts.filter((a) => !a.success).length} cls="border-red-500/40 text-red-300" icon={ShieldAlert} />
        <SummaryTile label="Suspicious IPs" value={suspiciousIPs.size} cls="border-amber-500/40 text-amber-300" icon={Activity} />
      </div>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-base text-primary flex items-center gap-2"><Wifi className="w-4 h-4" /> Live visitor traffic</CardTitle>
          <CardDescription>Sessions seen in the last 90 seconds. Refreshes every 5 seconds.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {loadingOnline ? (
            <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
          ) : online.length === 0 ? (
            <div className="text-center text-muted-foreground py-12 text-sm">No active visitors right now.</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Session</TableHead>
                    <TableHead>Current page</TableHead>
                    <TableHead>IP</TableHead>
                    <TableHead>Device</TableHead>
                    <TableHead>First seen</TableHead>
                    <TableHead>Last seen</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {online.map((v) => {
                    const d = deviceFromUA(v.userAgent);
                    const susp = v.ip && suspiciousIPs.has(v.ip);
                    return (
                      <TableRow key={v.id ?? v.sessionKey} className="hover:bg-primary/5">
                        <TableCell className="font-mono text-xs">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                            <span className="truncate max-w-[120px]">{v.sessionKey}</span>
                            {v.userId && <Badge variant="outline" className="border-primary/40 text-primary text-[10px]">user #{v.userId}</Badge>}
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{v.path ?? "—"}</TableCell>
                        <TableCell className="text-xs flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-muted-foreground" /> {v.ip ?? "—"}
                          {susp && <Badge variant="outline" className="border-red-500/40 text-red-300 text-[10px] ml-2">SUSPECT</Badge>}
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="flex items-center gap-1.5">
                            {d.kind === "Mobile" || d.kind === "Tablet" ? <Smartphone className="w-3 h-3" /> : <Monitor className="w-3 h-3" />}
                            <span>{d.browser} · {d.os}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{new Date(v.firstSeen).toLocaleTimeString()}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{new Date(v.lastSeen).toLocaleTimeString()}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-base text-primary flex items-center gap-2"><ShieldAlert className="w-4 h-4" /> Suspicious login history</CardTitle>
          <CardDescription>Every admin login attempt — success and failure — with IP and device fingerprint.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {loadingAttempts ? (
            <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
          ) : attempts.length === 0 ? (
            <div className="text-center text-muted-foreground py-12 text-sm">No login attempts logged yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>Identifier</TableHead>
                    <TableHead>IP</TableHead>
                    <TableHead>Result</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Device</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attempts.map((a) => {
                    const d = deviceFromUA(a.userAgent);
                    const susp = a.ip && suspiciousIPs.has(a.ip);
                    return (
                      <TableRow key={a.id} className="hover:bg-primary/5">
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{new Date(a.createdAt).toLocaleString()}</TableCell>
                        <TableCell className="font-mono text-xs">{a.identifier}</TableCell>
                        <TableCell className="font-mono text-xs">
                          {a.ip ?? "—"}
                          {susp && <Badge variant="outline" className="border-red-500/40 text-red-300 text-[10px] ml-2">SUSPECT</Badge>}
                        </TableCell>
                        <TableCell>
                          {a.success
                            ? <Badge variant="outline" className="border-emerald-500/40 text-emerald-300">SUCCESS</Badge>
                            : <Badge variant="outline" className="border-red-500/40 text-red-300">FAILED</Badge>}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{a.reason ?? "—"}</TableCell>
                        <TableCell className="text-xs">{d.browser} · {d.os}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SummaryTile({ label, value, cls, icon: Icon }: { label: string; value: number; cls: string; icon: React.ElementType }) {
  return (
    <Card className={`bg-card ${cls}`}>
      <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-xs uppercase tracking-wider">{label}</CardTitle>
        <Icon className="w-4 h-4 opacity-70" />
      </CardHeader>
      <CardContent><div className="text-2xl font-bold">{value}</div></CardContent>
    </Card>
  );
}

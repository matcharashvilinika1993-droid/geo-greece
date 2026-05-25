import { useState, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetAdminReports,
  useUpdateAdminReport,
  useDeleteAdminReport,
  useUpdateAdminUser,
  useDeleteAdminListing,
  getGetAdminReportsQueryKey,
  getGetAdminUsersQueryKey,
  getGetAdminListingsQueryKey,
} from "@workspace/api-client-react";
import type { Report } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import {
  Flag,
  Search,
  MoreVertical,
  CheckCircle2,
  XCircle,
  Trash2,
  AlertTriangle,
  ShieldAlert,
  MessageSquareWarning,
  User as UserIcon,
  Package,
  Loader2,
} from "lucide-react";

type Status = "pending" | "resolved" | "dismissed";
type TargetType = "user" | "listing" | "message";

function formatTime(ts: string | null | undefined): string {
  if (!ts) return "";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString();
}

function statusBadge(s: Status) {
  if (s === "pending") return <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/40">Pending</Badge>;
  if (s === "resolved") return <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/40">Resolved</Badge>;
  return <Badge className="bg-zinc-500/20 text-zinc-300 border-zinc-500/40">Dismissed</Badge>;
}

function targetIcon(t: TargetType) {
  if (t === "user") return <UserIcon className="w-3.5 h-3.5" />;
  if (t === "listing") return <Package className="w-3.5 h-3.5" />;
  return <MessageSquareWarning className="w-3.5 h-3.5" />;
}

export function ReportsTab() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | Status>("all");
  const [targetType, setTargetType] = useState<"all" | TargetType>("all");
  const [viewing, setViewing] = useState<Report | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Report | null>(null);

  const params = useMemo(() => ({
    status: status === "all" ? undefined : status,
    targetType: targetType === "all" ? undefined : targetType,
    limit: 200,
  }), [status, targetType]);

  const { data: reports = [], isLoading } = useGetAdminReports(params, {
    query: { queryKey: getGetAdminReportsQueryKey(params), refetchInterval: 20_000 },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter((r) =>
      r.reason.toLowerCase().includes(q) ||
      (r.description ?? "").toLowerCase().includes(q) ||
      String(r.targetId).includes(q) ||
      String(r.reporterId).includes(q),
    );
  }, [reports, search]);

  const invalidate = () => qc.invalidateQueries({ queryKey: getGetAdminReportsQueryKey() });

  const updateReport = useUpdateAdminReport({ mutation: { onSuccess: invalidate } });
  const deleteReport = useDeleteAdminReport({
    mutation: {
      onSuccess: () => {
        invalidate();
        setPendingDelete(null);
      },
    },
  });
  const banUser = useUpdateAdminUser({
    mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getGetAdminUsersQueryKey() }) },
  });
  const deleteListing = useDeleteAdminListing({
    mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getGetAdminListingsQueryKey() }) },
  });

  const summary = useMemo(() => ({
    pending: reports.filter((r) => r.status === "pending").length,
    resolved: reports.filter((r) => r.status === "resolved").length,
    dismissed: reports.filter((r) => r.status === "dismissed").length,
  }), [reports]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-card border-amber-500/30">
          <CardHeader className="pb-2"><CardTitle className="text-sm text-amber-300 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> Pending</CardTitle></CardHeader>
          <CardContent><div className="text-3xl font-bold text-amber-300">{summary.pending}</div></CardContent>
        </Card>
        <Card className="bg-card border-emerald-500/30">
          <CardHeader className="pb-2"><CardTitle className="text-sm text-emerald-300 flex items-center gap-2"><CheckCircle2 className="w-4 h-4" /> Resolved</CardTitle></CardHeader>
          <CardContent><div className="text-3xl font-bold text-emerald-300">{summary.resolved}</div></CardContent>
        </Card>
        <Card className="bg-card border-zinc-500/30">
          <CardHeader className="pb-2"><CardTitle className="text-sm text-zinc-300 flex items-center gap-2"><XCircle className="w-4 h-4" /> Dismissed</CardTitle></CardHeader>
          <CardContent><div className="text-3xl font-bold text-zinc-300">{summary.dismissed}</div></CardContent>
        </Card>
      </div>

      <Card className="bg-card border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2 text-primary"><Flag className="w-4 h-4" /> User reports & spam</CardTitle>
          <div className="flex flex-col md:flex-row gap-3 pt-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search reason, description, IDs…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 bg-secondary/50 border-primary/20" />
            </div>
            <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
              <SelectTrigger className="w-full md:w-44 bg-secondary/50 border-primary/20"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="dismissed">Dismissed</SelectItem>
              </SelectContent>
            </Select>
            <Select value={targetType} onValueChange={(v) => setTargetType(v as typeof targetType)}>
              <SelectTrigger className="w-full md:w-40 bg-secondary/50 border-primary/20"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All targets</SelectItem>
                <SelectItem value="user">Users</SelectItem>
                <SelectItem value="listing">Listings</SelectItem>
                <SelectItem value="message">Messages</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
          ) : filtered.length === 0 ? (
            <div className="text-center text-muted-foreground py-12 text-sm">No reports match your filters.</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">#</TableHead>
                    <TableHead>Target</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Reporter</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right w-20">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((r) => (
                    <TableRow key={r.id} className="hover:bg-primary/5">
                      <TableCell className="font-mono text-xs text-muted-foreground">{r.id}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="gap-1 border-primary/30">
                          {targetIcon(r.targetType)} {r.targetType} #{r.targetId}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-[260px]">
                        <div className="font-medium text-sm truncate">{r.reason}</div>
                        {r.description && <div className="text-xs text-muted-foreground truncate">{r.description}</div>}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">User #{r.reporterId}</TableCell>
                      <TableCell>{statusBadge(r.status)}</TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{formatTime(r.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="hover:bg-primary/10">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuLabel>Report #{r.id}</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => setViewing(r)}>
                              <Flag className="w-4 h-4 mr-2" /> View / add notes
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => updateReport.mutate({ id: r.id, data: { status: "resolved" } })}
                              disabled={r.status === "resolved"}
                            >
                              <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-400" /> Mark resolved
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => updateReport.mutate({ id: r.id, data: { status: "dismissed" } })}
                              disabled={r.status === "dismissed"}
                            >
                              <XCircle className="w-4 h-4 mr-2 text-zinc-400" /> Dismiss
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {r.targetType === "user" && (
                              <>
                                <DropdownMenuItem
                                  onClick={() => banUser.mutate({ id: r.targetId, data: { isChatBanned: true } })}
                                >
                                  <ShieldAlert className="w-4 h-4 mr-2 text-amber-400" /> Restrict chat for user
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="text-red-400 focus:text-red-300"
                                  onClick={() => banUser.mutate({ id: r.targetId, data: { isBanned: true } })}
                                >
                                  <ShieldAlert className="w-4 h-4 mr-2" /> Ban reported user
                                </DropdownMenuItem>
                              </>
                            )}
                            {r.targetType === "listing" && (
                              <DropdownMenuItem
                                className="text-red-400 focus:text-red-300"
                                onClick={() => deleteListing.mutate({ id: r.targetId })}
                              >
                                <Trash2 className="w-4 h-4 mr-2" /> Delete reported listing
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-red-400 focus:text-red-300" onClick={() => setPendingDelete(r)}>
                              <Trash2 className="w-4 h-4 mr-2" /> Delete report
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* View / notes dialog */}
      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-lg">
          {viewing && <ReportEditor report={viewing} onClose={() => setViewing(null)} />}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this report?</AlertDialogTitle>
            <AlertDialogDescription>This permanently removes the report from the moderation log.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={() => pendingDelete && deleteReport.mutate({ id: pendingDelete.id })}
              disabled={deleteReport.isPending}
            >
              {deleteReport.isPending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ReportEditor({ report, onClose }: { report: Report; onClose: () => void }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<Status>(report.status);
  const [notes, setNotes] = useState<string>(report.adminNotes ?? "");

  const updateMutation = useUpdateAdminReport({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetAdminReportsQueryKey() });
        onClose();
      },
    },
  });

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Flag className="w-5 h-5 text-primary" /> Report #{report.id}
        </DialogTitle>
        <DialogDescription>
          Reporter <strong>#{report.reporterId}</strong> → {report.targetType} <strong>#{report.targetId}</strong>
          &nbsp;· {formatTime(report.createdAt)}
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-4 py-2">
        <div>
          <Label className="text-xs text-muted-foreground uppercase">Reason</Label>
          <div className="font-medium">{report.reason}</div>
        </div>
        {report.description && (
          <div>
            <Label className="text-xs text-muted-foreground uppercase">Description</Label>
            <div className="text-sm whitespace-pre-wrap bg-secondary/40 rounded p-2 border border-border">{report.description}</div>
          </div>
        )}
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground uppercase">Status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as Status)}>
            <SelectTrigger className="bg-secondary/50 border-primary/20"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
              <SelectItem value="dismissed">Dismissed</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground uppercase">Admin notes</Label>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Internal notes about the investigation / warning sent / action taken…"
            rows={4}
            className="bg-secondary/50 border-primary/20"
          />
        </div>
        {report.resolvedAt && (
          <div className="text-xs text-muted-foreground">
            Resolved {formatTime(report.resolvedAt)} {report.resolvedBy ? `by admin #${report.resolvedBy}` : ""}
          </div>
        )}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button
          className="bg-gradient-to-r from-primary to-primary/80 text-black font-semibold"
          onClick={() => updateMutation.mutate({ id: report.id, data: { status, adminNotes: notes } })}
          disabled={updateMutation.isPending}
        >
          {updateMutation.isPending ? "Saving…" : "Save"}
        </Button>
      </DialogFooter>
    </>
  );
}

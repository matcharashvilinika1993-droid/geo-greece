import { useState, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetAdminOrders,
  useCreateAdminOrder,
  useAdminReleaseEscrow,
  useAdminRefundEscrow,
  useAdminDisputeOrder,
  useAdminCashVerifyOrder,
  getGetAdminOrdersQueryKey,
} from "@workspace/api-client-react";
import type { Order } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Search, MoreVertical, CheckCircle2, Undo2, AlertTriangle, Banknote, Loader2, Plus, ShieldCheck, Eye, ScrollText,
} from "lucide-react";

type EscrowStatus = "none" | "funds_held" | "item_shipped" | "funds_released" | "refunded" | "disputed" | "cash_verified";
type PaymentMethod = "cash" | "card" | "escrow";

const STATUS_META: Record<EscrowStatus, { label: string; cls: string }> = {
  none: { label: "—", cls: "bg-zinc-500/20 text-zinc-300 border-zinc-500/40" },
  funds_held: { label: "Held", cls: "bg-amber-500/20 text-amber-300 border-amber-500/40" },
  item_shipped: { label: "Shipped", cls: "bg-blue-500/20 text-blue-300 border-blue-500/40" },
  funds_released: { label: "Released", cls: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" },
  refunded: { label: "Refunded", cls: "bg-purple-500/20 text-purple-300 border-purple-500/40" },
  disputed: { label: "Disputed", cls: "bg-red-500/20 text-red-300 border-red-500/40" },
  cash_verified: { label: "Cash verified", cls: "bg-primary/20 text-primary border-primary/40" },
};

function statusBadge(s: string) {
  const meta = STATUS_META[s as EscrowStatus] ?? STATUS_META.none;
  return <Badge variant="outline" className={meta.cls}>{meta.label}</Badge>;
}

function formatMoney(amount: number, currency: string | null | undefined): string {
  try {
    return new Intl.NumberFormat("en-EU", { style: "currency", currency: currency || "EUR" }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency ?? "EUR"}`;
  }
}

function formatTime(ts: string | null | undefined): string {
  if (!ts) return "";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString();
}

export function EscrowTab() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | EscrowStatus>("all");
  const [method, setMethod] = useState<"all" | PaymentMethod>("all");
  const [viewing, setViewing] = useState<Order | null>(null);
  const [actioning, setActioning] = useState<{ order: Order; action: "release" | "refund" | "dispute" | "cash-verify" } | null>(null);

  const { data: orders = [], isLoading } = useGetAdminOrders({
    query: { queryKey: getGetAdminOrdersQueryKey(), refetchInterval: 30_000 },
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: getGetAdminOrdersQueryKey() });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (status !== "all" && o.escrowStatus !== status) return false;
      if (method !== "all" && o.paymentMethod !== method) return false;
      if (!q) return true;
      return (
        String(o.id).includes(q) ||
        (o.buyerName ?? "").toLowerCase().includes(q) ||
        (o.sellerName ?? "").toLowerCase().includes(q) ||
        (o.listingTitle ?? "").toLowerCase().includes(q) ||
        String(o.buyerId).includes(q) ||
        String(o.sellerId).includes(q)
      );
    });
  }, [orders, search, status, method]);

  const summary = useMemo(() => {
    const acc = { held: 0, released: 0, refunded: 0, disputed: 0, cash: 0, total: 0 };
    for (const o of orders) {
      acc.total += o.totalAmount;
      if (o.escrowStatus === "funds_held") acc.held += o.totalAmount;
      else if (o.escrowStatus === "funds_released") acc.released += o.totalAmount;
      else if (o.escrowStatus === "refunded") acc.refunded += o.totalAmount;
      else if (o.escrowStatus === "disputed") acc.disputed += o.totalAmount;
      else if (o.escrowStatus === "cash_verified") acc.cash += o.totalAmount;
    }
    return acc;
  }, [orders]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <SummaryCard label="Held" cls="border-amber-500/30 text-amber-300" value={formatMoney(summary.held, "EUR")} />
        <SummaryCard label="Released" cls="border-emerald-500/30 text-emerald-300" value={formatMoney(summary.released, "EUR")} />
        <SummaryCard label="Refunded" cls="border-purple-500/30 text-purple-300" value={formatMoney(summary.refunded, "EUR")} />
        <SummaryCard label="Disputed" cls="border-red-500/30 text-red-300" value={formatMoney(summary.disputed, "EUR")} />
        <SummaryCard label="Cash logged" cls="border-primary/40 text-primary" value={formatMoney(summary.cash, "EUR")} />
      </div>

      <Card className="bg-card border-border">
        <CardHeader className="pb-3">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <CardTitle className="text-base flex items-center gap-2 text-primary">
              <ShieldCheck className="w-4 h-4" /> Orders & escrow transactions
            </CardTitle>
            <CreateOrderDialog onCreated={invalidate} />
          </div>
          <div className="flex flex-col md:flex-row gap-3 pt-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by buyer / seller / listing / ID…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-secondary/50 border-primary/20"
              />
            </div>
            <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
              <SelectTrigger className="w-full md:w-44 bg-secondary/50 border-primary/20"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="funds_held">Held</SelectItem>
                <SelectItem value="funds_released">Released</SelectItem>
                <SelectItem value="refunded">Refunded</SelectItem>
                <SelectItem value="disputed">Disputed</SelectItem>
                <SelectItem value="cash_verified">Cash verified</SelectItem>
                <SelectItem value="item_shipped">Shipped</SelectItem>
                <SelectItem value="none">None</SelectItem>
              </SelectContent>
            </Select>
            <Select value={method} onValueChange={(v) => setMethod(v as typeof method)}>
              <SelectTrigger className="w-full md:w-40 bg-secondary/50 border-primary/20"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All methods</SelectItem>
                <SelectItem value="escrow">Escrow</SelectItem>
                <SelectItem value="card">Card</SelectItem>
                <SelectItem value="cash">Cash</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
          ) : filtered.length === 0 ? (
            <div className="text-center text-muted-foreground py-12 text-sm">No orders match your filters.</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-14">Tx #</TableHead>
                    <TableHead>Listing</TableHead>
                    <TableHead>Buyer</TableHead>
                    <TableHead>Seller</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right w-20"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((o) => (
                    <TableRow key={o.id} className="hover:bg-primary/5">
                      <TableCell className="font-mono text-xs text-muted-foreground">{o.id}</TableCell>
                      <TableCell className="max-w-[200px] truncate">{o.listingTitle ?? `Listing #${o.listingId}`}</TableCell>
                      <TableCell className="text-sm">{o.buyerName ?? `User #${o.buyerId}`}</TableCell>
                      <TableCell className="text-sm">{o.sellerName ?? `User #${o.sellerId}`}</TableCell>
                      <TableCell className="text-right font-semibold text-primary">{formatMoney(o.totalAmount, o.currency)}</TableCell>
                      <TableCell><Badge variant="outline" className="border-border uppercase text-[10px]">{o.paymentMethod}</Badge></TableCell>
                      <TableCell>{statusBadge(o.escrowStatus)}</TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{formatTime(o.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="hover:bg-primary/10">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuLabel>Order #{o.id}</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => setViewing(o)}>
                              <Eye className="w-4 h-4 mr-2" /> View details
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              disabled={o.escrowStatus === "funds_released"}
                              onClick={() => setActioning({ order: o, action: "release" })}
                            >
                              <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-400" /> Release to seller
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              disabled={o.escrowStatus === "refunded"}
                              onClick={() => setActioning({ order: o, action: "refund" })}
                            >
                              <Undo2 className="w-4 h-4 mr-2 text-purple-400" /> Refund buyer
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              disabled={o.escrowStatus === "disputed"}
                              onClick={() => setActioning({ order: o, action: "dispute" })}
                            >
                              <AlertTriangle className="w-4 h-4 mr-2 text-red-400" /> Open dispute
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              disabled={o.escrowStatus === "cash_verified"}
                              onClick={() => setActioning({ order: o, action: "cash-verify" })}
                            >
                              <Banknote className="w-4 h-4 mr-2 text-primary" /> Log cash payment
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

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-lg">
          {viewing && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><ScrollText className="w-5 h-5 text-primary" /> Order #{viewing.id}</DialogTitle>
                <DialogDescription>{viewing.listingTitle ?? `Listing #${viewing.listingId}`} · {formatTime(viewing.createdAt)}</DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-3 py-2 text-sm">
                <Field label="Buyer">{viewing.buyerName ?? `User #${viewing.buyerId}`}</Field>
                <Field label="Seller">{viewing.sellerName ?? `User #${viewing.sellerId}`}</Field>
                <Field label="Amount"><span className="text-primary font-semibold">{formatMoney(viewing.totalAmount, viewing.currency)}</span></Field>
                <Field label="Method">{viewing.paymentMethod}</Field>
                <Field label="Status">{statusBadge(viewing.escrowStatus)}</Field>
                <Field label="Currency">{viewing.currency}</Field>
              </div>
              {viewing.notes && (
                <div>
                  <Label className="text-xs text-muted-foreground uppercase">Audit log</Label>
                  <pre className="text-xs whitespace-pre-wrap bg-secondary/40 rounded p-2 border border-border font-mono max-h-60 overflow-y-auto">{viewing.notes}</pre>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      <ActionDialog
        open={!!actioning}
        item={actioning}
        onClose={() => setActioning(null)}
        onSuccess={invalidate}
      />
    </div>
  );
}

function SummaryCard({ label, value, cls }: { label: string; value: string; cls: string }) {
  return (
    <Card className={`bg-card ${cls}`}>
      <CardHeader className="pb-2"><CardTitle className="text-xs uppercase tracking-wider">{label}</CardTitle></CardHeader>
      <CardContent><div className="text-xl font-bold">{value}</div></CardContent>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div>{children}</div>
    </div>
  );
}

function ActionDialog({ open, item, onClose, onSuccess }: {
  open: boolean;
  item: { order: Order; action: "release" | "refund" | "dispute" | "cash-verify" } | null;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [notes, setNotes] = useState("");

  const release = useAdminReleaseEscrow({ mutation: { onSuccess: () => { onSuccess(); onClose(); setNotes(""); } } });
  const refund = useAdminRefundEscrow({ mutation: { onSuccess: () => { onSuccess(); onClose(); setNotes(""); } } });
  const dispute = useAdminDisputeOrder({ mutation: { onSuccess: () => { onSuccess(); onClose(); setNotes(""); } } });
  const cash = useAdminCashVerifyOrder({ mutation: { onSuccess: () => { onSuccess(); onClose(); setNotes(""); } } });

  if (!item) return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}><DialogContent /></Dialog>
  );

  const meta = {
    release: { title: "Release funds to seller?", desc: "This marks the escrow as released and funds go to the seller. Cannot be undone here.", btn: "Release funds", cls: "bg-emerald-600 hover:bg-emerald-700" },
    refund: { title: "Refund buyer?", desc: "This refunds the escrow back to the buyer.", btn: "Refund", cls: "bg-purple-600 hover:bg-purple-700" },
    dispute: { title: "Open dispute on this order?", desc: "Marks the order as disputed for further investigation.", btn: "Open dispute", cls: "bg-red-600 hover:bg-red-700" },
    "cash-verify": { title: "Log cash payment", desc: "Confirm an off-platform / cash-on-hand payment for this order.", btn: "Verify cash payment", cls: "bg-primary hover:bg-primary/90 text-black" },
  }[item.action];

  const handleSubmit = () => {
    const data = { notes: notes.trim() || undefined };
    if (item.action === "release") release.mutate({ id: item.order.id });
    else if (item.action === "refund") refund.mutate({ id: item.order.id, data });
    else if (item.action === "dispute") dispute.mutate({ id: item.order.id, data });
    else cash.mutate({ id: item.order.id, data });
  };

  const isPending = release.isPending || refund.isPending || dispute.isPending || cash.isPending;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{meta.title}</DialogTitle>
          <DialogDescription>{meta.desc}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2 py-2">
          <div className="text-sm text-muted-foreground">
            Order <strong>#{item.order.id}</strong> · {formatMoney(item.order.totalAmount, item.order.currency)} · {item.order.buyerName ?? `Buyer #${item.order.buyerId}`} → {item.order.sellerName ?? `Seller #${item.order.sellerId}`}
          </div>
          {item.action !== "release" && (
            <div>
              <Label htmlFor="action-notes" className="text-xs text-muted-foreground uppercase">Notes (logged to audit trail)</Label>
              <Textarea id="action-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="bg-secondary/50 border-primary/20" />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button className={meta.cls} onClick={handleSubmit} disabled={isPending}>
            {isPending ? "Working…" : meta.btn}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CreateOrderDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    listingId: "",
    buyerId: "",
    sellerId: "",
    totalAmount: "",
    currency: "EUR",
    paymentMethod: "cash" as PaymentMethod,
    listingTitle: "",
    buyerName: "",
    sellerName: "",
    notes: "",
  });

  const create = useCreateAdminOrder({
    mutation: {
      onSuccess: () => {
        setOpen(false);
        setForm({ listingId: "", buyerId: "", sellerId: "", totalAmount: "", currency: "EUR", paymentMethod: "cash", listingTitle: "", buyerName: "", sellerName: "", notes: "" });
        onCreated();
      },
    },
  });

  const handleSubmit = () => {
    create.mutate({
      data: {
        listingId: parseInt(form.listingId, 10),
        buyerId: parseInt(form.buyerId, 10),
        sellerId: parseInt(form.sellerId, 10),
        totalAmount: parseFloat(form.totalAmount),
        currency: form.currency,
        paymentMethod: form.paymentMethod,
        listingTitle: form.listingTitle || undefined,
        buyerName: form.buyerName || undefined,
        sellerName: form.sellerName || undefined,
        notes: form.notes || undefined,
      },
    });
  };

  const ok = form.listingId && form.buyerId && form.sellerId && form.totalAmount;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-gradient-to-r from-primary to-primary/80 text-black font-semibold gap-2">
          <Plus className="w-4 h-4" /> Log manual / cash payment
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Log a manual order</DialogTitle>
          <DialogDescription>Use this for cash-on-hand transactions or off-platform deals you want to record.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3 py-2">
          <Input placeholder="Listing ID *" value={form.listingId} onChange={(e) => setForm({ ...form, listingId: e.target.value })} type="number" className="bg-secondary/50 border-primary/20" />
          <Input placeholder="Amount *" value={form.totalAmount} onChange={(e) => setForm({ ...form, totalAmount: e.target.value })} type="number" step="0.01" className="bg-secondary/50 border-primary/20" />
          <Input placeholder="Buyer ID *" value={form.buyerId} onChange={(e) => setForm({ ...form, buyerId: e.target.value })} type="number" className="bg-secondary/50 border-primary/20" />
          <Input placeholder="Seller ID *" value={form.sellerId} onChange={(e) => setForm({ ...form, sellerId: e.target.value })} type="number" className="bg-secondary/50 border-primary/20" />
          <Input placeholder="Buyer name" value={form.buyerName} onChange={(e) => setForm({ ...form, buyerName: e.target.value })} className="bg-secondary/50 border-primary/20" />
          <Input placeholder="Seller name" value={form.sellerName} onChange={(e) => setForm({ ...form, sellerName: e.target.value })} className="bg-secondary/50 border-primary/20" />
          <Input placeholder="Listing title" value={form.listingTitle} onChange={(e) => setForm({ ...form, listingTitle: e.target.value })} className="bg-secondary/50 border-primary/20 col-span-2" />
          <Select value={form.paymentMethod} onValueChange={(v) => setForm({ ...form, paymentMethod: v as PaymentMethod })}>
            <SelectTrigger className="bg-secondary/50 border-primary/20"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="cash">Cash (auto-verified)</SelectItem>
              <SelectItem value="escrow">Escrow (funds held)</SelectItem>
              <SelectItem value="card">Card</SelectItem>
            </SelectContent>
          </Select>
          <Input placeholder="Currency" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="bg-secondary/50 border-primary/20" />
          <Textarea placeholder="Notes (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} className="col-span-2 bg-secondary/50 border-primary/20" />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button className="bg-gradient-to-r from-primary to-primary/80 text-black font-semibold" onClick={handleSubmit} disabled={!ok || create.isPending}>
            {create.isPending ? "Creating…" : "Create order"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

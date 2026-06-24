import { useState, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetAdminListings,
  useUpdateAdminListing,
  useDeleteAdminListing,
  useGetCategories,
  getGetAdminListingsQueryKey,
} from "@workspace/api-client-react";
import type { Listing } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import {
  Search,
  MoreVertical,
  Check,
  X,
  Trash2,
  Edit3,
  Crown,
  Sparkles,
  Rocket,
  Loader2,
  AlertTriangle,
} from "lucide-react";

type ListingStatus = "pending" | "approved" | "rejected" | "suspicious";

export function ListingsTab() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | ListingStatus>("all");
  const [category, setCategory] = useState<string>("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [editing, setEditing] = useState<Listing | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Listing | null>(null);

  const { data: categories = [] } = useGetCategories();

  const queryParams = useMemo(() => ({
    search: search.trim() || undefined,
    status: status === "all" ? undefined : status,
    category: category === "all" ? undefined : category,
    minPrice: minPrice ? Number(minPrice) : undefined,
    maxPrice: maxPrice ? Number(maxPrice) : undefined,
    limit: 200,
  }), [search, status, category, minPrice, maxPrice]);

  const { data: listings = [], isLoading } = useGetAdminListings(queryParams, {
    query: {
      queryKey: getGetAdminListingsQueryKey(queryParams),
      refetchOnWindowFocus: true,
    },
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: getGetAdminListingsQueryKey() });

  const updateMutation = useUpdateAdminListing({ mutation: { onSuccess: () => invalidate() } });
  const deleteMutation = useDeleteAdminListing({
    mutation: {
      onSuccess: () => {
        invalidate();
        setPendingDelete(null);
      },
    },
  });

  const setStatusFor = (l: Listing, newStatus: ListingStatus) => {
    updateMutation.mutate({ id: l.id, data: { status: newStatus } });
  };
  const setTypeFor = (l: Listing, type: "regular" | "top" | "vip") => {
    updateMutation.mutate({ id: l.id, data: { listingType: type } });
  };
  const toggleFeatured = (l: Listing) => {
    updateMutation.mutate({ id: l.id, data: { isFeatured: !l.isFeatured } });
  };

  return (
    <Card className="bg-card/60 border-primary/15">
      <CardHeader className="space-y-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <CardTitle className="text-xl">Listings Moderation</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {listings.length} {listings.length === 1 ? "listing" : "listings"}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by title…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-secondary/50 border-primary/20"
            />
          </div>
          <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
            <SelectTrigger className="bg-secondary/50 border-primary/20">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="suspicious">Suspicious</SelectItem>
            </SelectContent>
          </Select>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="bg-secondary/50 border-primary/20">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex gap-2">
            <Input
              type="number"
              placeholder="Min €"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="bg-secondary/50 border-primary/20"
            />
            <Input
              type="number"
              placeholder="Max €"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="bg-secondary/50 border-primary/20"
            />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : listings.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">No listings match your filters.</div>
        ) : (
          <div className="rounded-lg border border-primary/10 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-primary/10 hover:bg-transparent">
                  <TableHead>Listing</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Posted</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {listings.map((l) => (
                  <TableRow key={l.id} className="border-primary/10">
                    <TableCell>
                      <div className="flex items-center gap-3 max-w-xs">
                        {l.imageUrl ? (
                          <img src={l.imageUrl} alt="" className="w-10 h-10 rounded-md object-cover border border-primary/20" />
                        ) : (
                          <div className="w-10 h-10 rounded-md bg-secondary border border-primary/10" />
                        )}
                        <div className="min-w-0">
                          <div className="font-medium truncate">{l.title}</div>
                          <div className="text-xs text-muted-foreground truncate">
                            {l.userName ?? "Unknown"} · {l.city}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{l.category}</TableCell>
                    <TableCell className="font-medium">
                      {l.price != null ? `${l.currency} ${l.price.toLocaleString()}` : "—"}
                    </TableCell>
                    <TableCell>
                      <TypeBadge type={l.listingType} featured={l.isFeatured} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={l.status ?? "approved"} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(l.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {l.status === "pending" && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-green-700/50 text-green-300 hover:bg-green-950/30 h-8"
                              onClick={() => setStatusFor(l, "approved")}
                            >
                              <Check className="w-3.5 h-3.5 mr-1" /> Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-red-800/50 text-red-300 hover:bg-red-950/30 h-8"
                              onClick={() => setStatusFor(l, "rejected")}
                            >
                              <X className="w-3.5 h-3.5 mr-1" /> Reject
                            </Button>
                          </>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="hover:bg-primary/10 hover:text-primary h-8 w-8">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56 bg-card border-primary/20">
                            <DropdownMenuLabel className="text-primary">Moderation</DropdownMenuLabel>
                            <DropdownMenuSeparator className="bg-primary/10" />
                            <DropdownMenuItem onClick={() => setEditing(l)}>
                              <Edit3 className="w-4 h-4 mr-2" /> Edit details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => toggleFeatured(l)}>
                              <Sparkles className="w-4 h-4 mr-2" />
                              {l.isFeatured ? "Remove from featured" : "Feature on homepage"}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setTypeFor(l, l.listingType === "vip" ? "regular" : "vip")}>
                              <Crown className="w-4 h-4 mr-2" />
                              {l.listingType === "vip" ? "Remove VIP" : "Set VIP"}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setTypeFor(l, l.listingType === "top" ? "regular" : "top")}>
                              <Rocket className="w-4 h-4 mr-2" />
                              {l.listingType === "top" ? "Remove boost" : "Boost (TOP)"}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className="bg-primary/10" />
                            <DropdownMenuLabel className="text-muted-foreground text-xs">Status</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => setStatusFor(l, "approved")}>
                              <Check className="w-4 h-4 mr-2" /> Mark approved
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setStatusFor(l, "pending")}>
                              <Loader2 className="w-4 h-4 mr-2" /> Mark pending
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setStatusFor(l, "suspicious")}>
                              <AlertTriangle className="w-4 h-4 mr-2" /> Flag suspicious
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setStatusFor(l, "rejected")}>
                              <X className="w-4 h-4 mr-2" /> Reject listing
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className="bg-primary/10" />
                            <DropdownMenuItem
                              onClick={() => setPendingDelete(l)}
                              className="text-red-400 focus:text-red-400"
                            >
                              <Trash2 className="w-4 h-4 mr-2" /> Delete listing
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      <ListingEditDialog
        listing={editing}
        onClose={() => setEditing(null)}
        onSaved={invalidate}
      />

      <AlertDialog open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent className="bg-card border-primary/30">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this listing?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong className="text-foreground">{pendingDelete?.title}</strong> will be permanently removed from the marketplace.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => pendingDelete && deleteMutation.mutate({ id: pendingDelete.id })}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleteMutation.isPending ? "Deleting…" : "Delete listing"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; className: string }> = {
    approved: { label: "Approved", className: "bg-green-950/40 text-green-300 border-green-800/50" },
    pending: { label: "Pending", className: "bg-yellow-950/40 text-yellow-300 border-yellow-800/50" },
    rejected: { label: "Rejected", className: "bg-red-950/40 text-red-300 border-red-800/50" },
    suspicious: { label: "Suspicious", className: "bg-orange-950/40 text-orange-300 border-orange-800/50" },
  };
  const cfg = map[status] ?? map.approved;
  return <Badge variant="outline" className={cfg.className}>{cfg.label}</Badge>;
}

function TypeBadge({ type, featured }: { type: string; featured?: boolean }) {
  return (
    <div className="flex gap-1 flex-wrap">
      {type === "vip" && (
        <Badge className="bg-gradient-to-r from-primary/30 to-primary/10 text-primary border border-primary/50 gap-1">
          <Crown className="w-3 h-3" /> VIP
        </Badge>
      )}
      {type === "top" && (
        <Badge className="bg-blue-950/40 text-blue-300 border border-blue-800/50 gap-1">
          <Rocket className="w-3 h-3" /> TOP
        </Badge>
      )}
      {type === "regular" && (
        <Badge variant="outline" className="text-muted-foreground">Regular</Badge>
      )}
      {featured && (
        <Badge className="bg-purple-950/40 text-purple-300 border border-purple-700/50 gap-1">
          <Sparkles className="w-3 h-3" /> Featured
        </Badge>
      )}
    </div>
  );
}

function ListingEditDialog({
  listing, onClose, onSaved,
}: {
  listing: Listing | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [status, setStatus] = useState<ListingStatus>("approved");
  const [type, setType] = useState<"regular" | "top" | "vip">("regular");
  const [featured, setFeatured] = useState(false);
  const [initialized, setInitialized] = useState(false);

  if (listing && !initialized) {
    setStatus((listing.status ?? "approved") as ListingStatus);
    setType((listing.listingType ?? "regular") as typeof type);
    setFeatured(listing.isFeatured ?? false);
    setInitialized(true);
  }

  const updateMutation = useUpdateAdminListing({
    mutation: {
      onSuccess: () => {
        onSaved();
        handleClose();
      },
    },
  });

  const handleClose = () => {
    setInitialized(false);
    onClose();
  };

  const handleSave = () => {
    if (!listing) return;
    updateMutation.mutate({
      id: listing.id,
      data: { status, listingType: type, isFeatured: featured },
    });
  };

  return (
    <Dialog open={!!listing} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-lg bg-card border-primary/30">
        {listing && (
          <>
            <DialogHeader>
              <DialogTitle className="truncate">{listing.title}</DialogTitle>
              <DialogDescription>
                {listing.category} · {listing.city} · ID #{listing.id}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">Moderation status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as ListingStatus)}>
                  <SelectTrigger className="bg-secondary/50 border-primary/20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending review</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="suspicious">Suspicious (flag)</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">Promotion tier</Label>
                <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
                  <SelectTrigger className="bg-secondary/50 border-primary/20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="regular">Regular</SelectItem>
                    <SelectItem value="top">TOP (boosted)</SelectItem>
                    <SelectItem value="vip">VIP (gold glow)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between gap-3 p-3 rounded-lg border border-primary/10 bg-secondary/30">
                <div>
                  <div className="text-sm font-medium">Feature on homepage</div>
                  <div className="text-xs text-muted-foreground">Pinned to the top of public listings</div>
                </div>
                <Switch checked={featured} onCheckedChange={setFeatured} />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={handleClose} className="border-primary/20">Cancel</Button>
              <Button
                onClick={handleSave}
                disabled={updateMutation.isPending}
                className="bg-gradient-to-r from-primary to-primary/80 text-black font-semibold hover:opacity-90"
              >
                {updateMutation.isPending ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving…</>
                ) : "Save changes"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

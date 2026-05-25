import { useState, useEffect, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetAdminBanners,
  useCreateAdminBanner,
  useUpdateAdminBanner,
  useDeleteAdminBanner,
  useGetCategoryOrder,
  useUpdateCategoryOrder,
  useGetCategories,
  getGetAdminBannersQueryKey,
  getGetCategoryOrderQueryKey,
  getGetCategoriesQueryKey,
} from "@workspace/api-client-react";
import type { Banner, Category } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Image as ImageIcon, Plus, Trash2, Edit3, Loader2, GripVertical, ArrowUp, ArrowDown, Save, LayoutGrid, ExternalLink,
} from "lucide-react";

const ZONES = ["home_top", "home_middle", "home_bottom", "sidebar", "category_top"];

export function ContentTab() {
  return (
    <Tabs defaultValue="banners" className="w-full">
      <TabsList className="bg-secondary/50 p-1 mb-6">
        <TabsTrigger value="banners" className="gap-2"><ImageIcon className="w-4 h-4" /> Banners & sliders</TabsTrigger>
        <TabsTrigger value="categories" className="gap-2"><LayoutGrid className="w-4 h-4" /> Homepage categories</TabsTrigger>
      </TabsList>
      <TabsContent value="banners"><BannersSection /></TabsContent>
      <TabsContent value="categories"><CategoriesOrderSection /></TabsContent>
    </Tabs>
  );
}

function BannersSection() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Banner | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Banner | null>(null);

  const { data: banners = [], isLoading } = useGetAdminBanners({
    query: { queryKey: getGetAdminBannersQueryKey(), refetchInterval: 30_000 },
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: getGetAdminBannersQueryKey() });

  const toggleMutation = useUpdateAdminBanner({ mutation: { onSuccess: invalidate } });
  const deleteMutation = useDeleteAdminBanner({
    mutation: { onSuccess: () => { invalidate(); setPendingDelete(null); } },
  });

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <CardTitle className="text-base text-primary flex items-center gap-2"><ImageIcon className="w-4 h-4" /> Homepage banners & sliders</CardTitle>
            <CardDescription>Upload images, set link targets, and choose where each banner appears.</CardDescription>
          </div>
          <BannerDialog
            trigger={<Button className="bg-gradient-to-r from-primary to-primary/80 text-black font-semibold gap-2"><Plus className="w-4 h-4" /> New banner</Button>}
            onSaved={invalidate}
          />
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
        ) : banners.length === 0 ? (
          <div className="text-center text-muted-foreground py-12 text-sm">No banners yet. Click "New banner" to add one.</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-24">Preview</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Zone</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Active</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {banners.map((b) => (
                  <TableRow key={b.id} className="hover:bg-primary/5">
                    <TableCell>
                      <div className="w-20 h-12 rounded overflow-hidden bg-secondary/40 border border-border">
                        {b.imageUrl ? (
                          <img src={b.imageUrl} alt={b.title ?? ""} className="w-full h-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
                        ) : <ImageIcon className="w-5 h-5 text-muted-foreground m-auto mt-3" />}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{b.title ?? <span className="text-muted-foreground italic">Untitled</span>}</TableCell>
                    <TableCell><Badge variant="outline" className="border-primary/30 text-primary text-[10px]">{b.placementZone}</Badge></TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      <a href={b.targetLink} target="_blank" rel="noreferrer" className="text-primary/80 hover:underline inline-flex items-center gap-1 text-xs">
                        {b.targetLink} <ExternalLink className="w-3 h-3" />
                      </a>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={b.isActive}
                        onCheckedChange={(v) => toggleMutation.mutate({ id: b.id, data: { isActive: v } })}
                      />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{b.expiresAt ? new Date(b.expiresAt).toLocaleDateString() : "—"}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="hover:bg-primary/10" onClick={() => setEditing(b)}>
                          <Edit3 className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-red-400 hover:bg-red-950/30 hover:text-red-300" onClick={() => setPendingDelete(b)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      {editing && (
        <BannerDialog
          trigger={null}
          banner={editing}
          open
          onOpenChange={(o) => !o && setEditing(null)}
          onSaved={() => { invalidate(); setEditing(null); }}
        />
      )}

      <AlertDialog open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this banner?</AlertDialogTitle>
            <AlertDialogDescription>This permanently removes the banner. Visitors will no longer see it.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={() => pendingDelete && deleteMutation.mutate({ id: pendingDelete.id })}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

function BannerDialog({
  trigger, banner, open, onOpenChange, onSaved,
}: {
  trigger: React.ReactNode | null;
  banner?: Banner;
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
  onSaved: () => void;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;
  const setOpen = isControlled ? (onOpenChange ?? (() => {})) : setInternalOpen;

  const [form, setForm] = useState({
    imageUrl: banner?.imageUrl ?? "",
    targetLink: banner?.targetLink ?? "",
    title: banner?.title ?? "",
    placementZone: banner?.placementZone ?? "home_top",
    isActive: banner?.isActive ?? true,
    expiresAt: banner?.expiresAt ? new Date(banner.expiresAt).toISOString().slice(0, 10) : "",
  });

  const create = useCreateAdminBanner({ mutation: { onSuccess: () => { onSaved(); setOpen(false); } } });
  const update = useUpdateAdminBanner({ mutation: { onSuccess: () => { onSaved(); setOpen(false); } } });

  const handleSubmit = () => {
    if (banner) {
      // Editing: blank expiry means "clear it" (null), not "no change".
      update.mutate({
        id: banner.id,
        data: {
          imageUrl: form.imageUrl,
          targetLink: form.targetLink,
          title: form.title || undefined,
          placementZone: form.placementZone,
          isActive: form.isActive,
          expiresAt: form.expiresAt ? form.expiresAt : null,
        },
      });
    } else {
      create.mutate({
        data: {
          imageUrl: form.imageUrl,
          targetLink: form.targetLink,
          title: form.title || undefined,
          placementZone: form.placementZone,
          isActive: form.isActive,
          expiresAt: form.expiresAt || undefined,
        },
      });
    }
  };

  const ok = form.imageUrl && form.targetLink;
  const isPending = create.isPending || update.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{banner ? `Edit banner #${banner.id}` : "New banner"}</DialogTitle>
          <DialogDescription>Banners with an active toggle ON and a valid placement zone appear on the homepage.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div>
            <Label className="text-xs uppercase text-muted-foreground">Image URL *</Label>
            <Input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://…" className="bg-secondary/50 border-primary/20" />
            {form.imageUrl && (
              <div className="mt-2 rounded overflow-hidden border border-border bg-secondary/30">
                <img src={form.imageUrl} alt="Preview" className="w-full max-h-32 object-contain" onError={(e) => { (e.currentTarget as HTMLImageElement).style.opacity = "0.3"; }} />
              </div>
            )}
          </div>
          <div>
            <Label className="text-xs uppercase text-muted-foreground">Target link *</Label>
            <Input value={form.targetLink} onChange={(e) => setForm({ ...form, targetLink: e.target.value })} placeholder="/listings/123 or https://…" className="bg-secondary/50 border-primary/20" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs uppercase text-muted-foreground">Title</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-secondary/50 border-primary/20" />
            </div>
            <div>
              <Label className="text-xs uppercase text-muted-foreground">Placement zone</Label>
              <Select value={form.placementZone} onValueChange={(v) => setForm({ ...form, placementZone: v })}>
                <SelectTrigger className="bg-secondary/50 border-primary/20"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ZONES.map((z) => <SelectItem key={z} value={z}>{z}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 items-end">
            <div>
              <Label className="text-xs uppercase text-muted-foreground">Expires on (optional)</Label>
              <Input type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} className="bg-secondary/50 border-primary/20" />
            </div>
            <div className="flex items-center gap-2 pb-2">
              <Switch checked={form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} />
              <Label>Active</Label>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button className="bg-gradient-to-r from-primary to-primary/80 text-black font-semibold" onClick={handleSubmit} disabled={!ok || isPending}>
            {isPending ? "Saving…" : banner ? "Save changes" : "Create banner"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CategoriesOrderSection() {
  const qc = useQueryClient();
  const { data: savedOrder, isLoading: loadingOrder } = useGetCategoryOrder({
    query: { queryKey: getGetCategoryOrderQueryKey() },
  });
  const { data: categories = [], isLoading: loadingCats } = useGetCategories();

  const [draft, setDraft] = useState<string[]>([]);

  // Seed draft from saved order, filling in any new categories at the end.
  useEffect(() => {
    if (loadingOrder || loadingCats) return;
    const allIds = categories.map((c) => c.id);
    const saved = savedOrder?.order ?? [];
    const inSaved = saved.filter((id) => allIds.includes(id));
    const missing = allIds.filter((id) => !inSaved.includes(id));
    setDraft([...inSaved, ...missing]);
  }, [savedOrder, categories, loadingOrder, loadingCats]);

  const byId = useMemo(() => {
    const m = new Map<string, Category>();
    categories.forEach((c) => m.set(c.id, c));
    return m;
  }, [categories]);

  const move = (idx: number, dir: -1 | 1) => {
    const next = [...draft];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setDraft(next);
  };

  const save = useUpdateCategoryOrder({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetCategoryOrderQueryKey() });
        qc.invalidateQueries({ queryKey: getGetCategoriesQueryKey() });
      },
    },
  });

  // Normalized baseline — saved order with any newer categories appended.
  // Used for both "reset" and "is the draft dirty?" so we don't show dirty on first load.
  const baseline = useMemo(() => {
    const allIds = categories.map((c) => c.id);
    const saved = savedOrder?.order ?? [];
    const inSaved = saved.filter((id) => allIds.includes(id));
    const missing = allIds.filter((id) => !inSaved.includes(id));
    return [...inSaved, ...missing];
  }, [savedOrder, categories]);

  const reset = () => setDraft(baseline);

  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline);

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <CardTitle className="text-base text-primary flex items-center gap-2"><LayoutGrid className="w-4 h-4" /> Homepage category display order</CardTitle>
            <CardDescription>Use the arrows to reorder. Changes apply to every visitor's homepage after you save.</CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={reset} disabled={!dirty}>Reset</Button>
            <Button
              className="bg-gradient-to-r from-primary to-primary/80 text-black font-semibold gap-2"
              onClick={() => save.mutate({ data: { order: draft } })}
              disabled={!dirty || save.isPending}
            >
              <Save className="w-4 h-4" /> {save.isPending ? "Saving…" : "Save order"}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loadingOrder || loadingCats ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
        ) : (
          <ul className="space-y-2 max-w-xl">
            {draft.map((id, idx) => {
              const cat = byId.get(id);
              if (!cat) return null;
              return (
                <li key={id} className="flex items-center gap-3 p-3 rounded-lg border border-border bg-secondary/30 hover:bg-primary/5 transition">
                  <GripVertical className="w-4 h-4 text-muted-foreground" />
                  <span className="w-6 text-xs font-mono text-muted-foreground">{idx + 1}.</span>
                  <div className="flex-1">
                    <div className="font-medium">{cat.name}</div>
                    <div className="text-xs text-muted-foreground">{cat.nameGe} · {cat.listingCount ?? 0} listings</div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" disabled={idx === 0} onClick={() => move(idx, -1)} className="hover:bg-primary/10">
                      <ArrowUp className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" disabled={idx === draft.length - 1} onClick={() => move(idx, 1)} className="hover:bg-primary/10">
                      <ArrowDown className="w-4 h-4" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

import { useState, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetAdminUsers,
  useUpdateAdminUser,
  useDeleteAdminUser,
  getGetAdminUsersQueryKey,
} from "@workspace/api-client-react";
import type { User } from "@workspace/api-client-react";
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
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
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
  ShieldCheck,
  ShieldOff,
  Ban,
  MessageSquareOff,
  EyeOff,
  Trash2,
  Eye,
  Crown,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { useLanguage } from "@/lib/language-context";

type StatusFilter = "all" | "verified" | "unverified" | "banned" | "chat_banned" | "shadow_banned" | "vip";

export function UsersTab() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [viewingUser, setViewingUser] = useState<User | null>(null);
  const [pendingDelete, setPendingDelete] = useState<User | null>(null);

  const { data: users = [], isLoading } = useGetAdminUsers(
    { search: search.trim() || undefined, limit: 200 },
    {
      query: {
        queryKey: getGetAdminUsersQueryKey({ search: search.trim() || undefined, limit: 200 }),
        refetchOnWindowFocus: true,
      },
    },
  );

  const filtered = useMemo(() => {
    return users.filter((u) => {
      switch (filter) {
        case "verified": return !!u.isVerified;
        case "unverified": return !u.isVerified;
        case "banned": return !!u.isBanned;
        case "chat_banned": return !!u.isChatBanned;
        case "shadow_banned": return !!u.isShadowBanned;
        case "vip": return u.membershipType === "vip" || u.membershipType === "premium";
        default: return true;
      }
    });
  }, [users, filter]);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: getGetAdminUsersQueryKey() });

  const updateMutation = useUpdateAdminUser({
    mutation: { onSuccess: () => invalidate() },
  });
  const deleteMutation = useDeleteAdminUser({
    mutation: {
      onSuccess: () => {
        invalidate();
        setPendingDelete(null);
      },
    },
  });

  const quickToggle = (user: User, field: "isVerified" | "isBanned" | "isChatBanned" | "isShadowBanned") => {
    updateMutation.mutate({ id: user.id, data: { [field]: !(user[field] ?? false) } });
  };

  return (
    <Card className="bg-card/60 border-primary/15">
      <CardHeader className="space-y-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <CardTitle className="text-xl">{t("Διαχείριση Χρηστών", "მომხმარებლების მართვა")}</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {filtered.length} {t("από", "სულ")} {users.length} {users.length === 1 ? t("χρήστης", "მომხმარებელი") : t("χρήστες", "მომხმარებელი")}
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t("Αναζήτηση με όνομα…", "ძიება სახელით…")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 w-64 bg-secondary/50 border-primary/20"
              />
            </div>
            <Select value={filter} onValueChange={(v) => setFilter(v as StatusFilter)}>
              <SelectTrigger className="w-48 bg-secondary/50 border-primary/20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("Όλοι οι χρήστες", "ყველა მომხმარებელი")}</SelectItem>
                <SelectItem value="verified">{t("Μόνο επαληθευμένοι", "მხოლოდ ვერიფიცირებული")}</SelectItem>
                <SelectItem value="unverified">{t("Μη επαληθευμένοι", "არავერიფიცირებული")}</SelectItem>
                <SelectItem value="banned">{t("Αποκλεισμένοι", "დაბლოკილი")}</SelectItem>
                <SelectItem value="chat_banned">{t("Περιορισμός συνομιλίας", "ჩატი შეზღუდული")}</SelectItem>
                <SelectItem value="shadow_banned">{t("Σκιώδης αποκλεισμός", "ჩრდილ-დაბლოკილი")}</SelectItem>
                <SelectItem value="vip">{t("VIP / Premium", "VIP / Premium")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">{t("Δεν υπάρχουν χρήστες που να ταιριάζουν στα φίλτρα σας.", "თქვენს ფილტრებს მომხმარებლები არ ემთხვევა.")}</div>
        ) : (
          <div className="rounded-lg border border-primary/10 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-primary/10 hover:bg-transparent">
                  <TableHead>{t("Χρήστης", "მომხმარებელი")}</TableHead>
                  <TableHead>{t("Τηλέφωνο", "ტელეფონი")}</TableHead>
                  <TableHead>{t("Συνδρομή", "წევრობა")}</TableHead>
                  <TableHead>{t("Κατάσταση", "სტატუსი")}</TableHead>
                  <TableHead>{t("Εγγραφή", "რეგისტრაცია")}</TableHead>
                  <TableHead className="text-right">{t("Ενέργειες", "მოქმედებები")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((user) => (
                  <TableRow key={user.id} className="border-primary/10">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-sm font-semibold text-primary">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium truncate flex items-center gap-1.5">
                            {user.name}
                            {user.isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-primary" />}
                          </div>
                          {user.city && (
                            <div className="text-xs text-muted-foreground truncate">{user.city}</div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{user.phone ?? "—"}</TableCell>
                    <TableCell>
                      <MembershipBadge type={user.membershipType ?? "regular"} />
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {user.isBanned && <Badge variant="destructive" className="text-[10px]">{t("Αποκλεισμένος", "დაბლოკილი")}</Badge>}
                        {user.isChatBanned && <Badge variant="outline" className="text-[10px] border-orange-500/50 text-orange-300">{t("Συνομιλία", "ჩატი")}</Badge>}
                        {user.isShadowBanned && <Badge variant="outline" className="text-[10px] border-purple-500/50 text-purple-300">{t("Σκιώδης", "ჩრდილი")}</Badge>}
                        {user.isAdmin && <Badge className="text-[10px] bg-primary/20 text-primary border-primary/40">{t("Διαχειριστής", "ადმინი")}</Badge>}
                        {!user.isBanned && !user.isChatBanned && !user.isShadowBanned && !user.isAdmin && (
                          <span className="text-xs text-muted-foreground">{t("Ενεργός", "აქტიური")}</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="hover:bg-primary/10 hover:text-primary">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56 bg-card border-primary/20">
                          <DropdownMenuLabel className="text-primary">{t("Ενέργειες", "მოქმედებები")}</DropdownMenuLabel>
                          <DropdownMenuSeparator className="bg-primary/10" />
                          <DropdownMenuItem onClick={() => setViewingUser(user)}>
                            <Eye className="w-4 h-4 mr-2" /> {t("Προβολή προφίλ", "პროფილის ნახვა")}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => quickToggle(user, "isVerified")}>
                            {user.isVerified ? <ShieldOff className="w-4 h-4 mr-2" /> : <ShieldCheck className="w-4 h-4 mr-2" />}
                            {user.isVerified ? t("Αφαίρεση επαλήθευσης", "ვერიფიკაციის მოხსნა") : t("Επαλήθευση χρήστη", "მომხმარებლის ვერიფიკაცია")}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => quickToggle(user, "isChatBanned")}>
                            <MessageSquareOff className="w-4 h-4 mr-2" />
                            {user.isChatBanned ? t("Επαναφορά πρόσβασης συνομιλίας", "ჩატზე წვდომის აღდგენა") : t("Περιορισμός συνομιλίας", "ჩატის შეზღუდვა")}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => quickToggle(user, "isShadowBanned")}>
                            <EyeOff className="w-4 h-4 mr-2" />
                            {user.isShadowBanned ? t("Άρση σκιώδους αποκλεισμού", "ჩრდილ-ბლოკის მოხსნა") : t("Σκιώδης αποκλεισμός", "ჩრდილ-დაბლოკვა")}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator className="bg-primary/10" />
                          <DropdownMenuItem onClick={() => quickToggle(user, "isBanned")} className={user.isBanned ? "" : "text-red-400 focus:text-red-400"}>
                            <Ban className="w-4 h-4 mr-2" />
                            {user.isBanned ? t("Άρση αποκλεισμού", "ბლოკის მოხსნა") : t("Αποκλεισμός λογαριασμού", "ანგარიშის დაბლოკვა")}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setPendingDelete(user)}
                            className="text-red-400 focus:text-red-400"
                          >
                            <Trash2 className="w-4 h-4 mr-2" /> {t("Διαγραφή χρήστη", "მომხმარებლის წაშლა")}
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

      <UserProfileDialog
        user={viewingUser}
        onClose={() => setViewingUser(null)}
        onSaved={invalidate}
      />

      <AlertDialog open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent className="bg-card border-primary/30">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Διαγραφή αυτού του χρήστη;", "წავშალოთ ეს მომხმარებელი?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("Αυτό αφαιρεί οριστικά τον/την", "ეს სამუდამოდ წაშლის")} <strong className="text-foreground">{pendingDelete?.name}</strong> {t("και τα δεδομένα του λογαριασμού του/της. Δεν μπορεί να αναιρεθεί.", "და მის ანგარიშის მონაცემებს. ვერ დაბრუნდება.")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Άκυρο", "გაუქმება")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => pendingDelete && deleteMutation.mutate({ id: pendingDelete.id })}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleteMutation.isPending ? t("Διαγραφή…", "იშლება…") : t("Διαγραφή χρήστη", "მომხმარებლის წაშლა")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

function MembershipBadge({ type }: { type: string }) {
  const { t } = useLanguage();
  if (type === "vip") {
    return (
      <Badge className="bg-gradient-to-r from-primary/30 to-primary/10 text-primary border border-primary/50 gap-1">
        <Crown className="w-3 h-3" /> VIP
      </Badge>
    );
  }
  if (type === "premium") {
    return (
      <Badge className="bg-purple-500/20 text-purple-300 border border-purple-500/40 gap-1">
        <Crown className="w-3 h-3" /> Premium
      </Badge>
    );
  }
  return <Badge variant="outline" className="text-muted-foreground">{t("Κανονικός", "ჩვეულებრივი")}</Badge>;
}

function UserProfileDialog({
  user,
  onClose,
  onSaved,
}: {
  user: User | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useLanguage();
  const [notes, setNotes] = useState("");
  const [membership, setMembership] = useState<"regular" | "vip" | "premium">("regular");
  const [verified, setVerified] = useState(false);
  const [banned, setBanned] = useState(false);
  const [chatBanned, setChatBanned] = useState(false);
  const [shadowBanned, setShadowBanned] = useState(false);
  const [initialized, setInitialized] = useState(false);

  // initialize fields when a new user opens
  if (user && !initialized) {
    setNotes(user.adminNotes ?? "");
    setMembership((user.membershipType ?? "regular") as "regular" | "vip" | "premium");
    setVerified(user.isVerified ?? false);
    setBanned(user.isBanned ?? false);
    setChatBanned(user.isChatBanned ?? false);
    setShadowBanned(user.isShadowBanned ?? false);
    setInitialized(true);
  }

  const updateMutation = useUpdateAdminUser({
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
    if (!user) return;
    updateMutation.mutate({
      id: user.id,
      data: {
        adminNotes: notes,
        membershipType: membership,
        isVerified: verified,
        isBanned: banned,
        isChatBanned: chatBanned,
        isShadowBanned: shadowBanned,
      },
    });
  };

  return (
    <Dialog open={!!user} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-2xl bg-card border-primary/30 max-h-[90vh] overflow-y-auto">
        {user && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center text-lg font-bold text-primary">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-lg truncate">{user.name}</div>
                  <div className="text-xs font-normal text-muted-foreground font-mono">{user.phone ?? "—"}</div>
                </div>
              </DialogTitle>
              <DialogDescription>
                {t("Εγγραφή", "რეგისტრაცია")} {new Date(user.createdAt).toLocaleDateString()} · ID #{user.id}
              </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 py-2">
              <ProfileStat label={t("Βαθμολογία", "რეიტინგი")} value={user.rating?.toFixed(1) ?? "0.0"} />
              <ProfileStat label={t("Κριτικές", "შეფასებები")} value={user.reviewsCount ?? 0} />
              <ProfileStat label={t("Ακόλουθοι", "გამომწერები")} value={user.followersCount ?? 0} />
              <ProfileStat label={t("Αγγελίες", "განცხადებები")} value={user.listingsCount ?? 0} />
            </div>

            {user.bio && (
              <div className="text-sm text-muted-foreground border border-primary/10 rounded-lg p-3 bg-secondary/30">
                {user.bio}
              </div>
            )}

            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("Επίπεδο συνδρομής", "წევრობის დონე")}
                </Label>
                <Select value={membership} onValueChange={(v) => setMembership(v as typeof membership)}>
                  <SelectTrigger className="bg-secondary/50 border-primary/20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="regular">{t("Κανονικός", "ჩვეულებრივი")}</SelectItem>
                    <SelectItem value="vip">VIP</SelectItem>
                    <SelectItem value="premium">Premium</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <ToggleRow label={t("Επαληθευμένος", "ვერიფიცირებული")} desc={t("Εμφάνιση σήματος επαλήθευσης", "ვერიფიკაციის ნიშნის ჩვენება")} checked={verified} onChange={setVerified} />
                <ToggleRow label={t("Αποκλεισμένος λογαριασμός", "ანგარიში დაბლოკილია")} desc={t("Αποκλεισμός κάθε πρόσβασης", "ყველა წვდომის დაბლოკვა")} checked={banned} onChange={setBanned} danger />
                <ToggleRow label={t("Περιορισμός συνομιλίας", "ჩატი შეზღუდულია")} desc={t("Δεν μπορεί να στείλει μηνύματα", "ვერ აგზავნის შეტყობინებებს")} checked={chatBanned} onChange={setChatBanned} />
                <ToggleRow label={t("Σκιώδης αποκλεισμός", "ჩრდილ-დაბლოკილი")} desc={t("Οι αγγελίες κρύβονται από τους άλλους", "განცხადებები დამალულია სხვებისთვის")} checked={shadowBanned} onChange={setShadowBanned} />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("Εσωτερικές σημειώσεις διαχειριστή", "შიდა ადმინ შენიშვნები")}
                </Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t("Οι σημειώσεις είναι ορατές μόνο στους διαχειριστές…", "შენიშვნები ხილულია მხოლოდ ადმინისტრატორებისთვის…")}
                  rows={4}
                  className="bg-secondary/50 border-primary/20 resize-none"
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={handleClose} className="border-primary/20">
                {t("Άκυρο", "გაუქმება")}
              </Button>
              <Button
                onClick={handleSave}
                disabled={updateMutation.isPending}
                className="bg-gradient-to-r from-primary to-primary/80 text-black font-semibold hover:opacity-90"
              >
                {updateMutation.isPending ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> {t("Αποθήκευση…", "ინახება…")}</>
                ) : (
                  t("Αποθήκευση αλλαγών", "ცვლილებების შენახვა")
                )}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ProfileStat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="border border-primary/10 rounded-lg p-3 bg-secondary/30">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="text-lg font-bold text-primary">{value}</div>
    </div>
  );
}

function ToggleRow({
  label, desc, checked, onChange, danger,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  danger?: boolean;
}) {
  return (
    <div className={`flex items-center justify-between gap-3 p-3 rounded-lg border ${danger ? "border-red-900/40 bg-red-950/10" : "border-primary/10 bg-secondary/30"}`}>
      <div className="min-w-0">
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-muted-foreground truncate">{desc}</div>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

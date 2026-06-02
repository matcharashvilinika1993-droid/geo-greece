import { useState, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetAdminConversations,
  useGetAdminConversationMessages,
  useGetAdminMessages,
  useDeleteAdminMessage,
  getGetAdminConversationsQueryKey,
  getGetAdminConversationMessagesQueryKey,
  getGetAdminMessagesQueryKey,
} from "@workspace/api-client-react";
import type { Conversation, Message } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLanguage } from "@/lib/language-context";
import {
  Search,
  Trash2,
  Loader2,
  MessageSquare,
  AlertTriangle,
  ShieldAlert,
  User,
} from "lucide-react";

function formatTime(ts: string | null | undefined): string {
  if (!ts) return "";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString();
}

function getInitials(name?: string | null): string {
  if (!name) return "?";
  return name
    .split(/\s+/)
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const SPAM_KEYWORDS = ["whatsapp", "telegram", "viber", "bitcoin", "western union", "wire transfer", "iban", "send me", "outside platform"];

function detectSuspicious(content: string): string[] {
  const lc = content.toLowerCase();
  return SPAM_KEYWORDS.filter((k) => lc.includes(k));
}

export function MessagingTab() {
  const { t } = useLanguage();
  return (
    <Tabs defaultValue="conversations" className="w-full">
      <TabsList className="bg-secondary/50 p-1 mb-6">
        <TabsTrigger value="conversations" className="gap-2">
          <MessageSquare className="w-4 h-4" /> {t("Συνομιλίες", "მიმოწერები")}
        </TabsTrigger>
        <TabsTrigger value="firehose" className="gap-2">
          <ShieldAlert className="w-4 h-4" /> {t("Πρόσφατα μηνύματα", "ბოლო შეტყობინებები")}
        </TabsTrigger>
      </TabsList>
      <TabsContent value="conversations">
        <ConversationsView />
      </TabsContent>
      <TabsContent value="firehose">
        <RecentMessagesView />
      </TabsContent>
    </Tabs>
  );
}

function ConversationsView() {
  const { t } = useLanguage();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const params = useMemo(() => ({ search: search.trim() || undefined, limit: 100 }), [search]);
  const { data: conversations = [], isLoading } = useGetAdminConversations(params, {
    query: { queryKey: getGetAdminConversationsQueryKey(params), refetchInterval: 20_000 },
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-4 min-h-[600px]">
      <Card className="bg-card border-border flex flex-col">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2 text-primary">
            <MessageSquare className="w-4 h-4" /> {t("Συνομιλίες", "მიმოწერები")}
          </CardTitle>
          <div className="relative pt-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/4 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder={t("Αναζήτηση τελευταίων μηνυμάτων…", "ბოლო შეტყობინებების ძიება…")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-secondary/50 border-primary/20"
            />
          </div>
        </CardHeader>
        <CardContent className="flex-1 p-0 overflow-y-auto max-h-[600px]">
          {isLoading ? (
            <div className="p-6 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
          ) : conversations.length === 0 ? (
            <div className="p-6 text-sm text-muted-foreground text-center">{t("Δεν υπάρχουν συνομιλίες ακόμη.", "ჯერ მიმოწერები არ არის.")}</div>
          ) : (
            <ul className="divide-y divide-border">
              {conversations.map((c) => {
                const active = c.id === selectedId;
                return (
                  <li key={c.id}>
                    <button
                      onClick={() => setSelectedId(c.id)}
                      className={`w-full text-left p-3 hover:bg-primary/5 transition ${active ? "bg-primary/10 border-l-2 border-primary" : ""}`}
                    >
                      <div className="flex items-start gap-3">
                        <Avatar className="w-9 h-9">
                          <AvatarImage src={c.otherUserAvatar ?? undefined} />
                          <AvatarFallback className="bg-primary/20 text-primary text-xs">
                            {getInitials(c.otherUserName ?? "?")}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-sm truncate">{c.otherUserName ?? `${t("Συνομιλία", "მიმოწერა")} #${c.id}`}</span>
                            <span className="text-[10px] text-muted-foreground shrink-0">{formatTime(c.lastMessageAt)}</span>
                          </div>
                          {c.listingTitle && (
                            <div className="text-[11px] text-primary/80 truncate">{t("Αγγελία", "განცხადება")}: {c.listingTitle}</div>
                          )}
                          <div className="text-xs text-muted-foreground truncate">{c.lastMessage ?? <em>{t("Χωρίς μηνύματα", "შეტყობინებები არ არის")}</em>}</div>
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className="bg-card border-border flex flex-col">
        {selectedId ? (
          <ConversationThread conversationId={selectedId} conversation={conversations.find((c) => c.id === selectedId) ?? null} />
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground p-8 text-sm">
            {t("Επιλέξτε μια συνομιλία αριστερά για να δείτε τα μηνύματά της.", "მარცხნივ აირჩიეთ მიმოწერა შეტყობინებების სანახავად.")}
          </div>
        )}
      </Card>
    </div>
  );
}

function ConversationThread({ conversationId, conversation }: { conversationId: number; conversation: Conversation | null }) {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [pendingDelete, setPendingDelete] = useState<Message | null>(null);
  const { data: messages = [], isLoading } = useGetAdminConversationMessages(conversationId, {
    query: { queryKey: getGetAdminConversationMessagesQueryKey(conversationId), refetchInterval: 15_000 },
  });

  const deleteMutation = useDeleteAdminMessage({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetAdminConversationMessagesQueryKey(conversationId) });
        qc.invalidateQueries({ queryKey: getGetAdminConversationsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetAdminMessagesQueryKey() });
        setPendingDelete(null);
      },
    },
  });

  return (
    <>
      <CardHeader className="pb-3 border-b border-border">
        <CardTitle className="text-base flex items-center gap-2">
          <span className="text-primary">{t("Συνομιλία", "მიმოწერა")} #{conversationId}</span>
          {conversation?.listingTitle && (
            <Badge variant="outline" className="border-primary/30 text-primary">{conversation.listingTitle}</Badge>
          )}
        </CardTitle>
        {conversation?.participantIds && (
          <div className="text-xs text-muted-foreground flex items-center gap-1">
            <User className="w-3 h-3" /> {t("Συμμετέχοντες", "მონაწილეები")}: {conversation.participantIds.join(", ")}
          </div>
        )}
      </CardHeader>
      <CardContent className="flex-1 p-4 overflow-y-auto max-h-[600px] space-y-3">
        {isLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
        ) : messages.length === 0 ? (
          <div className="text-sm text-muted-foreground text-center py-8">{t("Δεν υπάρχουν μηνύματα σε αυτή τη συνομιλία.", "ამ მიმოწერაში შეტყობინებები არ არის.")}</div>
        ) : (
          messages.map((m) => {
            const flags = detectSuspicious(m.content);
            return (
              <div key={m.id} className={`rounded-lg border p-3 ${flags.length ? "border-amber-500/40 bg-amber-950/20" : "border-border bg-secondary/30"}`}>
                <div className="flex items-start gap-3">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={m.senderAvatar ?? undefined} />
                    <AvatarFallback className="bg-primary/20 text-primary text-xs">{getInitials(m.senderName ?? `#${m.senderId}`)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">{m.senderName ?? `${t("Χρήστης", "მომხმარებელი")} #${m.senderId}`}</span>
                      <span>·</span>
                      <span>{formatTime(m.createdAt)}</span>
                      {flags.length > 0 && (
                        <Badge variant="outline" className="border-amber-500/60 text-amber-300 gap-1 text-[10px]">
                          <AlertTriangle className="w-3 h-3" /> {flags.join(", ")}
                        </Badge>
                      )}
                    </div>
                    <div className="text-sm mt-1 whitespace-pre-wrap break-words">{m.content}</div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-400 hover:bg-red-950/30 hover:text-red-300"
                    onClick={() => setPendingDelete(m)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </CardContent>

      <AlertDialog open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Διαγραφή αυτού του μηνύματος;", "წავშალოთ ეს შეტყობინება?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("Αυτό αφαιρεί οριστικά το μήνυμα από τη συνομιλία. Δεν μπορεί να αναιρεθεί.", "ეს სამუდამოდ წაშლის შეტყობინებას მიმოწერიდან. ვერ დაბრუნდება.")}
              {pendingDelete && (
                <div className="mt-3 p-2 rounded bg-secondary/50 text-xs text-foreground italic">
                  "{pendingDelete.content.slice(0, 200)}{pendingDelete.content.length > 200 ? "…" : ""}"
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Άκυρο", "გაუქმება")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={() => pendingDelete && deleteMutation.mutate({ id: pendingDelete.id })}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? t("Διαγραφή…", "იშლება…") : t("Διαγραφή μηνύματος", "შეტყობინების წაშლა")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function RecentMessagesView() {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [pendingDelete, setPendingDelete] = useState<Message | null>(null);

  const params = useMemo(() => ({ search: search.trim() || undefined, limit: 200 }), [search]);
  const { data: messages = [], isLoading } = useGetAdminMessages(params, {
    query: { queryKey: getGetAdminMessagesQueryKey(params), refetchInterval: 15_000 },
  });

  const deleteMutation = useDeleteAdminMessage({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetAdminMessagesQueryKey() });
        qc.invalidateQueries({ queryKey: getGetAdminConversationsQueryKey() });
        setPendingDelete(null);
      },
    },
  });

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2 text-primary">
          <ShieldAlert className="w-4 h-4" /> {t("Πρόσφατα μηνύματα (παρακολούθηση spam / απάτης)", "ბოლო შეტყობინებები (სპამის / თაღლითობის მონიტორინგი)")}
        </CardTitle>
        <div className="relative pt-2 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/4 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={t("Αναζήτηση περιεχομένου μηνύματος…", "შეტყობინების შინაარსის ძიება…")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-secondary/50 border-primary/20"
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-2 max-h-[680px] overflow-y-auto">
        {isLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
        ) : messages.length === 0 ? (
          <div className="text-sm text-muted-foreground text-center py-8">{t("Δεν βρέθηκαν μηνύματα.", "შეტყობინებები ვერ მოიძებნა.")}</div>
        ) : (
          messages.map((m) => {
            const flags = detectSuspicious(m.content);
            return (
              <div key={m.id} className={`rounded-lg border p-3 flex items-start gap-3 ${flags.length ? "border-amber-500/40 bg-amber-950/20" : "border-border bg-secondary/30"}`}>
                <Avatar className="w-8 h-8">
                  <AvatarImage src={m.senderAvatar ?? undefined} />
                  <AvatarFallback className="bg-primary/20 text-primary text-xs">{getInitials(m.senderName ?? `#${m.senderId}`)}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                    <span className="font-medium text-foreground">{m.senderName ?? `${t("Χρήστης", "მომხმარებელი")} #${m.senderId}`}</span>
                    <Badge variant="outline" className="border-border text-[10px]">{t("Συν.", "მიმ.")} #{m.conversationId}</Badge>
                    <span>·</span>
                    <span>{formatTime(m.createdAt)}</span>
                    {flags.length > 0 && (
                      <Badge variant="outline" className="border-amber-500/60 text-amber-300 gap-1 text-[10px]">
                        <AlertTriangle className="w-3 h-3" /> {flags.join(", ")}
                      </Badge>
                    )}
                  </div>
                  <div className="text-sm mt-1 whitespace-pre-wrap break-words">{m.content}</div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-red-400 hover:bg-red-950/30 hover:text-red-300"
                  onClick={() => setPendingDelete(m)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            );
          })
        )}
      </CardContent>

      <AlertDialog open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Διαγραφή αυτού του μηνύματος;", "წავშალოთ ეს შეტყობინება?")}</AlertDialogTitle>
            <AlertDialogDescription>{t("Αυτή η ενέργεια δεν μπορεί να αναιρεθεί.", "ეს მოქმედება ვერ დაბრუნდება.")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Άκυρο", "გაუქმება")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={() => pendingDelete && deleteMutation.mutate({ id: pendingDelete.id })}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? t("Διαγραφή…", "იშლება…") : t("Διαγραφή μηνύματος", "შეტყობინების წაშლა")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

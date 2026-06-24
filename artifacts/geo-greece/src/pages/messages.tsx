import { useEffect, useRef, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useLanguage } from "@/lib/language-context";
import {
  useGetConversations,
  useGetMessages,
  useSendMessage,
} from "@workspace/api-client-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Send, Image as ImageIcon, Mic, ArrowLeft } from "lucide-react";
import { BackButton } from "@/components/back-button";
import { RequireAuth, useCurrentUser } from "@/components/require-auth";

export default function Messages() {
  return (
    <RequireAuth intent="messages">
      <MessagesContent />
    </RequireAuth>
  );
}

function fmtTime(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function MessagesContent() {
  const { t } = useLanguage();
  const [, setLocation] = useLocation();
  const searchStr = useSearch();
  const queryClient = useQueryClient();
  const { data: me } = useCurrentUser();
  const currentUserId = me?.userId ?? 0;

  // Deep-link support: /messages?c=<conversationId> opens that thread directly
  // (used by the "Send Message" button on a listing).
  const initialConvId = (() => {
    const c = new URLSearchParams(searchStr).get("c");
    return c ? parseInt(c, 10) : null;
  })();
  const [activeConvId, setActiveConvId] = useState<number | null>(initialConvId);
  const [messageText, setMessageText] = useState("");
  const sendMessageMutation = useSendMessage();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const c = new URLSearchParams(searchStr).get("c");
    if (c) setActiveConvId(parseInt(c, 10));
  }, [searchStr]);

  const { data: conversations, isLoading: isConvsLoading } = useGetConversations(
    { userId: currentUserId },
    {
      query: {
        enabled: !!currentUserId,
        queryKey: ["/api/conversations", currentUserId],
        refetchInterval: 5000,
      },
    },
  );

  const { data: messages, isLoading: isMsgsLoading } = useGetMessages(
    { conversationId: activeConvId! },
    {
      query: {
        enabled: !!activeConvId,
        queryKey: ["/api/messages", activeConvId],
        refetchInterval: 4000,
      },
    },
  );

  const activeConv = conversations?.find((c) => c.id === activeConvId);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, activeConvId]);

  // Opening a thread marks its incoming messages as seen on the server (via the
  // GET /messages call above). Refresh the conversation list so the header
  // unread badge clears immediately instead of lingering until the next poll.
  // Structural sharing keeps `messages` stable across no-op polls, so this only
  // runs when a thread is opened or a genuinely new message arrives.
  useEffect(() => {
    if (!activeConvId || !messages) return;
    queryClient.invalidateQueries({
      queryKey: ["/api/conversations", currentUserId],
    });
  }, [messages, activeConvId, currentUserId, queryClient]);

  const handleSend = () => {
    if (!messageText.trim() || !activeConvId) return;
    const content = messageText.trim();
    setMessageText("");
    sendMessageMutation.mutate(
      {
        data: {
          conversationId: activeConvId,
          senderId: currentUserId,
          content,
          messageType: "text",
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/messages", activeConvId] });
          queryClient.invalidateQueries({ queryKey: ["/api/conversations", currentUserId] });
        },
        onError: () => {
          // Restore the text so the user can retry on failure.
          setMessageText(content);
        },
      },
    );
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <BackButton className="mb-4" />
      <div className="h-[calc(100vh-10rem)] flex gap-6">
        {/* Sidebar: Conversations — hidden on mobile once a thread is open */}
        <div
          className={`w-full md:w-80 lg:w-96 flex-shrink-0 flex-col bg-card border border-border rounded-2xl overflow-hidden h-[80vh] ${activeConvId ? "hidden md:flex" : "flex"}`}
        >
          <div className="p-4 border-b border-border/50">
            <h2 className="text-xl font-bold mb-4">
              {t("Μηνύματα", "შეტყობინებები")}
            </h2>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                className="pl-9 bg-background border-border"
                placeholder={t("Αναζήτηση...", "ძებნა...")}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {isConvsLoading ? (
              <div className="p-4 text-center text-muted-foreground">
                {t("Φόρτωση...", "იტვირთება...")}
              </div>
            ) : conversations?.length ? (
              conversations.map((conv) => (
                <div
                  key={conv.id}
                  onClick={() => setActiveConvId(conv.id)}
                  className={`flex items-center gap-3 p-4 cursor-pointer hover:bg-secondary/50 transition-colors ${activeConvId === conv.id ? "bg-secondary/50 border-l-2 border-primary" : ""}`}
                >
                  <div className="relative">
                    <Avatar className="w-12 h-12">
                      <AvatarImage
                        src={conv.otherUserAvatar || "/user.png"}
                        className="object-cover"
                      />
                      <AvatarFallback>
                        <img
                          src="/user.png"
                          alt={t("Χρήστης", "მომხმარებელი")}
                          className="w-full h-full object-cover"
                        />
                      </AvatarFallback>
                    </Avatar>
                    {conv.otherUserOnline && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-card rounded-full"></span>
                    )}
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <div className="flex justify-between items-baseline mb-1">
                      <h4 className="font-semibold text-sm truncate">
                        {conv.otherUserName || t("Χρήστης", "მომხმარებელი")}
                      </h4>
                      <span className="text-xs text-muted-foreground flex-shrink-0">
                        {fmtTime(conv.lastMessageAt)}
                      </span>
                    </div>
                    {conv.listingTitle && (
                      <div className="text-xs text-muted-foreground truncate">
                        {conv.listingTitle}
                      </div>
                    )}
                    <p className="text-sm truncate text-foreground/80">
                      {conv.lastMessage ||
                        t(
                          "Δεν υπάρχουν ακόμη μηνύματα",
                          "ჯერ შეტყობინებები არ არის",
                        )}
                    </p>
                  </div>
                  {conv.unreadCount ? (
                    <div className="w-5 h-5 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-[10px] font-bold">
                      {conv.unreadCount}
                    </div>
                  ) : null}
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-muted-foreground text-sm">
                {t(
                  "Δεν υπάρχουν ακόμη συνομιλίες",
                  "ჯერ მიმოწერა არ გაქვთ",
                )}
              </div>
            )}
          </div>
        </div>

        {/* Main: Chat Thread — full screen on mobile when a thread is open */}
        <div
          className={`flex-1 flex-col bg-card border border-border rounded-2xl overflow-hidden h-[80vh] ${activeConvId ? "flex" : "hidden md:flex"}`}
        >
          {activeConvId ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-border/50 flex items-center justify-between bg-secondary/20">
                <div className="flex items-center gap-3 min-w-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="md:hidden flex-shrink-0 -ml-2"
                    onClick={() => setActiveConvId(null)}
                    aria-label={t("Πίσω", "უკან")}
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </Button>
                  <Avatar>
                    <AvatarImage
                      src={activeConv?.otherUserAvatar || "/user.png"}
                      className="object-cover"
                    />
                    <AvatarFallback>
                      <img
                        src="/user.png"
                        alt={t("Χρήστης", "მომხმარებელი")}
                        className="w-full h-full object-cover"
                      />
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <h3 className="font-semibold truncate">
                      {activeConv?.otherUserName || t("Χρήστης", "მომხმარებელი")}
                    </h3>
                    {activeConv?.otherUserOnline && (
                      <div className="text-xs text-green-500">
                        {t("Συνδεδεμένος", "ონლაინ")}
                      </div>
                    )}
                  </div>
                </div>
                {activeConv?.listingId && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-shrink-0"
                    onClick={() => setLocation(`/listings/${activeConv.listingId}`)}
                  >
                    {t("Προβολή Αγγελίας", "განცხადების ნახვა")}
                  </Button>
                )}
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {isMsgsLoading ? (
                  <div className="text-center text-muted-foreground mt-4">
                    {t("Φόρτωση μηνυμάτων...", "შეტყობინებები იტვირთება...")}
                  </div>
                ) : messages?.length ? (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.senderId === currentUserId ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[70%] p-3 rounded-2xl text-sm ${msg.senderId === currentUserId ? "bg-primary text-primary-foreground rounded-tr-none" : "bg-secondary text-foreground rounded-tl-none"}`}
                      >
                        {msg.content}
                        <div
                          className={`text-[10px] mt-1 text-right ${msg.senderId === currentUserId ? "text-primary-foreground/70" : "text-muted-foreground"}`}
                        >
                          {fmtTime(msg.createdAt)}{" "}
                          {msg.senderId === currentUserId &&
                            (msg.isSeen ? "✓✓" : "✓")}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-muted-foreground mt-4">
                    {t(
                      "Στείλτε το πρώτο σας μήνυμα",
                      "გააგზავნეთ პირველი შეტყობინება",
                    )}
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input */}
              <div className="p-4 border-t border-border/50 bg-background flex items-end gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="flex-shrink-0 text-muted-foreground"
                >
                  <ImageIcon className="w-5 h-5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="flex-shrink-0 text-muted-foreground"
                >
                  <Mic className="w-5 h-5" />
                </Button>
                <div className="flex-1 relative">
                  <Input
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    className="w-full bg-secondary/50 border-none rounded-full pr-12 h-10"
                    placeholder={t(
                      "Γράψτε ένα μήνυμα...",
                      "დაწერეთ შეტყობინება...",
                    )}
                  />
                  <Button
                    size="icon"
                    onClick={handleSend}
                    disabled={!messageText.trim() || sendMessageMutation.isPending}
                    className="absolute right-1 top-1 w-8 h-8 rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
              <img
                src="/chat.png"
                alt={t("Συνομιλία", "ჩატი")}
                className="w-16 h-16 mb-4 opacity-30 object-contain"
              />
              <p>{t("Επιλέξτε μια συνομιλία", "აირჩიეთ მიმოწერა")}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

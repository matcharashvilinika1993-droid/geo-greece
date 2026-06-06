import { useState } from "react";
import { useLanguage } from "@/lib/language-context";
import {
  useGetConversations,
  useGetMessages,
  useSendMessage,
} from "@workspace/api-client-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Send, Image as ImageIcon, Mic } from "lucide-react";
import { BackButton } from "@/components/back-button";
import { RequireAuth, useCurrentUser } from "@/components/require-auth";

export default function Messages() {
  return (
    <RequireAuth intent="messages">
      <MessagesContent />
    </RequireAuth>
  );
}

function MessagesContent() {
  const { t } = useLanguage();
  const { data: me } = useCurrentUser();
  const currentUserId = me?.userId ?? 0;
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [messageText, setMessageText] = useState("");
  const sendMessageMutation = useSendMessage();
  const handleSend = () => {
    console.log("SEND CLICKED");
    console.log("activeConvId:", activeConvId);
    console.log("currentUserId:", currentUserId);
    console.log("messageText:", messageText);
    if (!messageText.trim() || !activeConvId) return;

    sendMessageMutation.mutate({
      data: {
        conversationId: activeConvId,
        senderId: currentUserId,
        content: messageText,
        messageType: "text",
      },
    });

    setMessageText("");
  };

  const { data: conversations, isLoading: isConvsLoading } =
    useGetConversations(
      { userId: currentUserId },
      {
        query: {
          enabled: !!currentUserId,
          queryKey: ["/api/conversations", currentUserId],
        },
      },
    );

  const { data: messages, isLoading: isMsgsLoading } = useGetMessages(
    { conversationId: activeConvId! },
    {
      query: {
        enabled: !!activeConvId,
        queryKey: ["/api/messages", activeConvId],
      },
    },
  );

  return (
    <div className="container mx-auto px-4 py-8">
      <BackButton className="mb-4" />
      <div className="h-[calc(100vh-10rem)] flex gap-6">
        {/* Sidebar: Conversations */}
        <div className="w-full md:w-80 lg:w-96 flex-shrink-0 flex flex-col bg-card border border-border rounded-2xl overflow-hidden h-[80vh]">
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
            ) : (
              conversations?.map((conv) => (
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
                        {conv.otherUserName}
                      </h4>
                      <span className="text-xs text-muted-foreground flex-shrink-0">
                        12:30
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {conv.listingTitle}
                    </div>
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
            )}
          </div>
        </div>

        {/* Main: Chat Thread */}
        <div className="hidden md:flex flex-1 flex-col bg-card border border-border rounded-2xl overflow-hidden h-[80vh]">
          {activeConvId ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-border/50 flex items-center justify-between bg-secondary/20">
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarImage src="/user.png" className="object-cover" />
                    <AvatarFallback>
                      <img
                        src="/user.png"
                        alt={t("Χρήστης", "მომხმარებელი")}
                        className="w-full h-full object-cover"
                      />
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-semibold">
                      {t("Χρήστης", "მომხმარებელი")}
                    </h3>
                    <div className="text-xs text-green-500">
                      {t("Συνδεδεμένος", "ონლაინ")}
                    </div>
                  </div>
                </div>
                <Button variant="outline" size="sm">
                  {t("Προβολή Αγγελίας", "განცხადების ნახვა")}
                </Button>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {isMsgsLoading ? (
                  <div className="text-center text-muted-foreground mt-4">
                    {t("Φόρτωση μηνυμάτων...", "შეტყობინებები იტვირთება...")}
                  </div>
                ) : (
                  messages?.map((msg) => (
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
                          12:35{" "}
                          {msg.senderId === currentUserId &&
                            (msg.isSeen ? "✓✓" : "✓")}
                        </div>
                      </div>
                    </div>
                  ))
                )}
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
                    className="w-full bg-secondary/50 border-none rounded-full pr-12 h-10"
                    placeholder={t(
                      "Γράψτε ένα μήνυμα...",
                      "დაწერეთ შეტყობინება...",
                    )}
                  />
                  <Button
                    size="icon"
                    onClick={handleSend}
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

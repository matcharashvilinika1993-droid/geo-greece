import { useGetConversations } from "@workspace/api-client-react";
import { useAuth } from "@/lib/use-auth";

/**
 * Total unread incoming messages for the signed-in user, summed across every
 * conversation. Polls in the background so the header badge lights up for the
 * recipient as soon as a message arrives — without them having to open the
 * thread first. Unread is computed live on the server (messages where
 * senderId != viewer AND not yet seen AND not hidden), so here we only sum the
 * per-conversation counts. Returns 0 when signed out.
 */
export function useUnreadCount(): number {
  const { user } = useAuth();
  const userId = user?.userId ?? 0;

  const { data: conversations } = useGetConversations(
    { userId },
    {
      query: {
        enabled: !!userId,
        // Share the cache entry with the messages page so the badge and the
        // conversation list stay in sync.
        queryKey: ["/api/conversations", userId],
        refetchInterval: 5000,
        refetchOnWindowFocus: true,
      },
    },
  );

  return (conversations ?? []).reduce((sum, c) => sum + (c.unreadCount ?? 0), 0);
}

import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetAuthMe,
  getGetAuthMeQueryKey,
  useLogoutUser,
  type AuthMe,
} from "@workspace/api-client-react";
import { setSessionToken } from "./session-token";

const LEGACY_STORAGE_KEY = "geoUser";

// Single source of truth for client auth state.
//
// The ONLY authority is the server session, surfaced through the
// `/auth/me` React Query cache. No component should keep its own copy of the
// user in local state or read localStorage directly — doing so is what caused
// stale "logged in" UI on listing/checkout pages after logout.
export function useAuth() {
  const { data, isLoading, isError, refetch } = useGetAuthMe({
    query: {
      queryKey: getGetAuthMeQueryKey(),
      retry: false,
      refetchOnWindowFocus: true,
      staleTime: 30_000,
    },
  });

  const user: AuthMe | null = isError ? null : (data ?? null);

  return {
    user,
    isAuthenticated: !!user,
    isLoading,
    refetch,
  };
}

// Mutating auth actions. Centralised so login/logout always update the single
// source of truth and purge any user-scoped cached data.
export function useAuthActions() {
  const queryClient = useQueryClient();
  const logoutMutation = useLogoutUser();

  // Seed the /auth/me cache immediately after a successful login/verify so the
  // whole app reflects the new session without waiting for a refetch.
  const setUser = useCallback(
    (user: AuthMe) => {
      queryClient.setQueryData(getGetAuthMeQueryKey(), user);
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    // 1. Destroy the server session first so no further authenticated request
    //    (e.g. order creation) can succeed after logout.
    try {
      await logoutMutation.mutateAsync();
    } catch {
      // Even if the network call fails, fall through and clear client state —
      // the user intends to be logged out.
    }

    // 2. Drop the legacy localStorage copy (kept only for backwards compat).
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      /* private mode */
    }

    // Clear the bearer-token fallback used inside the cross-site preview iframe.
    setSessionToken(null);

    // 3. Reset the single source of truth and evict every user-scoped query
    //    (favorites, orders, messages, etc.) so no stale authenticated data
    //    lingers in any mounted page.
    queryClient.setQueryData(getGetAuthMeQueryKey(), null);
    await queryClient.invalidateQueries();
    queryClient.removeQueries({ queryKey: getGetAuthMeQueryKey() });
  }, [logoutMutation, queryClient]);

  return { setUser, logout, isLoggingOut: logoutMutation.isPending };
}

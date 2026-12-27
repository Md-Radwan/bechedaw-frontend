"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { api, clearApiToken } from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { data: session, isPending } = authClient.useSession();
  const sessionUserId = session?.user?.id || null;

  const [profile, setProfile] = useState(null); // { user, seller } from GET /api/auth/me
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState(null);
  const requestIdRef = useRef(0);

  const refresh = useCallback(async () => {
    if (!sessionUserId) {
      setProfile(null);
      return null;
    }
    const requestId = ++requestIdRef.current;
    setProfileLoading(true);
    setProfileError(null);
    try {
      const res = await api.get("/api/auth/me");
      if (requestId === requestIdRef.current) setProfile(res.data);
      return res.data;
    } catch (error) {
      if (requestId === requestIdRef.current) {
        // Never sign the user out because a profile refresh failed.
        setProfileError(error?.message || "Could not refresh your profile.");
      }
      return null;
    } finally {
      if (requestId === requestIdRef.current) setProfileLoading(false);
    }
  }, [sessionUserId]);

  useEffect(() => {
    if (isPending) return;
    if (!sessionUserId) {
      setProfile(null);
      setProfileError(null);
      return;
    }
    refresh();
  }, [isPending, sessionUserId, refresh]);

  // After a user signs in, the session updates asynchronously; refresh once it does.
  const login = useCallback(async () => {
    clearApiToken();
    return refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    clearApiToken();
    setProfile(null);
    try {
      await authClient.signOut();
    } catch {
      /* ignore network errors on sign-out */
    }
  }, []);

  const value = useMemo(() => {
    const profileUser = profile?.user || null;
    const sessionUser = session?.user || null;
    const user = profileUser
      ? profileUser
      : sessionUser
        ? {
            id: sessionUser.id,
            name: sessionUser.name || "",
            email: sessionUser.email || "",
            profileImage: sessionUser.image || "",
            role: "user",
            sellerStatus: null,
            isBanned: false,
          }
        : null;

    // We trust the DB-backed profile for role/sellerStatus; until it loads, fall back to session.
    const role = profileUser?.role || "user";
    const sellerStatus = profileUser?.sellerStatus ?? null;
    const isAuthenticated = Boolean(sessionUser);
    const loading = isPending || (isAuthenticated && !profileUser && profileLoading && !profileError);

    return {
      user,
      seller: profile?.seller || null,
      role,
      sellerStatus,
      isAdmin: role === "admin",
      isSeller: role === "seller" && sellerStatus === "approved",
      isPendingSeller: role === "seller" && sellerStatus === "pending",
      isAuthenticated,
      loading,
      profileLoading,
      profileError,
      refresh,
      login,
      logout,
    };
  }, [profile, profileError, profileLoading, session, isPending, refresh, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}

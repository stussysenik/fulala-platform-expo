/**
 * Convex provider + auth context.
 *
 * One Convex client pointed at the DEV deployment (the single source of truth —
 * same DB the web menu writes to, so a guest order here appears on /admin there).
 * On top of it, `AuthContext` owns the staff session: a token in SecureStore,
 * the current user, and login/logout. The guest path is unauthenticated and
 * needs no token — it carries a session id (see lib/session.ts) instead.
 *
 * The deployment URL is the only env-specific value in the app. It lives here,
 * not scattered through call sites.
 */
import React, { createContext, useContext, useEffect, useState } from "react";
import { ConvexProvider, ConvexReactClient, useConvex } from "convex/react";
import * as SecureStore from "expo-secure-store";

export const DEPLOYMENT_URL = "https://fleet-corgi-5.convex.cloud";

const convex = new ConvexReactClient(DEPLOYMENT_URL, { unsavedChangesWarning: false });

export type Role = "owner" | "manager" | "waiter" | "kitchen";

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

interface AuthState {
  user: CurrentUser | null;
  token: string | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

const TOKEN_KEY = "fulala.staff.token";

export function FulalaProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [ready, setReady] = useState(false);

  // Rehydrate the staff token from SecureStore on launch; if it validates,
  // populate the user. A stale/invalid token just clears — no hard failure.
  useEffect(() => {
    (async () => {
      const stored = await SecureStore.getItemAsync(TOKEN_KEY);
      if (stored) {
        try {
          const u = await convex.query("auth:validateSession" as any, { token: stored } as any) as any;
          if (u) {
            setToken(stored);
            setUser({ id: u.id, email: u.email, name: u.name, role: u.role });
          } else {
            await SecureStore.deleteItemAsync(TOKEN_KEY);
          }
        } catch {
          await SecureStore.deleteItemAsync(TOKEN_KEY);
        }
      }
      setReady(true);
    })();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await convex.mutation("auth:login" as any, { email, password } as any) as any;
    if (!res?.token) throw new Error("Login failed");
    await SecureStore.setItemAsync(TOKEN_KEY, res.token);
    setToken(res.token);
    setUser({ id: res.user.id, email: res.user.email, name: res.user.name, role: res.user.role });
  };

  const logout = async () => {
    if (token) {
      try {
        await convex.mutation("auth:logout" as any, { token } as any);
      } catch {
        // Best-effort; clear local state regardless.
      }
    }
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    setToken(null);
    setUser(null);
  };

  return (
    <ConvexProvider client={convex}>
      <AuthContext.Provider value={{ user, token, ready, login, logout }}>
        {children}
      </AuthContext.Provider>
    </ConvexProvider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within FulalaProvider");
  return ctx;
}

/** The Convex client, for imperative call sites (actions) outside React trees. */
export function useConvexClient(): ConvexReactClient {
  return convex;
}

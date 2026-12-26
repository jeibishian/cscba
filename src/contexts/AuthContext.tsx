import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { AuthUser, UserRole } from "@/types/types";
import { getCurrentUser, logout as apiLogout } from "@/services/api";

const TOKEN_KEY = "scout_token";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  canManage: boolean;
  isOwner: boolean;
  setSession: (token: string, user: AuthUser) => void;
  clearSession: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return;
    }
    getCurrentUser()
      .then((u) => setUser(u))
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const setSession = (token: string, u: AuthUser) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(u);
  };

  const clearSession = async () => {
    try {
      await apiLogout();
    } catch {
      // ignore
    }
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  };

  const refreshUser = async () => {
    const u = await getCurrentUser();
    setUser(u);
  };

  const role: UserRole | null = user?.role ?? null;
  const canManage = role === "owner" || role === "admin";
  const isOwner = role === "owner";

  return (
    <AuthContext.Provider
      value={{ user, loading, canManage, isOwner, setSession, clearSession, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
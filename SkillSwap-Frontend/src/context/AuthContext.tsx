import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from "../services/api";
import { authService } from "../services/skillSwapService";
import type { StudentUser } from "../types";
import { AuthContext } from "./useAuth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<StudentUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() =>
    Boolean(getStoredToken()),
  );

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return null;
    }

    try {
      const student = await authService.getMe();
      setUser(student);
      return student;
    } catch {
      clearStoredToken();
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!getStoredToken()) return;

    let active = true;
    authService
      .getMe()
      .then((student) => {
        if (active) setUser(student);
      })
      .catch(() => {
        clearStoredToken();
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (email: string, password: string, remember = true) => {
      const response = await authService.login({ email, password });
      setStoredToken(response.token, remember);
      setUser(response.student);
      return response.student;
    },
    [],
  );

  const signup = useCallback(
    async (fullName: string, email: string, password: string) => {
      await authService.signup({ fullName, email, password });
    },
    [],
  );

  const logout = useCallback(() => {
    clearStoredToken();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        signup,
        logout,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

import { createContext, useContext, useState, useEffect } from "react";
import { registerUser, loginUser, getMe } from "../api/auth";
import { getToken, setToken as saveToken } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [account, setAccount] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(() => !!getToken());
  // True while we're validating a stored token against /auth/me on first load —
  // lets the app show a loading state instead of flashing "logged out" then "logged in".
  const [isLoading, setIsLoading] = useState(() => !!getToken());

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setIsLoading(false);
      return;
    }
    getMe()
      .then((user) => {
        setAccount(user);
        setIsAuthenticated(true);
      })
      .catch(() => {
        // Token is expired/invalid — the server is the source of truth, so log out cleanly
        // rather than trusting stale local state.
        saveToken(null);
        setAccount(null);
        setIsAuthenticated(false);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const signup = ({ email, username, fullName, password }) =>
    registerUser({ email, username, fullName, password });

  const login = async ({ emailOrUsername, password }) => {
    const { access_token } = await loginUser({ emailOrUsername, password });
    saveToken(access_token);
    const user = await getMe();
    setAccount(user);
    setIsAuthenticated(true);
    return user;
  };

  const logout = () => {
    saveToken(null);
    setAccount(null);
    setIsAuthenticated(false);
  };

  // Lets ProfileContext push the updated user straight in after a PATCH/avatar upload,
  // instead of re-fetching /auth/me.
  const setAccountData = (patch) => {
    setAccount((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  return (
    <AuthContext.Provider
      value={{ account, isAuthenticated, isLoading, signup, login, logout, setAccountData }}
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
import { createContext, useContext, useState, useEffect } from "react";
import Api from "../lib/Api";

const AuthContext = createContext(null);
const TOKEN_KEY = "nexdb_token";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const isAuthenticated = !!token;

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    Api.get("/users/me")
      .then((res) => setUser(res.data))
      .catch(() => {
        setToken(null);
        localStorage.removeItem(TOKEN_KEY);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const signup = async ({ username, email, password }) => {
    await Api.post("/auth/register", { username, email, password });
  };

  const login = async ({ email, password }) => {
    const res = await Api.post("/auth/login", { email, password });
    const accessToken = res.data.access_token;
    localStorage.setItem(TOKEN_KEY, accessToken);
    setToken(accessToken);
    return res.data;
  };

  const loginWithGoogle = async ({ code, redirectUri }) => {
    const res = await Api.post("/auth/google/callback", {
      code,
      redirect_uri: redirectUri,
    });
    const accessToken = res.data.access_token;
    localStorage.setItem(TOKEN_KEY, accessToken);
    setToken(accessToken);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, token, isAuthenticated, loading, signup, login, loginWithGoogle, logout }}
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
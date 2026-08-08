import { createContext, useContext, useState, useEffect } from "react";
import { authApi } from "../lib/api/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  // Check if user is already logged in when the app starts
  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (token) {
      setIsAuthenticated(true);
      // Optional: you can later call /auth/me to get the real user data
    }
    setLoading(false);
  }, []);

  const login = async ({ email_or_username, password }) => {
    const data = await authApi.login({ email_or_username, password });
    localStorage.setItem("access_token", data.access_token);
    setIsAuthenticated(true);
    return data;
  };

  const register = async ({ email, username, full_name, password }) => {
    const userData = await authApi.register({
      email,
      username,
      full_name,
      password,
    });
    return userData;
  };

  const logout = () => {
    localStorage.removeItem("access_token");
    setUser(null);
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        loading,
        login,
        register,
        logout,
      }}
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
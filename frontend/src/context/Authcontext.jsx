import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

const ACCOUNT_KEY = "nexdb_account";
const SESSION_KEY = "nexdb_authenticated";

function readAccount() {
  try {
    const raw = localStorage.getItem(ACCOUNT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [account, setAccount] = useState(() => readAccount());
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => localStorage.getItem(SESSION_KEY) === "true"
  );

  const signup = ({ name, email }) => {
    const newAccount = { name, email };
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(newAccount));
    // Deliberately does NOT log the person in — they created an account, now they sign in with it.
    localStorage.setItem(SESSION_KEY, "false");
    setAccount(newAccount);
    setIsAuthenticated(false);
  };

  const login = () => {
    localStorage.setItem(SESSION_KEY, "true");
    setIsAuthenticated(true);
  };

  const logout = () => {
    localStorage.setItem(SESSION_KEY, "false");
    setIsAuthenticated(false);
  };

  const hasAccount = () => !!account;

  return (
    <AuthContext.Provider value={{ account, isAuthenticated, signup, login, logout, hasAccount }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
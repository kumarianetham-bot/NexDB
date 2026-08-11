import { createContext, useContext, useState } from "react";
import { registerUser, loginUser } from "../api/auth";
import { getToken, setToken as saveToken, decodeJwt } from "../api/client";

// Now backed by the real NexDB API (Render). The old "hasAccount" local-device check is
// gone on purpose — with a real multi-user backend, whether *an* account exists isn't
// something the browser can know client-side anymore. Login just asks the server and
// surfaces whatever error it returns (wrong password, unknown user, etc).
const AuthContext = createContext(null);

function readAccountFromToken() {
  const token = getToken();
  if (!token) return null;
  const claims = decodeJwt(token);
  if (!claims) return null;
  return {
    id: claims.sub ?? claims.user_id ?? claims.userid ?? null,
    username: claims.username ?? null,
    email: claims.email ?? null,
  };
}

export function AuthProvider({ children }) {
  const [account, setAccount] = useState(() => readAccountFromToken());
  const [isAuthenticated, setIsAuthenticated] = useState(() => !!getToken());

  // Does NOT log the person in — register only returns the created user, no token.
  // Matches the intended flow: create an account, then sign in with it separately.
  const signup = ({ email, username, fullName, password }) =>
    registerUser({ email, username, fullName, password });

  const login = async ({ emailOrUsername, password }) => {
    const { access_token } = await loginUser({ emailOrUsername, password });
    saveToken(access_token);
    const claims = decodeJwt(access_token);
    const newAccount = {
      id: claims?.sub ?? claims?.user_id ?? claims?.userid ?? null,
      username: claims?.username ?? emailOrUsername,
      email: claims?.email ?? null,
    };
    setAccount(newAccount);
    setIsAuthenticated(true);
    return newAccount;
  };

  const logout = () => {
    saveToken(null);
    setAccount(null);
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider value={{ account, isAuthenticated, signup, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
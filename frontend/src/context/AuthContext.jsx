import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../api";

const AuthContext = createContext(null);

// The real session lives in PHP. React only remembers who is logged in for display.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = still checking

  useEffect(() => {
    api("auth/me.php").then(setUser).catch(() => setUser(null));
  }, []);

  const logout = async () => {
    await api("auth/logout.php", "POST").catch(() => {});
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, setUser, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

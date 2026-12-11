import { createContext, useContext, useMemo, useState } from "react";

const AuthContext = createContext(null);

export function useAuth() {
  return useContext(AuthContext);
}

export default function Providers({ children }) {
  const [user, setUser] = useState({ name: "Alex Morgan", email: "alex.morgan@govcon360.com" });
  const value = useMemo(() => ({ user, logout: () => setUser(null) }), [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

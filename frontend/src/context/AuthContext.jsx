import { createContext, useContext } from "react";
import useLocalStorage from "../hooks/useLocalStorage.js";

const AuthContext = createContext(null);

const DEMO_USER = {
  id: "demo-user",
  name: "Demo User",
  email: "demo@taskly.app",
};

export function AuthProvider({ children }) {
  // Temporary frontend user store (replace with backend API calls later)
  const [users, setUsers] = useLocalStorage("taskly.users", [
    { ...DEMO_USER, password: "password123" },
  ]);
  const [user, setUser] = useLocalStorage("taskly.currentUser", null);

  const login = (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    const matched = users.find(
      (u) => u.email.toLowerCase() === cleanEmail && u.password === password
    );

    if (!matched) {
      return { ok: false, error: "Invalid email or password." };
    }

    const sessionUser = { id: matched.id, name: matched.name, email: matched.email };
    setUser(sessionUser);
    return { ok: true, user: sessionUser };
  };

  const signup = ({ name, email, password }) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim() || cleanEmail.split("@")[0];

    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: "An account with this email already exists." };
    }

    const newRecord = {
      id: `user-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      password,
    };

    setUsers((prev) => [...prev, newRecord]);

    const sessionUser = { id: newRecord.id, name: newRecord.name, email: newRecord.email };
    setUser(sessionUser);
    return { ok: true, user: sessionUser };
  };

  const loginDemo = () => {
    setUser(DEMO_USER);
    return { ok: true, user: DEMO_USER };
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        login,
        signup,
        loginDemo,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useNavigate } from "react-router-dom";

type AppRole = "admin" | "user" | "nominee";

interface AuthContextType {
  user: { id: string; email: string; full_name: string } | null;
  loading: boolean;
  roles: AppRole[];
  profile: { full_name: string; email: string; avatar_url: string | null; phone: string | null } | null;
  signOut: () => Promise<void>;
  isAdmin: boolean;
  isNominee: boolean;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthContextType["user"]>(null);
  const [loading, setLoading] = useState(true);
  const [roles, setRoles] = useState<AppRole[]>(["user"]); // Default role for now
  const [profile, setProfile] = useState<AuthContextType["profile"]>(null);

  const fetchUserData = () => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      setUser({ id: "1", email: userData.email || "", full_name: userData.fullName || "" });
      setProfile({ full_name: userData.fullName || "", email: userData.email || "", avatar_url: null, phone: null });
    } else {
      setUser(null);
      setProfile(null);
    }
  };

  const refreshProfile = async () => {
    fetchUserData();
  };

  useEffect(() => {
    fetchUserData();
    setLoading(false);
  }, []);

  const signOut = async () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        roles,
        profile,
        signOut,
        isAdmin: roles.includes("admin"),
        isNominee: roles.includes("nominee"),
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}

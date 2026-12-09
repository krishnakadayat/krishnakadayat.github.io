import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { 
  User, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  createUserWithEmailAndPassword
} from "firebase/auth";
import { auth } from "../firebase/firebase";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isDemoUser: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginDemo: () => void;
  logout: () => Promise<void>;
}

const ADMIN_IDENTIFIERS = new Set([
  "krishna",
  "admin",
  "krishnakadayat112@gmail.com"
]);
const ADMIN_PASSWORD = "kadayatk";

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isDemoUser, setIsDemoUser] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        setIsDemoUser(false);
      } else {
        setUser(null);
        setIsDemoUser(false);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const normalizedPassword = password.trim();

      if (ADMIN_IDENTIFIERS.has(normalizedEmail) && normalizedPassword === ADMIN_PASSWORD) {
        setUser({
          uid: "admin-krishna",
          email: "krishna",
          displayName: "Krishna Kadayat (Admin)",
          emailVerified: true,
          metadata: {}
        } as User);
        setIsDemoUser(true);
        return;
      }

      throw new Error("Invalid admin credentials");
    } finally {
      setLoading(false);
    }
  };

  const loginDemo = () => {
    setIsDemoUser(false);
    setUser(null);
  };

  const logout = async () => {
    setLoading(true);
    try {
      await signOut(auth);
      setUser(null);
      setIsDemoUser(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, isDemoUser, login, loginDemo, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

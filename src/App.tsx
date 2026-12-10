import React, { useState, useLayoutEffect } from "react";
import { HashRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import About from "./pages/About";
import Projects from "./pages/Projects";
import Contact from "./pages/Contact";
import Admin from "./pages/Admin";
import Account from "./pages/Account";

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("portfolio-theme");
      if (saved) return saved === "dark";
    }
    // Default to a polished light theme
    return false;
  });

  useLayoutEffect(() => {
    // Sync dark mode class with root HTML element before paint
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
      root.setAttribute("data-theme", "dark");
      window.localStorage.setItem("portfolio-theme", "dark");
    } else {
      root.classList.remove("dark");
      root.setAttribute("data-theme", "light");
      window.localStorage.setItem("portfolio-theme", "light");
    }
  }, [darkMode]);

  const setTheme = (enabled: boolean) => {
    const root = window.document.documentElement;
    root.classList.toggle("dark", enabled);
    root.setAttribute("data-theme", enabled ? "dark" : "light");
    window.localStorage.setItem("portfolio-theme", enabled ? "dark" : "light");
    setDarkMode(enabled);
  };

  return (
    <AuthProvider>
      <Router>
        <div
          data-theme={darkMode ? "dark" : "light"}
          className="flex flex-col min-h-screen bg-transparent text-zinc-900 dark:text-zinc-100 transition-colors duration-300"
          style={{
            backgroundColor: darkMode ? "#14090a" : "#f8fafc",
            color: darkMode ? "#f7eeee" : "#1f1718",
          }}
        >
          
          {/* Main Navigation Header */}
          <Navbar darkMode={darkMode} setDarkMode={setTheme} />

          {/* Core Content Layout with smooth entries */}
          <main className="flex-grow">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/courses" element={<Projects />} />
              <Route path="/projects" element={<Navigate to="/courses" replace />} />
              <Route path="/blog" element={<Navigate to="/" replace />} />
              <Route path="/blog/:slug" element={<Navigate to="/" replace />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/account" element={<Account />} />
              <Route path="/register" element={<Account initialMode="register" />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          {/* Global Branding Footer */}
          <Footer />

        </div>
      </Router>
    </AuthProvider>
  );
}

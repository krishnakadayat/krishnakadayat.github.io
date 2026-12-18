import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Sun, Moon, Menu, X, Terminal, ArrowRight, LayoutDashboard, LogOut, LogIn } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { motion, AnimatePresence } from "motion/react";

interface NavbarProps {
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
}

export default function Navbar({ darkMode, setDarkMode }: NavbarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const { user, isAdmin, logout } = useAuth();

  const navLinks = [
    { name: "Home", path: "/" },
    { name: "About", path: "/about" },
    { name: "Courses", path: "/courses" },
    { name: "Contact", path: "/contact" },
    ...(!user ? [{ name: "Admin", path: "/admin" }] : [])
  ];

  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };

  return (
    <nav
      className="sticky top-0 z-40 w-full border-b border-[#4a171b] bg-[#14090a]/95 backdrop-blur-xl shadow-[0_10px_30px_rgba(0,0,0,0.18)]"
      style={{
        backgroundColor: darkMode ? "rgba(20, 9, 10, 0.96)" : "rgba(255, 250, 250, 0.96)",
        borderColor: darkMode ? "#4a171b" : "#eadada",
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex-shrink-0 flex items-center">
            <Link to="/" className="flex items-center space-x-2 text-zinc-900 dark:text-zinc-50 font-serif font-bold tracking-[0.08em] text-lg">
              <span className="text-[#c53b44]">KRISHNA</span>
              <span className="text-xs font-sans tracking-normal text-zinc-500 dark:text-[#c9aeb0]">ACADEMY</span>
            </Link>
          </div>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center space-x-1">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                className={`relative px-3 py-2 rounded-md font-mono text-xs tracking-tight transition-colors duration-200 ${
                  isActive(link.path)
                    ? "text-slate-900 dark:text-white font-medium"
                    : "text-slate-500 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-300"
                }`}
              >
                {link.name}
                {isActive(link.path) && (
                  <motion.div
                    layoutId="navbar-indicator"
                    className="absolute bottom-0 left-3 right-3 h-0.5 bg-gradient-to-r from-red-500 to-blue-600 rounded-full"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
              </Link>
            ))}

            {/* Admin indicator link / login */}
            {user && isAdmin ? (
              <div className="flex items-center space-x-1 pl-2 border-l border-gray-200 dark:border-gray-800">
                <Link
                  to="/admin"
                  className="flex items-center space-x-1 bg-gradient-to-r from-blue-600 to-red-500 hover:brightness-110 text-white px-3 py-1.5 rounded-md font-mono text-xs shadow-sm"
                >
                  <LayoutDashboard size={13} />
                  <span>Dashboard</span>
                </Link>
                <button
                  onClick={logout}
                  className="p-1.5 text-zinc-400 hover:text-red-500 rounded-md transition-colors"
                  title="Logout"
                >
                  <LogOut size={14} />
                </button>
              </div>
            ) : user ? (
              <div className="flex items-center space-x-1 pl-2 border-l border-gray-200 dark:border-gray-800">
                <Link
                  to="/account"
                  className="flex items-center space-x-1 rounded-md bg-gradient-to-r from-blue-600 to-red-500 px-3 py-1.5 font-mono text-xs text-white shadow-sm hover:brightness-110"
                >
                  <LayoutDashboard size={13} />
                  <span>My Learning</span>
                </Link>
                <button
                  onClick={logout}
                  className="p-1.5 text-zinc-400 hover:text-red-500 rounded-md transition-colors"
                  title="Logout"
                  aria-label="Logout"
                >
                  <LogOut size={14} />
                </button>
              </div>
            ) : (
              <Link
                to="/account"
                className="ml-2 inline-flex items-center gap-1.5 rounded-md bg-gradient-to-r from-blue-600 to-red-500 px-3 py-1.5 font-mono text-xs text-white shadow-sm transition hover:brightness-110"
              >
                <LogIn size={13} />
                <span>Login</span>
              </Link>
            )}

            {/* Dark Mode Toggle */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="ml-4 p-2 text-blue-600 dark:text-blue-300 hover:text-red-500 dark:hover:text-red-400 rounded-full transition-colors bg-blue-50 dark:bg-slate-900 border border-blue-100 dark:border-slate-800"
              aria-label="Toggle Theme"
            >
              {darkMode ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>

          {/* Mobile menu button */}
          <div className="flex items-center space-x-2 md:hidden">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-1.5 text-blue-600 dark:text-blue-300 hover:text-red-500 dark:hover:text-red-400 rounded-full transition-colors bg-blue-50 dark:bg-slate-900 border border-blue-100 dark:border-slate-800"
              aria-label="Toggle Theme"
            >
              {darkMode ? <Sun size={14} /> : <Moon size={14} />}
            </button>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded-md bg-zinc-100/50 dark:bg-zinc-900/50"
            >
              {isOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t border-gray-100 dark:border-gray-900 bg-white dark:bg-zinc-950 overflow-hidden"
          >
            <div className="px-2 pt-2 pb-4 space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  to={link.path}
                  onClick={() => setIsOpen(false)}
                  className={`block px-3 py-2 rounded-md font-mono text-sm ${
                    isActive(link.path)
                      ? "bg-zinc-100 dark:bg-zinc-950 text-zinc-900 dark:text-white font-medium"
                      : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 hover:text-zinc-900 dark:hover:text-white"
                  }`}
                >
                  {link.name}
                </Link>
              ))}
              {user && isAdmin ? (
                <>
                  <Link
                    to="/admin"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center space-x-2 px-3 py-2 rounded-md font-mono text-sm text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                  >
                    <LayoutDashboard size={14} />
                    <span>Admin Dashboard</span>
                  </Link>
                  <button
                    onClick={() => {
                      logout();
                      setIsOpen(false);
                    }}
                    className="w-full flex items-center space-x-2 px-3 py-2 rounded-md font-mono text-sm text-red-500 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 text-left"
                  >
                    <LogOut size={14} />
                    <span>Logout</span>
                  </button>
                </>
              ) : user ? (
                <>
                  <Link
                    to="/account"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center space-x-2 px-3 py-2 rounded-md font-mono text-sm text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                  >
                    <LayoutDashboard size={14} />
                    <span>My Learning</span>
                  </Link>
                  <button
                    onClick={() => {
                      logout();
                      setIsOpen(false);
                    }}
                    className="w-full flex items-center space-x-2 px-3 py-2 rounded-md font-mono text-sm text-red-500 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 text-left"
                  >
                    <LogOut size={14} />
                    <span>Logout</span>
                  </button>
                </>
              ) : (
                <Link
                  to="/account"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center space-x-2 px-3 py-2 rounded-md font-mono text-sm text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                >
                  <LogIn size={14} />
                  <span>Login</span>
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

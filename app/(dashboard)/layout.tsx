"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { logout, getSystemStatus } from "../lib/api";
import {
  LayoutDashboard,
  AlertTriangle,
  FileSearch,
  LogOut,
  Menu,
  X,
  Activity,
  Palette,
  ShieldAlert,
} from "lucide-react";

interface ThemeOption {
  name: string;
  value: string;
  class: string;
}

const THEMES: ThemeOption[] = [
  { name: "Slate", value: "slate", class: "bg-slate-400" },
  { name: "Rose", value: "rose", class: "bg-rose-500" },
  { name: "Emerald", value: "emerald", class: "bg-emerald-500" },
  { name: "Violet", value: "violet", class: "bg-violet-500" },
  { name: "Amber", value: "amber", class: "bg-amber-500" },
  { name: "Blue", value: "blue", class: "bg-blue-500" },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeTheme, setActiveTheme] = useState("slate");
  const [isOnline, setIsOnline] = useState(true);

  // Load and apply initial theme
  useEffect(() => {
    const savedTheme = localStorage.getItem("anpr_theme") || "slate";
    setActiveTheme(savedTheme);
    document.documentElement.setAttribute("data-theme", savedTheme);
  }, []);

  // Poll system status to show live online indicator
  useEffect(() => {
    const checkStatus = async () => {
      try {
        await getSystemStatus();
        setIsOnline(true);
      } catch {
        setIsOnline(false);
      }
    };
    checkStatus();
    const interval = setInterval(checkStatus, 15000);
    return () => clearInterval(interval);
  }, []);

  const changeTheme = (themeValue: string) => {
    setActiveTheme(themeValue);
    document.documentElement.setAttribute("data-theme", themeValue);
    localStorage.setItem("anpr_theme", themeValue);
  };

  const handleLogout = async () => {
    await logout();
    router.push("/login");
    router.refresh();
  };

  const navigation = [
    { name: "Overview", href: "/", icon: LayoutDashboard },
    { name: "Violations Log", href: "/violations", icon: AlertTriangle },
    { name: "Vehicle Detections", href: "/detections", icon: FileSearch },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background">
      
      {/* ── MOBILE HEADER ── */}
      <header className="lg:hidden flex items-center justify-between px-5 py-4 border-b border-border bg-card/40 backdrop-blur-md sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <Activity className="w-6 h-6 text-primary" />
          <span className="font-bold text-foreground tracking-wide uppercase text-sm">
            ANPR <span className="text-primary">2.0</span>
          </span>
        </div>
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-1.5 border border-border rounded-lg text-foreground hover:bg-muted/30 transition-colors"
        >
          {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* ── MOBILE OVERLAY DRAWER ── */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          {/* Overlay mask */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          {/* Menu Card Drawer */}
          <div className="relative flex flex-col w-72 max-w-xs bg-card border-r border-border p-6 h-full shadow-2xl animate-in slide-in-from-left duration-200">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-2">
                <Activity className="w-6 h-6 text-primary" />
                <span className="font-bold text-foreground tracking-wide uppercase">
                  ANPR <span className="text-primary">2.0</span>
                </span>
              </div>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-1.5 border border-border rounded-lg text-foreground hover:bg-muted/30"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Nav links */}
            <nav className="flex-1 space-y-1.5">
              {navigation.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                      isActive
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                    }`}
                  >
                    <item.icon className="w-5 h-5" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Bottom Config / Theme switcher */}
            <div className="border-t border-border/60 pt-6 mt-auto space-y-6">
              {/* Theme customizer */}
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  <Palette className="w-3.5 h-3.5" />
                  <span>Color Theme</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {THEMES.map((t) => (
                    <button
                      key={t.value}
                      onClick={() => changeTheme(t.value)}
                      title={t.name}
                      className={`w-6.5 h-6.5 rounded-full ${t.class} border-2 transition-all scale-100 hover:scale-110 cursor-pointer ${
                        activeTheme === t.value ? "border-foreground ring-2 ring-primary/40" : "border-transparent"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Status and Action */}
              <div className="flex items-center justify-between text-xs pt-2">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span className={`w-2.5 h-2.5 rounded-full ${isOnline ? "bg-emerald-500 animate-pulse" : "bg-rose-500"}`} />
                  <span>{isOnline ? "API connected" : "API Offline"}</span>
                </span>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 font-bold text-rose-400 hover:text-rose-500 hover:underline cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── DESKTOP SIDEBAR ── */}
      <aside className="hidden lg:flex flex-col w-64 border-r border-border bg-card/35 backdrop-blur-xl h-screen sticky top-0 shrink-0 p-6 z-30">
        {/* Branding header */}
        <div className="flex items-center gap-2.5 mb-8">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
            <Activity className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="font-bold text-foreground tracking-wide uppercase text-sm leading-none">
              ANPR <span className="text-primary">2.0</span>
            </div>
            <span className="text-[10px] text-muted-foreground uppercase tracking-widest pl-0.5">MINIMALIST</span>
          </div>
        </div>

        {/* Sidebar Nav */}
        <nav className="flex-1 space-y-1.5">
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-semibold transition-all ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/10"
                    : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                }`}
              >
                <item.icon className="w-5 h-5" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Desktop Theme Customizer and User Controls */}
        <div className="border-t border-border/60 pt-6 space-y-6">
          {/* Theme Selector */}
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              <Palette className="w-3.5 h-3.5" />
              <span>Color Theme</span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {THEMES.map((t) => (
                <button
                  key={t.value}
                  onClick={() => changeTheme(t.value)}
                  title={t.name}
                  className={`w-6.5 h-6.5 rounded-full ${t.class} border-2 transition-all scale-100 hover:scale-115 cursor-pointer ${
                    activeTheme === t.value ? "border-foreground ring-2 ring-primary/45" : "border-transparent"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Connection and Logout */}
          <div className="flex items-center justify-between text-xs pt-1.5">
            <span className="flex items-center gap-2 text-muted-foreground">
              <span className={`w-2 h-2 rounded-full ${isOnline ? "bg-emerald-500 animate-pulse" : "bg-rose-500"}`} />
              <span>{isOnline ? "API connected" : "API Offline"}</span>
            </span>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 font-bold text-rose-400 hover:text-rose-500 hover:underline cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* ── MAIN DASHBOARD CONTAINER ── */}
      <main className="flex-1 min-h-[calc(100vh-68px)] lg:min-h-screen p-5 sm:p-8 lg:p-10 overflow-y-auto">
        <div className="max-w-7xl mx-auto w-full">
          {children}
        </div>
      </main>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { login } from "../lib/api";
import { Shield, User, Lock, Activity, AlertTriangle } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Please fill in all fields.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await login(username, password);
      // Success: redirect to dashboard
      router.push("/");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Invalid username or password.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div 
      className="relative min-h-screen flex items-center justify-center px-4 overflow-hidden select-none"
      style={{
        backgroundImage: "url('/welcome-arch.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Dark Overlay for readability */}
      <div className="absolute inset-0 bg-black/60 pointer-events-none z-0" />
      
      {/* Background Watermarks (Evenly placed, opacity adjusted for dark background) */}
      <div className="absolute inset-0 hidden md:flex items-center justify-between px-16 lg:px-32 pointer-events-none z-0">
        {/* Left Side Logo */}
        <div className="w-[35vw] h-[35vw] max-w-[400px] max-h-[400px] flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/castillejos.png"
            alt="Bayan ng Castillejos"
            className="w-full h-full object-contain opacity-[0.25]"
          />
        </div>
        
        {/* Right Side Logo */}
        <div className="w-[35vw] h-[35vw] max-w-[400px] max-h-[400px] flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/prmsu.png"
            alt="PRMSU"
            className="w-full h-full object-contain opacity-[0.25]"
          />
        </div>
      </div>

      {/* Frost Glassmorphism Card (Styled for white theme background) */}
      <div className="w-full max-w-md bg-white/40 backdrop-blur-2xl border border-white/50 shadow-2xl rounded-2xl p-8 relative z-10">
        
        {/* Header Branding */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-13 h-13 rounded-2xl bg-zinc-100 border border-zinc-200 flex items-center justify-center mb-4 text-zinc-800">
            <Activity className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 text-center">
            ANPR MONITOR <span className="text-zinc-500 font-semibold">2.0</span>
          </h1>
          <p className="text-sm text-zinc-500 mt-1.5 text-center font-medium">
            Automatic License Plate & Noise Violation System
          </p>
        </div>

        {/* Form Error Alert */}
        {error && (
          <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm flex items-center gap-2.5 animate-in fade-in slide-in-from-top-1">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5 pl-1">
              Username
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                <User className="w-4 h-4" />
              </span>
              <input
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isLoading}
                placeholder="Enter username"
                className="w-full pl-10 pr-4 py-3 bg-white/50 border border-zinc-200 focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400 rounded-xl text-zinc-900 text-sm placeholder:text-zinc-400 outline-none transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1.5 pl-1">
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-3 bg-white/50 border border-zinc-200 focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400 rounded-xl text-zinc-900 text-sm placeholder:text-zinc-400 outline-none transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-3 bg-zinc-900 hover:bg-zinc-800 text-white font-semibold rounded-xl text-sm shadow-md hover:shadow-zinc-900/10 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Authenticating...</span>
              </>
            ) : (
              <>
                <Shield className="w-4 h-4" />
                <span>Log In Securely</span>
              </>
            )}
          </button>
        </form>

        {/* Footer branding details */}
        <div className="mt-8 text-center text-xs text-zinc-450 border-t border-zinc-200/50 pt-5">
          ANPR Node ID: ANPR-SYS-W10
        </div>
      </div>
    </div>
  );
}

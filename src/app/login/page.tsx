"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Shield, Key, Mail, User, Briefcase, ChevronRight, Activity } from "lucide-react";

export default function LoginPage() {
  const { user, login, signup, loading, isMock } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState("Security Engineer");
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      router.push("/");
    }
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email) {
      setError("Email is required");
      return;
    }

    try {
      if (isSignUp) {
        if (!displayName) {
          setError("Display Name is required");
          return;
        }
        await signup(email, displayName, role);
      } else {
        if (!password && !isMock) {
          setError("Password is required");
          return;
        }
        await login(email, password || "default_pw");
      }
      router.push("/");
    } catch (err: any) {
      setError(err.message || "Authentication failed. Try again.");
    }
  };

  const handleQuickSignIn = async (presetEmail: string, name: string, presetRole: string) => {
    setError(null);
    try {
      if (isMock) {
        await signup(presetEmail, name, presetRole);
        router.push("/");
      }
    } catch (err: any) {
      setError(err.message || "Quick Sign-In failed");
    }
  };

  if (loading && !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#06080e] relative text-[#f8fafc]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.08)_0%,transparent_70%)]" />
        <div className="flex flex-col items-center gap-4 z-10">
          <div className="relative">
            <Shield className="w-12 h-12 text-[#06b6d4] animate-pulse" />
            <Activity className="w-5 h-5 text-[#6366f1] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>
          <div className="text-xl font-semibold tracking-wider text-slate-200">AUTHENTICATING...</div>
          <div className="w-24 h-1 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-cyan-500 to-indigo-500 w-1/2 rounded-full animate-[loading_1s_ease-in-out_infinite]" />
          </div>
        </div>
        <style jsx global>{`
          @keyframes loading {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(200%); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#06080e] relative text-[#f8fafc]">
      {/* Decorative Blur Spheres */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-600/5 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-5xl grid md:grid-cols-12 gap-8 z-10">
        
        {/* Left Side: Product Details */}
        <div className="md:col-span-5 flex flex-col justify-center space-y-6 text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start gap-3">
            <div className="p-2.5 bg-cyan-950/50 border border-cyan-500/20 rounded-xl">
              <Shield className="w-8 h-8 text-[#06b6d4]" />
            </div>
            <div>
              <div className="font-bold text-sm tracking-[0.2em] text-cyan-400">ENCRYPTED ARMOUR</div>
              <div className="text-xs text-slate-400 font-medium">WORKSPACE CORE MODULE</div>
            </div>
          </div>

          <div className="space-y-3">
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
              EA <span className="text-gradient">Meetings</span>
            </h1>
            <p className="text-slate-400 text-sm md:text-base max-w-sm leading-relaxed mx-auto md:mx-0">
              Enterprise-grade real-time video collaboration, secured with defense-in-depth architecture.
            </p>
          </div>

          {isMock && (
            <div className="glass-panel p-5 rounded-2xl border border-slate-800/80 space-y-4 max-w-md mx-auto md:mx-0">
              <div className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                Workspace Presets (Sandbox Mode)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickSignIn("alice@ea.net", "Alice Vance", "Cyber Incident Lead")}
                  className="p-2.5 rounded-xl border border-slate-800 bg-[#0b0f19]/40 hover:bg-slate-900/60 hover:border-cyan-500/30 text-xs text-left transition-all"
                >
                  <div className="font-semibold text-slate-200">Alice Vance</div>
                  <div className="text-[10px] text-cyan-400 truncate">Incident Lead</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickSignIn("bob@ea.net", "Bob Mercer", "Cryptographer")}
                  className="p-2.5 rounded-xl border border-slate-800 bg-[#0b0f19]/40 hover:bg-slate-900/60 hover:border-cyan-500/30 text-xs text-left transition-all"
                >
                  <div className="font-semibold text-slate-200">Bob Mercer</div>
                  <div className="text-[10px] text-indigo-400 truncate">Cryptographer</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickSignIn("carol@ea.net", "Carol Danvers", "Director of IT")}
                  className="p-2.5 rounded-xl border border-slate-800 bg-[#0b0f19]/40 hover:bg-slate-900/60 hover:border-cyan-500/30 text-xs text-left transition-all"
                >
                  <div className="font-semibold text-slate-200">Carol Danvers</div>
                  <div className="text-[10px] text-teal-400 truncate">IT Director</div>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Form */}
        <div className="md:col-span-7 flex justify-center">
          <div className="w-full max-w-md glass-panel p-8 rounded-3xl border border-slate-800/80 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-2xl pointer-events-none" />
            
            <h2 className="text-xl font-bold tracking-tight text-slate-100 mb-2">
              {isSignUp ? "Register Workspace Profile" : "Access Workspace Portal"}
            </h2>
            <p className="text-slate-400 text-xs mb-6">
              {isSignUp 
                ? "Configure your professional cryptographic profile parameters." 
                : "Authorize secure credentials to access workspace meetings."
              }
            </p>

            {error && (
              <div className="mb-4 p-3 bg-red-950/40 border border-red-500/30 rounded-xl text-xs text-red-400 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Workspace Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
                  <input
                    type="email"
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 rounded-xl text-sm glass-input font-medium"
                  />
                </div>
              </div>

              {isSignUp && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
                      <input
                        type="text"
                        placeholder="John Doe"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 rounded-xl text-sm glass-input font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                      Workspace Role
                    </label>
                    <div className="relative">
                      <Briefcase className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 rounded-xl text-sm glass-input font-medium appearance-none"
                      >
                        <option value="Security Engineer" className="bg-[#0b0f19]">Security Engineer</option>
                        <option value="System Architect" className="bg-[#0b0f19]">System Architect</option>
                        <option value="Network Administrator" className="bg-[#0b0f19]">Network Administrator</option>
                        <option value="Director of Engineering" className="bg-[#0b0f19]">Director of Engineering</option>
                        <option value="Product Manager" className="bg-[#0b0f19]">Product Manager</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {!isSignUp && (
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Access Code / Password
                  </label>
                  <div className="relative">
                    <Key className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
                    <input
                      type="password"
                      placeholder={isMock ? "Anything fits in Sandbox Mode" : "••••••••"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-11 pr-4 py-3 rounded-xl text-sm glass-input font-medium"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl cyber-button-primary flex items-center justify-center gap-2 cursor-pointer mt-6"
              >
                <span>{isSignUp ? "Initialize Profile" : "Decrypt & Enter"}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-slate-800/80 text-center">
              <button
                type="button"
                onClick={() => setIsSignUp(!isSignUp)}
                className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold transition"
              >
                {isSignUp 
                  ? "Already registered? Sign in here" 
                  : "Need a custom security identity? Create profile"
                }
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

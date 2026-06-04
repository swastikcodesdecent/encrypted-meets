"use client";

import React, { useState } from "react";
import { KeyRound, ShieldAlert, X } from "lucide-react";
import { db, doc, getDoc } from "@/lib/firebase";

interface JoinMeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJoinLobby: (token: string) => void;
}

export default function JoinMeetingModal({ isOpen, onClose, onJoinLobby }: JoinMeetingModalProps) {
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token.trim()) return;

    setLoading(true);
    setError(null);
    const cleanedToken = token.trim();

    try {
      const meetDocRef = doc(db, "meetings", cleanedToken);
      const meetSnap = await getDoc(meetDocRef);

      if (!meetSnap.exists()) {
        setError("Invalid security token. Please verify and try again.");
        setLoading(false);
        return;
      }

      const meetData = meetSnap.data();
      if (meetData?.status === "ended") {
        setError("This meeting has already concluded.");
        setLoading(false);
        return;
      }

      if (meetData?.locked) {
        setError("This meeting is currently locked by the host.");
        setLoading(false);
        return;
      }

      onJoinLobby(cleanedToken);
    } catch (e: any) {
      console.error(e);
      setError("Error verifying credentials. Check network status.");
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-md glass-panel-glow rounded-3xl border border-slate-800/80 shadow-2xl relative overflow-hidden text-[#f8fafc]">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-800/60 border border-transparent hover:border-slate-800 transition"
        >
          <X className="w-4 h-4 text-slate-400" />
        </button>

        <div className="p-6 md:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-950/40 border border-indigo-500/20 rounded-xl">
              <KeyRound className="w-6 h-6 text-[#6366f1]" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Decrypt Session</h3>
              <p className="text-xs text-slate-400">Enter a secure token to connect to a workspace room.</p>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-950/30 border border-red-500/20 rounded-xl text-xs text-red-400 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Security Token / Key
              </label>
              <input
                type="text"
                placeholder="ea-meet-xxxx-xxxx"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-xl text-sm glass-input font-mono tracking-wider font-semibold text-center uppercase"
              />
            </div>

            <div className="pt-4 flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 px-4 rounded-xl cyber-button-secondary font-semibold text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 px-4 rounded-xl cyber-button-primary text-sm flex items-center justify-center font-semibold cursor-pointer disabled:opacity-75"
              >
                <span>{loading ? "Decrypting..." : "Connect Session"}</span>
              </button>
            </div>
          </form>

        </div>
      </div>
    </div>
  );
}

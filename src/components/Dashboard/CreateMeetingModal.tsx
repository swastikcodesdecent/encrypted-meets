"use client";

import React, { useState } from "react";
import { db, doc, setDoc } from "@/lib/firebase";
import { Shield, Users, Copy, Check, Clock, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

interface CreateMeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJoinLobby: (token: string) => void;
}

export default function CreateMeetingModal({ isOpen, onClose, onJoinLobby }: CreateMeetingModalProps) {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [waitingRoom, setWaitingRoom] = useState(true);
  const [limit, setLimit] = useState(8);
  const [loading, setLoading] = useState(false);
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !user) return;

    setLoading(true);
    try {
      // Generate a nice, unique secure token
      const randomStr = Math.random().toString(36).substr(2, 8);
      const token = `ea-meet-${randomStr.slice(0, 4)}-${randomStr.slice(4)}`;
      
      const meetingRef = doc(db, "meetings", token);
      const newMeeting = {
        id: token,
        title,
        description,
        hostId: user.uid,
        hostName: user.displayName,
        createdAt: Date.now(),
        status: "active",
        waitingRoom,
        limit,
        locked: false
      };

      await setDoc(meetingRef, newMeeting);
      setGeneratedToken(token);
    } catch (e) {
      console.error("Error creating meeting:", e);
    } finally {
      setLoading(false);
    }
  };

  const getInviteLink = () => {
    if (typeof window === "undefined" || !generatedToken) return "";
    return `${window.location.origin}/meeting/${generatedToken}`;
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(getInviteLink());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-lg glass-panel-glow rounded-3xl border border-slate-800/80 shadow-2xl relative overflow-hidden text-[#f8fafc]">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-800/60 border border-transparent hover:border-slate-800 transition"
        >
          <X className="w-4 h-4 text-slate-400" />
        </button>

        <div className="p-6 md:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-950/40 border border-cyan-500/20 rounded-xl">
              <Shield className="w-6 h-6 text-[#06b6d4]" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Host Secured Conference</h3>
              <p className="text-xs text-slate-400">Initialize a workspace cryptographic communication session.</p>
            </div>
          </div>

          {!generatedToken ? (
            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Session Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Q3 Security Briefing"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-xl text-sm glass-input font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Description (Optional)
                </label>
                <textarea
                  placeholder="Scope, parameters, or objective description..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl text-sm glass-input font-medium h-20 resize-none"
                />
              </div>

              {/* Host Controls */}
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Waiting Room Gate
                  </label>
                  <button
                    type="button"
                    onClick={() => setWaitingRoom(!waitingRoom)}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold border flex items-center justify-center gap-2 transition ${
                      waitingRoom 
                        ? "bg-cyan-950/20 border-cyan-500/30 text-cyan-400" 
                        : "bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>{waitingRoom ? "Enabled" : "Disabled"}</span>
                  </button>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Participant Limit
                  </label>
                  <div className="flex items-center bg-[#0f172a]/60 border border-slate-800 rounded-xl px-3 py-1.5 justify-between">
                    <button
                      type="button"
                      disabled={limit <= 2}
                      onClick={() => setLimit(prev => Math.max(2, prev - 1))}
                      className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center font-bold text-sm text-slate-200 transition disabled:opacity-50"
                    >
                      -
                    </button>
                    <div className="flex items-center gap-1">
                      <span className="font-bold text-slate-200 text-sm">{limit}</span>
                      <Users className="w-3.5 h-3.5 text-slate-500" />
                    </div>
                    <button
                      type="button"
                      disabled={limit >= 10}
                      onClick={() => setLimit(prev => Math.min(10, prev + 1))}
                      className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center font-bold text-sm text-slate-200 transition disabled:opacity-50"
                    >
                      +
                    </button>
                  </div>
                </div>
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
                  className="flex-1 py-3 px-4 rounded-xl cyber-button-primary text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                >
                  <span>{loading ? "Generating..." : "Generate Session"}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-5 animate-fade-in">
              <div className="p-4 bg-emerald-950/20 border border-emerald-500/20 rounded-2xl flex flex-col items-center justify-center text-center space-y-2">
                <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold">✓</div>
                <div className="font-bold text-slate-200 text-sm">Meeting Key Generated Successfully</div>
                <p className="text-[11px] text-slate-400">Share this session key or the invite link with participants.</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Security Token
                  </label>
                  <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl text-center font-mono font-bold text-[#06b6d4] text-lg tracking-wider">
                    {generatedToken}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Invite Link
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={getInviteLink()}
                      className="flex-1 bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-400 truncate font-mono outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="p-2.5 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 hover:border-cyan-500/40 text-slate-300 transition"
                    >
                      {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3 px-4 rounded-xl cyber-button-secondary font-semibold text-sm cursor-pointer"
                >
                  Close Window
                </button>
                <button
                  type="button"
                  onClick={() => onJoinLobby(generatedToken)}
                  className="flex-1 py-3 px-4 rounded-xl cyber-button-primary text-sm flex items-center justify-center font-semibold cursor-pointer"
                >
                  Enter Meeting Room
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

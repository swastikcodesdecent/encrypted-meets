"use client";

import React, { useState, useEffect } from "react";
import { useMeeting } from "@/context/MeetingContext";
import { useAuth } from "@/context/AuthContext";
import { 
  Mic, 
  MicOff, 
  Video, 
  VideoOff, 
  ScreenShare, 
  Hand, 
  Users, 
  MessageSquare, 
  Maximize, 
  Minimize, 
  Link, 
  Check, 
  LogOut, 
  PhoneOff
} from "lucide-react";

interface MeetingControlsProps {
  activePanel: "chat" | "participants" | "none";
  setActivePanel: (panel: "chat" | "participants" | "none") => void;
}

export default function MeetingControls({ activePanel, setActivePanel }: MeetingControlsProps) {
  const { user } = useAuth();
  const {
    meetingId,
    meetingData,
    isMicMuted,
    isCamOff,
    isScreenSharing,
    handRaised,
    participants,
    toggleMic,
    toggleCamera,
    toggleScreenShare,
    toggleHandRaise,
    leaveMeeting,
    endMeeting
  } = useMeeting();

  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  const isHost = meetingData?.hostId === user?.uid;
  const activeCount = participants.filter(p => p.status === "active").length;
  const waitingCount = participants.filter(p => p.status === "waiting").length;

  // Sync fullscreen state
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const handleCopy = () => {
    if (typeof window === "undefined" || !meetingId) return;
    const link = `${window.location.origin}/meeting/${meetingId}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.error("Fullscreen request failed:", err);
      });
    } else {
      document.exitFullscreen();
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto glass-panel p-4 rounded-2xl border border-slate-800/80 backdrop-blur-xl shadow-2xl flex flex-wrap gap-4 items-center justify-between">
      
      {/* 1. Left Cluster: Device controls */}
      <div className="flex items-center gap-2">
        <button
          onClick={toggleMic}
          className={`p-3 rounded-xl border transition cursor-pointer ${
            isMicMuted 
              ? "bg-red-500/20 text-red-400 border-red-500/30 hover:bg-red-500/35" 
              : "bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800"
          }`}
          title={isMicMuted ? "Unmute Mic" : "Mute Mic"}
        >
          {isMicMuted ? <MicOff className="w-4.5 h-4.5" /> : <Mic className="w-4.5 h-4.5" />}
        </button>

        <button
          onClick={toggleCamera}
          className={`p-3 rounded-xl border transition cursor-pointer ${
            isCamOff 
              ? "bg-red-500/20 text-red-400 border-red-500/30 hover:bg-red-500/35" 
              : "bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800"
          }`}
          title={isCamOff ? "Enable Video" : "Disable Video"}
        >
          {isCamOff ? <VideoOff className="w-4.5 h-4.5" /> : <Video className="w-4.5 h-4.5" />}
        </button>

        <button
          onClick={toggleScreenShare}
          className={`p-3 rounded-xl border transition cursor-pointer ${
            isScreenSharing 
              ? "bg-cyan-500/10 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20" 
              : "bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800"
          }`}
          title={isScreenSharing ? "Stop Sharing Screen" : "Share Desktop Screen"}
        >
          <ScreenShare className="w-4.5 h-4.5" />
        </button>

        <button
          onClick={toggleHandRaise}
          className={`p-3 rounded-xl border transition cursor-pointer ${
            handRaised 
              ? "bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20" 
              : "bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800"
          }`}
          title={handRaised ? "Lower Hand" : "Raise Hand"}
        >
          <Hand className="w-4.5 h-4.5" />
        </button>
      </div>

      {/* 2. Middle Cluster: Utility controls */}
      <div className="flex items-center gap-2">
        
        {/* Copy Invite Link */}
        <button
          onClick={handleCopy}
          className="p-3 rounded-xl border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800 transition flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-emerald-400" />
              <span className="hidden sm:inline">Copied</span>
            </>
          ) : (
            <>
              <Link className="w-4 h-4 text-slate-400" />
              <span className="hidden sm:inline">Copy Link</span>
            </>
          )}
        </button>

        {/* Fullscreen Mode */}
        <button
          onClick={toggleFullscreen}
          className="p-3 rounded-xl border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800 transition cursor-pointer"
          title="Toggle Full Screen"
        >
          {isFullscreen ? <Minimize className="w-4.5 h-4.5" /> : <Maximize className="w-4.5 h-4.5" />}
        </button>

        {/* Participant Panel Toggle */}
        <button
          onClick={() => setActivePanel(activePanel === "participants" ? "none" : "participants")}
          className={`p-3 rounded-xl border transition relative flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
            activePanel === "participants"
              ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-400"
              : "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800"
          }`}
        >
          <Users className="w-4 h-4" />
          <span className="hidden sm:inline">Participants</span>
          <span className="bg-slate-950 px-1.5 py-0.5 rounded-full text-[9px] font-mono border border-slate-850 font-bold">
            {activeCount}
          </span>
          {waitingCount > 0 && isHost && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
          )}
        </button>

        {/* Chat Panel Toggle */}
        <button
          onClick={() => setActivePanel(activePanel === "chat" ? "none" : "chat")}
          className={`p-3 rounded-xl border transition flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
            activePanel === "chat"
              ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-400"
              : "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800"
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span className="hidden sm:inline">Chat</span>
        </button>
      </div>

      {/* 3. Right Cluster: Call exit actions */}
      <div className="flex items-center gap-2">
        {isHost ? (
          <button
            onClick={endMeeting}
            className="p-3 rounded-xl bg-red-600 hover:bg-red-700 text-slate-950 hover:text-white font-extrabold text-xs transition flex items-center gap-1.5 cursor-pointer shadow-md"
            title="Terminate Meeting for All"
          >
            <PhoneOff className="w-4.5 h-4.5" />
            <span className="hidden md:inline">End Meeting</span>
          </button>
        ) : (
          <button
            onClick={leaveMeeting}
            className="p-3 rounded-xl border border-red-500/20 bg-red-950/20 hover:bg-red-950/40 text-red-400 hover:text-red-300 font-extrabold text-xs transition flex items-center gap-1.5 cursor-pointer"
            title="Leave Meeting Room"
          >
            <LogOut className="w-4.5 h-4.5" />
            <span className="hidden md:inline">Leave Room</span>
          </button>
        )}
      </div>

    </div>
  );
}

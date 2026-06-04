"use client";

import React, { useEffect, useRef } from "react";
import { Mic, MicOff, Hand } from "lucide-react";

interface VideoTileProps {
  stream: MediaStream | null;
  displayName: string;
  photoURL: string;
  isLocal: boolean;
  micActive: boolean;
  camActive: boolean;
  handRaised: boolean;
  isSpeaking: boolean;
}

export default function VideoTile({
  stream,
  displayName,
  photoURL,
  isLocal,
  micActive,
  camActive,
  handRaised,
  isSpeaking
}: VideoTileProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (videoRef.current && stream && camActive) {
      videoRef.current.srcObject = stream;
    }
  }, [stream, camActive]);

  // Generate initials for avatar fallback
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map(n => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div 
      className={`relative w-full h-full bg-[#0b0f19] border rounded-2xl overflow-hidden flex items-center justify-center transition-all duration-300 ${
        isSpeaking && micActive
          ? "speaking-glow border-cyan-500 shadow-[0_0_20px_rgba(6,182,212,0.15)]" 
          : "border-slate-800/80"
      }`}
    >
      
      {/* 1. Camera Video Feed */}
      {stream && camActive ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal} // ALWAYS MUTE LOCAL TO PREVENT FEEDBACK CHIME
          className={`w-full h-full object-cover ${isLocal ? "scale-x-[-1]" : ""}`}
        />
      ) : (
        // 2. Camera Suspended Placeholder (Glassmorphic Initial Badge)
        <div className="absolute inset-0 flex flex-col items-center justify-center space-y-3 bg-gradient-to-b from-slate-900/60 to-slate-950/80">
          <div className="relative">
            {isSpeaking && micActive && (
              <span className="absolute -inset-2.5 rounded-full border border-cyan-500/40 animate-ping opacity-60 pointer-events-none" />
            )}
            {photoURL ? (
              <img
                src={photoURL}
                alt={displayName}
                className={`w-16 h-16 rounded-2xl border-2 bg-slate-950 p-0.5 object-cover transition-transform ${
                  isSpeaking && micActive ? "border-cyan-500 scale-105" : "border-slate-700"
                }`}
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl border-2 border-slate-700 bg-slate-950 flex items-center justify-center font-bold text-lg text-slate-300">
                {getInitials(displayName)}
              </div>
            )}
          </div>
          <span className="text-xs font-semibold text-slate-400">{displayName}</span>
        </div>
      )}

      {/* 3. Bottom Information overlay strip */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
        
        {/* Name Tag */}
        <div className="px-2.5 py-1 bg-slate-950/80 border border-slate-900/80 backdrop-blur-md text-[10px] font-bold rounded-lg text-slate-200 flex items-center gap-1.5 shadow-md">
          <span>{displayName}</span>
          {isLocal && <span className="text-[9px] text-[#06b6d4] font-black uppercase tracking-tighter">(You)</span>}
        </div>

        {/* Mic mute/unmute status floating indicator */}
        <div className={`p-1.5 rounded-lg border backdrop-blur-md shadow-md ${
          micActive 
            ? "bg-slate-950/80 border-slate-900/80 text-slate-400" 
            : "bg-red-950/80 border-red-500/20 text-red-400"
        }`}>
          {micActive ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
        </div>

      </div>

      {/* 4. Top Hand-Raised indicator overlay */}
      {handRaised && (
        <div className="absolute top-3 right-3 p-2 bg-amber-500 border border-amber-400 rounded-xl text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.3)] animate-bounce">
          <Hand className="w-3.5 h-3.5 fill-current" />
        </div>
      )}

    </div>
  );
}

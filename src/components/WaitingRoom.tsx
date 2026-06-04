"use client";

import React from "react";
import { useMeeting } from "@/context/MeetingContext";
import { LogOut, Clock, Activity } from "lucide-react";

export default function WaitingRoom() {
  const { meetingData, leaveMeeting } = useMeeting();

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#06080e] relative text-[#f8fafc]">
      {/* Background Gradients */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.05)_0%,transparent_60%)] pointer-events-none" />

      <div className="w-full max-w-md glass-panel-glow p-8 rounded-3xl border border-slate-800/80 shadow-2xl text-center space-y-6 relative overflow-hidden">
        
        {/* Glowing visualizer ring */}
        <div className="flex justify-center">
          <div className="relative">
            <div className="w-20 h-20 rounded-full border border-dashed border-cyan-500/30 flex items-center justify-center animate-[spin_10s_linear_infinite]" />
            <div className="w-14 h-14 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 shadow-inner">
              <Clock className="w-6 h-6 text-[#06b6d4] animate-pulse" />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-[10px] font-bold text-cyan-400 tracking-[0.25em] uppercase flex items-center justify-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
            SECURED ENTRANCE GATE
          </span>
          <h2 className="text-xl font-bold text-slate-100">{meetingData?.title || "Secured Call"}</h2>
          <p className="text-xs text-slate-400 max-w-xs mx-auto">
            The host has activated Waiting Room security. Please remain connected while the host verifies your credentials.
          </p>
        </div>

        <div className="p-4 bg-slate-950/60 border border-slate-900 rounded-2xl text-left space-y-2 text-xs text-slate-400">
          <div className="flex justify-between">
            <span className="font-semibold text-slate-500">Session Host:</span>
            <span className="text-slate-300 font-bold">{meetingData?.hostName}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-semibold text-slate-500">Security Check:</span>
            <span className="text-emerald-400 font-bold flex items-center gap-1">
              Passed <Activity className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>

        <button
          onClick={leaveMeeting}
          className="w-full py-3 px-4 rounded-xl cyber-button-secondary text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer text-red-400 border border-red-500/10 hover:bg-red-950/20 hover:border-red-500/30 transition-all"
        >
          <LogOut className="w-4 h-4" />
          <span>Exit Waiting Gate</span>
        </button>

      </div>
    </div>
  );
}

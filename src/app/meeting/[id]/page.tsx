"use client";

import React, { use, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useMeeting } from "@/context/MeetingContext";
import MeetingLobby from "@/components/MeetingLobby";
import WaitingRoom from "@/components/WaitingRoom";
import MeetingRoom from "@/components/MeetingRoom";
import { Shield, ShieldAlert, Terminal } from "lucide-react";

interface MeetingPageProps {
  params: Promise<{ id: string }>;
}

export default function MeetingPage({ params }: MeetingPageProps) {
  const { id: meetingToken } = use(params);
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const {
    roomState,
    errorMessage,
    joinLobby,
    leaveMeeting
  } = useMeeting();

  // 1. Secure Route Auth check
  useEffect(() => {
    if (!authLoading && !user) {
      router.push(`/login?redirect=/meeting/${meetingToken}`);
    }
  }, [user, authLoading, router, meetingToken]);

  // 2. Initialize Lobby State once user is authenticated
  useEffect(() => {
    if (user && roomState === "idle") {
      joinLobby(meetingToken);
    }
  }, [user, roomState, meetingToken, joinLobby]);

  // Handle Loading State
  if (authLoading || (roomState === "idle" && !errorMessage)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#06080e] relative text-[#f8fafc]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.08)_0%,transparent_70%)] pointer-events-none" />
        <div className="flex flex-col items-center gap-4 z-10">
          <div className="relative">
            <Shield className="w-12 h-12 text-[#06b6d4] animate-pulse" />
          </div>
          <div className="text-xs font-semibold tracking-widest text-slate-400 uppercase">Establishing Handshake...</div>
        </div>
      </div>
    );
  }

  // 3. Render View based on connection State Machine
  switch (roomState) {
    case "lobby":
      return <MeetingLobby />;
      
    case "waiting_room":
      return <WaitingRoom />;
      
    case "room":
      return <MeetingRoom />;
      
    case "ended":
      return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-[#06080e] relative text-[#f8fafc]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.05)_0%,transparent_60%)] pointer-events-none" />
          <div className="w-full max-w-md glass-panel-glow p-8 rounded-3xl border border-slate-800/80 shadow-2xl text-center space-y-6">
            <div className="flex justify-center">
              <div className="w-14 h-14 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500 shadow-inner">
                <Terminal className="w-6 h-6" />
              </div>
            </div>
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-slate-400 tracking-[0.2em] uppercase">Session Closed</span>
              <h2 className="text-xl font-bold text-slate-200">Meeting Terminated</h2>
              <p className="text-xs text-slate-400">
                This meeting has been closed by the host. All cryptographic streams have been destroyed.
              </p>
            </div>
            <button
              onClick={() => {
                leaveMeeting();
                router.push("/");
              }}
              className="w-full py-3.5 px-4 rounded-xl cyber-button-primary text-xs font-bold cursor-pointer"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      );
      
    case "error":
    default:
      return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-[#06080e] relative text-[#f8fafc]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(239,68,68,0.04)_0%,transparent_60%)] pointer-events-none" />
          <div className="w-full max-w-md glass-panel p-8 rounded-3xl border border-red-500/10 shadow-2xl text-center space-y-6">
            <div className="flex justify-center">
              <div className="w-14 h-14 rounded-full bg-red-950/20 border border-red-500/20 flex items-center justify-center text-red-400 shadow-inner">
                <ShieldAlert className="w-6 h-6" />
              </div>
            </div>
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-red-400 tracking-[0.2em] uppercase">Security Warning</span>
              <h2 className="text-xl font-bold text-slate-200">Connection Failed</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                {errorMessage || "An unauthorized access attempt or routing failure occurred."}
              </p>
            </div>
            <button
              onClick={() => {
                leaveMeeting();
                router.push("/");
              }}
              className="w-full py-3.5 px-4 rounded-xl cyber-button-secondary text-xs font-bold cursor-pointer text-slate-200 hover:text-white"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      );
  }
}

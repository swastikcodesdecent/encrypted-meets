"use client";

import React from "react";
import { useMeeting } from "@/context/MeetingContext";
import { useAuth } from "@/context/AuthContext";
import { 
  Users, 
  X, 
  Mic, 
  MicOff, 
  Video, 
  VideoOff, 
  Crown, 
  Hand, 
  Check, 
  Trash2,
  Lock,
  Unlock,
  VolumeX
} from "lucide-react";

interface ParticipantPanelProps {
  onClose: () => void;
}

export default function ParticipantPanel({ onClose }: ParticipantPanelProps) {
  const { user: selfUser } = useAuth();
  const { 
    meetingData,
    participants, 
    admitParticipant, 
    kickParticipant, 
    muteRemoteParticipant,
    toggleLockMeeting
  } = useMeeting();

  const isHost = meetingData?.hostId === selfUser?.uid;

  // Filter lists based on status
  const activeParticipants = participants.filter(p => p.status === "active");
  const waitingParticipants = participants.filter(p => p.status === "waiting");

  return (
    <div className="w-80 h-full bg-[#0b0f19]/90 border-l border-slate-800/80 backdrop-blur-md flex flex-col justify-between text-[#f8fafc]">
      
      {/* Header */}
      <div className="p-4 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#06b6d4]" />
          <h3 className="text-sm font-bold text-slate-100">
            Participants ({activeParticipants.length})
          </h3>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded hover:bg-slate-850 hover:text-slate-200 text-slate-400 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Roster & Waiting Queue */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 text-left">
        
        {/* Host Control Actions (Room Security Lock) */}
        {isHost && meetingData && (
          <div className="p-3 bg-[#0f172a]/60 border border-slate-850 rounded-2xl space-y-2">
            <div className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider">Gate Security Controls</div>
            <button
              onClick={toggleLockMeeting}
              className={`w-full py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-2 transition ${
                meetingData.locked 
                  ? "bg-red-500/10 border-red-500/20 text-red-400" 
                  : "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700"
              }`}
            >
              {meetingData.locked ? (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>Locked (Block Entry)</span>
                </>
              ) : (
                <>
                  <Unlock className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Lock Meeting Room</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* 1. Waiting Room Lobby Gate Queue */}
        {isHost && waitingParticipants.length > 0 && (
          <div className="space-y-3">
            <div className="text-[10px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              Waiting Approval ({waitingParticipants.length})
            </div>

            <div className="space-y-2">
              {waitingParticipants.map((p) => (
                <div 
                  key={p.uid}
                  className="p-2.5 bg-slate-950/40 border border-slate-850 rounded-xl flex items-center justify-between"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={p.photoURL}
                      alt={p.displayName}
                      className="w-7 h-7 rounded-lg border border-slate-800 bg-slate-900 shrink-0"
                    />
                    <div className="text-left min-w-0 leading-3">
                      <div className="text-xs font-bold text-slate-200 truncate">{p.displayName}</div>
                      <span className="text-[8px] text-slate-500">Awaiting clearance</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => admitParticipant(p.uid)}
                      className="p-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 border border-emerald-500/20 transition cursor-pointer"
                      title="Admit"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => kickParticipant(p.uid)}
                      className="p-1.5 rounded-lg bg-red-500/20 hover:bg-red-500 text-red-400 hover:text-slate-950 border border-red-500/20 transition cursor-pointer"
                      title="Decline"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2. Active Participants List */}
        <div className="space-y-3">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Connected Team members</div>
          
          <div className="space-y-2">
            {activeParticipants.map((p) => {
              const isSelf = p.uid === selfUser?.uid;
              const isPeerHost = p.role === "host";
              return (
                <div 
                  key={p.uid}
                  className="p-2.5 bg-slate-950/20 border border-slate-850/60 rounded-xl flex items-center justify-between hover:bg-slate-950/40 transition"
                >
                  {/* Info */}
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative shrink-0">
                      <img
                        src={p.photoURL}
                        alt={p.displayName}
                        className={`w-8 h-8 rounded-lg border bg-slate-900 ${
                          p.isSpeaking && p.micActive ? "border-cyan-500" : "border-slate-800"
                        }`}
                      />
                      {isPeerHost && (
                        <div className="absolute -top-1.5 -right-1.5 p-0.5 bg-amber-500 rounded text-slate-950">
                          <Crown className="w-2.5 h-2.5 fill-current" />
                        </div>
                      )}
                    </div>
                    <div className="text-left min-w-0 leading-3.5">
                      <div className="text-xs font-bold text-slate-200 truncate flex items-center gap-1.5">
                        <span>{p.displayName}</span>
                        {isSelf && <span className="text-[8px] text-cyan-400 font-bold uppercase">(You)</span>}
                      </div>
                      <span className="text-[8px] text-slate-400 capitalize">{p.role}</span>
                    </div>
                  </div>

                  {/* Actions & Device Badges */}
                  <div className="flex items-center gap-2">
                    
                    {/* Media Device Status Badges */}
                    <div className="flex items-center gap-1 text-slate-500 border-r border-slate-800 pr-1.5 shrink-0">
                      {p.handRaised && <Hand className="w-3 h-3 text-amber-500" />}
                      {p.micActive ? <Mic className="w-3 h-3 text-slate-400" /> : <MicOff className="w-3 h-3 text-red-500/70" />}
                      {p.camActive ? <Video className="w-3 h-3 text-slate-400" /> : <VideoOff className="w-3 h-3 text-red-500/70" />}
                    </div>

                    {/* Host Admin Controls */}
                    {isHost && !isSelf && (
                      <div className="flex items-center gap-1">
                        {p.micActive && (
                          <button
                            onClick={() => muteRemoteParticipant(p.uid)}
                            className="p-1 rounded bg-[#0f172a] hover:bg-red-950/30 text-slate-400 hover:text-red-400 transition cursor-pointer"
                            title="Force Mute Microphone"
                          >
                            <VolumeX className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => kickParticipant(p.uid)}
                          className="p-1 rounded bg-[#0f172a] hover:bg-red-950/30 text-slate-400 hover:text-red-400 transition cursor-pointer"
                          title="Kick from Room"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                  </div>

                </div>
              );
            })}
          </div>
        </div>

      </div>

    </div>
  );
}

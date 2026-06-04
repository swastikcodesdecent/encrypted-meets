"use client";

import React, { useState } from "react";
import { useMeeting } from "@/context/MeetingContext";
import { useAuth } from "@/context/AuthContext";
import VideoTile from "./VideoTile";
import MeetingControls from "./MeetingControls";
import ChatPanel from "./ChatPanel";
import ParticipantPanel from "./ParticipantPanel";
import { Terminal, Lock } from "lucide-react";

export default function MeetingRoom() {
  const { user } = useAuth();
  const {
    meetingId,
    meetingData,
    localStream,
    screenStream,
    remoteStreams,
    participants,
    isMicMuted,
    isCamOff,
    isScreenSharing,
    handRaised,
    activeSpeakerId
  } = useMeeting();

  const [activePanel, setActivePanel] = useState<"chat" | "participants" | "none">("none");

  // Get active peers (excluding self)
  const activePeers = participants.filter(p => p.status === "active" && p.uid !== user?.uid);
  const totalTiles = 1 + activePeers.length; // Local + Peers

  // Dynamic layout calculator based on active connections
  const getGridLayoutClass = () => {
    if (totalTiles === 1) {
      return "grid-cols-1 max-w-4xl mx-auto";
    }
    if (totalTiles === 2) {
      return "grid-cols-1 sm:grid-cols-2 max-w-6xl mx-auto";
    }
    if (totalTiles === 3 || totalTiles === 4) {
      return "grid-cols-1 sm:grid-cols-2 max-w-6xl mx-auto";
    }
    return "grid-cols-2 md:grid-cols-3 max-w-7xl mx-auto";
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#06080e] relative text-[#f8fafc] overflow-hidden">
      
      {/* 1. Top status line */}
      <div className="p-4 bg-slate-950/20 border-b border-slate-900/60 backdrop-blur-md flex items-center justify-between z-10 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate max-w-[150px] sm:max-w-xs">
            {meetingData?.title}
          </span>
          {meetingData?.locked && (
            <span className="px-1.5 py-0.5 bg-red-950/40 border border-red-500/20 text-[8px] rounded text-red-400 font-bold uppercase flex items-center gap-1 shrink-0">
              <Lock className="w-2.5 h-2.5" /> Locked
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="px-2.5 py-1 bg-slate-950 border border-slate-850 text-[9px] font-mono font-bold text-cyan-400 rounded-lg select-none">
            {meetingId}
          </div>
        </div>
      </div>

      {/* 2. Room Mid: Feeds grid + toggled panels */}
      <div className="flex-1 flex overflow-hidden min-h-0 relative">
        
        {/* Call Feed Grid Area */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 flex items-center justify-center min-w-0">
          <div 
            className={`grid gap-4 md:gap-6 w-full items-center ${getGridLayoutClass()}`}
          >
            {/* A. Local video tile */}
            <div className="aspect-video w-full h-full min-h-[140px] sm:min-h-[180px]">
              <VideoTile
                stream={isScreenSharing ? screenStream : localStream}
                displayName={user?.displayName || "Workspace Member"}
                photoURL={user?.photoURL || ""}
                isLocal={true}
                micActive={!isMicMuted}
                camActive={!isCamOff || isScreenSharing}
                handRaised={handRaised}
                isSpeaking={activeSpeakerId === user?.uid}
              />
            </div>

            {/* B. Remote peer video tiles */}
            {activePeers.map((peer) => (
              <div 
                key={peer.uid}
                className="aspect-video w-full h-full min-h-[140px] sm:min-h-[180px]"
              >
                <VideoTile
                  stream={remoteStreams[peer.uid] || null}
                  displayName={peer.displayName}
                  photoURL={peer.photoURL}
                  isLocal={false}
                  micActive={peer.micActive}
                  camActive={peer.camActive}
                  handRaised={peer.handRaised}
                  isSpeaking={activeSpeakerId === peer.uid}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Floating Toggled Sidebars */}
        {activePanel === "chat" && (
          <div className="shrink-0 z-20 h-full">
            <ChatPanel onClose={() => setActivePanel("none")} />
          </div>
        )}
        {activePanel === "participants" && (
          <div className="shrink-0 z-20 h-full">
            <ParticipantPanel onClose={() => setActivePanel("none")} />
          </div>
        )}

      </div>

      {/* 3. Bottom Controls Panel */}
      <div className="p-4 bg-gradient-to-t from-slate-950/60 to-transparent backdrop-blur-sm z-10 shrink-0">
        <MeetingControls 
          activePanel={activePanel} 
          setActivePanel={setActivePanel} 
        />
      </div>

    </div>
  );
}

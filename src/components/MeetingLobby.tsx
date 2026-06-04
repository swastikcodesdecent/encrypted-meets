"use client";

import React, { useEffect, useRef, useState } from "react";
import { useMeeting } from "@/context/MeetingContext";
import { useAuth } from "@/context/AuthContext";
import { 
  Mic, 
  MicOff, 
  Volume2, 
  VideoOff, 
  Settings, 
  Play, 
  Radio,
  Video
} from "lucide-react";

export default function MeetingLobby() {
  const { user } = useAuth();
  const {
    meetingData,
    localStream,
    cameras,
    microphones,
    speakers,
    selectedCameraId,
    selectedMicrophoneId,
    selectedSpeakerId,
    isMicMuted,
    isCamOff,
    toggleMic,
    toggleCamera,
    setCameraDevice,
    setMicrophoneDevice,
    setSpeakerDevice,
    joinMeeting
  } = useMeeting();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [micVolume, setMicVolume] = useState(0);
  const [testPlaying, setTestPlaying] = useState(false);

  // Hook local stream to video preview
  useEffect(() => {
    if (videoRef.current && localStream) {
      videoRef.current.srcObject = localStream;
    }
  }, [localStream, isCamOff]);

  // Real-time Mic volume visualization (in-lobby check)
  useEffect(() => {
    if (!localStream || isMicMuted || typeof window === "undefined") {
      setMicVolume(0);
      return;
    }

    let animationId: number;
    let audioContext: AudioContext;
    let analyser: AnalyserNode;
    let source: MediaStreamAudioSourceNode;

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      audioContext = new AudioContextClass();
      analyser = audioContext.createAnalyser();
      source = audioContext.createMediaStreamSource(localStream);
      
      source.connect(analyser);
      analyser.fftSize = 32;
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateVolume = () => {
        analyser.getByteFrequencyData(dataArray);
        let values = 0;
        for (let i = 0; i < bufferLength; i++) {
          values += dataArray[i];
        }
        const average = values / bufferLength;
        setMicVolume(average); // 0 to 255 range
        animationId = requestAnimationFrame(updateVolume);
      };

      updateVolume();
    } catch (e) {
      console.error("Volume monitoring error", e);
    }

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
      if (source) source.disconnect();
      if (analyser) analyser.disconnect();
      if (audioContext && audioContext.state !== "closed") audioContext.close();
    };
  }, [localStream, isMicMuted]);

  // Plays a beautiful dynamic oscillator tone to verify speakers
  const playTestTone = () => {
    if (testPlaying || typeof window === "undefined") return;
    setTestPlaying(true);

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioContextClass();
      
      const osc1 = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      osc1.type = "sine";
      osc1.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
      
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.15); // E5

      gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.15, audioCtx.currentTime + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.8);

      // Try sink audio to chosen output speaker device
      if (selectedSpeakerId && typeof (audioCtx as any).setSinkId === "function") {
        (audioCtx as any).setSinkId(selectedSpeakerId);
      }

      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      osc1.start();
      osc2.start(audioCtx.currentTime + 0.15);

      osc1.stop(audioCtx.currentTime + 0.9);
      osc2.stop(audioCtx.currentTime + 0.9);

      setTimeout(() => {
        audioCtx.close();
        setTestPlaying(false);
      }, 950);
    } catch (e) {
      console.error(e);
      setTestPlaying(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#06080e] relative text-[#f8fafc]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.04)_0%,transparent_65%)] pointer-events-none" />

      <div className="w-full max-w-4xl glass-panel p-6 md:p-8 rounded-3xl border border-slate-800/80 shadow-2xl space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
          <div className="text-left">
            <span className="text-[10px] font-bold text-cyan-400 tracking-[0.2em] uppercase">Pre-Call Encryption Check</span>
            <h2 className="text-xl font-bold text-slate-100 truncate max-w-xs md:max-w-md">
              Lobby: {meetingData?.title || "Secured Call"}
            </h2>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-900 border border-slate-800 rounded-full">
            <Radio className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
            <span className="text-[10px] font-mono text-slate-400 font-bold uppercase">Ready</span>
          </div>
        </div>

        {/* Layout Grid */}
        <div className="grid md:grid-cols-12 gap-8">
          
          {/* Left Column: Camera Preview Box */}
          <div className="md:col-span-7 flex flex-col space-y-4">
            <div className="aspect-video bg-[#0b0f19] rounded-2xl border border-slate-800 relative overflow-hidden flex items-center justify-center shadow-inner">
              
              {localStream && !isCamOff ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover scale-x-[-1]"
                />
              ) : (
                <div className="flex flex-col items-center gap-3 animate-pulse">
                  <div className="w-16 h-16 rounded-full bg-slate-900/60 border border-slate-800 flex items-center justify-center">
                    <VideoOff className="w-8 h-8 text-slate-500" />
                  </div>
                  <span className="text-xs text-slate-500 font-medium">Camera Feed Suspended</span>
                </div>
              )}

              {/* Toolbar floating controls */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-slate-950/80 border border-slate-800/80 rounded-2xl p-1.5 backdrop-blur-md">
                <button
                  onClick={toggleMic}
                  className={`p-2.5 rounded-xl transition ${
                    isMicMuted 
                      ? "bg-red-500/20 text-red-400 border border-red-500/30" 
                      : "bg-slate-900 text-slate-200 border border-slate-800 hover:bg-slate-800"
                  }`}
                >
                  {isMicMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                <button
                  onClick={toggleCamera}
                  className={`p-2.5 rounded-xl transition ${
                    isCamOff 
                      ? "bg-red-500/20 text-red-400 border border-red-500/30" 
                      : "bg-slate-900 text-slate-200 border border-slate-800 hover:bg-slate-800"
                  }`}
                >
                  {isCamOff ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Mic volume bar */}
            <div className="space-y-1.5 text-left">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <span>Microphone Signal Strength</span>
                <span className="font-mono text-cyan-400">{Math.round((micVolume / 255) * 100)}%</span>
              </div>
              <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800/50 p-0.5">
                <div 
                  className="h-full bg-gradient-to-r from-indigo-500 to-cyan-500 rounded-full transition-all duration-75"
                  style={{ width: `${isMicMuted ? 0 : Math.min(100, (micVolume / 255) * 120)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right Column: Settings and Device Selectors */}
          <div className="md:col-span-5 flex flex-col justify-between space-y-6">
            
            {/* Device Selectors */}
            <div className="space-y-4 text-left">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                <Settings className="w-4 h-4 text-slate-400" />
                <span>Interface Configuration</span>
              </div>

              {/* Cameras */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Video Input (Camera)</label>
                <select
                  value={selectedCameraId}
                  onChange={(e) => setCameraDevice(e.target.value)}
                  className="w-full py-2.5 px-3 rounded-xl text-xs glass-input font-medium"
                >
                  {cameras.length === 0 ? (
                    <option value="">No Camera Detected</option>
                  ) : (
                    cameras.map(d => (
                      <option key={d.deviceId} value={d.deviceId} className="bg-[#0b0f19]">{d.label || `Camera ${d.deviceId.slice(0, 5)}`}</option>
                    ))
                  )}
                </select>
              </div>

              {/* Microphones */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Audio Input (Mic)</label>
                <select
                  value={selectedMicrophoneId}
                  onChange={(e) => setMicrophoneDevice(e.target.value)}
                  className="w-full py-2.5 px-3 rounded-xl text-xs glass-input font-medium"
                >
                  {microphones.length === 0 ? (
                    <option value="">No Microphone Detected</option>
                  ) : (
                    microphones.map(d => (
                      <option key={d.deviceId} value={d.deviceId} className="bg-[#0b0f19]">{d.label || `Microphone ${d.deviceId.slice(0, 5)}`}</option>
                    ))
                  )}
                </select>
              </div>

              {/* Speakers */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                  <span>Audio Output (Speaker)</span>
                  <button
                    onClick={playTestTone}
                    disabled={testPlaying}
                    className="text-[9px] text-[#06b6d4] hover:underline font-bold uppercase flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>{testPlaying ? "Testing..." : "Test Chime"}</span>
                  </button>
                </label>
                <select
                  value={selectedSpeakerId}
                  onChange={(e) => setSpeakerDevice(e.target.value)}
                  className="w-full py-2.5 px-3 rounded-xl text-xs glass-input font-medium"
                >
                  {speakers.length === 0 ? (
                    <option value="">Default Speaker Output</option>
                  ) : (
                    speakers.map(d => (
                      <option key={d.deviceId} value={d.deviceId} className="bg-[#0b0f19]">{d.label || `Speaker ${d.deviceId.slice(0, 5)}`}</option>
                    ))
                  )}
                </select>
              </div>
            </div>

            {/* Profile Confirm & Entry */}
            <div className="space-y-4">
              <div className="p-4 bg-slate-950/60 border border-slate-800/80 rounded-2xl flex items-center gap-3">
                <img
                  src={user?.photoURL}
                  alt={user?.displayName}
                  className="w-10 h-10 rounded-xl border border-slate-700 bg-slate-900"
                />
                <div className="text-left leading-4">
                  <div className="text-xs font-bold text-slate-300">Display Identity</div>
                  <div className="text-sm font-extrabold text-[#f8fafc]">{user?.displayName}</div>
                </div>
              </div>

              <button
                onClick={joinMeeting}
                className="w-full py-3.5 px-4 rounded-xl cyber-button-primary text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <span>Authorize & Enter Session</span>
                <Play className="w-4 h-4 fill-current" />
              </button>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}

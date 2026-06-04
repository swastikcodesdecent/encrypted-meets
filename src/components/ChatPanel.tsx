"use client";

import React, { useState, useEffect, useRef } from "react";
import { useMeeting } from "@/context/MeetingContext";
import { useAuth } from "@/context/AuthContext";
import { Send, FileUp, X, MessageSquareCode } from "lucide-react";

interface ChatPanelProps {
  onClose: () => void;
}

export default function ChatPanel({ onClose }: ChatPanelProps) {
  const { chatMessages, sendMessage } = useMeeting();
  const { user } = useAuth();
  const [text, setText] = useState("");
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    
    const msg = text.trim();
    setText("");
    await sendMessage(msg);
  };

  // Auto-scroll on new messages
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages]);

  return (
    <div className="w-80 h-full bg-[#0b0f19]/90 border-l border-slate-800/80 backdrop-blur-md flex flex-col justify-between text-[#f8fafc]">
      
      {/* Panel Header */}
      <div className="p-4 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquareCode className="w-4 h-4 text-[#06b6d4]" />
          <h3 className="text-sm font-bold text-slate-100">Secured Chat</h3>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded hover:bg-slate-850 hover:text-slate-200 text-slate-400 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {chatMessages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-4 space-y-2">
            <div className="p-3 bg-slate-900 border border-slate-850 rounded-2xl text-slate-600">
              <MessageSquareCode className="w-6 h-6" />
            </div>
            <p className="text-xs font-semibold text-slate-500">Secured chat channel initiated.</p>
            <p className="text-[10px] text-slate-600">All transmissions are encrypted.</p>
          </div>
        ) : (
          chatMessages.map((msg) => {
            const isSelf = msg.senderId === user?.uid;
            return (
              <div 
                key={msg.id} 
                className={`flex gap-2.5 max-w-[85%] text-left ${isSelf ? "ml-auto flex-row-reverse" : ""}`}
              >
                {/* Avatar */}
                <img
                  src={msg.senderPhoto}
                  alt={msg.senderName}
                  className="w-7 h-7 rounded-lg border border-slate-800 bg-slate-900 shrink-0"
                />

                {/* Message Body */}
                <div className="space-y-0.5">
                  <div className={`text-[9px] font-bold text-slate-400 ${isSelf ? "text-right" : ""}`}>
                    {msg.senderName}
                  </div>
                  <div className={`p-2.5 rounded-2xl text-xs leading-relaxed ${
                    isSelf 
                      ? "bg-gradient-to-br from-cyan-600 to-indigo-600 text-slate-950 rounded-tr-none font-medium" 
                      : "bg-slate-900 border border-slate-850 rounded-tl-none text-slate-200"
                  }`}>
                    {msg.text}
                  </div>
                  <div className={`text-[8px] text-slate-500 font-mono tracking-tighter ${isSelf ? "text-right" : ""}`}>
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input Tray */}
      <form onSubmit={handleSend} className="p-4 border-t border-slate-800/80 bg-slate-950/40 space-y-3">
        
        {/* Attachment Placeholder */}
        <div className="p-2 border border-dashed border-slate-850 rounded-xl flex items-center justify-between text-[10px] text-slate-500 hover:border-cyan-500/20 hover:text-slate-400 transition cursor-pointer">
          <span className="flex items-center gap-1.5 font-medium">
            <FileUp className="w-3.5 h-3.5" />
            File sharing (Placeholder)
          </span>
          <span className="text-[8px] bg-slate-900 px-1.5 py-0.5 rounded border border-slate-850 uppercase font-bold tracking-wider">Future Upgrade</span>
        </div>

        {/* Text Input Row */}
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Type encrypted message..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="flex-1 px-3 py-2.5 rounded-xl text-xs glass-input font-medium"
          />
          <button
            type="submit"
            className="p-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 hover:brightness-110 text-slate-950 font-bold transition flex items-center justify-center cursor-pointer shadow-md"
          >
            <Send className="w-4.5 h-4.5" />
          </button>
        </div>
      </form>

    </div>
  );
}

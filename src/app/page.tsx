"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { db, collection, onSnapshot } from "@/lib/firebase";
import { 
  Shield, 
  Video, 
  Plus, 
  Clock, 
  Activity, 
  LogOut, 
  Calendar, 
  History, 
  ExternalLink, 
  ArrowRight,
  Cpu
} from "lucide-react";
import CreateMeetingModal from "@/components/Dashboard/CreateMeetingModal";
import JoinMeetingModal from "@/components/Dashboard/JoinMeetingModal";

interface HistoryRecord {
  meetingId: string;
  title: string;
  description: string;
  creatorName: string;
  joinedAt: number;
  durationMin: number;
  participantsCount: number;
}

interface ActiveMeeting {
  id: string;
  title: string;
  hostName: string;
  createdAt: number;
  limit: number;
}

interface ScheduledMeeting {
  id: string;
  title: string;
  description: string;
  time: string;
  hostName: string;
  duration: string;
}

const PRESET_SCHEDULED: ScheduledMeeting[] = [
  {
    id: "sched-1",
    title: "Weekly Security Operations Alignment",
    description: "Review of workspace cryptographical audit reports and firewall exceptions.",
    time: "Tomorrow, 10:00 AM",
    hostName: "Alice Vance",
    duration: "45 mins"
  },
  {
    id: "sched-2",
    title: "Q3 Core Infrastructure Review",
    description: "Planning container orchestration upgrades and database encryption shifts.",
    time: "Friday, 2:30 PM",
    hostName: "Carol Danvers",
    duration: "60 mins"
  }
];

export default function DashboardPage() {
  const { user, logout, loading } = useAuth();
  const router = useRouter();

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  // States
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [activeMeetings, setActiveMeetings] = useState<ActiveMeeting[]>([]);
  const [analytics, setAnalytics] = useState({
    totalCalls: 0,
    totalMinutes: 0,
    activeRoomsCount: 0
  });

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  // Sync Active Meetings & History from database
  useEffect(() => {
    if (!user) return;

    // A. Sync Active Meetings
    const meetingsCol = collection(db, "meetings");
    const unsubActive = onSnapshot(meetingsCol, (snapshot) => {
      const activeList: ActiveMeeting[] = [];
      snapshot.forEach((docSnap: any) => {
        const data = docSnap.data();
        if (data.status === "active") {
          activeList.push({
            id: docSnap.id,
            title: data.title,
            hostName: data.hostName,
            createdAt: data.createdAt,
            limit: data.limit
          });
        }
      });
      setActiveMeetings(activeList);
      setAnalytics(prev => ({ ...prev, activeRoomsCount: activeList.length }));
    });

    // B. Sync History
    // Filter history records by parsing all history docs. 
    // In standard production, query(collection(db, "history"), where("userId", "==", user.uid)) is used.
    // In our simplified firebase.ts mock adapter, we support basic collection list mapping.
    const historyCol = collection(db, "history");
    const unsubHistory = onSnapshot(historyCol, (snapshot) => {
      const historyList: HistoryRecord[] = [];
      snapshot.forEach((docSnap: any) => {
        const data = docSnap.data();
        historyList.push(data as HistoryRecord);
      });
      historyList.sort((a, b) => b.joinedAt - a.joinedAt);
      setHistory(historyList);

      const totalMins = historyList.reduce((acc, h) => acc + (h.durationMin || 0), 0);
      setAnalytics(prev => ({
        ...prev,
        totalCalls: historyList.length,
        totalMinutes: totalMins
      }));
    });

    return () => {
      unsubActive();
      unsubHistory();
    };
  }, [user]);

  const handleJoinLobby = (token: string) => {
    setCreateOpen(false);
    setJoinOpen(false);
    router.push(`/meeting/${token}`);
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#06080e] relative text-[#f8fafc]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.08)_0%,transparent_70%)]" />
        <div className="flex flex-col items-center gap-4 z-10">
          <div className="relative">
            <Shield className="w-12 h-12 text-[#06b6d4] animate-pulse" />
          </div>
          <div className="text-sm font-semibold tracking-widest text-slate-400 uppercase">Verifying Security Session...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#06080e] relative pb-12">
      {/* Background Gradients */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-cyan-500/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-indigo-600/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Top Header */}
      <header className="sticky top-0 z-30 w-full glass-panel border-b border-slate-800/80 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-950/40 border border-cyan-500/20 rounded-xl">
              <Shield className="w-6 h-6 text-[#06b6d4]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-black tracking-wider text-slate-200">ENCRYPTED ARMOUR</span>
                <span className="px-1.5 py-0.5 bg-cyan-500/10 border border-cyan-500/30 text-[9px] rounded text-cyan-400 font-bold uppercase">Workspace</span>
              </div>
              <h1 className="text-xs text-slate-400 font-semibold uppercase tracking-[0.15em]">Meetings Dashboard</h1>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* User Badge */}
            <div className="hidden sm:flex items-center gap-3 pl-3 pr-4 py-1.5 bg-slate-950/60 border border-slate-800/80 rounded-2xl">
              <img
                src={user.photoURL}
                alt={user.displayName}
                className="w-8 h-8 rounded-xl border border-slate-700 bg-slate-900"
              />
              <div className="text-left">
                <div className="text-xs font-bold text-slate-200 leading-3">{user.displayName}</div>
                <span className="text-[10px] text-slate-400 font-medium">{user.role}</span>
              </div>
            </div>

            <button
              onClick={logout}
              className="p-2.5 rounded-xl border border-slate-800 bg-[#0b0f19]/40 hover:bg-red-950/20 hover:border-red-500/30 hover:text-red-400 text-slate-400 transition cursor-pointer"
              title="Terminate Auth Session"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-6 mt-8 space-y-8 relative z-10">
        
        {/* Row 1: Interactive Analytics */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="glass-panel p-5 rounded-2xl border border-slate-800/80 hover:border-cyan-500/20 transition flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Historical Sessions</span>
              <History className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="mt-4">
              <div className="text-2xl font-black text-slate-100">{analytics.totalCalls}</div>
              <p className="text-[10px] text-slate-400 mt-1">Total meetings attended</p>
            </div>
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-slate-800/80 hover:border-cyan-500/20 transition flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Air Time</span>
              <Clock className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="mt-4">
              <div className="text-2xl font-black text-slate-100">{analytics.totalMinutes}m</div>
              <p className="text-[10px] text-slate-400 mt-1">Total session length</p>
            </div>
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-slate-800/80 hover:border-cyan-500/20 transition flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Rooms</span>
              <Activity className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="mt-4">
              <div className="text-2xl font-black text-emerald-400">{analytics.activeRoomsCount}</div>
              <p className="text-[10px] text-slate-400 mt-1">Currently live on network</p>
            </div>
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-slate-800/80 hover:border-cyan-500/20 transition flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">System Status</span>
              <Cpu className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="mt-4">
              <div className="text-2xl font-black text-slate-100">SECURED</div>
              <p className="text-[10px] text-slate-400 mt-1">AES-256 / DTLS Signalled</p>
            </div>
          </div>
        </section>

        {/* Row 2: Layout Action Cards & Lists */}
        <div className="grid md:grid-cols-12 gap-8">
          
          {/* Left Columns: Meeting Action Launchers */}
          <div className="md:col-span-4 space-y-6">
            
            {/* Secured Portals Card */}
            <div className="glass-panel p-6 rounded-3xl border border-slate-800/80 relative overflow-hidden space-y-5">
              <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/5 rounded-full blur-xl pointer-events-none" />
              <div>
                <h3 className="font-bold text-slate-200">Start Meeting</h3>
                <p className="text-xs text-slate-400">Initialize standard encryption session keys.</p>
              </div>

              <div className="space-y-3">
                <button
                  onClick={() => setCreateOpen(true)}
                  className="w-full py-3 px-4 rounded-xl cyber-button-primary text-sm flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Plus className="w-4 h-4" />
                    Host Secure Call
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setJoinOpen(true)}
                  className="w-full py-3 px-4 rounded-xl cyber-button-secondary text-sm flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Video className="w-4 h-4" />
                    Join via Token
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Active Meetings in Workspace */}
            <div className="glass-panel p-6 rounded-3xl border border-slate-800/80 space-y-4">
              <div>
                <h3 className="font-bold text-slate-200 text-sm flex items-center gap-2">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                  Live Workspace Channels
                </h3>
                <p className="text-xs text-slate-400">Secured meetings currently active on the workspace network.</p>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {activeMeetings.length === 0 ? (
                  <div className="py-8 text-center border border-dashed border-slate-800/80 rounded-2xl">
                    <p className="text-xs text-slate-400">No active calls detected.</p>
                  </div>
                ) : (
                  activeMeetings.map((meet) => (
                    <div 
                      key={meet.id}
                      className="p-3 bg-[#0b0f19]/40 border border-slate-800/80 rounded-xl flex items-center justify-between hover:border-cyan-500/30 transition"
                    >
                      <div className="text-left space-y-1">
                        <div className="text-xs font-bold text-slate-200 truncate max-w-[150px]">{meet.title}</div>
                        <div className="text-[10px] text-slate-400">Host: {meet.hostName}</div>
                      </div>
                      <button
                        onClick={() => router.push(`/meeting/${meet.id}`)}
                        className="py-1 px-3 bg-cyan-950/40 hover:bg-cyan-500/20 border border-cyan-500/20 rounded-lg text-[10px] font-bold text-cyan-400 flex items-center gap-1 transition"
                      >
                        Join <ExternalLink className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>

          {/* Right Columns: Scheduled & History */}
          <div className="md:col-span-8 space-y-6">
            
            {/* Scheduled Briefings */}
            <div className="glass-panel p-6 rounded-3xl border border-slate-800/80 space-y-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-slate-200 text-sm">Upcoming Scheduled Sessions</h3>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {PRESET_SCHEDULED.map((sched) => (
                  <div 
                    key={sched.id}
                    className="p-4 bg-[#0b0f19]/40 border border-slate-800/80 rounded-2xl flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-1 text-left">
                      <div className="text-xs font-bold text-slate-200">{sched.title}</div>
                      <p className="text-[10px] text-slate-400 leading-relaxed truncate">{sched.description}</p>
                    </div>
                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{sched.time}</span>
                      </div>
                      <div className="font-semibold text-slate-300">{sched.duration}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* History Logs */}
            <div className="glass-panel p-6 rounded-3xl border border-slate-800/80 space-y-4">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-cyan-400" />
                <h3 className="font-bold text-slate-200 text-sm">Meeting History Log</h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800/80 text-[10px] text-slate-400 uppercase tracking-wider">
                      <th className="py-2.5 font-semibold">Session Parameters</th>
                      <th className="py-2.5 font-semibold">Creator</th>
                      <th className="py-2.5 font-semibold">Date / Time</th>
                      <th className="py-2.5 font-semibold">Duration</th>
                      <th className="py-2.5 font-semibold text-right">Members</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40 text-xs">
                    {history.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-500">
                          No history logs recorded in security database.
                        </td>
                      </tr>
                    ) : (
                      history.slice(0, 5).map((log, idx) => (
                        <tr key={idx} className="hover:bg-slate-900/25 transition">
                          <td className="py-3 pr-2">
                            <div className="font-bold text-slate-200">{log.title}</div>
                            <span className="text-[9px] text-[#06b6d4] font-mono tracking-tighter block truncate max-w-[150px]">{log.meetingId}</span>
                          </td>
                          <td className="py-3 text-slate-400 font-medium">{log.creatorName}</td>
                          <td className="py-3 text-slate-400">
                            {new Date(log.joinedAt).toLocaleDateString()} at {new Date(log.joinedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                          </td>
                          <td className="py-3 font-semibold text-slate-300">{log.durationMin} mins</td>
                          <td className="py-3 text-right font-mono text-[#06b6d4] font-bold">{log.participantsCount}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

        </div>

      </main>

      {/* Modals */}
      <CreateMeetingModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onJoinLobby={handleJoinLobby}
      />
      <JoinMeetingModal
        isOpen={joinOpen}
        onClose={() => setJoinOpen(false)}
        onJoinLobby={handleJoinLobby}
      />
    </div>
  );
}

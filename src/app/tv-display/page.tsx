"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { api } from "@/services/api-client";
import {
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Eye,
  EyeOff,
  BellRing,
  ArrowLeft,
  Activity,
  User,
  Clock,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

interface LiveQueueAppointment {
  id: string;
  tokenNumber: string;
  queueStatus: string;
  priority?: number;
  roomNumber?: string;
  patient?: {
    id: string;
    firstName: string;
    lastName: string;
    patientCode: string;
    gender?: string;
  };
  doctor?: {
    id: string;
    firstName: string;
    lastName: string;
    doctorProfile?: {
      specialization?: string;
    };
  };
}

interface LiveQueueData {
  clinic: {
    name: string;
    announcements: string[];
  };
  currentlyCalled: LiveQueueAppointment[];
  inConsultation: LiveQueueAppointment[];
  waitingQueue: LiveQueueAppointment[];
  recentCompleted: LiveQueueAppointment[];
  activeRooms: {
    roomNumber: string;
    doctorId: string;
    doctorName: string;
    specialization: string;
    status: "AVAILABLE" | "CALLING" | "IN_CONSULTATION";
    activeToken: string | null;
    activePatient: string | null;
  }[];
  lastUpdated: string;
}

export default function TvDisplayPage() {
  const [data, setData] = useState<LiveQueueData | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lastAnnouncedToken, setLastAnnouncedToken] = useState<string | null>(null);
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  // Sound Synthesizer: Hospital Ding-Dong Chime (523Hz -> 659Hz)
  const playChime = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();

      // Note 1: C5 (523.25 Hz)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(523.25, ctx.currentTime);
      gain1.gain.setValueAtTime(0.3, ctx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start();
      osc1.stop(ctx.currentTime + 0.8);

      // Note 2: E5 (659.25 Hz) after 0.25s
      setTimeout(() => {
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(659.25, ctx.currentTime);
        gain2.gain.setValueAtTime(0.35, ctx.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start();
        osc2.stop(ctx.currentTime + 1.2);
      }, 250);
    } catch (e) {
      console.warn("Web Audio chime failed", e);
    }
  }, []);

  // Unlock Audio on First User Interaction
  const unlockAudio = useCallback(() => {
    if (!audioUnlocked) {
      setAudioUnlocked(true);
      playChime();
    }
  }, [audioUnlocked, playChime]);

  // Speech Synthesizer Voice Announcement
  const speakAnnouncement = useCallback((text: string) => {
    if (!soundEnabled || typeof window === "undefined" || !("speechSynthesis" in window))
      return;

    playChime();

    setTimeout(() => {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.92;
      utterance.pitch = 1.05;
      const voices = window.speechSynthesis.getVoices();
      const englishVoice =
        voices.find(
          (v) =>
            v.lang.startsWith("en") &&
            (v.name.includes("Natural") || v.name.includes("Google") || v.name.includes("Samantha")),
        ) || voices.find((v) => v.lang.startsWith("en"));
      if (englishVoice) utterance.voice = englishVoice;
      window.speechSynthesis.speak(utterance);
    }, 600);
  }, [playChime, soundEnabled]);

  // Live Clock Tick
  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch Live Queue Data
  const fetchLiveQueue = useCallback(async () => {
    try {
      const res = await api.get<LiveQueueData>("/appointments/queue/live");
      const fetchedData = res.data;
      setData(fetchedData);

      // Check if top called token changed
      const topCalled = fetchedData.currentlyCalled?.[0];
      if (topCalled && topCalled.tokenNumber !== lastAnnouncedToken) {
        setLastAnnouncedToken(topCalled.tokenNumber);
        const docName = `Dr. ${topCalled.doctor?.lastName || "Practitioner"}`;
        const room = topCalled.roomNumber || "Cabin 1";
        const patientName = privacyMode
          ? `Token ${topCalled.tokenNumber}`
          : `${topCalled.patient?.firstName || "Patient"}`;

        speakAnnouncement(
          `Attention please. Token ${topCalled.tokenNumber}, ${patientName}, please proceed to ${room}, ${docName}.`,
        );
      }
    } catch (error) {
      console.error("Failed to load live queue broadcast:", error);
    }
  }, [lastAnnouncedToken, privacyMode, speakAnnouncement]);

  // Polling Interval (Every 4 seconds) - Pauses when tab is hidden to save CPU
  useEffect(() => {
    fetchLiveQueue();
    const pollTimer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      fetchLiveQueue();
    }, 4000);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchLiveQueue();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(pollTimer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [fetchLiveQueue]);

  // Fullscreen Handler
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  // Privacy Formatter
  const formatPatientName = (first?: string, last?: string) => {
    if (!first) return "Patient";
    if (privacyMode) {
      return `${first[0]}. ${last ? last[0] + "***" : ""}`;
    }
    return `${first} ${last || ""}`;
  };

  const topCalled = data?.currentlyCalled?.[0];

  return (
    <div
      onClick={unlockAudio}
      className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none overflow-hidden"
    >
      {/* Audio Autoplay Notice (Dismissed when screen is clicked) */}
      {!audioUnlocked && (
        <div
          onClick={unlockAudio}
          className="bg-gradient-to-r from-amber-500/20 via-cyan-500/20 to-amber-500/20 border-b border-cyan-500/30 px-6 py-2.5 flex items-center justify-between text-xs font-semibold text-cyan-200 cursor-pointer hover:bg-cyan-500/30 transition-all z-30 animate-pulse"
        >
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-cyan-400 animate-bounce" />
            <span>Browser Audio Notice: Click anywhere on this screen to activate automatic vocal announcements and chime for called tokens!</span>
          </div>
          <span className="px-3 py-1 bg-cyan-500 text-slate-950 font-bold rounded-lg text-[11px] shadow-sm">
            Tap to Activate Audio 🔊
          </span>
        </div>
      )}

      {/* Top TV Header */}
      <header className="h-20 bg-slate-900/90 border-b border-slate-800/80 px-8 flex items-center justify-between backdrop-blur-md z-20">
        <div className="flex items-center gap-4">
          <Link
            href="/queue"
            className="p-2.5 rounded-xl bg-slate-800/70 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
            title="Return to Queue Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-400 flex items-center justify-center text-slate-950 font-bold shadow-lg shadow-cyan-500/20">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                {data?.clinic?.name || "Apex Care Medical Center"}
                <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  Live Broadcast
                </span>
              </h1>
              <p className="text-xs text-slate-400">Waiting Room Live Patient Call System</p>
            </div>
          </div>
        </div>

        {/* Right Controls & Clock */}
        <div className="flex items-center gap-6">
          {/* Audio & Privacy Controls */}
          <div className="flex items-center gap-2 bg-slate-800/60 p-1.5 rounded-xl border border-slate-700/50">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`p-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                soundEnabled
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                  : "bg-slate-800 text-slate-400"
              }`}
              title="Toggle Audio Announcer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span>{soundEnabled ? "Audio On" : "Muted"}</span>
            </button>

            <button
              onClick={() =>
                speakAnnouncement(
                  "Hospital test chime. Token test announcement working successfully.",
                )
              }
              className="p-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-700 transition-colors flex items-center gap-1"
              title="Test Chime Audio"
            >
              <BellRing className="w-4 h-4 text-amber-400" />
              <span>Test Bell</span>
            </button>

            <button
              onClick={() => setPrivacyMode(!privacyMode)}
              className={`p-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                privacyMode
                  ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                  : "text-slate-400 hover:text-white"
              }`}
              title="Toggle HIPAA Privacy Mode"
            >
              {privacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              <span>{privacyMode ? "Privacy On" : "Privacy Off"}</span>
            </button>

            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
              title="Toggle Full Screen"
            >
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>
          </div>

          {/* Real-time Digital Clock */}
          <div className="text-right">
            <div className="text-2xl font-mono font-extrabold tracking-wider text-white">
              {currentTime.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: true,
              })}
            </div>
            <div className="text-xs font-medium text-slate-400">
              {currentTime.toLocaleDateString([], {
                weekday: "long",
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </div>
          </div>
        </div>
      </header>

      {/* Main Broadcast Grid */}
      <main className="flex-1 p-8 grid grid-cols-12 gap-8 overflow-hidden">
        {/* LEFT COLUMN: HERO "NOW CALLING" (7 Columns) */}
        <section className="col-span-7 flex flex-col gap-6">
          {/* Hero Banner */}
          <div className="relative flex-1 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900/90 to-cyan-950/30 border-2 border-cyan-500/40 p-8 flex flex-col justify-between shadow-2xl shadow-cyan-950/50 overflow-hidden">
            <div className="absolute -right-16 -top-16 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -left-16 -bottom-16 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* Calling Header Badge */}
            <div className="flex items-center justify-between z-10">
              <div className="flex items-center gap-3">
                <span className="w-4 h-4 rounded-full bg-cyan-400 animate-ping" />
                <span className="text-sm uppercase font-extrabold tracking-widest text-cyan-400">
                  NOW CALLING / CURRENT CONSULTATION
                </span>
              </div>
              <span className="text-xs px-3 py-1 rounded-full bg-slate-800 text-slate-300 font-medium border border-slate-700">
                Please proceed to assigned cabin
              </span>
            </div>

            {/* Token & Patient Name Hero */}
            {topCalled ? (
              <div className="my-auto py-6 text-center z-10">
                <div className="inline-block relative">
                  <div className="text-8xl lg:text-9xl font-black font-mono tracking-tight bg-gradient-to-b from-white via-cyan-100 to-cyan-400 bg-clip-text text-transparent drop-shadow-2xl">
                    {topCalled.tokenNumber}
                  </div>
                  <span className="absolute -top-3 -right-6 px-3 py-1 bg-cyan-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-full shadow-lg">
                    TOKEN
                  </span>
                </div>

                <div className="mt-4 text-3xl lg:text-4xl font-extrabold text-white tracking-tight">
                  {formatPatientName(topCalled.patient?.firstName, topCalled.patient?.lastName)}
                </div>

                <div className="mt-2 text-sm font-medium text-slate-400">
                  Patient Code: <span className="font-mono text-cyan-300">{topCalled.patient?.patientCode}</span>
                </div>

                {/* Destination Badge */}
                <div className="mt-8 inline-flex items-center gap-4 px-8 py-4 rounded-2xl bg-gradient-to-r from-emerald-500/20 via-cyan-500/20 to-emerald-500/20 border border-cyan-400/40 shadow-xl backdrop-blur-md">
                  <div className="text-left">
                    <span className="text-[11px] uppercase tracking-wider font-bold text-cyan-300 block">
                      ASSIGNED CABIN
                    </span>
                    <span className="text-2xl font-black text-white">
                      {topCalled.roomNumber || "Cabin 1"}
                    </span>
                  </div>
                  <div className="h-8 w-px bg-slate-700" />
                  <div className="text-left">
                    <span className="text-[11px] uppercase tracking-wider font-bold text-emerald-300 block">
                      CONSULTING PRACTITIONER
                    </span>
                    <span className="text-xl font-bold text-white">
                      Dr. {topCalled.doctor?.firstName} {topCalled.doctor?.lastName}
                    </span>
                    <span className="text-xs text-slate-400 block">
                      {topCalled.doctor?.doctorProfile?.specialization || "General Specialist"}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="my-auto py-12 text-center z-10">
                <div className="w-20 h-20 mx-auto rounded-full bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-500 mb-4">
                  <Clock className="w-10 h-10 animate-pulse text-cyan-400" />
                </div>
                <h3 className="text-2xl font-bold text-white">All Cabins Currently In Session</h3>
                <p className="text-sm text-slate-400 mt-2 max-w-md mx-auto">
                  Next patient token will be called automatically once a consultation concludes. Please relax and keep your token handy.
                </p>
              </div>
            )}

            {/* Bottom Cabin Overview Grid */}
            <div className="border-t border-slate-800/80 pt-4 z-10">
              <h4 className="text-xs uppercase font-bold tracking-wider text-slate-400 mb-3 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                Doctor Cabin Status Board
              </h4>
              <div className="grid grid-cols-3 gap-3">
                {data?.activeRooms?.map((room, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl border transition-all ${
                      room.status === "CALLING"
                        ? "bg-cyan-950/40 border-cyan-500/50 shadow-md shadow-cyan-500/10"
                        : room.status === "IN_CONSULTATION"
                        ? "bg-slate-800/60 border-slate-700/80"
                        : "bg-slate-900/40 border-slate-800/50 opacity-70"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-sm text-white">{room.roomNumber}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          room.status === "CALLING"
                            ? "bg-cyan-500 text-slate-950 animate-pulse"
                            : room.status === "IN_CONSULTATION"
                            ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                            : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        }`}
                      >
                        {room.status === "CALLING"
                          ? "CALLING"
                          : room.status === "IN_CONSULTATION"
                          ? "IN CONSULT"
                          : "AVAILABLE"}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-slate-200 truncate">{room.doctorName}</div>
                    <div className="text-[11px] text-slate-400 truncate">{room.specialization}</div>
                    {room.activeToken && (
                      <div className="mt-2 text-xs font-mono font-extrabold text-cyan-300 flex items-center justify-between">
                        <span>Active:</span>
                        <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-700">
                          {room.activeToken}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: "UP NEXT" WAITING LIST (5 Columns) */}
        <section className="col-span-5 flex flex-col gap-6">
          <div className="flex-1 rounded-3xl bg-slate-900/80 border border-slate-800/80 p-6 flex flex-col shadow-xl backdrop-blur-md">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <User className="w-5 h-5 text-emerald-400" />
                  Up Next In Queue
                </h3>
                <p className="text-xs text-slate-400">Patients waiting for doctor call</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-slate-800 text-emerald-400 font-mono font-bold text-xs border border-slate-700">
                {data?.waitingQueue?.length || 0} Waiting
              </span>
            </div>

            {/* Waiting List */}
            <div className="flex-1 overflow-y-auto py-3 space-y-3">
              {data?.waitingQueue && data.waitingQueue.length > 0 ? (
                data.waitingQueue.slice(0, 7).map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between ${
                      idx === 0
                        ? "bg-emerald-950/20 border-emerald-500/40 shadow-md shadow-emerald-500/5"
                        : "bg-slate-800/40 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center font-mono font-black text-lg ${
                          idx === 0
                            ? "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20"
                            : "bg-slate-800 text-slate-200 border border-slate-700"
                        }`}
                      >
                        {item.tokenNumber}
                      </div>
                      <div>
                        <div className="font-bold text-sm text-white">
                          {formatPatientName(item.patient?.firstName, item.patient?.lastName)}
                        </div>
                        <div className="text-xs text-slate-400 flex items-center gap-1.5">
                          <span>Dr. {item.doctor?.lastName}</span>
                          <span>•</span>
                          <span className="text-slate-500">#{idx + 1} in line</span>
                        </div>
                      </div>
                    </div>

                    {/* Priority Tag & Est Wait */}
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-cyan-300 font-mono bg-cyan-950/60 px-2 py-0.5 rounded-md border border-cyan-800/40">
                        ~{(idx + 1) * 12}m
                      </span>
                      {item.priority === 2 ? (
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 uppercase tracking-wider animate-pulse">
                          Emergency
                        </span>
                      ) : item.priority === 1 ? (
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 uppercase tracking-wider">
                          Urgent
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-slate-800 text-slate-400 border border-slate-700 uppercase tracking-wider">
                          Standard
                        </span>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-500">
                  <CheckCircle2 className="w-12 h-12 text-slate-600 mb-2" />
                  <p className="font-medium text-sm text-slate-400">Queue is completely clear</p>
                  <p className="text-xs text-slate-600">No patients currently in waiting status</p>
                </div>
              )}
            </div>

            {/* Quick Consultation Stats Footer */}
            <div className="pt-3 border-t border-slate-800/80 grid grid-cols-2 gap-3 text-center">
              <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/60">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Currently Consulting</span>
                <span className="text-lg font-black text-cyan-400">{data?.inConsultation?.length || 0}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/60">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Completed Today</span>
                <span className="text-lg font-black text-emerald-400">{data?.recentCompleted?.length || 0}</span>
              </div>
            </div>

            {/* Recently Concluded Tokens */}
            {data?.recentCompleted && data.recentCompleted.length > 0 && (
              <div className="pt-2.5 mt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <span className="text-[11px] uppercase font-bold text-slate-500">Concluded:</span>
                <div className="flex items-center gap-1.5 overflow-hidden">
                  {data.recentCompleted.slice(0, 4).map((c, i) => (
                    <span
                      key={i}
                      className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-400 flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3 h-3 text-emerald-500/80" />
                      {c.tokenNumber}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Bottom Ticker Tape Marquee */}
      <footer className="h-12 bg-slate-900 border-t border-slate-800/80 flex items-center px-6 overflow-hidden z-20">
        <div className="flex items-center gap-2 bg-cyan-500 text-slate-950 font-black text-[11px] uppercase tracking-wider px-3 py-1 rounded-md shrink-0 shadow-sm">
          <Activity className="w-3.5 h-3.5" />
          ANNOUNCEMENT
        </div>
        <div className="flex-1 overflow-hidden ml-4 relative">
          <div className="whitespace-nowrap animate-marquee text-xs font-medium text-slate-300">
            {data?.clinic?.announcements?.join("  •  ") ||
              "Welcome to Apex Care Clinic. Please keep your queue tokens ready. Free WiFi: ApexCare_Guest • Acute emergency cases please report directly to the Triage Desk."}
          </div>
        </div>
      </footer>

      {/* CSS for Scrolling Marquee */}
      <style jsx>{`
        @keyframes marquee {
          0% {
            transform: translateX(100%);
          }
          100% {
            transform: translateX(-100%);
          }
        }
        .animate-marquee {
          display: inline-block;
          animation: marquee 30s linear infinite;
        }
        .animate-marquee:hover {
          animation-play-state: paused;
        }
      `}</style>
    </div>
  );
}

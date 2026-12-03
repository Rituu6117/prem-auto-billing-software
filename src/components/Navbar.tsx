import React, { useState, useEffect } from "react";
import { LogOut, Sun, Moon, Wifi, WifiOff, ShieldCheck, Clock } from "lucide-react";
import { api } from "../services/api";

interface NavbarProps {
  user: { name: string; role: string; email: string } | null;
  onLogout: () => void;
}

export default function Navbar({ user, onLogout }: NavbarProps) {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    
    const interval = setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      clearInterval(interval);
    };
  }, []);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  };

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white h-16 px-6 flex items-center justify-between sticky top-0 z-40 shadow-md">
      {/* Brand Logo & Title */}
      <div className="flex items-center gap-3">
        <div className="bg-amber-500 text-slate-950 p-2 rounded-lg font-bold tracking-wider text-sm shadow-md shadow-amber-500/20">
          PREM
        </div>
        <div>
          <h1 className="font-sans font-bold tracking-tight text-lg text-white">
            Prem Auto Service Center
          </h1>
          <p className="text-[10px] text-slate-400 font-mono tracking-wider uppercase">
            Bike Garage Management System
          </p>
        </div>
      </div>

      {/* Right widgets */}
      <div className="flex items-center gap-6">
        {/* Connection status */}
        <div className="hidden md:flex items-center gap-2">
          {isOnline ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
              <Wifi size={13} className="animate-pulse" />
              Online Mode
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-500/15 text-rose-400 border border-rose-500/20">
              <WifiOff size={13} />
              Offline Mode
            </span>
          )}
        </div>

        {/* Digital Clock */}
        <div className="hidden sm:flex items-center gap-2 text-slate-300 text-xs font-mono bg-slate-950 px-3 py-1.5 rounded-md border border-slate-800">
          <Clock size={13} className="text-amber-500" />
          <span>{formatDate(time)}</span>
          <span className="text-slate-500">|</span>
          <span className="text-amber-400 font-semibold">{formatTime(time)}</span>
        </div>

        {/* User Card */}
        {user && (
          <div className="flex items-center gap-3 border-l border-slate-800 pl-6">
            <div className="text-right">
              <p className="text-sm font-semibold text-slate-100">{user.name}</p>
              <div className="flex items-center justify-end gap-1 text-[10px] text-amber-400 uppercase font-mono font-bold">
                <ShieldCheck size={10} />
                {user.role === "super_admin" ? "Super Admin" : "Invoice Operator"}
              </div>
            </div>
            
            <button
              onClick={onLogout}
              className="p-2 bg-slate-800 hover:bg-rose-950 hover:text-rose-400 transition-colors rounded-lg text-slate-400 border border-slate-700 hover:border-rose-900/50"
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

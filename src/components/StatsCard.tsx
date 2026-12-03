import React from "react";
import { LucideIcon } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  description?: string;
  color: "amber" | "emerald" | "rose" | "blue" | "slate";
}

export default function StatsCard({ title, value, icon: Icon, description, color }: StatsCardProps) {
  const colorMap = {
    amber: {
      bg: "bg-amber-500/10 border-amber-500/20",
      text: "text-amber-500",
      iconBg: "bg-amber-500/20 text-amber-400",
    },
    emerald: {
      bg: "bg-emerald-500/10 border-emerald-500/20",
      text: "text-emerald-500",
      iconBg: "bg-emerald-500/20 text-emerald-400",
    },
    rose: {
      bg: "bg-rose-500/10 border-rose-500/20",
      text: "text-rose-500",
      iconBg: "bg-rose-500/20 text-rose-400",
    },
    blue: {
      bg: "bg-blue-500/10 border-blue-500/20",
      text: "text-blue-500",
      iconBg: "bg-blue-500/20 text-blue-400",
    },
    slate: {
      bg: "bg-slate-500/10 border-slate-500/20",
      text: "text-slate-400",
      iconBg: "bg-slate-500/20 text-slate-300",
    },
  };

  const currentTheme = colorMap[color] || colorMap.slate;

  return (
    <div className={`p-6 rounded-xl border ${currentTheme.bg} flex items-center justify-between shadow-sm bg-slate-900`}>
      <div className="space-y-1">
        <span className="text-xs font-medium text-slate-400 font-sans uppercase tracking-wider">{title}</span>
        <h3 className="text-2xl font-bold text-white tracking-tight font-mono">{value}</h3>
        {description && (
          <p className="text-xs text-slate-500 mt-1">{description}</p>
        )}
      </div>
      
      <div className={`p-3.5 rounded-lg ${currentTheme.iconBg}`}>
        <Icon size={22} />
      </div>
    </div>
  );
}

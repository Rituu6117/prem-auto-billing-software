import React from "react";
import { 
  LayoutDashboard, 
  Users, 
  Package, 
  Receipt, 
  CalendarCheck, 
  BarChart3, 
  UserCog, 
  DatabaseBackup, 
  Settings,
  Globe
} from "lucide-react";

interface SidebarProps {
  role: "super_admin" | "invoice_user";
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export default function Sidebar({ role, activeTab, setActiveTab }: SidebarProps) {
  
  // All possible navigation items
  const adminNav = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "bookings", label: "Booking Queue", icon: CalendarCheck },
    { id: "invoices", label: "Invoice Desk", icon: Receipt },
    { id: "customers", label: "Customer CRM", icon: Users },
    { id: "inventory", label: "Inventory Stock", icon: Package },
    { id: "reports", label: "Financial Reports", icon: BarChart3 },
    { id: "users", label: "Staff Management", icon: UserCog },
    { id: "backup", label: "Data Backups", icon: DatabaseBackup },
    { id: "settings", label: "Garage Settings", icon: Settings },
  ];

  const invoiceNav = [
    { id: "customers", label: "Customer CRM", icon: Users },
    { id: "invoices", label: "Invoice Desk", icon: Receipt },
    { id: "settings", label: "Garage Settings", icon: Settings },
  ];

  const navItems = role === "super_admin" ? adminNav : invoiceNav;

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between shrink-0 h-[calc(100vh-4rem)] sticky top-16 z-30">
      <div className="p-4 flex-1 overflow-y-auto">
        <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wider mb-4 px-3 font-semibold">
          Garage Portal Navigation
        </p>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? "bg-amber-500 text-slate-950 font-semibold shadow-md shadow-amber-500/10"
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-white"
                }`}
              >
                <Icon size={18} className={isActive ? "text-slate-950" : "text-slate-500"} />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Quick Link to Customer Service Booking Site */}
        <div className="mt-6 pt-4 border-t border-slate-800/80 px-1">
          <a
            href="?booking=true"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center gap-2.5 px-3 py-2 bg-slate-950 hover:bg-slate-800 text-emerald-400 hover:text-emerald-300 border border-emerald-500/20 rounded-lg text-xs font-semibold transition-all shadow-sm"
          >
            <Globe size={16} className="text-emerald-400 shrink-0" />
            <span className="truncate">Booking Site 🔗</span>
          </a>
        </div>
      </div>

      {/* Footer Branding */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-950/40 text-[11px] text-slate-500 font-mono text-center">
        <div>Prem Auto ERP v1.0.0</div>
        <div className="mt-1 text-slate-600">Secure Client Connection</div>
      </div>
    </aside>
  );
}


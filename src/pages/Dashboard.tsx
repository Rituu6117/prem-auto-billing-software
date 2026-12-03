import React, { useState, useEffect } from "react";
import { 
  LayoutDashboard, 
  Receipt, 
  Users, 
  Package, 
  Calendar, 
  TrendingUp, 
  AlertTriangle, 
  Sparkles, 
  Wrench,
  ChevronRight,
  ClipboardList
} from "lucide-react";
import StatsCard from "../components/StatsCard";
import { api } from "../services/api";

interface DashboardProps {
  setActiveTab: (tab: string) => void;
  setSelectedInvoice: (invoice: any) => void;
  setSelectedBooking: (booking: any) => void;
}

export default function Dashboard({ setActiveTab, setSelectedInvoice, setSelectedBooking }: DashboardProps) {
  const [stats, setStats] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await api.reports.getStats();
      setStats(data);
    } catch (err: any) {
      setError("Failed to fetch dashboard metrics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="flex-1 p-8 flex items-center justify-center">
        <div className="animate-spin text-amber-500 font-mono text-sm font-bold flex items-center gap-2">
          <span>Loading Dashboard Metrics...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-rose-400 font-bold flex items-center gap-2">
        <AlertTriangle />
        <span>{error}</span>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)] flex-1 text-white bg-slate-950 font-sans">
      {/* Page Title */}
      <div className="flex justify-between items-center border-b border-slate-900 pb-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2.5">
            <LayoutDashboard className="text-amber-500" />
            Operator Control Center
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time workshop activity, revenue overview, and inventory alerts.
          </p>
        </div>

        <button
          onClick={loadStats}
          className="px-3 py-1.5 border border-slate-850 hover:bg-slate-900 text-xs text-slate-400 hover:text-white rounded-lg transition-colors font-mono"
        >
          REFRESH
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatsCard
          title="Total Gross Revenue"
          value={`Rs. ${(stats?.totalRevenue || 0).toLocaleString()}`}
          icon={TrendingUp}
          description="Sum of all cleared/paid invoices"
          color="emerald"
        />
        
        <StatsCard
          title="Active Bookings"
          value={stats?.pendingBookings || 0}
          icon={Calendar}
          description="Servicing requests awaiting approval"
          color="amber"
        />

        <StatsCard
          title="Total Invoiced Clients"
          value={stats?.totalInvoices || 0}
          icon={Receipt}
          description="Invoices compiled in session"
          color="blue"
        />

        <StatsCard
          title="Low Inventory Items"
          value={stats?.lowStockItems || 0}
          icon={Package}
          description="Items below critical reorder limits"
          color={stats?.lowStockItems > 0 ? "rose" : "slate"}
        />
      </div>

      {/* Main bento split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 cols: Booking queue & Invoice logs */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active booking queue */}
          <div className="bg-slate-900 border border-slate-850 rounded-xl p-5 space-y-4 shadow-sm">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Calendar className="text-amber-500" />
                Pending Servicing Appointments ({stats?.pendingBookings || 0})
              </h3>
              <button 
                onClick={() => setActiveTab("bookings")}
                className="text-xs text-amber-500 hover:text-amber-400 flex items-center gap-0.5"
              >
                Go to Queue <ChevronRight size={14} />
              </button>
            </div>

            {stats?.recentBookings?.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4 font-mono">No pending servicing appointments at this time.</p>
            ) : (
              <div className="space-y-2">
                {stats?.recentBookings?.map((booking: any) => (
                  <div 
                    key={booking._id} 
                    onClick={() => {
                      setSelectedBooking(booking);
                      setActiveTab("bookings");
                    }}
                    className="p-3 bg-slate-950/80 border border-slate-850 rounded-lg hover:border-amber-500/30 cursor-pointer flex justify-between items-center gap-4 transition-all"
                  >
                    <div>
                      <h4 className="text-xs font-bold text-slate-200">{booking.customerName}</h4>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5 uppercase">
                        {booking.bikeModel} • {booking.bikeNumber}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded border uppercase ${
                        (booking.status || "").toLowerCase() === "pending"
                          ? "bg-amber-500/10 text-amber-400 border-amber-500/15"
                          : ["accepted", "approved"].includes((booking.status || "").toLowerCase())
                          ? "bg-blue-500/10 text-blue-400 border-blue-500/15"
                          : (booking.status || "").toLowerCase() === "in_progress"
                          ? "bg-purple-500/10 text-purple-400 border-purple-500/15"
                          : (booking.status || "").toLowerCase() === "completed"
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/15"
                          : "bg-slate-800 text-slate-400 border-slate-700"
                      }`}>
                        {booking.status || "PENDING"}
                      </span>
                      <p className="text-[10px] text-slate-500 font-mono mt-1">{booking.preferredDate} ({booking.preferredTime})</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Invoiced History */}
          <div className="bg-slate-900 border border-slate-850 rounded-xl p-5 space-y-4 shadow-sm">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Receipt className="text-amber-500" />
                Recent Invoices Generated
              </h3>
              <button 
                onClick={() => setActiveTab("invoices")}
                className="text-xs text-amber-500 hover:text-amber-400 flex items-center gap-0.5"
              >
                Create Invoice <ChevronRight size={14} />
              </button>
            </div>

            {stats?.recentInvoices?.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4 font-mono">No invoices created yet.</p>
            ) : (
              <div className="space-y-2">
                {stats?.recentInvoices?.map((invoice: any) => (
                  <div 
                    key={invoice._id} 
                    onClick={() => {
                      setSelectedInvoice(invoice);
                      setActiveTab("invoices");
                    }}
                    className="p-3 bg-slate-950/80 border border-slate-850 rounded-lg hover:border-amber-500/30 cursor-pointer flex justify-between items-center gap-4 transition-all"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono font-bold text-amber-400">{invoice.invoiceNumber}</span>
                        <h4 className="text-xs font-semibold text-slate-200">{invoice.customerName}</h4>
                      </div>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5 uppercase">
                        {invoice.bikeModel} • {invoice.bikeNumber}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-mono font-bold text-emerald-400">Rs. {invoice.grandTotal.toFixed(2)}</span>
                      <p className="text-[9px] text-slate-500 font-mono mt-1">Method: {invoice.paymentMethod.toUpperCase()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 1 col: Popular Services & Inventory Value alerts */}
        <div className="space-y-6">
          {/* Service Popularity rankings */}
          <div className="bg-slate-900 border border-slate-855 rounded-xl p-5 space-y-4 shadow-sm">
            <h3 className="text-sm font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
              <Wrench className="text-amber-500" />
              Popular Services Billed
            </h3>

            {stats?.popularServices?.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4 font-mono">No services compiled yet.</p>
            ) : (
              <div className="space-y-4">
                {stats?.popularServices?.map((item: any, i: number) => (
                  <div key={i} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-200">
                      <span>{item.name}</span>
                      <span className="font-mono text-amber-400">{item.count} Jobs</span>
                    </div>
                    {/* Visual custom progress line */}
                    <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-amber-500 rounded-full" 
                        style={{ width: `${Math.min(100, (item.count / (stats?.totalInvoices || 1)) * 100)}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Asset/Inventory Valuation summaries */}
          <div className="bg-slate-900 border border-slate-855 rounded-xl p-5 space-y-3.5 shadow-sm">
            <h3 className="text-sm font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
              <Package className="text-amber-500" />
              Store Stock Valuation
            </h3>

            <div className="space-y-3 text-xs font-mono">
              <div className="flex justify-between text-slate-400">
                <span>Asset Investment Cost:</span>
                <span className="text-slate-200 font-bold">Rs. {(stats?.inventoryValuation?.cost || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Estimated Market Value:</span>
                <span className="text-slate-200 font-bold">Rs. {(stats?.inventoryValuation?.value || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-emerald-400 border-t border-slate-800/80 pt-2.5">
                <span>Potential Stock Profit:</span>
                <span className="font-bold">Rs. {(stats?.inventoryValuation?.profit || 0).toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

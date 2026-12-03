import React, { useState, useEffect, useMemo, useRef } from "react";
import { 
  CalendarCheck, ShieldAlert, CheckCircle2, Trash2, Check, X, 
  Info, MessageCircle, Search, RefreshCw, Clock, MapPin, 
  Bike, User, Phone, Wrench, Truck, AlertCircle, ExternalLink, 
  Eye, FileText, ChevronRight, CheckCircle, Receipt
} from "lucide-react";
import { api } from "../services/api";
import { Booking } from "../types";

interface BookingsProps {
  role: "super_admin" | "invoice_user";
  selectedBooking: Booking | null;
  setSelectedBooking: (booking: Booking | null) => void;
  onConvertToInvoice?: (booking: Booking) => void;
}

type StatusFilter = "all" | "pending" | "accepted" | "in_progress" | "completed" | "cancelled";

export default function Bookings({ role, selectedBooking, setSelectedBooking, onConvertToInvoice }: BookingsProps) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  
  // Filters & Search
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  
  // Details Modal
  const [activeModalBooking, setActiveModalBooking] = useState<Booking | null>(null);
  
  // Auto-refresh timer reference
  const autoRefreshTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const loadBookings = async (silent = false) => {
    if (!silent) {
      if (bookings.length === 0) setLoading(true);
      setIsRefreshing(true);
    }
    setError("");
    try {
      const data = await api.bookings.list();
      setBookings(data);
      setLastUpdated(new Date());
    } catch (err: any) {
      setError(err.message || "Failed to fetch service reservation queue.");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  // Initial load and auto-refresh interval (every 15 seconds)
  useEffect(() => {
    loadBookings();

    autoRefreshTimerRef.current = setInterval(() => {
      loadBookings(true);
    }, 15000);

    return () => {
      if (autoRefreshTimerRef.current) {
        clearInterval(autoRefreshTimerRef.current);
      }
    };
  }, []);

  // When selectedBooking is passed from dashboard, open its modal
  useEffect(() => {
    if (selectedBooking) {
      setActiveModalBooking(selectedBooking);
    }
  }, [selectedBooking]);

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    try {
      await api.bookings.updateStatus(id, newStatus);
      // Update in local state immediately for snappy response
      setBookings((prev) =>
        prev.map((b) => (b._id === id || b.bookingId === id ? { ...b, status: newStatus.toLowerCase() } : b))
      );
      if (activeModalBooking && (activeModalBooking._id === id || activeModalBooking.bookingId === id)) {
        setActiveModalBooking((prev) => (prev ? { ...prev, status: newStatus.toLowerCase() } : null));
      }
      loadBookings(true);
    } catch (err: any) {
      alert(err.message || "Failed to update booking status.");
    }
  };

  const handleDeleteBooking = async (id: string) => {
    if (window.confirm("Are you sure you want to permanently delete this booking request from the database?")) {
      try {
        await api.bookings.delete(id);
        setBookings((prev) => prev.filter((b) => b._id !== id && b.bookingId !== id));
        if (activeModalBooking && (activeModalBooking._id === id || activeModalBooking.bookingId === id)) {
          setActiveModalBooking(null);
        }
      } catch (err: any) {
        alert(err.message || "Failed to delete booking.");
      }
    }
  };

  const sendWhatsAppCustomer = (booking: Booking) => {
    const cleanPhone = (phoneNum: string) => {
      const digits = phoneNum.replace(/\D/g, "");
      return digits.length === 10 ? "91" + digits : digits;
    };

    const targetPhone = cleanPhone(booking.mobile);
    const statusLabel = formatStatus(booking.status).toUpperCase();

    let extraNote = "";
    if (booking.status.toLowerCase() === "accepted") {
      extraNote = "Your appointment is confirmed! Our service team will be ready for your vehicle.";
    } else if (booking.status.toLowerCase() === "in_progress") {
      extraNote = "Our technician is currently working on your vehicle diagnostics and service.";
    } else if (booking.status.toLowerCase() === "completed") {
      extraNote = "Your vehicle service has been completed and is ready for delivery / pickup!";
    }

    const message = encodeURIComponent(
      `🏍️ *Prem Auto Service Center - Booking Update*\n\n` +
      `Hello *${booking.customerName}*,\n` +
      `Booking ID: *${booking.bookingId || booking._id?.slice(-6).toUpperCase()}*\n` +
      `Status: *${statusLabel}*\n\n` +
      `🛵 *Vehicle:* ${booking.bikeBrand ? `${booking.bikeBrand} ` : ""}${booking.bikeModel} (${booking.bikeNumber})\n` +
      `🛠️ *Service:* ${booking.serviceType}\n` +
      `📅 *Slot:* ${booking.preferredDate} (${booking.preferredTime})\n` +
      (booking.pickupRequired ? `🚚 *Pickup:* Doorstep Pickup requested\n` : `🏢 *Drop-off:* Self Drop-off at workshop\n`) +
      (extraNote ? `\n💬 *Note:* ${extraNote}\n` : "") +
      `\nFor any questions, feel free to reply or call us directly!\n` +
      `Thank you for choosing Prem Auto Service Center.`
    );

    window.open(`https://wa.me/${targetPhone}?text=${message}`, "_blank");
  };

  // Status styling & formatting helper
  const formatStatus = (status: string = "pending"): string => {
    const s = status.toLowerCase();
    switch (s) {
      case "pending": return "Pending";
      case "accepted":
      case "approved": return "Accepted";
      case "in_progress": return "In Progress";
      case "completed": return "Completed";
      case "cancelled": return "Cancelled";
      case "rejected": return "Rejected";
      default: return status;
    }
  };

  const getStatusBadgeClass = (status: string = "pending"): string => {
    const s = status.toLowerCase();
    switch (s) {
      case "pending":
        return "bg-amber-500/15 text-amber-400 border-amber-500/30";
      case "accepted":
      case "approved":
        return "bg-blue-500/15 text-blue-400 border-blue-500/30";
      case "in_progress":
        return "bg-purple-500/15 text-purple-400 border-purple-500/30";
      case "completed":
        return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
      case "cancelled":
      case "rejected":
        return "bg-rose-500/15 text-rose-400 border-rose-500/30";
      default:
        return "bg-slate-800 text-slate-300 border-slate-700";
    }
  };

  // Filtered Bookings
  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      // Status filter
      if (statusFilter !== "all") {
        const s = (booking.status || "pending").toLowerCase();
        if (statusFilter === "pending" && s !== "pending") return false;
        if (statusFilter === "accepted" && s !== "accepted" && s !== "approved") return false;
        if (statusFilter === "in_progress" && s !== "in_progress") return false;
        if (statusFilter === "completed" && s !== "completed") return false;
        if (statusFilter === "cancelled" && s !== "cancelled" && s !== "rejected") return false;
      }

      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const bId = (booking.bookingId || booking._id || "").toLowerCase();
        const cName = (booking.customerName || "").toLowerCase();
        const mob = (booking.mobile || "").toLowerCase();
        const plate = (booking.bikeNumber || "").toLowerCase();
        const model = (booking.bikeModel || "").toLowerCase();
        const brand = (booking.bikeBrand || "").toLowerCase();
        const service = (booking.serviceType || "").toLowerCase();

        return (
          bId.includes(q) ||
          cName.includes(q) ||
          mob.includes(q) ||
          plate.includes(q) ||
          model.includes(q) ||
          brand.includes(q) ||
          service.includes(q)
        );
      }

      return true;
    });
  }, [bookings, statusFilter, searchQuery]);

  // Counts for tabs
  const counts = useMemo(() => {
    return {
      all: bookings.length,
      pending: bookings.filter((b) => (b.status || "").toLowerCase() === "pending").length,
      accepted: bookings.filter((b) => ["accepted", "approved"].includes((b.status || "").toLowerCase())).length,
      in_progress: bookings.filter((b) => (b.status || "").toLowerCase() === "in_progress").length,
      completed: bookings.filter((b) => (b.status || "").toLowerCase() === "completed").length,
      cancelled: bookings.filter((b) => ["cancelled", "rejected"].includes((b.status || "").toLowerCase())).length,
    };
  }, [bookings]);

  const formatDate = (isoString?: string): string => {
    if (!isoString) return "N/A";
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return isoString;
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)] flex-1 text-white bg-slate-950 font-sans">
      
      {/* Title & Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-900 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-500">
              <CalendarCheck size={22} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
                Customer Service Booking Queue
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Real-time appointments submitted through the customer booking website.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <span className="text-[10px] text-slate-500 font-mono block">Auto-sync: 15s</span>
            <span className="text-[10px] text-slate-400 font-mono">
              Last synced: {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          </div>

          <button
            onClick={() => loadBookings(false)}
            disabled={isRefreshing}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-xs text-slate-200 hover:text-white rounded-xl transition-all font-semibold flex items-center gap-2 cursor-pointer shadow-sm active:scale-95"
            title="Fetch new bookings from database"
          >
            <RefreshCw size={14} className={isRefreshing ? "animate-spin text-amber-500" : "text-slate-400"} />
            <span>{isRefreshing ? "Syncing..." : "Refresh Queue"}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-xs flex items-center gap-2.5">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Stats Overview Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div 
          onClick={() => setStatusFilter("all")}
          className={`p-3 rounded-xl border cursor-pointer transition-all ${
            statusFilter === "all" ? "bg-slate-900 border-amber-500/40 shadow-sm" : "bg-slate-900/60 border-slate-850 hover:border-slate-800"
          }`}
        >
          <span className="text-[10px] text-slate-400 uppercase font-mono font-bold block">Total Bookings</span>
          <span className="text-xl font-bold font-mono text-white mt-0.5 block">{counts.all}</span>
        </div>

        <div 
          onClick={() => setStatusFilter("pending")}
          className={`p-3 rounded-xl border cursor-pointer transition-all ${
            statusFilter === "pending" ? "bg-amber-500/10 border-amber-500/40 shadow-sm" : "bg-slate-900/60 border-slate-850 hover:border-slate-800"
          }`}
        >
          <span className="text-[10px] text-amber-400 uppercase font-mono font-bold block">Pending</span>
          <span className="text-xl font-bold font-mono text-amber-400 mt-0.5 block">{counts.pending}</span>
        </div>

        <div 
          onClick={() => setStatusFilter("accepted")}
          className={`p-3 rounded-xl border cursor-pointer transition-all ${
            statusFilter === "accepted" ? "bg-blue-500/10 border-blue-500/40 shadow-sm" : "bg-slate-900/60 border-slate-850 hover:border-slate-800"
          }`}
        >
          <span className="text-[10px] text-blue-400 uppercase font-mono font-bold block">Accepted</span>
          <span className="text-xl font-bold font-mono text-blue-400 mt-0.5 block">{counts.accepted}</span>
        </div>

        <div 
          onClick={() => setStatusFilter("in_progress")}
          className={`p-3 rounded-xl border cursor-pointer transition-all ${
            statusFilter === "in_progress" ? "bg-purple-500/10 border-purple-500/40 shadow-sm" : "bg-slate-900/60 border-slate-850 hover:border-slate-800"
          }`}
        >
          <span className="text-[10px] text-purple-400 uppercase font-mono font-bold block">In Progress</span>
          <span className="text-xl font-bold font-mono text-purple-400 mt-0.5 block">{counts.in_progress}</span>
        </div>

        <div 
          onClick={() => setStatusFilter("completed")}
          className={`p-3 rounded-xl border cursor-pointer transition-all ${
            statusFilter === "completed" ? "bg-emerald-500/10 border-emerald-500/40 shadow-sm" : "bg-slate-900/60 border-slate-850 hover:border-slate-800"
          }`}
        >
          <span className="text-[10px] text-emerald-400 uppercase font-mono font-bold block">Completed</span>
          <span className="text-xl font-bold font-mono text-emerald-400 mt-0.5 block">{counts.completed}</span>
        </div>

        <div 
          onClick={() => setStatusFilter("cancelled")}
          className={`p-3 rounded-xl border cursor-pointer transition-all ${
            statusFilter === "cancelled" ? "bg-rose-500/10 border-rose-500/40 shadow-sm" : "bg-slate-900/60 border-slate-850 hover:border-slate-800"
          }`}
        >
          <span className="text-[10px] text-rose-400 uppercase font-mono font-bold block">Cancelled</span>
          <span className="text-xl font-bold font-mono text-rose-400 mt-0.5 block">{counts.cancelled}</span>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
          {(["all", "pending", "accepted", "in_progress", "completed", "cancelled"] as StatusFilter[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                statusFilter === tab
                  ? "bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/10"
                  : "bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-850 border border-slate-850"
              }`}
            >
              {tab === "all" ? "All Bookings" : formatStatus(tab)} ({counts[tab]})
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative min-w-[280px]">
          <Search size={15} className="absolute inset-y-0 left-3 my-auto text-slate-500 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by customer, bike, mobile, ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute inset-y-0 right-3 my-auto text-slate-500 hover:text-white text-xs"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Bookings Grid */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <RefreshCw size={24} className="animate-spin text-amber-500 mx-auto" />
          <p className="text-xs text-slate-400 font-mono">Loading reservation queue from database...</p>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="bg-slate-900 border border-slate-850 rounded-2xl p-12 text-center max-w-lg mx-auto space-y-4 shadow-sm my-6">
          <div className="w-14 h-14 rounded-2xl bg-slate-800/80 text-amber-500 flex items-center justify-center mx-auto">
            <CalendarCheck size={28} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">
              {searchQuery || statusFilter !== "all" ? "No matching bookings found" : "Booking Queue is Empty"}
            </h3>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              {searchQuery || statusFilter !== "all"
                ? "Try adjusting your search criteria or resetting the status filters above."
                : "No customer bookings have been received yet. When customers submit requests from your Customer Booking Website, they will appear here in real time."}
            </p>
          </div>
          {(searchQuery || statusFilter !== "all") && (
            <button
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
              }}
              className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-white text-xs rounded-lg transition-colors cursor-pointer font-medium"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredBookings.map((booking) => {
            const displayId = booking.bookingId || (booking._id ? `PREM-${booking._id.slice(-4).toUpperCase()}` : "PREM-BOOKING");
            const isDoorstep = Boolean(booking.pickupRequired);

            return (
              <div
                key={booking._id || displayId}
                className="bg-slate-900 border border-slate-850 hover:border-amber-500/30 rounded-2xl p-5 space-y-4 transition-all shadow-sm flex flex-col justify-between"
              >
                {/* Header: ID, Status, Created Date */}
                <div className="space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="font-mono text-amber-400 font-black text-xs tracking-wider block">
                        {displayId}
                      </span>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                        Received: {formatDate(booking.createdAt)}
                      </p>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase font-mono tracking-wider border ${getStatusBadgeClass(
                        booking.status
                      )}`}
                    >
                      {formatStatus(booking.status)}
                    </span>
                  </div>

                  {/* Customer Info */}
                  <div className="border-t border-slate-850/80 pt-2.5">
                    <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                      <User size={13} className="text-slate-400 shrink-0" />
                      <span className="truncate">{booking.customerName}</span>
                    </h3>
                    <p className="text-xs text-slate-400 font-mono mt-0.5 flex items-center gap-1.5">
                      <Phone size={12} className="text-slate-500 shrink-0" />
                      <span>{booking.mobile}</span>
                      {booking.email && (
                        <span className="text-[10px] text-slate-500 truncate max-w-[140px]">({booking.email})</span>
                      )}
                    </p>
                  </div>

                  {/* Vehicle Details Box */}
                  <div className="p-3 bg-slate-950/80 border border-slate-850 rounded-xl space-y-1.5 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Bike size={13} className="text-amber-500 shrink-0" />
                        Vehicle:
                      </span>
                      <span className="font-bold text-slate-200 truncate max-w-[170px]">
                        {booking.bikeBrand ? `${booking.bikeBrand} ` : ""}
                        {booking.bikeModel}
                      </span>
                    </div>

                    <div className="flex justify-between items-center font-mono">
                      <span className="text-[11px] text-slate-400">Reg Plate:</span>
                      <span className="font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded text-[11px] uppercase tracking-wider">
                        {booking.bikeNumber}
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Wrench size={12} className="text-slate-500 shrink-0" />
                        Service:
                      </span>
                      <span className="font-semibold text-slate-300 truncate max-w-[170px]" title={booking.serviceType}>
                        {booking.serviceType}
                      </span>
                    </div>
                  </div>

                  {/* Appointment Schedule & Pickup Mode */}
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-[11px] bg-slate-950/50 p-2 rounded-lg border border-slate-850/60 font-mono">
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <Clock size={12} className="text-amber-500" />
                        Scheduled Slot:
                      </span>
                      <span className="text-slate-200 font-bold">
                        {booking.preferredDate} • {booking.preferredTime}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Service Mode:</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 ${
                          isDoorstep
                            ? "bg-purple-500/10 text-purple-300 border border-purple-500/20"
                            : "bg-blue-500/10 text-blue-300 border border-blue-500/20"
                        }`}
                      >
                        {isDoorstep ? <Truck size={11} /> : <MapPin size={11} />}
                        {isDoorstep ? "Doorstep Pickup" : "Self Drop-off"}
                      </span>
                    </div>

                    {/* Address snippet if provided */}
                    {booking.address && (
                      <div className="text-[11px] text-slate-400 flex items-start gap-1 bg-slate-950/30 p-2 rounded border border-slate-850/40">
                        <MapPin size={12} className="text-slate-500 shrink-0 mt-0.5" />
                        <span className="truncate">{booking.address}</span>
                      </div>
                    )}

                    {/* Problem statement if provided */}
                    {booking.problemDescription && (
                      <div className="text-[11px] bg-slate-950/40 p-2 rounded border border-slate-850/40 text-slate-300">
                        <span className="text-[10px] text-slate-500 font-mono uppercase font-bold block mb-0.5">Problem note:</span>
                        <p className="line-clamp-2 text-slate-400 italic">"{booking.problemDescription}"</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Operations & Action Buttons */}
                <div className="border-t border-slate-850 pt-3 space-y-2 mt-2">
                  {/* Status change actions */}
                  <div className="flex items-center justify-between gap-1 flex-wrap">
                    <span className="text-[10px] font-mono text-slate-500 uppercase font-bold">Update:</span>

                    <div className="flex items-center gap-1 flex-wrap">
                      {booking.status.toLowerCase() === "pending" && (
                        <>
                          <button
                            onClick={() => handleUpdateStatus(booking._id || booking.bookingId!, "accepted")}
                            className="px-2 py-1 bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1 shadow-sm font-mono uppercase"
                            title="Accept and approve booking"
                          >
                            <Check size={11} /> Accept
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(booking._id || booking.bookingId!, "cancelled")}
                            className="px-2 py-1 bg-slate-800 hover:bg-rose-950 hover:text-rose-400 text-slate-400 text-[10px] font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1 font-mono uppercase"
                            title="Cancel booking"
                          >
                            <X size={11} /> Cancel
                          </button>
                        </>
                      )}

                      {["accepted", "approved"].includes(booking.status.toLowerCase()) && (
                        <button
                          onClick={() => handleUpdateStatus(booking._id || booking.bookingId!, "in_progress")}
                          className="px-2 py-1 bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1 font-mono uppercase shadow-sm"
                          title="Mark service in progress"
                        >
                          <Wrench size={11} /> Start Work
                        </button>
                      )}

                      {booking.status.toLowerCase() === "in_progress" && (
                        <button
                          onClick={() => handleUpdateStatus(booking._id || booking.bookingId!, "completed")}
                          className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1 font-mono uppercase shadow-sm"
                          title="Mark service completed"
                        >
                          <CheckCircle2 size={11} /> Complete
                        </button>
                      )}

                      {["completed", "cancelled", "rejected"].includes(booking.status.toLowerCase()) && (
                        <button
                          onClick={() => handleUpdateStatus(booking._id || booking.bookingId!, "pending")}
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-750 text-slate-300 text-[10px] font-bold rounded-lg transition-colors cursor-pointer font-mono uppercase"
                          title="Reopen booking to pending"
                        >
                          Reopen
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Secondary buttons: View Full Details, WhatsApp, Invoice, Delete */}
                  <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-850/60">
                    <button
                      onClick={() => setActiveModalBooking(booking)}
                      className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <Eye size={13} className="text-amber-500" />
                      <span>Details</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => sendWhatsAppCustomer(booking)}
                        className="px-2.5 py-1.5 bg-emerald-600/15 hover:bg-emerald-600 text-emerald-400 hover:text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1 border border-emerald-500/20"
                        title="Send WhatsApp status update"
                      >
                        <MessageCircle size={13} />
                        <span>WhatsApp</span>
                      </button>

                      {role === "super_admin" && (
                        <button
                          onClick={() => handleDeleteBooking(booking._id || booking.bookingId!)}
                          className="p-1.5 bg-slate-800 hover:bg-rose-950 hover:text-rose-400 text-slate-400 rounded-lg transition-colors cursor-pointer"
                          title="Delete booking permanently"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* COMPLETE BOOKING DETAILS MODAL */}
      {activeModalBooking && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="bg-slate-950 p-5 border-b border-slate-800 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-500/10 rounded-xl text-amber-500 border border-amber-500/20">
                  <CalendarCheck size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-amber-400 font-extrabold text-sm tracking-wider">
                      {activeModalBooking.bookingId || (activeModalBooking._id ? `PREM-${activeModalBooking._id.slice(-4).toUpperCase()}` : "PREM-BOOKING")}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase font-mono tracking-wider border ${getStatusBadgeClass(
                        activeModalBooking.status
                      )}`}
                    >
                      {formatStatus(activeModalBooking.status)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Service Booking Details & Action Console
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setActiveModalBooking(null);
                  setSelectedBooking(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-300">
              {/* Customer Information */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 space-y-2.5">
                <h4 className="text-[11px] font-mono uppercase font-bold text-slate-400 flex items-center gap-1.5 border-b border-slate-850 pb-2">
                  <User size={13} className="text-amber-500" />
                  Customer Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-mono">Full Name:</span>
                    <span className="text-sm font-bold text-white">{activeModalBooking.customerName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-mono">Mobile Number:</span>
                    <span className="text-sm font-bold font-mono text-amber-400">{activeModalBooking.mobile}</span>
                  </div>
                  {activeModalBooking.email && (
                    <div className="sm:col-span-2">
                      <span className="text-[10px] text-slate-500 block uppercase font-mono">Email Address:</span>
                      <span className="font-mono text-slate-200">{activeModalBooking.email}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Vehicle & Service Information */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 space-y-2.5">
                <h4 className="text-[11px] font-mono uppercase font-bold text-slate-400 flex items-center gap-1.5 border-b border-slate-850 pb-2">
                  <Bike size={13} className="text-amber-500" />
                  Vehicle & Service Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-mono">Bike Brand / Model:</span>
                    <span className="text-sm font-bold text-white">
                      {activeModalBooking.bikeBrand ? `${activeModalBooking.bikeBrand} ` : ""}
                      {activeModalBooking.bikeModel}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-mono">Registration Number:</span>
                    <span className="text-sm font-bold font-mono text-amber-400 uppercase tracking-wider">
                      {activeModalBooking.bikeNumber}
                    </span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-[10px] text-slate-500 block uppercase font-mono">Requested Service Package:</span>
                    <span className="text-sm font-bold text-slate-200">{activeModalBooking.serviceType}</span>
                  </div>
                </div>
              </div>

              {/* Schedule, Pickup & Address */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 space-y-2.5">
                <h4 className="text-[11px] font-mono uppercase font-bold text-slate-400 flex items-center gap-1.5 border-b border-slate-850 pb-2">
                  <Clock size={13} className="text-amber-500" />
                  Schedule & Location Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-mono">Preferred Date:</span>
                    <span className="font-bold text-white font-mono">{activeModalBooking.preferredDate}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-mono">Time Window:</span>
                    <span className="font-bold text-white font-mono">{activeModalBooking.preferredTime}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-mono">Pickup Mode:</span>
                    <span className="font-bold text-purple-400">
                      {activeModalBooking.pickupRequired ? "Doorstep Pickup Requested" : "Self Drop-off at Workshop"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-mono">Date Received:</span>
                    <span className="font-mono text-slate-400">{formatDate(activeModalBooking.createdAt)}</span>
                  </div>
                  {activeModalBooking.address && (
                    <div className="sm:col-span-2">
                      <span className="text-[10px] text-slate-500 block uppercase font-mono">Customer Address:</span>
                      <p className="text-slate-200 mt-0.5 leading-relaxed bg-slate-900/60 p-2.5 rounded-lg border border-slate-850">
                        {activeModalBooking.address}
                      </p>
                    </div>
                  )}
                  {activeModalBooking.location?.googleMapsUrl && (
                    <div className="sm:col-span-2">
                      <span className="text-[10px] text-slate-500 block uppercase font-mono">GPS Location Coordinates:</span>
                      <a
                        href={activeModalBooking.location.googleMapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20 rounded-lg text-xs font-semibold transition-colors"
                      >
                        <MapPin size={13} />
                        <span>Open Location in Google Maps</span>
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Problem Description & Attached Photo */}
              {(activeModalBooking.problemDescription || activeModalBooking.bikePhotoUrl) && (
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 space-y-2.5">
                  <h4 className="text-[11px] font-mono uppercase font-bold text-slate-400 flex items-center gap-1.5 border-b border-slate-850 pb-2">
                    <FileText size={13} className="text-amber-500" />
                    Customer Notes & Attachments
                  </h4>

                  {activeModalBooking.problemDescription && (
                    <div>
                      <span className="text-[10px] text-slate-500 block uppercase font-mono mb-1">Reported Issue Description:</span>
                      <p className="text-slate-200 leading-relaxed bg-slate-900/60 p-3 rounded-lg border border-slate-850">
                        {activeModalBooking.problemDescription}
                      </p>
                    </div>
                  )}

                  {activeModalBooking.bikePhotoUrl && (
                    <div className="pt-2">
                      <span className="text-[10px] text-slate-500 block uppercase font-mono mb-1.5">Attached Vehicle Photo:</span>
                      <div className="max-w-xs rounded-xl overflow-hidden border border-slate-800 shadow-md">
                        <img
                          src={activeModalBooking.bikePhotoUrl}
                          alt="Bike attached by customer"
                          className="w-full h-auto object-cover max-h-48"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Status Update Console Inside Modal */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 space-y-2.5">
                <h4 className="text-[11px] font-mono uppercase font-bold text-slate-400 flex items-center gap-1.5 border-b border-slate-850 pb-2">
                  <Wrench size={13} className="text-amber-500" />
                  Update Booking Status
                </h4>

                <div className="flex items-center gap-2 flex-wrap pt-1">
                  {[
                    { id: "pending", label: "Pending", color: "bg-amber-600 hover:bg-amber-500" },
                    { id: "accepted", label: "Accepted", color: "bg-blue-600 hover:bg-blue-500" },
                    { id: "in_progress", label: "In Progress", color: "bg-purple-600 hover:bg-purple-500" },
                    { id: "completed", label: "Completed", color: "bg-emerald-600 hover:bg-emerald-500" },
                    { id: "cancelled", label: "Cancelled", color: "bg-rose-700 hover:bg-rose-600" },
                  ].map((s) => {
                    const isCurrent = (activeModalBooking.status || "").toLowerCase() === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleUpdateStatus(activeModalBooking._id || activeModalBooking.bookingId!, s.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono uppercase transition-all cursor-pointer flex items-center gap-1.5 ${
                          isCurrent
                            ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20"
                            : `${s.color} text-white`
                        }`}
                      >
                        {isCurrent && <Check size={13} />}
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="bg-slate-950 p-4 border-t border-slate-800 flex justify-between items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveModalBooking(null);
                  setSelectedBooking(null);
                }}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Close
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => sendWhatsAppCustomer(activeModalBooking)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-md shadow-emerald-600/10"
                >
                  <MessageCircle size={14} />
                  <span>Send WhatsApp Update</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

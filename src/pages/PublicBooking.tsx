import React, { useState, useEffect } from "react";
import { 
  Wrench, 
  Phone, 
  MapPin, 
  Search, 
  Loader2, 
  Calendar, 
  CheckCircle2, 
  MessageCircle, 
  ShieldCheck, 
  Bike, 
  ChevronRight, 
  ShieldAlert, 
  Zap, 
  Award, 
  Star, 
  Ticket 
} from "lucide-react";
import { api } from "../services/api";
import { Booking, SystemSettings } from "../types";

interface PublicBookingProps {
  onGoToLogin: () => void;
}

const TIME_SLOTS = [
  { time: "09:00 AM - 11:00 AM", label: "🌅 Morning Slot" },
  { time: "11:00 AM - 01:00 PM", label: "☀️ Noon Slot" },
  { time: "02:00 PM - 04:00 PM", label: "🌤️ Afternoon Slot" },
  { time: "04:00 PM - 06:00 PM", label: "🌆 Evening Slot" },
  { time: "06:00 PM - 08:00 PM", label: "🌙 Late Evening Slot" },
];

export default function PublicBooking({ onGoToLogin }: PublicBookingProps) {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  
  // Navigation View State: "book" | "status"
  const [activeTab, setActiveTab] = useState<"book" | "status">("book");

  // Booking Form State
  const [customerName, setCustomerName] = useState("");
  const [mobile, setMobile] = useState("");
  const [bikeNumber, setBikeNumber] = useState("");
  const [bikeModel, setBikeModel] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState(TIME_SLOTS[0].time);
  const [problemDescription, setProblemDescription] = useState("");

  // Status Check State
  const [searchQuery, setSearchQuery] = useState("");
  const [foundBookings, setFoundBookings] = useState<Booking[] | null>(null);
  const [searchError, setSearchError] = useState("");
  const [checkingStatus, setCheckingStatus] = useState(false);

  // Submit State
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<{ message: string; whatsappUrl: string } | null>(null);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    // Load garage settings for phone & address
    api.settings.get()
      .then(setSettings)
      .catch((err) => console.error("Error loading garage settings:", err));

    // Default preferred date to tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setPreferredDate(tomorrow.toISOString().split("T")[0]);
  }, []);

  const cleanPhone = (phoneNum: string) => {
    const digits = phoneNum.replace(/\D/g, "");
    if (digits.length === 10) return "91" + digits;
    return digits;
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    setSubmitSuccess(null);

    if (!customerName || !mobile || !bikeNumber || !bikeModel || !preferredDate || !preferredTime) {
      setSubmitError("Please fill out all required fields marked with (*).");
      return;
    }

    if (mobile.replace(/\D/g, "").length < 10) {
      setSubmitError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customerName,
        mobile,
        bikeNumber: bikeNumber.toUpperCase(),
        bikeModel,
        serviceType: "General Servicing & Tune-Up",
        preferredDate,
        preferredTime,
        problemDescription,
      };

      await api.bookings.submitPublic(payload);

      // Build WhatsApp message for Garage Owner / Super Admin
      const ownerPhone = cleanPhone(settings?.phone || "919876543210");
      const waText = encodeURIComponent(
        `🏍️ *NEW BIKE SERVICING APPOINTMENT*\n` +
        `-----------------------------------------\n` +
        `👤 *Customer Name:* ${customerName}\n` +
        `📱 *Mobile:* ${mobile}\n` +
        `🛵 *Bike Model:* ${bikeModel}\n` +
        `🔢 *Registration Plate:* ${bikeNumber.toUpperCase()}\n` +
        `📅 *Appointment Date:* ${preferredDate}\n` +
        `⏰ *Time Slot:* ${preferredTime}\n` +
        `📝 *Problem Notes:* ${problemDescription || "None specified"}\n` +
        `-----------------------------------------\n` +
        `_Prem Auto Service Center Online Booking Portal_`
      );

      const whatsappUrl = `https://wa.me/${ownerPhone}?text=${waText}`;

      setSubmitSuccess({
        message: "Your bike servicing appointment has been booked successfully!",
        whatsappUrl,
      });

      // Automatically launch WhatsApp window
      window.open(whatsappUrl, "_blank");

      // Clear form inputs
      setCustomerName("");
      setMobile("");
      setBikeNumber("");
      setBikeModel("");
      setProblemDescription("");
    } catch (err: any) {
      setSubmitError(err.message || "Failed to submit booking request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError("");
    setFoundBookings(null);

    if (!searchQuery.trim()) {
      setSearchError("Please enter your bike registration plate number.");
      return;
    }

    setCheckingStatus(true);
    try {
      const allBookings = await api.bookings.list();
      const match = allBookings.filter(
        (b) => b.bikeNumber.replace(/[^A-Za-z0-9]/g, "").toUpperCase() === searchQuery.replace(/[^A-Za-z0-9]/g, "").toUpperCase()
      );

      if (match.length === 0) {
        setSearchError("No active servicing records found for this registration number.");
      } else {
        setFoundBookings(match);
      }
    } catch (err: any) {
      setSearchError("Unable to retrieve booking status at this time.");
    } finally {
      setCheckingStatus(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const map: Record<string, string> = {
      pending: "bg-amber-500/10 text-amber-400 border-amber-500/30",
      approved: "bg-blue-500/10 text-blue-400 border-blue-500/30",
      rejected: "bg-rose-500/10 text-rose-400 border-rose-500/30",
      completed: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
    };
    return map[status] || "bg-slate-500/10 text-slate-400";
  };

  const getTomorrowString = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split("T")[0];
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col justify-between selection:bg-amber-500/30 selection:text-amber-200">
      
      {/* Sleek Glass Header */}
      <header className="bg-slate-900/90 backdrop-blur-xl border-b border-slate-800/80 py-3.5 px-4 sm:px-6 sticky top-0 z-50 shadow-2xl">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 text-slate-950 p-2.5 rounded-2xl font-black text-sm tracking-wider shadow-lg shadow-amber-500/20 flex items-center gap-1.5">
              <Bike size={20} />
              PREM AUTO
            </div>
            <div>
              <h1 className="font-black text-sm sm:text-base text-white tracking-tight leading-none">
                Customer Service Booking Site
              </h1>
              <p className="text-[10px] text-amber-500 font-mono tracking-wider mt-0.5 font-bold">
                Prem Auto Service Center • Official Online Portal
              </p>
            </div>
          </div>
          
          <button
            onClick={onGoToLogin}
            className="px-4 py-2 border border-slate-700 bg-slate-850 hover:bg-slate-800 text-slate-200 hover:text-white font-bold rounded-xl text-xs transition-all cursor-pointer shadow-sm flex items-center gap-1.5"
          >
            <span>Operator Login</span>
            <ChevronRight size={14} className="text-amber-500" />
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
        
        {/* Top Guarantee Highlights Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 bg-slate-900/80 border border-slate-800/80 rounded-2xl flex items-center gap-3 shadow-md">
            <div className="p-2 bg-amber-500/10 text-amber-400 rounded-xl shrink-0">
              <Zap size={18} />
            </div>
            <div>
              <h5 className="font-bold text-xs text-white leading-tight">30-Min Express</h5>
              <p className="text-[10px] text-slate-400 mt-0.5">Quick Oil & Wash</p>
            </div>
          </div>

          <div className="p-3.5 bg-slate-900/80 border border-slate-800/80 rounded-2xl flex items-center gap-3 shadow-md">
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl shrink-0">
              <ShieldCheck size={18} />
            </div>
            <div>
              <h5 className="font-bold text-xs text-white leading-tight">100% Genuine</h5>
              <p className="text-[10px] text-slate-400 mt-0.5">OEM Spare Parts</p>
            </div>
          </div>

          <div className="p-3.5 bg-slate-900/80 border border-slate-800/80 rounded-2xl flex items-center gap-3 shadow-md">
            <div className="p-2 bg-blue-500/10 text-blue-400 rounded-xl shrink-0">
              <Award size={18} />
            </div>
            <div>
              <h5 className="font-bold text-xs text-white leading-tight">Master Mechanics</h5>
              <p className="text-[10px] text-slate-400 mt-0.5">10+ Yrs Experience</p>
            </div>
          </div>

          <div className="p-3.5 bg-slate-900/80 border border-slate-800/80 rounded-2xl flex items-center gap-3 shadow-md">
            <div className="p-2 bg-amber-500/10 text-amber-400 rounded-xl shrink-0">
              <Star size={18} className="fill-amber-400" />
            </div>
            <div>
              <h5 className="font-bold text-xs text-white leading-tight">4.9 ★ Rated</h5>
              <p className="text-[10px] text-slate-400 mt-0.5">1,200+ Happy Bikes</p>
            </div>
          </div>
        </div>

        {/* View Switcher (Book vs Status) */}
        <div className="flex bg-slate-900 border border-slate-800 p-1.5 rounded-2xl max-w-md mx-auto shadow-xl text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab("book")}
            className={`flex-1 py-2.5 px-4 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
              activeTab === "book"
                ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20 font-black"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Calendar size={15} />
            <span>Book Servicing</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("status")}
            className={`flex-1 py-2.5 px-4 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 ${
              activeTab === "status"
                ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20 font-black"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Search size={15} />
            <span>Track Vehicle Status</span>
          </button>
        </div>

        {/* VIEW 1: BOOK SERVICING TAB */}
        {activeTab === "book" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Form Side (Cols 1-8) */}
            <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-8">
              
              <div className="border-b border-slate-800 pb-4">
                <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
                  <Wrench className="text-amber-500" />
                  Schedule Bike Servicing
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Enter your vehicle and owner details to reserve an appointment slot. Instant WhatsApp alert will be sent to the shop owner.
                </p>
              </div>

              {submitError && (
                <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-2xl text-xs flex gap-2.5 items-center">
                  <ShieldAlert size={18} className="shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              {submitSuccess && (
                <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-6 rounded-3xl space-y-4 shadow-xl">
                  <div className="flex gap-3.5 items-start">
                    <CheckCircle2 size={24} className="shrink-0 text-emerald-400 mt-0.5" />
                    <div>
                      <h4 className="font-black text-base text-emerald-300">Appointment Request Submitted!</h4>
                      <p className="text-xs text-emerald-400/90 mt-1 leading-relaxed">{submitSuccess.message}</p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-emerald-500/20 flex flex-col sm:flex-row gap-3 items-center justify-between">
                    <span className="text-xs text-emerald-300 font-medium">
                      📲 Send booking alert directly to Shop Owner's WhatsApp:
                    </span>
                    <a
                      href={submitSuccess.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-600/30"
                    >
                      <MessageCircle size={18} />
                      <span>Open WhatsApp Alert</span>
                    </a>
                  </div>
                </div>
              )}

              <form onSubmit={handleBookingSubmit} className="space-y-8">
                
                {/* STEP 1: Owner & Bike Info */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-500 border-b border-slate-800 pb-2.5 font-mono">
                    <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 font-black text-[11px] flex items-center justify-center">1</span>
                    <span>Step 1: Vehicle & Owner Details</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Customer Name */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Your Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="e.g. Ritesh Umbraje"
                        className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded-xl px-4 py-3.5 sm:py-3 text-sm sm:text-xs focus:outline-none focus:border-amber-500 min-h-[46px]"
                        required
                      />
                    </div>

                    {/* Mobile Number */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Mobile Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="e.g. 9876543210"
                        maxLength={10}
                        className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded-xl px-4 py-3.5 sm:py-3 text-sm sm:text-xs font-mono focus:outline-none focus:border-amber-500 min-h-[46px]"
                        required
                      />
                    </div>

                    {/* Bike Model */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Exact Bike Model <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={bikeModel}
                        onChange={(e) => setBikeModel(e.target.value)}
                        placeholder="e.g. Pulsar 220 / Activa 6G / Splendor"
                        className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded-xl px-4 py-3.5 sm:py-3 text-sm sm:text-xs focus:outline-none focus:border-amber-500 min-h-[46px]"
                        required
                      />
                    </div>

                    {/* Bike Plate Number */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Bike Registration Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={bikeNumber}
                        onChange={(e) => setBikeNumber(e.target.value.toUpperCase())}
                        placeholder="e.g. MH-12-AB-1234"
                        className="w-full uppercase bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded-xl px-4 py-3.5 sm:py-3 text-sm sm:text-xs font-mono focus:outline-none focus:border-amber-500 min-h-[46px]"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* STEP 2: Date & Time Schedule */}
                <div className="space-y-4 border-t border-slate-800 pt-6">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-500 border-b border-slate-800 pb-2.5 font-mono">
                    <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 font-black text-[11px] flex items-center justify-center">2</span>
                    <span>Step 2: Preferred Date & Time Schedule</span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Select Servicing Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      min={getTomorrowString()}
                      className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl px-4 py-3.5 sm:py-3 text-sm sm:text-xs focus:outline-none focus:border-amber-500 min-h-[46px]"
                      required
                    />
                  </div>

                  {/* Time Slot Buttons */}
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-300">Choose Time Slot:</label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5">
                      {TIME_SLOTS.map((s) => (
                        <button
                          key={s.time}
                          type="button"
                          onClick={() => setPreferredTime(s.time)}
                          className={`p-3 rounded-2xl border text-center transition-all cursor-pointer text-xs active:scale-[0.97] min-h-[52px] flex flex-col justify-center items-center ${
                            preferredTime === s.time
                              ? "bg-amber-500/20 border-amber-500 text-amber-300 font-bold ring-1 ring-amber-500/30"
                              : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-white"
                          }`}
                        >
                          <span className="font-bold block text-slate-200 leading-tight">{s.label}</span>
                          <span className="text-[10px] font-mono text-slate-400 mt-0.5 block">{s.time}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Problem Notes */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Problem Description / Specific Repair Notes (Optional)
                    </label>
                    <textarea
                      value={problemDescription}
                      onChange={(e) => setProblemDescription(e.target.value)}
                      placeholder="Mention any specific repairs or issues (e.g., Engine noise, brake loose, self start issue, Motul 7100 oil preference...)"
                      rows={3}
                      className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-amber-500"
                    ></textarea>
                  </div>
                </div>

                {/* Submit Action */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-4 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs uppercase tracking-wider font-black rounded-2xl transition-all shadow-xl shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {submitting ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <MessageCircle size={18} />
                    )}
                    <span>
                      {submitting
                        ? "Reserving Slot..."
                        : "Reserve Slot & Send WhatsApp Alert to Shop Owner"}
                    </span>
                  </button>
                </div>

              </form>
            </div>

            {/* Right Side Digital Booking Pass Preview Card (Cols 9-12) */}
            <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
              
              {/* Floating Digital Pass */}
              <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
                  <h3 className="text-xs uppercase font-extrabold tracking-widest text-slate-300 font-mono flex items-center gap-2">
                    <Ticket size={16} className="text-amber-500" />
                    Digital Servicing Pass
                  </h3>
                  <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                    LIVE PREVIEW
                  </span>
                </div>

                <div className="space-y-3.5 text-xs font-mono">
                  <div className="p-3.5 bg-slate-950 rounded-2xl border border-slate-850 space-y-2">
                    <span className="text-[10px] uppercase font-mono text-slate-500 font-bold block">Vehicle & Customer:</span>
                    <p className="font-bold text-white text-sm">{customerName || "Customer Name"}</p>
                    <p className="text-amber-400 font-bold">{bikeModel || "Bike Model"} • <span className="text-slate-300">{bikeNumber || "MH-12-XXXX"}</span></p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-850 space-y-1">
                      <span className="text-[10px] text-slate-500 block">Date:</span>
                      <span className="font-bold text-slate-200">{preferredDate || "Date"}</span>
                    </div>
                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-850 space-y-1">
                      <span className="text-[10px] text-slate-500 block">Slot:</span>
                      <span className="font-bold text-slate-200">{preferredTime.split("-")[0]}</span>
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-[11px] text-amber-300 flex items-center gap-2 leading-tight">
                  <MessageCircle size={18} className="text-amber-400 shrink-0" />
                  <span>Alert goes directly to Shop Owner on WhatsApp!</span>
                </div>
              </div>

              {/* Address Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-3 text-xs">
                <h4 className="font-bold text-slate-200 flex items-center gap-2 border-b border-slate-800 pb-2">
                  <MapPin size={16} className="text-amber-500" />
                  Garage Address & Hotline
                </h4>
                <p className="text-slate-400 leading-relaxed">
                  {settings?.address || "Prem Auto Service Center, Shop No. 3, Near Highway Crossing, Pune, Maharashtra"}
                </p>
                <div className="pt-2 flex items-center gap-2 font-mono text-amber-400 font-bold border-t border-slate-850">
                  <Phone size={14} />
                  <span>{settings?.phone || "+91 98765 43210"}</span>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* VIEW 2: TRACK STATUS TAB */}
        {activeTab === "status" && (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-10 shadow-2xl max-w-xl mx-auto space-y-6">
            <div className="text-center space-y-2 border-b border-slate-800 pb-4">
              <h3 className="text-xl font-bold text-white flex items-center justify-center gap-2">
                <Search className="text-amber-500" size={20} />
                Live Vehicle Status Tracker
              </h3>
              <p className="text-xs text-slate-400">
                Enter your bike plate number to view real-time servicing & repair progress.
              </p>
            </div>

            <form onSubmit={handleStatusCheck} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Bike Registration Number</label>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="e.g. MH-12-AB-1234"
                  className="w-full uppercase bg-slate-950 border border-slate-800 text-white placeholder-slate-600 rounded-xl px-4 py-3 text-xs font-mono focus:outline-none focus:border-amber-500"
                />
              </div>

              <button
                type="submit"
                disabled={checkingStatus}
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-amber-500/10"
              >
                {checkingStatus ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                <span>{checkingStatus ? "Searching Records..." : "Search Vehicle Status"}</span>
              </button>
            </form>

            {searchError && (
              <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-4 rounded-xl text-xs flex gap-2.5 items-center">
                <ShieldAlert size={18} className="shrink-0" />
                <span>{searchError}</span>
              </div>
            )}

            {foundBookings && (
              <div className="space-y-3 border-t border-slate-800 pt-4">
                <h4 className="text-xs font-bold text-slate-300 font-mono">Found Appointments ({foundBookings.length}):</h4>
                {foundBookings.map((b) => (
                  <div key={b._id} className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-100 text-sm">{b.bikeModel}</span>
                      <span className={`px-2.5 py-1 rounded-full border text-[10px] uppercase font-bold font-mono ${getStatusBadge(b.status)}`}>
                        {b.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 space-y-1 font-mono pt-1">
                      <p>Service: <strong className="text-slate-200">{b.serviceType}</strong></p>
                      <p>Date & Time: <strong className="text-slate-200">{b.preferredDate} ({b.preferredTime})</strong></p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 py-4 text-center text-xs text-slate-500 font-mono">
        <p>&copy; 2026 Prem Auto Service Center. All rights reserved.</p>
      </footer>
    </div>
  );
}

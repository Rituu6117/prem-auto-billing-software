import React, { useState } from "react";
import { CalendarCheck, ShieldAlert, CheckCircle2, MessageCircle } from "lucide-react";

interface BookingFormProps {
  onSubmit: (formData: any) => Promise<void>;
  isSubmitting: boolean;
  shopPhone?: string;
}

const SERVICE_TYPES = [
  "General Servicing & Tuning",
  "Engine Oil Change & Filter",
  "Water Washing & Polishing",
  "Brake Shoe/Pad Replacement",
  "Chain Lubrication & Tightening",
  "Battery & Electrical Service",
  "Clutch/Gearbox Repair",
  "Major Engine Overhauling",
];

export default function BookingForm({ onSubmit, isSubmitting, shopPhone = "919876543210" }: BookingFormProps) {
  const [formData, setFormData] = useState({
    customerName: "",
    mobile: "",
    bikeNumber: "",
    bikeModel: "",
    serviceType: SERVICE_TYPES[0],
    preferredDate: "",
    preferredTime: "",
    problemDescription: "",
  });

  const [message, setMessage] = useState<{ type: "success" | "error"; text: string; whatsappUrl?: string } | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const cleanPhone = (phoneNum: string) => {
    const digits = phoneNum.replace(/\D/g, "");
    if (digits.length === 10) return "91" + digits;
    return digits;
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    // Basic Validations
    if (!formData.customerName || !formData.mobile || !formData.bikeNumber || !formData.bikeModel || !formData.preferredDate || !formData.preferredTime) {
      setMessage({ type: "error", text: "Please fill out all required fields." });
      return;
    }

    if (formData.mobile.length < 10) {
      setMessage({ type: "error", text: "Please enter a valid 10-digit mobile number." });
      return;
    }

    try {
      await onSubmit(formData);

      // Build WhatsApp message for Shop Owner
      const waText = encodeURIComponent(
        `🏍️ *NEW BIKE SERVICING BOOKING*\n\n` +
        `👤 *Customer Name:* ${formData.customerName}\n` +
        `📱 *Customer Mobile:* ${formData.mobile}\n` +
        `🛵 *Bike Model:* ${formData.bikeModel}\n` +
        `🔢 *Bike Number:* ${formData.bikeNumber.toUpperCase()}\n` +
        `🛠️ *Service Required:* ${formData.serviceType}\n` +
        `📅 *Preferred Slot:* ${formData.preferredDate} at ${formData.preferredTime}\n` +
        `💬 *Problem / Note:* ${formData.problemDescription || "N/A"}\n\n` +
        `_Sent from Prem Auto Service Center Web System_`
      );

      const targetPhone = cleanPhone(shopPhone);
      const whatsappUrl = `https://wa.me/${targetPhone}?text=${waText}`;

      setMessage({
        type: "success",
        text: "Your service booking request has been submitted successfully!",
        whatsappUrl,
      });

      // Automatically attempt to open WhatsApp in new tab
      window.open(whatsappUrl, "_blank");

      // Reset form
      setFormData({
        customerName: "",
        mobile: "",
        bikeNumber: "",
        bikeModel: "",
        serviceType: SERVICE_TYPES[0],
        preferredDate: "",
        preferredTime: "",
        problemDescription: "",
      });
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "Failed to submit booking. Please try again." });
    }
  };

  // Get tomorrow's date for date picker min limits
  const getTomorrowString = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split("T")[0];
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-5 bg-slate-900 p-6 sm:p-8 rounded-xl border border-slate-800 shadow-xl max-w-2xl mx-auto">
      <div className="border-b border-slate-800 pb-4">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <CalendarCheck className="text-amber-500" />
          Book Bike Servicing Online
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          No registration required. Fill in your vehicle info to reserve a repair slot.
        </p>
      </div>

      {message && (
        <div className={`p-4 rounded-lg space-y-3 border ${
          message.type === "success" 
            ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/20" 
            : "bg-rose-500/15 text-rose-400 border-rose-500/20"
        }`}>
          <div className="flex gap-3 text-sm items-start">
            {message.type === "success" ? <CheckCircle2 size={18} className="shrink-0 mt-0.5 text-emerald-400" /> : <ShieldAlert size={18} className="shrink-0 mt-0.5" />}
            <div>{message.text}</div>
          </div>

          {message.whatsappUrl && (
            <div className="pt-2 border-t border-emerald-500/20 flex flex-col sm:flex-row gap-2 items-center justify-between">
              <span className="text-xs text-emerald-300">
                📲 Click below to send booking alert to Shop Owner's WhatsApp:
              </span>
              <a
                href={message.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 transition-colors shadow-md shrink-0"
              >
                <MessageCircle size={15} />
                Send Alert on WhatsApp
              </a>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Customer Name */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Customer Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            name="customerName"
            value={formData.customerName}
            onChange={handleChange}
            placeholder="e.g. Ritesh Umbraje"
            className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-600 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
            required
          />
        </div>

        {/* Mobile Number */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Mobile Number <span className="text-rose-500">*</span>
          </label>
          <input
            type="tel"
            name="mobile"
            value={formData.mobile}
            onChange={handleChange}
            placeholder="e.g. 9876543210"
            maxLength={10}
            className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-600 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
            required
          />
        </div>

        {/* Bike Number */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Bike Plate Number <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            name="bikeNumber"
            value={formData.bikeNumber}
            onChange={handleChange}
            placeholder="e.g. MH-12-AB-1234"
            className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-600 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 uppercase"
            required
          />
        </div>

        {/* Bike Model */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Bike Model <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            name="bikeModel"
            value={formData.bikeModel}
            onChange={handleChange}
            placeholder="e.g. Pulsar 220 / Activa 6G"
            className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-600 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
            required
          />
        </div>

        {/* Service Type */}
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Service Required <span className="text-rose-500">*</span>
          </label>
          <select
            name="serviceType"
            value={formData.serviceType}
            onChange={handleChange}
            className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
          >
            {SERVICE_TYPES.map((type) => (
              <option key={type} value={type} className="bg-slate-950">
                {type}
              </option>
            ))}
          </select>
        </div>

        {/* Preferred Date */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Preferred Date <span className="text-rose-500">*</span>
          </label>
          <input
            type="date"
            name="preferredDate"
            value={formData.preferredDate}
            onChange={handleChange}
            min={getTomorrowString()}
            className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
            required
          />
        </div>

        {/* Preferred Time */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Preferred Time <span className="text-rose-500">*</span>
          </label>
          <select
            name="preferredTime"
            value={formData.preferredTime}
            onChange={handleChange}
            className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
            required
          >
            <option value="">Select a slot</option>
            <option value="09:00 AM">09:00 AM - 11:00 AM</option>
            <option value="11:00 AM">11:00 AM - 01:00 PM</option>
            <option value="02:00 PM">02:00 PM - 04:00 PM</option>
            <option value="04:00 PM">04:00 PM - 06:00 PM</option>
            <option value="06:00 PM">06:00 PM - 08:00 PM</option>
          </select>
        </div>

        {/* Problem Description */}
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Problem Description / Extra Instructions
          </label>
          <textarea
            name="problemDescription"
            value={formData.problemDescription}
            onChange={handleChange}
            placeholder="Please mention any issues like: Engine noise, Brake loose, Oil leakage, self start not working etc."
            rows={3}
            className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-600 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
          ></textarea>
        </div>
      </div>

      <div className="pt-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3 px-4 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-sm font-bold rounded-lg transition-colors shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer"
        >
          {isSubmitting ? (
            "Submitting Request..."
          ) : (
            <>
              <MessageCircle size={18} />
              Submit Booking & Notify Shop Owner on WhatsApp
            </>
          )}
        </button>
      </div>
    </form>
  );
}


import React, { useState } from "react";
import { ShieldCheck, Lock, Mail, AlertCircle, Wrench, User as UserIcon } from "lucide-react";
import { api } from "../services/api";

interface LoginProps {
  onLoginSuccess: (user: any) => void;
  onGoToPublicBooking: () => void;
}

export default function Login({ onLoginSuccess, onGoToPublicBooking }: LoginProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("invoice_user");
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setLoading(true);

    if (isRegister) {
      if (!name || !email || !password || !role) {
        setError("Please fill out all fields.");
        setLoading(false);
        return;
      }
      try {
        await api.auth.register({ name, email, password, role });
        setSuccessMsg("Account registered successfully! You can now login.");
        setIsRegister(false);
        setName("");
        setPassword("");
      } catch (err: any) {
        setError(err.message || "Registration failed. Please try again.");
      } finally {
        setLoading(false);
      }
    } else {
      if (!email || !password) {
        setError("Please fill out all credentials.");
        setLoading(false);
        return;
      }

      try {
        const res = await api.auth.login({ email, password });
        onLoginSuccess(res.user);
      } catch (err: any) {
        setError(err.message || "Invalid credentials. Please try again.");
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        {/* Brand visual header */}
        <div className="flex justify-center">
          <div className="bg-amber-500 text-slate-950 p-3 rounded-2xl shadow-xl shadow-amber-500/15 flex items-center justify-center">
            <Wrench size={32} />
          </div>
        </div>
        
        <h2 className="mt-6 text-center text-3xl font-black text-white tracking-tight">
          Prem Auto Service Center
        </h2>
        <p className="mt-2 text-center text-xs text-slate-400 font-mono tracking-widest uppercase">
          Garage Administration Panel
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-slate-900 py-8 px-6 sm:px-10 rounded-2xl border border-slate-800 shadow-2xl space-y-6">
          <h3 className="text-sm font-semibold text-slate-300 border-b border-slate-800 pb-3 flex items-center gap-2">
            <ShieldCheck size={16} className="text-amber-500" />
            {isRegister ? "Create Operator Account" : "Security Authentication"}
          </h3>

          {error && (
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3.5 rounded-lg flex items-start gap-2.5 text-sm">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3.5 rounded-lg text-sm">
              <span>{successMsg}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            {/* Operator Name (Registration Only) */}
            {isRegister && (
              <div>
                <label htmlFor="name" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-600">
                    <UserIcon size={16} />
                  </div>
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. John Doe"
                    className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded-lg pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                    required
                  />
                </div>
              </div>
            )}

            {/* Email Address */}
            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Operator Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-600">
                  <Mail size={16} />
                </div>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. admin@premauto.com"
                  className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded-lg pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Passphrase
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-600">
                  <Lock size={16} />
                </div>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded-lg pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  required
                />
              </div>
            </div>

            {/* Role (Registration Only) */}
            {isRegister && (
              <div>
                <label htmlFor="role" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Assigned Portal Role
                </label>
                <select
                  id="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                >
                  <option value="invoice_user">Invoice Desk User (Billing & Customers)</option>
                  <option value="super_admin">Super Admin (Full Access)</option>
                </select>
              </div>
            )}

            {/* Submit */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-sm font-bold rounded-lg transition-colors shadow-lg shadow-amber-500/10 cursor-pointer"
              >
                {loading 
                  ? (isRegister ? "Creating Operator Account..." : "Authenticating Session...") 
                  : (isRegister ? "Register Account" : "Secure Login")}
              </button>
            </div>
          </form>



          {/* Toggle between Login and Register */}
          <div className="border-t border-slate-800 pt-4 text-center">
            <button
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
                setSuccessMsg("");
              }}
              className="text-xs text-amber-500 hover:text-amber-400 font-medium transition-colors cursor-pointer"
            >
              {isRegister 
                ? "Already have an account? Sign in here &rarr;" 
                : "Need an account? Register operator here &rarr;"}
            </button>
          </div>

          {/* Link to Customer Service Booking Site */}
          <div className="border-t border-slate-800 pt-3 text-center">
            <button
              onClick={onGoToPublicBooking}
              className="w-full py-2.5 px-3 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 hover:text-amber-300 border border-amber-500/20 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm"
            >
              <span>🌐 Customer Service Booking Site</span>
              <span>&rarr;</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

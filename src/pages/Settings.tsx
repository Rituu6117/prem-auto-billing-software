import React, { useState, useEffect } from "react";
import { Settings, ShieldCheck, AlertCircle, CheckCircle2, MessageSquare, Landmark, Info, QrCode, Lock, ShieldAlert, Database, RefreshCw } from "lucide-react";
import { api } from "../services/api";
import { SystemSettings } from "../types";

export default function SettingsPage() {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  // DB Status state
  const [dbStatus, setDbStatus] = useState<{ isMongoConnected: boolean; mongoUri: string; databaseName: string; storageMode: string; collections?: Record<string, number> } | null>(null);
  const [dbSyncing, setDbSyncing] = useState(false);
  const [dbSyncMessage, setDbSyncMessage] = useState("");

  // PIN lock states
  const [isPinVerified, setIsPinVerified] = useState(false);
  const [enteredPin, setEnteredPin] = useState("");
  const [pinError, setPinError] = useState("");

  // Operator profile credentials state
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profilePassword, setProfilePassword] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);

  const loadSettings = async () => {
    try {
      const data = await api.settings.get();
      setSettings(data);

      const profileData = await api.auth.getProfile();
      if (profileData && profileData.user) {
        setProfileName(profileData.user.name || "");
        setProfileEmail(profileData.user.email || "");
      }

      // Load DB status
      const status = await api.db.getStatus().catch(() => null);
      if (status) setDbStatus(status);
    } catch (err) {
      setError("Failed to load settings.");
    } finally {
      setLoading(false);
    }
  };

  const handleSyncDb = async () => {
    setDbSyncing(true);
    setDbSyncMessage("");
    try {
      const res = await api.db.syncToMongo(true);
      setDbSyncMessage(res.message);
      const status = await api.db.getStatus().catch(() => null);
      if (status) setDbStatus(status);
    } catch (err: any) {
      setDbSyncMessage(err.message || "Sync failed.");
    } finally {
      setDbSyncing(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    setSaving(true);
    setSuccess("");
    setError("");

    try {
      await api.settings.update(settings);
      setSuccess("Garage configurations updated successfully.");
      loadSettings();
    } catch (err) {
      setError("Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileSuccess("");
    setProfileError("");

    try {
      const payload: any = {
        name: profileName,
        email: profileEmail,
      };
      if (profilePassword) {
        payload.password = profilePassword;
      }
      await api.auth.updateProfile(payload);
      setProfileSuccess("User ID & Password updated successfully.");
      setProfilePassword(""); // clear password field
    } catch (err: any) {
      setProfileError(err.message || "Failed to update profile.");
    } finally {
      setProfileSaving(false);
    }
  };

  const handleVerifyPin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const correctPin = settings?.settingsPin || "1234";
    if (enteredPin === correctPin) {
      setIsPinVerified(true);
      sessionStorage.setItem("settings_pin_verified", "true");
      setPinError("");
    } else {
      setPinError("Incorrect PIN! Please try again.");
      setEnteredPin("");
    }
  };

  const handleKeypadPress = (val: string) => {
    setPinError("");
    const correctPin = settings?.settingsPin || "1234";
    if (val === "C") {
      setEnteredPin("");
    } else if (val === "del") {
      setEnteredPin(prev => prev.slice(0, -1));
    } else {
      if (enteredPin.length < correctPin.length) {
        const nextPin = enteredPin + val;
        setEnteredPin(nextPin);
        if (nextPin === correctPin) {
          setIsPinVerified(true);
          sessionStorage.setItem("settings_pin_verified", "true");
          setPinError("");
        }
      }
    }
  };

  if (loading) {
    return (
      <div className="flex-1 p-8 flex items-center justify-center">
        <p className="text-xs text-slate-500 font-mono">Syncing system configs...</p>
      </div>
    );
  }

  if (!isPinVerified) {
    const correctPin = settings?.settingsPin || "1234";
    return (
      <div className="flex-1 bg-slate-950 p-6 flex flex-col items-center justify-center min-h-[calc(100vh-4rem)]">
        <div className="max-w-sm w-full bg-slate-900 border border-slate-800 p-8 rounded-2xl shadow-xl text-center space-y-6">
          <div className="mx-auto w-16 h-16 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-full flex items-center justify-center shadow-lg shadow-amber-500/5 animate-pulse">
            <Lock size={28} />
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-bold text-white tracking-tight flex items-center justify-center gap-2">
              Secure Access
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed px-2">
              Please enter your {correctPin.length}-digit secure PIN to access garage configuration settings.
            </p>
          </div>

          <form onSubmit={(e) => { e.preventDefault(); handleVerifyPin(); }} className="space-y-5">
            {/* Visual Password Field */}
            <div className="space-y-3">
              <input
                type="password"
                placeholder="••••"
                maxLength={correctPin.length}
                value={enteredPin}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "");
                  setEnteredPin(val);
                  setPinError("");
                  if (val === correctPin) {
                    setIsPinVerified(true);
                    sessionStorage.setItem("settings_pin_verified", "true");
                  }
                }}
                className="w-full bg-slate-950 border border-slate-800 text-white font-mono text-center tracking-widest text-xl rounded-xl px-3 py-3.5 focus:outline-none focus:border-amber-500 text-slate-200"
                autoFocus
              />
            </div>

            {pinError && (
              <p className="text-[11px] text-rose-400 bg-rose-500/5 border border-rose-500/10 py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 leading-tight">
                <ShieldAlert size={14} className="shrink-0" />
                <span>{pinError}</span>
              </p>
            )}

            {/* Interactivity Keypad */}
            <div className="grid grid-cols-3 gap-3 max-w-[240px] mx-auto">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleKeypadPress(num)}
                  className="w-14 h-14 bg-slate-950 border border-slate-800 text-white font-bold text-base rounded-full flex items-center justify-center hover:bg-slate-850 hover:border-slate-700 transition-all active:scale-95 cursor-pointer shadow-sm select-none"
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleKeypadPress("C")}
                className="w-14 h-14 bg-rose-500/10 border border-rose-500/15 text-rose-400 font-medium text-xs rounded-full flex items-center justify-center hover:bg-rose-500/20 transition-all active:scale-95 cursor-pointer select-none"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => handleKeypadPress("0")}
                className="w-14 h-14 bg-slate-950 border border-slate-800 text-white font-bold text-base rounded-full flex items-center justify-center hover:bg-slate-850 hover:border-slate-700 transition-all active:scale-95 cursor-pointer shadow-sm select-none"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => handleKeypadPress("del")}
                className="w-14 h-14 bg-slate-850 border border-slate-800 text-slate-400 font-medium text-xs rounded-full flex items-center justify-center hover:bg-slate-800 hover:text-white transition-all active:scale-95 cursor-pointer select-none"
              >
                ⌫
              </button>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-amber-500/10 transition-colors cursor-pointer"
            >
              Unlock Access
            </button>
          </form>

          <p className="text-[10px] text-slate-500 font-mono">
            Default PIN: <span className="text-amber-500/80 font-bold">1234</span>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)] flex-1 text-white bg-slate-950 font-sans">
      {/* Title */}
      <div className="border-b border-slate-900 pb-4">
        <h2 className="text-xl font-bold flex items-center gap-2.5">
          <Settings className="text-amber-500" />
          Garage Properties & Configurations
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Adjust billing properties, configure local sales tax rates, and customize SMS/WhatsApp text layouts.
        </p>
      </div>

      {success && (
        <div className="bg-emerald-500/10 border border-emerald-500/15 text-emerald-400 p-4 rounded-xl flex gap-3 text-xs items-center">
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/15 text-rose-400 p-4 rounded-xl flex gap-3 text-xs items-center">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {settings && (
        <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left Columns: General settings */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-850 p-6 rounded-xl space-y-4 shadow-sm text-xs">
            <h3 className="text-sm font-bold text-slate-200 border-b border-slate-800 pb-2.5 flex items-center gap-2">
              <ShieldCheck className="text-amber-500" />
              Workshop Identity Card
            </h3>

            <div className="space-y-4 text-sm">
              {/* Garage Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Registered Workshop Name *</label>
                <input
                  type="text"
                  value={settings.garageName}
                  onChange={(e) => setSettings({ ...settings, garageName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded px-3 py-2 text-xs focus:outline-none"
                  required
                />
              </div>

              {/* Contact phone */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Super Admin / Shop Owner WhatsApp Number *
                </label>
                <input
                  type="text"
                  placeholder="e.g. 9876543210"
                  value={settings.phone}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 text-white font-mono rounded px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                  required
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  Customer booking WhatsApp notifications will be sent directly to this phone number.
                </p>
              </div>

              {/* Physical address */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Physical Address *</label>
                <textarea
                  value={settings.address}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded px-3 py-2 text-xs focus:outline-none"
                  required
                ></textarea>
              </div>
            </div>
          </div>

          {/* Right Column: Tax settings & WhatsApp templates */}
          <div className="space-y-6 text-xs">
            {/* Tax Settings */}
            <div className="bg-slate-900 border border-slate-850 p-5 rounded-xl space-y-4 shadow-sm">
              <h3 className="text-xs uppercase tracking-wider font-bold text-slate-400 border-b border-slate-800 pb-2 flex items-center gap-2">
                <Landmark size={15} className="text-amber-500" />
                Tax Configurations
              </h3>

              <div className="space-y-2">
                <label className="block text-slate-500 uppercase tracking-wider text-[9px] font-bold">Standard GST / VAT Percentage</label>
                <input
                  type="number"
                  value={settings.taxRatePercent}
                  onChange={(e) => setSettings({ ...settings, taxRatePercent: Number(e.target.value || 0) })}
                  className="w-full bg-slate-950 border border-slate-800 text-white font-mono rounded px-3 py-2 text-xs focus:outline-none text-right"
                  required
                />
                <span className="text-[10px] text-slate-500 mt-1 block leading-relaxed">
                  Billed on subtotals unless discount exceeds amount. Put 0 to disable automated tax computations.
                </span>
              </div>
            </div>

            {/* UPI Payment Configurations */}
            <div className="bg-slate-900 border border-slate-850 p-5 rounded-xl space-y-4 shadow-sm">
              <h3 className="text-xs uppercase tracking-wider font-bold text-slate-400 border-b border-slate-800 pb-2 flex items-center gap-2">
                <QrCode size={15} className="text-amber-500" />
                UPI Payment Configurations (QR Code)
              </h3>

              <div className="space-y-3">
                <div>
                  <label className="block text-[9px] uppercase tracking-wider font-bold text-slate-500 mb-1">Your UPI ID (VPA) *</label>
                  <input
                    type="text"
                    placeholder="e.g. premauto@ybl"
                    value={settings.upiId || ""}
                    onChange={(e) => setSettings({ ...settings, upiId: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white font-mono rounded px-3 py-2 text-xs focus:outline-none"
                    required
                  />
                  <p className="text-[9px] text-slate-500 mt-0.5">Your GPay, PhonePe or Paytm UPI address.</p>
                </div>

                <div>
                  <label className="block text-[9px] uppercase tracking-wider font-bold text-slate-500 mb-1">Payee Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Prem Auto"
                    value={settings.upiName || ""}
                    onChange={(e) => setSettings({ ...settings, upiName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded px-3 py-2 text-xs focus:outline-none"
                    required
                  />
                  <p className="text-[9px] text-slate-500 mt-0.5">Account holder or garage business name.</p>
                </div>
              </div>
            </div>

            {/* Settings PIN Lock Configurations */}
            <div className="bg-slate-900 border border-slate-850 p-5 rounded-xl space-y-4 shadow-sm">
              <h3 className="text-xs uppercase tracking-wider font-bold text-slate-400 border-b border-slate-800 pb-2 flex items-center gap-2">
                <Lock size={15} className="text-amber-500" />
                Security Access PIN
              </h3>

              <div className="space-y-3">
                <div>
                  <label className="block text-[9px] uppercase tracking-wider font-bold text-slate-500 mb-1">Settings Access PIN *</label>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="e.g. 1234"
                    value={settings.settingsPin || ""}
                    onChange={(e) => setSettings({ ...settings, settingsPin: e.target.value.replace(/\D/g, "") })}
                    className="w-full bg-slate-950 border border-slate-800 text-white font-mono rounded px-3 py-2 text-xs focus:outline-none tracking-widest text-center font-bold"
                    required
                  />
                  <p className="text-[9px] text-slate-500 mt-1 leading-relaxed">
                    Required to unlock this tab. Default is 1234.
                  </p>
                </div>
              </div>
            </div>

            {/* WhatsApp templates */}
            <div className="bg-slate-900 border border-slate-850 p-5 rounded-xl space-y-4 shadow-sm">
              <h3 className="text-xs uppercase tracking-wider font-bold text-slate-400 border-b border-slate-800 pb-2 flex items-center gap-2">
                <MessageSquare size={15} className="text-amber-500" />
                WhatsApp Message Template
              </h3>

              <div className="space-y-3">
                <textarea
                  value={settings.whatsappTemplate}
                  onChange={(e) => setSettings({ ...settings, whatsappTemplate: e.target.value })}
                  rows={5}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded px-3 py-2 text-xs focus:outline-none leading-relaxed"
                  required
                ></textarea>
                
                <div className="bg-slate-950 border border-slate-850 p-2.5 rounded text-[10px] text-slate-500 space-y-1">
                  <span className="font-bold text-slate-400">Supported variables:</span>
                  <div className="grid grid-cols-2 gap-1 font-mono">
                    <span>{`{customerName}`}</span>
                    <span>{`{bikeNumber}`}</span>
                    <span>{`{grandTotal}`}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Submit save */}
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs rounded-lg cursor-pointer transition-colors"
            >
              {saving ? "Saving Changes..." : "Save Config Settings"}
            </button>
          </div>
        </form>
      )}

      {/* Database Connection & Sync Status */}
      <div className="border-t border-slate-900 pt-6 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
            <Database className="text-amber-500" size={18} />
            MongoDB & Data Storage Status
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Check local MongoDB service connection status and sync existing data into your local MongoDB instance.
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-850 p-6 rounded-xl space-y-4 shadow-sm text-xs max-w-2xl">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <span className="text-slate-400 font-semibold block text-[11px] uppercase tracking-wider mb-1">Current Connection Status</span>
              {dbStatus?.isMongoConnected ? (
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-lg w-fit">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>MongoDB Connected (Active)</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-amber-400 font-bold text-xs bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-lg w-fit">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                  <span>JSON Fallback Mode (MongoDB Service Stopped)</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleSyncDb}
              disabled={dbSyncing}
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-200 hover:text-white rounded-lg font-semibold text-xs transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw size={14} className={dbSyncing ? "animate-spin" : ""} />
              <span>{dbSyncing ? "Syncing Data..." : "Sync Local Data to MongoDB"}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono text-[11px] text-slate-400">
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/80">
              <span className="text-slate-500 block text-[10px] uppercase">MongoDB URI</span>
              <span className="text-slate-200 font-semibold">{dbStatus?.mongoUri || "mongodb://localhost:27017"}</span>
            </div>
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/80">
              <span className="text-slate-500 block text-[10px] uppercase">Database Name</span>
              <span className="text-amber-400 font-semibold">{dbStatus?.databaseName || "prem_auto"}</span>
            </div>
          </div>

          {dbStatus?.isMongoConnected && dbStatus.collections && (
            <div className="bg-slate-950/80 p-3.5 rounded-lg border border-slate-800/80 space-y-2">
              <span className="text-slate-400 font-semibold block text-[10px] uppercase tracking-wider">
                MongoDB Active Collections ({Object.values(dbStatus.collections).reduce((a: number, b: number) => a + b, 0)} total documents)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px]">
                {Object.entries(dbStatus.collections).map(([coll, count]) => (
                  <div key={coll} className="bg-slate-900 border border-slate-800 px-2.5 py-1.5 rounded flex items-center justify-between">
                    <span className="text-slate-400 capitalize">{coll}:</span>
                    <span className="text-amber-400 font-bold ml-1">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {dbSyncMessage && (
            <div className="bg-amber-500/10 border border-amber-500/20 text-amber-300 p-3 rounded-lg text-xs flex items-center gap-2">
              <Info size={15} className="shrink-0" />
              <span>{dbSyncMessage}</span>
            </div>
          )}

          {!dbStatus?.isMongoConnected && (
            <div className="bg-slate-950 border border-amber-500/20 p-4 rounded-xl text-slate-300 space-y-2 leading-relaxed">
              <div className="flex items-center gap-2 font-bold text-amber-400 text-xs">
                <AlertCircle size={15} />
                <span>Why is data not showing in MongoDB local?</span>
              </div>
              <p className="text-[11px] text-slate-400">
                The local MongoDB service on your Windows computer is currently <strong className="text-white">Stopped</strong>. The application is running safely in JSON fallback mode so no data is lost.
              </p>
              <div className="text-[11px] text-slate-300 space-y-1 bg-slate-900/80 p-3 rounded-lg border border-slate-800 font-mono">
                <p className="font-sans font-semibold text-amber-400">To start MongoDB on Windows:</p>
                <p>1. Open PowerShell / Command Prompt as <strong>Administrator</strong></p>
                <p>2. Run command: <code className="text-emerald-400">net start MongoDB</code></p>
                <p>3. Or open <code className="text-emerald-400">services.msc</code> and click <strong>Start</strong> on <em>MongoDB Server</em></p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Change Operator credentials section */}
      <div className="border-t border-slate-900 pt-6">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
            <ShieldCheck className="text-amber-500" size={18} />
            Change Login Credentials
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Update your operator name, login email ID, or password below.
          </p>
        </div>

        {profileSuccess && (
          <div className="bg-emerald-500/10 border border-emerald-500/15 text-emerald-400 p-4 rounded-xl flex gap-3 text-xs items-center mb-4 max-w-2xl">
            <CheckCircle2 size={16} className="shrink-0" />
            <span>{profileSuccess}</span>
          </div>
        )}

        {profileError && (
          <div className="bg-rose-500/10 border border-rose-500/15 text-rose-400 p-4 rounded-xl flex gap-3 text-xs items-center mb-4 max-w-2xl">
            <AlertCircle size={16} className="shrink-0" />
            <span>{profileError}</span>
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="bg-slate-900 border border-slate-850 p-6 rounded-xl space-y-4 shadow-sm text-xs max-w-2xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Operator Name *</label>
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                required
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Email ID (User ID) *</label>
              <input
                type="email"
                value={profileEmail}
                onChange={(e) => setProfileEmail(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                required
              />
            </div>

            {/* Password */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                New Password <span className="text-[10px] text-slate-500 capitalize font-normal">(Leave blank to keep current)</span>
              </label>
              <input
                type="password"
                placeholder="••••••••"
                value={profilePassword}
                onChange={(e) => setProfilePassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white rounded px-3 py-2 text-xs focus:outline-none focus:border-amber-500 font-mono"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={profileSaving}
              className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs rounded-lg cursor-pointer transition-colors"
            >
              {profileSaving ? "Saving Credentials..." : "Update Login Details"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

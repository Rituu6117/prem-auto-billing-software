import React, { useState, useRef } from "react";
import { DatabaseBackup, Download, Upload, ShieldAlert, CheckCircle2, FileJson, Loader2 } from "lucide-react";
import { api } from "../services/api";

export default function BackupRestore() {
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleBackupDownload = async () => {
    setSuccessMsg("");
    setErrorMsg("");
    setLoading(true);
    try {
      await api.db.downloadBackup();
      setSuccessMsg("Database backup generated and downloaded successfully.");
    } catch (err: any) {
      setErrorMsg("Failed to generate backup package.");
    } finally {
      setLoading(false);
    }
  };

  const handleRestoreUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setSuccessMsg("");
    setErrorMsg("");
    
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/json" && !file.name.endsWith(".json")) {
      setErrorMsg("Invalid file format. Please upload a valid JSON backup file.");
      return;
    }

    setLoading(true);

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = JSON.parse(content);

        // API call to restore
        const response = await api.db.restoreBackup(parsed);
        setSuccessMsg(response.message || "Database state restored successfully.");
        
        if (fileInputRef.current) fileInputRef.current.value = "";
      } catch (err: any) {
        setErrorMsg(err.message || "Failed to parse or apply backup JSON file.");
      } finally {
        setLoading(false);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)] flex-1 text-white bg-slate-950 font-sans">
      {/* Title */}
      <div className="border-b border-slate-900 pb-4">
        <h2 className="text-xl font-bold flex items-center gap-2.5">
          <DatabaseBackup className="text-amber-500" />
          Database Backup & Restore Utilities
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Securely archive entire database schemas locally, or restore previous JSON database states.
        </p>
      </div>

      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/15 text-emerald-400 p-4 rounded-xl flex gap-3 text-xs items-center">
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-500/10 border border-rose-500/15 text-rose-400 p-4 rounded-xl flex gap-3 text-xs items-center">
          <ShieldAlert size={16} className="shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main utilities dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {/* Export Backup panel */}
        <div className="bg-slate-900 border border-slate-850 p-6 rounded-xl space-y-4 shadow-sm">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Download size={16} className="text-amber-500" />
              Download Database Backup
            </h3>
            <p className="text-xs text-slate-400">
              Download a complete offline copy of all customers, active stock records, user accounts, and past invoices in a single JSON package file.
            </p>
          </div>

          <button
            onClick={handleBackupDownload}
            disabled={loading}
            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-amber-500/10"
          >
            {loading ? <Loader2 size={13} className="animate-spin" /> : <FileJson size={13} />}
            {loading ? "Processing..." : "Compile & Download Backup"}
          </button>
        </div>

        {/* Import Restore panel */}
        <div className="bg-slate-900 border border-slate-850 p-6 rounded-xl space-y-4 shadow-sm">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Upload size={16} className="text-amber-500" />
              Upload & Restore Database
            </h3>
            <p className="text-xs text-slate-400">
              WARNING: Restoring database records from a local JSON backup file will replace the current active state of the database. Ensure your backup file is uncorrupted.
            </p>
          </div>

          <div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleRestoreUpload}
              accept=".json"
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              className="px-4 py-2.5 border border-slate-800 hover:bg-slate-800 text-slate-300 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload size={13} />
              Select JSON Backup File
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

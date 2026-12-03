import React, { useState, useEffect } from "react";
import { UserCog, Plus, Edit, Trash2, ShieldCheck, Mail, Key, User, AlertCircle } from "lucide-react";
import { api } from "../services/api";

export default function Users() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // form modal states
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    id: "",
    name: "",
    email: "",
    password: "",
    role: "invoice_user",
  });
  const [formError, setFormError] = useState("");

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await api.users.list();
      setUsers(data);
    } catch (err) {
      setError("Failed to compile staff logs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleOpenCreate = () => {
    setFormData({ id: "", name: "", email: "", password: "", role: "invoice_user" });
    setFormError("");
    setShowModal(true);
  };

  const handleOpenEdit = (user: any) => {
    setFormData({
      id: user.id || user._id || "",
      name: user.name,
      email: user.email,
      password: "", // clear password unless editing
      role: user.role,
    });
    setFormError("");
    setShowModal(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!formData.name || !formData.email || (!formData.id && !formData.password) || !formData.role) {
      setFormError("Please fill out all mandatory fields.");
      return;
    }

    try {
      if (formData.id) {
        await api.users.update(formData.id, formData);
      } else {
        await api.users.create(formData);
      }
      setShowModal(false);
      loadUsers();
    } catch (err: any) {
      setFormError(err.message || "Failed to save employee profile.");
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this operator account? They will lose access instantly.")) {
      try {
        await api.users.delete(id);
        loadUsers();
      } catch (err: any) {
        alert(err.message || "Failed to terminate user.");
      }
    }
  };

  return (
    <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)] flex-1 text-white bg-slate-950 font-sans">
      {/* Title */}
      <div className="flex justify-between items-center border-b border-slate-900 pb-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2.5">
            <UserCog className="text-amber-500" />
            Staff & Operator Management
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Configure employee login profiles, reset active operator passphrases, and toggle role permissions.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-md shadow-amber-500/10"
        >
          <Plus size={14} />
          Register Operator
        </button>
      </div>

      {/* List staff cards */}
      {loading ? (
        <p className="text-xs text-slate-500 font-mono text-center py-10">Retrieving security parameters...</p>
      ) : users.length === 0 ? (
        <p className="text-xs text-slate-500 font-mono text-center py-10">No active login operators configured.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {users.map((item) => (
            <div key={item.id || item._id} className="bg-slate-900 border border-slate-850 p-5 rounded-xl space-y-4 hover:border-slate-800 transition-colors shadow-sm">
              <div className="flex justify-between items-start gap-4">
                <div>
                  <h3 className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                    <User size={13} className="text-slate-500" />
                    {item.name}
                  </h3>
                  <p className="text-[10px] text-slate-500 font-mono mt-0.5">{item.email}</p>
                </div>

                <span className={`px-2 py-0.5 rounded border text-[9px] font-bold font-mono tracking-wider ${
                  item.role === "super_admin" ? "bg-amber-500/10 text-amber-400 border-amber-500/15" : "bg-blue-500/10 text-blue-400 border-blue-500/15"
                }`}>
                  {item.role === "super_admin" ? "Super Admin" : "Invoice Operator"}
                </span>
              </div>

              {/* Action triggers */}
              <div className="border-t border-slate-850 pt-3 flex justify-end gap-1.5">
                <button
                  onClick={() => handleOpenEdit(item)}
                  className="p-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-lg transition-colors cursor-pointer"
                >
                  <Edit size={13} />
                </button>
                
                <button
                  onClick={() => handleDeleteUser(item.id || item._id!)}
                  className="p-1.5 bg-slate-800 hover:bg-rose-950 hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* STAFF CREATE / EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleFormSubmit} className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col">
            <div className="bg-slate-950 p-4 border-b border-slate-800 flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-200">
                {formData.id ? "Edit Staff Account" : "Register Staff Account"}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>

            {formError && (
              <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3 m-4 mb-0 rounded-lg text-xs flex gap-2">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <div className="p-5 space-y-4 text-sm">
              {/* Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Employee Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Ramesh"
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded px-3 py-2 text-xs focus:outline-none"
                  required
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Email Address *</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="e.g. ramesh@premauto.com"
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded px-3 py-2 text-xs focus:outline-none"
                  required
                />
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  {formData.id ? "New Passphrase (leave empty to keep current)" : "Passphrase *"}
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded px-3 py-2 text-xs focus:outline-none"
                  required={!formData.id}
                />
              </div>

              {/* Role */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Permission Title *</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded px-3 py-2 text-xs focus:outline-none"
                >
                  <option value="invoice_user">Invoice Operator (Limited access)</option>
                  <option value="super_admin">Super Admin (Unrestricted access)</option>
                </select>
              </div>
            </div>

            <div className="bg-slate-950 p-4 border-t border-slate-800 flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg cursor-pointer"
              >
                Save operator
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

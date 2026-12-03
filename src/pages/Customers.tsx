import React, { useState, useEffect } from "react";
import { Users, Search, History, Plus, Edit, Trash2, CalendarCheck, FileText, CheckCircle, AlertCircle, Phone, CreditCard, ChevronRight } from "lucide-react";
import { api } from "../services/api";
import { Customer, Invoice } from "../types";

interface CustomersProps {
  role: "super_admin" | "invoice_user";
}

export default function Customers({ role }: CustomersProps) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // History viewer modal
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerHistory, setCustomerHistory] = useState<Invoice[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Edit/Create state
  const [showFormModal, setShowFormModal] = useState(false);
  const [formData, setFormData] = useState({
    _id: "",
    name: "",
    mobile: "",
    bikeNumber: "",
    bikeModel: "",
    address: "",
  });
  const [formError, setFormError] = useState("");

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const data = await api.customers.list();
      setCustomers(data);
    } catch (err) {
      setError("Failed to load customer profiles.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const filteredCustomers = customers.filter((c) => {
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.mobile.includes(q) ||
      c.bikeNumber.toLowerCase().includes(q) ||
      c.bikeModel.toLowerCase().includes(q)
    );
  });

  const handleViewHistory = async (customer: Customer) => {
    setSelectedCustomer(customer);
    setLoadingHistory(true);
    try {
      const res = await api.customers.getHistory(customer._id!);
      setCustomerHistory(res.invoices || []);
    } catch (err) {
      console.error("Error loading service logs:", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleOpenCreate = () => {
    setFormData({ _id: "", name: "", mobile: "", bikeNumber: "", bikeModel: "", address: "" });
    setFormError("");
    setShowFormModal(true);
  };

  const handleOpenEdit = (customer: Customer) => {
    setFormData({
      _id: customer._id || "",
      name: customer.name,
      mobile: customer.mobile,
      bikeNumber: customer.bikeNumber,
      bikeModel: customer.bikeModel,
      address: customer.address || "",
    });
    setFormError("");
    setShowFormModal(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!formData.name || !formData.mobile || !formData.bikeNumber || !formData.bikeModel) {
      setFormError("All starred fields are required.");
      return;
    }

    try {
      if (formData._id) {
        await api.customers.update(formData._id, formData);
      } else {
        await api.customers.create(formData);
      }
      setShowFormModal(false);
      loadCustomers();
    } catch (err: any) {
      setFormError(err.message || "Failed to save customer data.");
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this customer? This will not delete past invoices but unbinds the customer profile.")) {
      try {
        await api.customers.delete(id);
        loadCustomers();
      } catch (err) {
        alert("Failed to delete customer.");
      }
    }
  };

  return (
    <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)] flex-1 text-white bg-slate-950 font-sans">
      {/* Title */}
      <div className="flex justify-between items-center border-b border-slate-900 pb-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2.5">
            <Users className="text-amber-500" />
            Customer Directory (CRM)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Browse and manage customer accounts, edit vehicle credentials, and inspect historic service cards.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-md shadow-amber-500/10"
        >
          <Plus size={14} />
          Add Customer
        </button>
      </div>

      {/* Searchbar */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-650">
          <Search size={16} />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={handleSearch}
          placeholder="Search by customer name, mobile, vehicle number (MH-12...) or bike model..."
          className="w-full bg-slate-900 border border-slate-800 text-white placeholder-slate-600 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-amber-500"
        />
      </div>

      {/* Main Grid List */}
      {loading ? (
        <p className="text-xs text-slate-500 font-mono text-center py-10">Loading customers database...</p>
      ) : filteredCustomers.length === 0 ? (
        <p className="text-xs text-slate-500 font-mono text-center py-10">No matching customer files found.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCustomers.map((customer) => (
            <div key={customer._id} className="bg-slate-900 border border-slate-850 p-5 rounded-xl space-y-4 hover:border-slate-800 transition-colors shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-sm font-bold text-slate-100">{customer.name}</h3>
                  <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                    <Phone size={12} className="text-slate-500" />
                    {customer.mobile}
                  </p>
                </div>
                
                <span className="text-[10px] font-bold font-mono uppercase bg-slate-950 text-amber-500 px-2 py-1 rounded border border-slate-800">
                  {customer.bikeModel}
                </span>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-850 rounded-lg">
                <span className="text-[10px] text-slate-550 uppercase font-mono font-bold block">Vehicle Reg Plate:</span>
                <span className="text-sm font-black text-slate-200 font-mono block tracking-wide uppercase mt-0.5">{customer.bikeNumber}</span>
              </div>

              {customer.address && (
                <p className="text-[11px] text-slate-500 line-clamp-1">{customer.address}</p>
              )}

              {/* Action row */}
              <div className="border-t border-slate-850 pt-3 flex justify-between gap-2">
                <button
                  onClick={() => handleViewHistory(customer)}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <History size={13} />
                  Service History
                </button>

                <div className="flex gap-1">
                  <button
                    onClick={() => handleOpenEdit(customer)}
                    className="p-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-lg transition-colors cursor-pointer"
                  >
                    <Edit size={13} />
                  </button>
                  <button
                    onClick={() => handleDeleteCustomer(customer._id!)}
                    className="p-1.5 bg-slate-800 hover:bg-rose-950 hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SERVICE HISTORY MODAL */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
            <div className="bg-slate-950 p-4 border-b border-slate-800 flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                <History size={16} className="text-amber-500" />
                Service logs: {selectedCustomer.name} ({selectedCustomer.bikeNumber})
              </h3>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="text-xs text-slate-400 hover:text-white px-2 py-1 bg-slate-850 hover:bg-slate-800 rounded"
              >
                Close
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {loadingHistory ? (
                <p className="text-xs text-slate-500 font-mono text-center py-6">Retrieving past invoices...</p>
              ) : customerHistory.length === 0 ? (
                <div className="text-center py-8 space-y-2">
                  <p className="text-xs text-slate-500 font-mono">No registered bill transactions found for this vehicle.</p>
                  <p className="text-[11px] text-slate-600">Transactions appear once you generate an invoice matching their registration.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {customerHistory.map((invoice) => (
                    <div key={invoice._id} className="p-4 bg-slate-950 border border-slate-850 rounded-xl space-y-3">
                      <div className="flex justify-between text-xs border-b border-slate-900 pb-2">
                        <span className="font-mono font-bold text-amber-500">{invoice.invoiceNumber}</span>
                        <span className="text-slate-500 font-mono">{invoice.createdAt ? new Date(invoice.createdAt).toLocaleDateString() : ""}</span>
                      </div>

                      <div className="space-y-2">
                        {invoice.items.map((it, idx) => (
                          <div key={idx} className="flex justify-between text-xs">
                            <span className="text-slate-300 font-medium">
                              {it.name} <span className="text-[10px] text-slate-500">x{it.quantity}</span>
                            </span>
                            <span className="font-mono text-slate-400">Rs. {it.totalPrice.toFixed(2)}</span>
                          </div>
                        ))}
                      </div>

                      <div className="border-t border-slate-900 pt-2 flex justify-between items-center text-xs">
                        <span className="text-[10px] text-slate-500">Billed by: Admin</span>
                        <span className="font-bold text-emerald-400 font-mono">Total: Rs. {invoice.grandTotal.toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT CUSTOMER MODAL */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleFormSubmit} className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col">
            <div className="bg-slate-950 p-4 border-b border-slate-800 flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-200">
                {formData._id ? "Edit Customer Details" : "Register Customer Account"}
              </h3>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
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
              {/* Customer Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Customer Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Ritesh Umbraje"
                  className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              {/* Mobile */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Mobile *</label>
                <input
                  type="text"
                  value={formData.mobile}
                  onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                  placeholder="10-digit number"
                  maxLength={10}
                  className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              {/* Bike plate */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Bike Plate Reg *</label>
                <input
                  type="text"
                  value={formData.bikeNumber}
                  onChange={(e) => setFormData({ ...formData, bikeNumber: e.target.value })}
                  placeholder="e.g. MH-12-AB-1234"
                  className="w-full uppercase bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              {/* Bike model */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Bike Model *</label>
                <input
                  type="text"
                  value={formData.bikeModel}
                  onChange={(e) => setFormData({ ...formData, bikeModel: e.target.value })}
                  placeholder="e.g. Pulsar 220"
                  className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              {/* Address */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Customer Address</label>
                <textarea
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Optional residential address"
                  rows={2}
                  className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                ></textarea>
              </div>
            </div>

            <div className="bg-slate-950 p-4 border-t border-slate-800 flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg cursor-pointer"
              >
                Save Profile
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

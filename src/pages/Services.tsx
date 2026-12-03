import React, { useState, useEffect } from "react";
import { Wrench, Search, Plus, Edit, Trash2, ShieldAlert } from "lucide-react";
import { api } from "../services/api";
import { ServiceCatalogItem } from "../types";

interface ServicesProps {
  role: "super_admin" | "invoice_user";
}

export default function Services({ role }: ServicesProps) {
  const [services, setServices] = useState<ServiceCatalogItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Create / edit modal
  const [showFormModal, setShowFormModal] = useState(false);
  const [formData, setFormData] = useState({
    _id: "",
    serviceName: "",
    description: "",
    standardPrice: 0,
    durationMinutes: 30,
  });
  const [formError, setFormError] = useState("");

  const loadServices = async () => {
    setLoading(true);
    try {
      const res = await api.services.list();
      setServices(res);
    } catch (err) {
      setError("Failed to retrieve service catalog.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, []);

  const filteredServices = services.filter((s) =>
    s.serviceName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleOpenCreate = () => {
    setFormData({
      _id: "",
      serviceName: "",
      description: "",
      standardPrice: 200,
      durationMinutes: 45,
    });
    setFormError("");
    setShowFormModal(true);
  };

  const handleOpenEdit = (service: ServiceCatalogItem) => {
    setFormData({
      _id: service._id || "",
      serviceName: service.serviceName,
      description: service.description || "",
      standardPrice: service.standardPrice,
      durationMinutes: service.durationMinutes || 30,
    });
    setFormError("");
    setShowFormModal(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!formData.serviceName || formData.standardPrice === undefined) {
      setFormError("Service name and standard price are required.");
      return;
    }

    try {
      if (formData._id) {
        await api.services.update(formData._id, formData);
      } else {
        await api.services.create(formData);
      }
      setShowFormModal(false);
      loadServices();
    } catch (err: any) {
      setFormError(err.message || "Failed to save service package.");
    }
  };

  const handleDeleteService = async (id: string) => {
    if (window.confirm("Delete this service offering?")) {
      try {
        await api.services.delete(id);
        loadServices();
      } catch (err) {
        alert("Failed to delete service.");
      }
    }
  };

  return (
    <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)] flex-1 text-white bg-slate-950 font-sans">
      {/* Title */}
      <div className="flex justify-between items-center border-b border-slate-900 pb-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2.5">
            <Wrench className="text-amber-500" />
            Standard Service Offerings (Labor Catalog)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Define flat-rate charges for specific service packages, tuning adjustments, and physical labors.
          </p>
        </div>

        {role === "super_admin" && (
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-md shadow-amber-500/10"
          >
            <Plus size={14} />
            Create Service Offer
          </button>
        )}
      </div>

      {/* Search Row */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-655">
          <Search size={16} />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by service package title..."
          className="w-full bg-slate-900 border border-slate-800 text-white placeholder-slate-600 rounded-xl pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:border-amber-500"
        />
      </div>

      {/* Grid listing */}
      {loading ? (
        <p className="text-xs text-slate-500 font-mono text-center py-10">Syncing labor catalogs...</p>
      ) : filteredServices.length === 0 ? (
        <p className="text-xs text-slate-500 font-mono text-center py-10">No service packages matched the search query.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredServices.map((service) => (
            <div key={service._id} className="bg-slate-900 border border-slate-850 p-5 rounded-xl space-y-4 hover:border-slate-800 transition-colors shadow-sm">
              <div>
                <h3 className="text-sm font-bold text-slate-100">{service.serviceName}</h3>
                <p className="text-xs text-slate-550 font-mono mt-1">Duration: {service.durationMinutes} minutes</p>
              </div>

              {service.description && (
                <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">{service.description}</p>
              )}

              <div className="bg-slate-950 border border-slate-850 rounded-lg p-3 flex justify-between items-center text-xs">
                <span className="font-mono text-slate-500 uppercase tracking-wider font-bold">Standard Charge:</span>
                <span className="text-base font-black font-mono text-amber-400">Rs. {Number(service.standardPrice || 0).toFixed(2)}</span>
              </div>

              {/* Action operations */}
              <div className="border-t border-slate-850 pt-3 flex justify-end gap-1.5">
                {role === "super_admin" ? (
                  <>
                    <button
                      onClick={() => handleOpenEdit(service)}
                      className="p-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-lg transition-colors cursor-pointer"
                    >
                      <Edit size={13} />
                    </button>
                    <button
                      onClick={() => handleDeleteService(service._id!)}
                      className="p-1.5 bg-slate-800 hover:bg-rose-950 hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </>
                ) : (
                  <span className="text-[10px] text-slate-550 font-mono italic">Super Admin Read Only</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE / EDIT SERVICE Offering MODAL */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleFormSubmit} className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col">
            <div className="bg-slate-950 p-4 border-b border-slate-800 flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-200">
                {formData._id ? "Edit Service Offering" : "Register New Service offering"}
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
                <ShieldAlert size={14} className="shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <div className="p-5 space-y-4 text-sm">
              {/* Service Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Service Offering Name *</label>
                <input
                  type="text"
                  value={formData.serviceName}
                  onChange={(e) => setFormData({ ...formData, serviceName: e.target.value })}
                  placeholder="e.g. Full Carburetor Tuning & Wash"
                  className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              {/* Standard Price */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Standard Flat Rate Charge (Rs) *</label>
                <input
                  type="number"
                  value={formData.standardPrice}
                  onChange={(e) => setFormData({ ...formData, standardPrice: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              {/* Duration Minutes */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Estimated Duration (Minutes)</label>
                <input
                  type="number"
                  value={formData.durationMinutes}
                  onChange={(e) => setFormData({ ...formData, durationMinutes: Number(e.target.value) })}
                  placeholder="e.g. 45"
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Labor Work Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="e.g. Clean spark plug, drain old oil, carburetor visual clean, clutch adjustment, water wash and polish."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                ></textarea>
              </div>
            </div>

            <div className="bg-slate-950 p-4 border-t border-slate-800 flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg cursor-pointer"
              >
                Save Catalog Package
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

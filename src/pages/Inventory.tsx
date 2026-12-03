import React, { useState, useEffect } from "react";
import { Package, Search, Plus, Edit, Trash2, ShieldAlert, CheckCircle2, Sliders, ArrowUpRight } from "lucide-react";
import { api } from "../services/api";
import { InventoryItem } from "../types";

interface InventoryProps {
  role: "super_admin" | "invoice_user";
  onAddPartToInvoice?: (item: InventoryItem) => void;
}

const CATEGORIES = ["General Spares", "Engine Parts", "Electricals", "Brakes & Cables", "Filters & Oils", "Body & Accessories", "Tires & Tubes"];

export default function Inventory({ role, onAddPartToInvoice }: InventoryProps) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Create / edit / adjust modals
  const [showFormModal, setShowFormModal] = useState(false);
  const [formData, setFormData] = useState({
    _id: "",
    partName: "",
    partNumber: "",
    quantity: 0,
    minQuantity: 5,
    salePrice: 0,
    costPrice: 0,
    category: CATEGORIES[0],
  });
  const [formError, setFormError] = useState("");

  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [adjustAmount, setAdjustAmount] = useState(0);

  const loadInventory = async () => {
    setLoading(true);
    try {
      const res = await api.inventory.list();
      setItems(res);
    } catch (err) {
      setError("Failed to load inventory logs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  const filteredItems = items.filter((item) => {
    const q = searchQuery.toLowerCase();
    const matchQuery = (item.partName || "").toLowerCase().includes(q) || (item.partNumber && item.partNumber.toLowerCase().includes(q));
    const matchCategory = selectedCategory === "all" || item.category === selectedCategory;
    return matchQuery && matchCategory;
  });

  const handleOpenCreate = () => {
    setFormData({
      _id: "",
      partName: "",
      partNumber: "",
      quantity: 10,
      minQuantity: 5,
      salePrice: 150,
      costPrice: 100,
      category: CATEGORIES[0],
    });
    setFormError("");
    setShowFormModal(true);
  };

  const handleOpenEdit = (item: InventoryItem) => {
    setFormData({
      _id: item._id || "",
      partName: item.partName,
      partNumber: item.partNumber || "",
      quantity: item.quantity,
      minQuantity: item.minQuantity,
      salePrice: item.salePrice,
      costPrice: item.costPrice,
      category: item.category,
    });
    setFormError("");
    setShowFormModal(true);
  };

  const handleOpenAdjust = (item: InventoryItem) => {
    setSelectedItem(item);
    setAdjustAmount(5); // Default re-stock batch
    setShowAdjustModal(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!formData.partName) {
      setFormError("Please provide a part name.");
      return;
    }

    try {
      if (formData._id) {
        await api.inventory.update(formData._id, formData);
      } else {
        await api.inventory.create(formData);
      }
      setShowFormModal(false);
      loadInventory();
    } catch (err: any) {
      setFormError(err.message || "Failed to update inventory.");
    }
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;

    try {
      await api.inventory.adjustStock(selectedItem._id!, adjustAmount);
      setShowAdjustModal(false);
      loadInventory();
    } catch (err) {
      alert("Failed to adjust stock.");
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (window.confirm("Delete this inventory record permanently?")) {
      try {
        await api.inventory.delete(id);
        loadInventory();
      } catch (err) {
        alert("Failed to delete stock item.");
      }
    }
  };

  return (
    <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)] flex-1 text-white bg-slate-950 font-sans">
      {/* Title */}
      <div className="flex justify-between items-center border-b border-slate-900 pb-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2.5">
            <Package className="text-amber-500" />
            Inventory Stock Records
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Configure spare parts rates, monitor critical stock levels, and coordinate quick restocking.
          </p>
        </div>

        {role === "super_admin" && (
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-md shadow-amber-500/10"
          >
            <Plus size={14} />
            Add Spare Part
          </button>
        )}
      </div>

      {/* Filters & search row */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-650">
            <Search size={16} />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by part name or part number (SKU)..."
            className="w-full bg-slate-900 border border-slate-800 text-white placeholder-slate-600 rounded-xl pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:border-amber-500"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="bg-slate-900 border border-slate-800 text-white rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-amber-500"
        >
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Grid listing */}
      {loading ? (
        <p className="text-xs text-slate-500 font-mono text-center py-10">Searching stock archives...</p>
      ) : filteredItems.length === 0 ? (
        <p className="text-xs text-slate-500 font-mono text-center py-10">No parts matched the current selection filters.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const isLow = item.quantity <= item.minQuantity;
            return (
              <div 
                key={item._id} 
                onClick={() => onAddPartToInvoice?.(item)}
                className={`bg-slate-900 border rounded-xl p-5 space-y-4 shadow-sm transition-all cursor-pointer hover:border-amber-500/30 hover:shadow-amber-500/2 hover:scale-[1.01] duration-150 ${
                  isLow ? "border-rose-500/20 shadow-rose-500/2" : "border-slate-850"
                }`}
                title="Click to add this part to invoice draft"
              >
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <h3 className="text-xs font-bold text-slate-100">{item.partName}</h3>
                    <p className="text-[10px] text-slate-500 font-mono mt-0.5">SKU: {item.partNumber || "MANUAL"}</p>
                  </div>
                  
                  <span className="text-[9px] bg-slate-950 font-semibold px-2 py-0.5 rounded text-slate-400 border border-slate-850">
                    {item.category}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 bg-slate-950 border border-slate-850 rounded-lg p-3">
                  <div>
                    <span className="text-[9px] uppercase font-mono font-bold text-slate-500 block">Stock Qty:</span>
                    <span className={`text-base font-black font-mono mt-0.5 block ${isLow ? "text-rose-400" : "text-emerald-400"}`}>
                      {item.quantity} units
                    </span>
                  </div>
                  
                  <div>
                    <span className="text-[9px] uppercase font-mono font-bold text-slate-500 block">Sale Price:</span>
                    <span className="text-base font-black font-mono mt-0.5 block text-amber-400">
                      Rs. {Number(item.salePrice || 0).toFixed(2)}
                    </span>
                  </div>
                </div>

                {isLow && (
                  <div className="bg-rose-500/10 border border-rose-500/15 text-rose-400 px-3 py-2 rounded-lg text-[11px] flex gap-2 items-center">
                    <ShieldAlert size={14} className="shrink-0" />
                    <span>Critical Alert: Reorder limit ({item.minQuantity}) breached.</span>
                  </div>
                )}

                {/* Operations and actions */}
                <div className="border-t border-slate-850 pt-3 flex flex-col gap-2">
                  <div className="flex justify-between items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenAdjust(item);
                      }}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 font-bold text-xs rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowUpRight size={13} />
                      Restock Qty
                    </button>

                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEdit(item);
                        }}
                        className="p-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white rounded-lg transition-colors cursor-pointer"
                        title="Edit part price and details"
                      >
                        <Edit size={13} />
                      </button>
                      {role === "super_admin" && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteItem(item._id!);
                          }}
                          className="p-1.5 bg-slate-800 hover:bg-rose-950 hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                          title="Delete part permanently"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddPartToInvoice?.(item);
                    }}
                    className="w-full mt-1 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs rounded-lg flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-amber-500/10 transition-all"
                  >
                    <Plus size={13} />
                    Add to Invoice
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE / EDIT PART MODAL */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleFormSubmit} className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col">
            <div className="bg-slate-950 p-4 border-b border-slate-800 flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-200">
                {formData._id ? "Edit Spare Part Attributes" : "Register New Spare Part"}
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
              {/* Part Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Part Name *</label>
                <input
                  type="text"
                  value={formData.partName}
                  onChange={(e) => setFormData({ ...formData, partName: e.target.value })}
                  placeholder="e.g. Castrol Power1 Engine Oil 1L"
                  className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              {/* SKU */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Part Number / SKU</label>
                <input
                  type="text"
                  value={formData.partNumber}
                  onChange={(e) => setFormData({ ...formData, partNumber: e.target.value })}
                  placeholder="e.g. CAS-OIL-101"
                  className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Stock Category *</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Cost Price */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Cost Price (Rs) (Optional)</label>
                  <input
                    type="number"
                    value={formData.costPrice || ""}
                    onChange={(e) => setFormData({ ...formData, costPrice: Number(e.target.value) })}
                    placeholder="0"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Sale Price */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Sale Price / Net Price (Rs) (Optional)</label>
                  <input
                    type="number"
                    value={formData.salePrice || ""}
                    onChange={(e) => setFormData({ ...formData, salePrice: Number(e.target.value) })}
                    placeholder="0"
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Opening Qty */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Opening Qty *</label>
                  <input
                    type="number"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>

                {/* Min Quantity Alert */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Min Threshold Alert *</label>
                  <input
                    type="number"
                    value={formData.minQuantity}
                    onChange={(e) => setFormData({ ...formData, minQuantity: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="bg-slate-950 p-4 border-t border-slate-800 flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg cursor-pointer"
              >
                Save Spare Part
              </button>
            </div>
          </form>
        </div>
      )}

      {/* QUICK ADJUST MODAL */}
      {showAdjustModal && selectedItem && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleAdjustSubmit} className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-xs overflow-hidden shadow-2xl flex flex-col">
            <div className="bg-slate-950 p-4 border-b border-slate-800 flex justify-between items-center">
              <h3 className="text-xs font-bold text-slate-200">Quick Stock Restock</h3>
              <button
                type="button"
                onClick={() => setShowAdjustModal(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm text-center">
              <p className="text-xs text-slate-300">
                You are adding restocked parts for:
                <span className="block font-bold text-white mt-1">{selectedItem.partName}</span>
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Adjustment Units</label>
                <input
                  type="number"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(Number(e.target.value))}
                  placeholder="e.g. 10 or 50"
                  className="w-full text-center bg-slate-950 border border-slate-800 text-white font-mono rounded-lg px-3 py-2 text-base focus:outline-none"
                  required
                />
              </div>
            </div>

            <div className="bg-slate-950 p-3.5 border-t border-slate-800 flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg cursor-pointer w-full"
              >
                Add Stock
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

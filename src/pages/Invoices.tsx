import React, { useState, useEffect } from "react";
import { Receipt, Search, Plus, Trash2, Printer, ShieldCheck, CreditCard, ChevronRight, AlertCircle, Sparkles, User, CalendarDays, Pencil } from "lucide-react";
import { api } from "../services/api";
import { Invoice, InventoryItem, ServiceCatalogItem, SystemSettings } from "../types";
import InvoicePDF from "../components/InvoicePDF";

interface InvoicesProps {
  role: "super_admin" | "invoice_user";
  selectedInvoice: Invoice | null;
  setSelectedInvoice: (invoice: Invoice | null) => void;
  isCreating: boolean;
  setIsCreating: (val: boolean) => void;
  billHeader: {
    customerName: string;
    customerMobile: string;
    bikeNumber: string;
    bikeModel: string;
    customerAddress: string;
    discountAmount: number;
    paymentMethod: string;
    status: string;
  };
  setBillHeader: React.Dispatch<React.SetStateAction<any>>;
  billItems: any[];
  setBillItems: React.Dispatch<React.SetStateAction<any[]>>;
}

export default function Invoices({
  role,
  selectedInvoice,
  setSelectedInvoice,
  isCreating,
  setIsCreating,
  billHeader,
  setBillHeader,
  billItems,
  setBillItems
}: InvoicesProps) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [catalog, setCatalog] = useState<ServiceCatalogItem[]>([]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [customers, setCustomers] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [editingInvoiceId, setEditingInvoiceId] = useState<string | null>(null);
  const [invoiceIdToDelete, setInvoiceIdToDelete] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Search/Filters in Invoice Creator
  const [quickSearch, setQuickSearch] = useState("");
  const [partsSearch, setPartsSearch] = useState("");
  const [servicesSearch, setServicesSearch] = useState("");

  // Items added to active compilation
  const [creatorError, setCreatorError] = useState("");

  // Quick add part to store states
  const [showQuickAddPart, setShowQuickAddPart] = useState(false);
  const [newPartName, setNewPartName] = useState("");
  const [newPartNumber, setNewPartNumber] = useState("");
  const [newPartQty, setNewPartQty] = useState(1);
  const [newPartSalePrice, setNewPartSalePrice] = useState(0);
  const [newPartCostPrice, setNewPartCostPrice] = useState(0);
  const [newPartCategory, setNewPartCategory] = useState("Spares");
  const [quickAddPartError, setQuickAddPartError] = useState("");
  const [quickAddLoading, setQuickAddLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [invList, parts, services, config, customerList, bookingList] = await Promise.all([
        api.invoices.list(),
        api.inventory.list(),
        api.services.list(),
        api.settings.get(),
        api.customers.list().catch(() => []),
        api.bookings.list().catch(() => []),
      ]);
      setInvoices(invList);
      setInventory(parts);
      setCatalog(services);
      setSettings(config);
      setCustomers(customerList);
      setBookings(bookingList);
    } catch (err) {
      setError("Failed to synchronize invoicing metrics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredInvoices = invoices.filter((inv) => {
    const q = searchQuery.toLowerCase();
    return (
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.customerName.toLowerCase().includes(q) ||
      inv.customerMobile.includes(q) ||
      inv.bikeNumber.toLowerCase().includes(q)
    );
  });

  const handleOpenCreator = () => {
    setEditingInvoiceId(null);
    setBillHeader({
      customerName: "",
      customerMobile: "",
      bikeNumber: "",
      bikeModel: "",
      customerAddress: "",
      discountAmount: 0,
      paymentMethod: "cash",
      status: "paid",
    });
    setBillItems([]);
    setCreatorError("");
    setQuickSearch("");
    setPartsSearch("");
    setServicesSearch("");
    setShowQuickAddPart(false);
    setNewPartName("");
    setNewPartNumber("");
    setNewPartQty(1);
    setNewPartSalePrice(0);
    setNewPartCostPrice(0);
    setNewPartCategory("Spares");
    setQuickAddPartError("");
    setIsCreating(true);
  };

  const handleEditInvoice = (inv: Invoice) => {
    setEditingInvoiceId(inv._id || null);
    const matchedCustomer = customers.find(c => c._id === inv.customerId || c.mobile === inv.customerMobile);
    setBillHeader({
      customerName: inv.customerName,
      customerMobile: inv.customerMobile,
      bikeNumber: inv.bikeNumber,
      bikeModel: inv.bikeModel,
      customerAddress: matchedCustomer?.address || "",
      discountAmount: inv.discountAmount || 0,
      paymentMethod: inv.paymentMethod || "cash",
      status: inv.status || "paid",
    });
    setBillItems(inv.items.map(item => ({
      type: item.type,
      itemId: item.itemId,
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      totalPrice: item.totalPrice,
    })));
    setCreatorError("");
    setQuickSearch("");
    setPartsSearch("");
    setServicesSearch("");
    setShowQuickAddPart(false);
    setNewPartName("");
    setNewPartNumber("");
    setNewPartQty(1);
    setNewPartSalePrice(0);
    setNewPartCostPrice(0);
    setNewPartCategory("Spares");
    setQuickAddPartError("");
    setIsCreating(true);
  };

  const handleQuickAddPart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartName || newPartQty <= 0) {
      setQuickAddPartError("Part Name and valid Qty are required.");
      return;
    }
    setQuickAddLoading(true);
    setQuickAddPartError("");
    try {
      const salePriceVal = Number(newPartSalePrice || 0);
      const res: any = await api.inventory.create({
        partName: newPartName,
        partNumber: newPartNumber || undefined,
        quantity: Number(newPartQty),
        minQuantity: 1,
        salePrice: salePriceVal,
        costPrice: Number(newPartCostPrice) || Math.round(salePriceVal * 0.7),
        category: newPartCategory,
      });
      const created: InventoryItem = res.item || res;

      if (created && created.partName) {
        // Append newly created item to inventory database list in local memory state
        setInventory((prev) => [...prev, created]);
        // Instantly insert this into the active invoice compilation
        setBillItems((prev) => [
          ...prev,
          {
            type: "part",
            itemId: created._id,
            name: created.partName,
            quantity: 1,
            unitPrice: created.salePrice,
            totalPrice: created.salePrice,
          },
        ]);
      }
      // Clear form inputs
      setNewPartName("");
      setNewPartNumber("");
      setNewPartQty(1);
      setNewPartSalePrice(0);
      setNewPartCostPrice(0);
      setNewPartCategory("Spares");
      setShowQuickAddPart(false);
    } catch (err: any) {
      setQuickAddPartError(err.message || "Failed to create part in store.");
    } finally {
      setQuickAddLoading(false);
    }
  };

  // Add parts/labor helpers inside invoice creator
  const addInventoryItemToBill = (item: InventoryItem) => {
    setCreatorError("");

    if (item.quantity <= 0) {
      setCreatorError(`Note: "${item.partName || "Selected Part"}" is out of stock in the system, but has been added to the bill.`);
    }

    const price = Number(item.salePrice || 0);
    const existingIdx = billItems.findIndex((x) => x.type === "part" && x.itemId === item._id);
    if (existingIdx !== -1) {
      const updated = [...billItems];
      const curPrice = Number(updated[existingIdx].unitPrice || 0);
      const newQty = (Number(updated[existingIdx].quantity) || 1) + 1;
      updated[existingIdx].quantity = newQty;
      updated[existingIdx].unitPrice = curPrice;
      updated[existingIdx].totalPrice = newQty * curPrice;
      setBillItems(updated);
    } else {
      setBillItems([
        ...billItems,
        {
          type: "part",
          itemId: item._id,
          name: item.partName || "Spare Part",
          quantity: 1,
          unitPrice: price,
          totalPrice: price,
        },
      ]);
    }
  };

  const addCatalogServiceToBill = (service: ServiceCatalogItem) => {
    const price = Number(service.standardPrice || 0);
    const existingIdx = billItems.findIndex((x) => x.type === "service" && x.itemId === service._id);
    if (existingIdx !== -1) {
      const updated = [...billItems];
      const curPrice = Number(updated[existingIdx].unitPrice || 0);
      const newQty = (Number(updated[existingIdx].quantity) || 1) + 1;
      updated[existingIdx].quantity = newQty;
      updated[existingIdx].unitPrice = curPrice;
      updated[existingIdx].totalPrice = newQty * curPrice;
      setBillItems(updated);
    } else {
      setBillItems([
        ...billItems,
        {
          type: "service",
          itemId: service._id,
          name: service.serviceName || "Repair Labor",
          quantity: 1,
          unitPrice: price,
          totalPrice: price,
        },
      ]);
    }
  };

  const handleRemoveBillItem = (index: number) => {
    const updated = [...billItems];
    updated.splice(index, 1);
    setBillItems(updated);
  };

  const handleQtyChange = (index: number, qty: number) => {
    if (qty <= 0) return;
    const item = billItems[index];

    if (item.type === "part") {
      const originalPart = inventory.find((p) => p._id === item.itemId);
      if (originalPart && qty > originalPart.quantity) {
        alert(`Maximum available stock limit reached: ${originalPart.quantity}`);
        return;
      }
    }

    const updated = [...billItems];
    const unitPrice = Number(updated[index].unitPrice || 0);
    updated[index].quantity = qty;
    updated[index].unitPrice = unitPrice;
    updated[index].totalPrice = qty * unitPrice;
    setBillItems(updated);
  };

  const handleUnitPriceChange = (index: number, newPrice: number) => {
    const validPrice = Math.max(0, Number(newPrice) || 0);
    const updated = [...billItems];
    const qty = Number(updated[index].quantity) || 1;
    updated[index].unitPrice = validPrice;
    updated[index].totalPrice = qty * validPrice;
    setBillItems(updated);
  };

  const calculateSubtotal = () => {
    return billItems.reduce((sum, item) => sum + (Number(item.totalPrice) || 0), 0);
  };

  const calculateGrandTotal = () => {
    const sub = calculateSubtotal();
    const disc = Number(billHeader.discountAmount || 0);
    const taxRate = settings?.taxRatePercent || 0;
    const taxable = Math.max(0, sub - disc);
    const tax = (taxable * taxRate) / 100;
    return taxable + tax;
  };

  const handleGenerateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatorError("");

    if (!billHeader.customerName || !billHeader.customerMobile || !billHeader.bikeNumber || !billHeader.bikeModel) {
      setCreatorError("Customer and bike details are required.");
      return;
    }

    if (billHeader.customerMobile.length < 10) {
      setCreatorError("Customer mobile must be exactly 10 digits.");
      return;
    }

    if (billItems.length === 0) {
      setCreatorError("Add at least one item to bill.");
      return;
    }

    try {
      const payload = {
        ...billHeader,
        items: billItems,
        taxPercent: settings?.taxRatePercent || 0,
      };

      let response;
      if (editingInvoiceId) {
        response = await api.invoices.update(editingInvoiceId, payload);
      } else {
        response = await api.invoices.create(payload);
      }

      // Reload invoices logs
      await loadData();
      setIsCreating(false);
      setEditingInvoiceId(null);

      // Open printable popup automatically!
      setSelectedInvoice(response.invoice);
    } catch (err: any) {
      setCreatorError(err.message || "Failed to save invoice.");
    }
  };

  const handleDeleteInvoice = (id: string) => {
    setInvoiceIdToDelete(id);
  };

  const confirmDeleteInvoice = async () => {
    if (!invoiceIdToDelete) return;
    setDeleteLoading(true);
    try {
      await api.invoices.delete(invoiceIdToDelete);
      await loadData();
      setInvoiceIdToDelete(null);
    } catch (err) {
      alert("Failed to delete invoice.");
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)] flex-1 text-white bg-slate-950 font-sans">

      {/* List and search logs dashboard */}
      {!isCreating ? (
        <>
          {/* Header */}
          <div className="flex justify-between items-center border-b border-slate-900 pb-4">
            <div>
              <h2 className="text-xl font-bold flex items-center gap-2.5">
                <Receipt className="text-amber-500" />
                Invoices Billing Desk
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Generate tax receipts, print billing summaries, and share customer billing history.
              </p>
            </div>

            <button
              onClick={handleOpenCreator}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-md shadow-amber-500/10"
            >
              <Plus size={14} />
              Compile Invoice
            </button>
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
              placeholder="Search invoices by invoice number, client name, mobile or vehicle plate (MH-12...)"
              className="w-full bg-slate-900 border border-slate-800 text-white placeholder-slate-600 rounded-xl pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Logs panel */}
          {loading ? (
            <p className="text-xs text-slate-500 font-mono text-center py-10">Searching invoice archives...</p>
          ) : filteredInvoices.length === 0 ? (
            <p className="text-xs text-slate-500 font-mono text-center py-10">No matching billing receipts logged.</p>
          ) : (
            <div className="overflow-x-auto border border-slate-850 rounded-xl bg-slate-900 shadow-md">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-950 border-b border-slate-800 text-xs font-semibold text-slate-400 uppercase font-mono">
                    <th className="p-4">Invoice No</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Vehicle Reg</th>
                    <th className="p-4">Payment</th>
                    <th className="p-4 text-right">Grand Total (Rs)</th>
                    <th className="p-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850/60 text-xs">
                  {filteredInvoices.map((inv) => (
                    <tr key={inv._id} className="hover:bg-slate-950/40 transition-colors">
                      <td className="p-4 font-bold font-mono text-amber-500">{inv.invoiceNumber}</td>
                      <td className="p-4">
                        <div className="font-semibold text-slate-100">{inv.customerName}</div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">{inv.customerMobile}</div>
                      </td>
                      <td className="p-4 uppercase font-bold font-mono text-slate-300">
                        <div>{inv.bikeNumber}</div>
                        <div className="text-[10px] text-slate-500 font-normal mt-0.5">{inv.bikeModel}</div>
                      </td>
                      <td className="p-4 uppercase font-semibold text-slate-400 font-mono">
                        <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${inv.status === "paid" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/15" : "bg-rose-500/10 text-rose-400 border border-rose-500/15"
                          }`}>
                          {inv.status}
                        </span>
                        <div className="text-[9px] text-slate-500 mt-1">Via {inv.paymentMethod}</div>
                      </td>
                      <td className="p-4 text-right font-bold text-slate-200 font-mono">Rs. {inv.grandTotal.toFixed(2)}</td>
                      <td className="p-4 flex gap-1.5 justify-center">
                        <button
                          onClick={() => setSelectedInvoice(inv)}
                          className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 rounded-lg flex items-center gap-1 cursor-pointer border border-slate-700/30"
                        >
                          <Printer size={12} />
                          Print
                        </button>
                        <button
                          onClick={() => handleEditInvoice(inv)}
                          className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-amber-400 rounded-lg flex items-center gap-1 cursor-pointer border border-amber-500/10"
                        >
                          <Pencil size={11} />
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteInvoice(inv._id!)}
                          className="px-2.5 py-1.5 bg-slate-800 hover:bg-rose-950/50 text-rose-400 rounded-lg flex items-center gap-1 cursor-pointer border border-rose-500/10"
                        >
                          <Trash2 size={12} />
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        /* INTERACTIVE INVOICE CREATION FLOW */
        <div className="space-y-6">
          <div className="flex justify-between items-center border-b border-slate-900 pb-4">
            <div>
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Sparkles className="text-amber-500" />
                {editingInvoiceId ? "Compilation Desk: Edit Previous Invoice" : "Compilation Desk: Compile Invoice"}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {editingInvoiceId ? "Update parts or customer details for this invoice." : "Add parts and customer identifiers to issue an invoice."}
              </p>
            </div>

            <button
              onClick={() => setIsCreating(false)}
              className="px-3 py-1.5 border border-slate-800 hover:bg-slate-900 rounded text-xs text-slate-400 hover:text-white"
            >
              Cancel Desk
            </button>
          </div>

          {creatorError && (
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3.5 rounded-lg flex gap-2 text-xs">
              <AlertCircle size={16} className="shrink-0" />
              <span>{creatorError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Left 2 Cols: Client meta & Billing elements */}
            <div className="lg:col-span-2 space-y-6">
              {/* Express Autofill Desk */}
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-3 shadow-sm relative">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs uppercase tracking-wider font-bold text-amber-500 flex items-center gap-1.5 font-mono">
                    <Sparkles size={14} className="animate-pulse" />
                    Express Autofill Desk
                  </h3>
                  <span className="text-[10px] text-slate-500 font-medium">Saves typing customer information manually</span>
                </div>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Search size={14} />
                  </div>
                  <input
                    type="text"
                    value={quickSearch}
                    onChange={(e) => setQuickSearch(e.target.value)}
                    placeholder="Search customer profiles or active online bookings..."
                    className="w-full bg-slate-950 border border-slate-850 text-white placeholder-slate-650 rounded-lg pl-10 pr-3.5 py-2.5 text-xs focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  />
                  {quickSearch && (
                    <button
                      type="button"
                      onClick={() => setQuickSearch("")}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-white text-[11px]"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {quickSearch.trim().length > 0 && (
                  <div className="bg-slate-950 border border-slate-800 rounded-lg max-h-48 overflow-y-auto divide-y divide-slate-850 z-10 relative">
                    {/* Filter customers */}
                    {customers
                      .filter(c =>
                        c.name.toLowerCase().includes(quickSearch.toLowerCase()) ||
                        c.mobile.includes(quickSearch) ||
                        c.bikeNumber.toLowerCase().includes(quickSearch.toLowerCase())
                      )
                      .map(c => (
                        <div
                          key={c._id}
                          onClick={() => {
                            setBillHeader(prev => ({
                              ...prev,
                              customerName: c.name,
                              customerMobile: c.mobile,
                              bikeNumber: c.bikeNumber,
                              bikeModel: c.bikeModel,
                              customerAddress: c.address || "",
                            }));
                            setQuickSearch("");
                          }}
                          className="p-3 hover:bg-slate-900 cursor-pointer transition-colors flex justify-between items-center text-xs"
                        >
                          <div>
                            <span className="font-bold text-slate-200 flex items-center gap-1.5">
                              <User size={12} className="text-amber-500" />
                              {c.name}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">{c.mobile}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] font-mono text-slate-300 block uppercase font-bold">{c.bikeNumber}</span>
                            <span className="text-[9px] text-slate-500">{c.bikeModel}</span>
                          </div>
                        </div>
                      ))}

                    {/* Filter bookings */}
                    {bookings
                      .filter(b =>
                        b.status !== "completed" && b.status !== "rejected" &&
                        (b.customerName.toLowerCase().includes(quickSearch.toLowerCase()) ||
                          b.mobile.includes(quickSearch) ||
                          b.bikeNumber.toLowerCase().includes(quickSearch.toLowerCase()))
                      )
                      .map(b => (
                        <div
                          key={b._id}
                          onClick={() => {
                            setBillHeader(prev => ({
                              ...prev,
                              customerName: b.customerName,
                              customerMobile: b.mobile,
                              bikeNumber: b.bikeNumber,
                              bikeModel: b.bikeModel,
                              customerAddress: "",
                            }));

                            // Auto-add standard service if matches catalog
                            const matchedService = catalog.find(s =>
                              s.serviceName.toLowerCase().includes(b.serviceType.toLowerCase()) ||
                              b.serviceType.toLowerCase().includes(s.serviceName.toLowerCase())
                            );
                            if (matchedService) {
                              addCatalogServiceToBill(matchedService);
                            } else {
                              // Custom line item for booking service type
                              setBillItems(prev => [
                                ...prev,
                                {
                                  type: "service",
                                  itemId: "custom-" + Math.random().toString(36).substring(2, 7),
                                  name: b.serviceType,
                                  quantity: 1,
                                  unitPrice: 350, // standard default pricing for custom service
                                  totalPrice: 350,
                                }
                              ]);
                            }

                            setQuickSearch("");
                          }}
                          className="p-3 hover:bg-slate-900 cursor-pointer transition-colors flex justify-between items-center text-xs"
                        >
                          <div>
                            <span className="font-bold text-slate-200 flex items-center gap-1.5">
                              <CalendarDays size={12} className="text-blue-400" />
                              {b.customerName}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">{b.mobile} (Booking: {b.serviceType})</span>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] font-mono text-slate-300 block uppercase font-bold">{b.bikeNumber}</span>
                            <span className="text-[9px] text-blue-400 uppercase font-bold font-mono">{b.status} booking</span>
                          </div>
                        </div>
                      ))}

                    {/* If nothing matches */}
                    {customers.filter(c =>
                      c.name.toLowerCase().includes(quickSearch.toLowerCase()) ||
                      c.mobile.includes(quickSearch) ||
                      c.bikeNumber.toLowerCase().includes(quickSearch.toLowerCase())
                    ).length === 0 &&
                      bookings.filter(b =>
                        b.status !== "completed" && b.status !== "rejected" &&
                        (b.customerName.toLowerCase().includes(quickSearch.toLowerCase()) ||
                          b.mobile.includes(quickSearch) ||
                          b.bikeNumber.toLowerCase().includes(quickSearch.toLowerCase()))
                      ).length === 0 && (
                        <div className="p-4 text-center text-xs text-slate-500 font-mono">
                          No matching profiles or active bookings found.
                        </div>
                      )}
                  </div>
                )}
              </div>

              {/* Form client identifiers */}
              <div className="bg-slate-900 border border-slate-850 p-5 rounded-xl space-y-4 shadow-sm">
                <h3 className="text-xs uppercase tracking-wider font-bold text-slate-400 border-b border-slate-800 pb-2 flex items-center gap-1.5">
                  <ChevronRight size={14} className="text-amber-500" />
                  Client & Vehicle Identifiers
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block text-slate-450 font-semibold mb-1 uppercase tracking-wider text-[10px]">Customer Name *</label>
                    <input
                      type="text"
                      value={billHeader.customerName}
                      onChange={(e) => setBillHeader({ ...billHeader, customerName: e.target.value })}
                      placeholder="e.g. Ritesh Umbraje"
                      className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded px-3 py-2 text-xs focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-450 font-semibold mb-1 uppercase tracking-wider text-[10px]">Mobile *</label>
                    <input
                      type="tel"
                      value={billHeader.customerMobile}
                      onChange={(e) => setBillHeader({ ...billHeader, customerMobile: e.target.value })}
                      placeholder="10-digit number"
                      maxLength={10}
                      className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded px-3 py-2 text-xs focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-450 font-semibold mb-1 uppercase tracking-wider text-[10px]">Bike Reg Plate *</label>
                    <input
                      type="text"
                      value={billHeader.bikeNumber}
                      onChange={(e) => setBillHeader({ ...billHeader, bikeNumber: e.target.value })}
                      placeholder="e.g. MH-12-AB-1234"
                      className="w-full uppercase bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded px-3 py-2 text-xs focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-450 font-semibold mb-1 uppercase tracking-wider text-[10px]">Bike Model *</label>
                    <input
                      type="text"
                      value={billHeader.bikeModel}
                      onChange={(e) => setBillHeader({ ...billHeader, bikeModel: e.target.value })}
                      placeholder="e.g. Pulsar 220"
                      className="w-full bg-slate-950 border border-slate-800 text-white placeholder-slate-700 rounded px-3 py-2 text-xs focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Added Bill items list */}
              <div className="bg-slate-900 border border-slate-850 p-5 rounded-xl space-y-4 shadow-sm">
                <h3 className="text-xs uppercase tracking-wider font-bold text-slate-400 border-b border-slate-800 pb-2">
                  Bill Lines Summary ({billItems.length})
                </h3>

                {billItems.length === 0 ? (
                  <p className="text-xs text-slate-500 font-mono text-center py-6">Select inventory items or labor packages on the right side panel to add billing lines.</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {billItems.map((item, idx) => (
                      <div key={idx} className="bg-slate-950 border border-slate-800/80 hover:border-slate-700 p-3.5 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs gap-3 transition-colors">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-extrabold tracking-wider ${
                              item.type === "part" ? "bg-amber-500/15 text-amber-400 border border-amber-500/20" : "bg-blue-500/15 text-blue-400 border border-blue-500/20"
                            }`}>
                              {item.type}
                            </span>
                            <span className="font-bold text-slate-100 truncate">{item.name}</span>
                          </div>

                          {/* Manual Unit Price Input Field */}
                          <div className="flex items-center gap-2 mt-2">
                            <label className="text-[10px] text-slate-400 font-mono">
                              Unit Price (Rs):
                            </label>
                            <div className="relative flex items-center">
                              <span className="absolute left-2 text-slate-500 text-[11px] font-mono pointer-events-none">₹</span>
                              <input
                                type="number"
                                min="0"
                                step="any"
                                value={item.unitPrice === 0 ? "" : item.unitPrice}
                                onChange={(e) => handleUnitPriceChange(idx, Number(e.target.value || 0))}
                                placeholder="0.00"
                                className="w-24 bg-slate-900 border border-slate-750 hover:border-amber-500/50 focus:border-amber-500 text-amber-400 font-mono font-bold rounded-lg pl-5 pr-2 py-1 text-xs text-right focus:outline-none transition-all shadow-inner"
                                title="Set manual price in Bill Lines Summary"
                              />
                            </div>
                            <span className="text-[10px] text-slate-500 font-mono">/ unit</span>
                          </div>
                        </div>

                        {/* Adjust quantities and Line Total */}
                        <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-850">
                          {/* Quantity Adjuster */}
                          <div className="flex items-center border border-slate-800 rounded-lg bg-slate-900 overflow-hidden shadow-sm">
                            <button
                              type="button"
                              onClick={() => handleQtyChange(idx, item.quantity - 1)}
                              className="px-2.5 py-1 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                              title="Decrease quantity"
                            >
                              -
                            </button>
                            <span className="px-3 py-1 font-mono font-bold text-slate-200 text-xs min-w-[28px] text-center">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => handleQtyChange(idx, item.quantity + 1)}
                              className="px-2.5 py-1 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                              title="Increase quantity"
                            >
                              +
                            </button>
                          </div>

                          {/* Total for this line */}
                          <div className="text-right min-w-[85px]">
                            <span className="text-[10px] text-slate-500 uppercase font-mono block">Line Total</span>
                            <span className="font-mono font-bold text-emerald-400 text-xs">Rs. {Number(item.totalPrice || 0).toFixed(2)}</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveBillItem(idx)}
                            className="p-1.5 bg-slate-900 hover:bg-rose-950 border border-slate-800 hover:border-rose-900 text-slate-400 hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                            title="Remove item from bill"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Search Catalogs to add & compile totals */}
            <div className="space-y-6">
              {/* Item selection catalogs */}
              <div className="bg-slate-900 border border-slate-850 p-5 rounded-xl space-y-4 shadow-sm">
                <h3 className="text-xs uppercase tracking-wider font-bold text-slate-400 border-b border-slate-800 pb-2">
                  Select Bill Offerings
                </h3>

                {/* Parts list picker */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center gap-1">
                    <span className="text-[10px] text-slate-550 uppercase font-bold tracking-wider font-mono shrink-0">Parts in Store:</span>
                    <div className="flex items-center gap-1 shrink">
                      <input
                        type="text"
                        value={partsSearch}
                        onChange={(e) => setPartsSearch(e.target.value)}
                        placeholder="Search..."
                        className="bg-slate-950 border border-slate-850 text-white placeholder-slate-700 rounded px-2 py-1 text-[10px] w-20 focus:outline-none focus:border-amber-500"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setShowQuickAddPart(!showQuickAddPart);
                          setQuickAddPartError("");
                        }}
                        className="px-1.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 rounded text-[10px] font-bold border border-amber-500/20 cursor-pointer transition-colors"
                      >
                        {showQuickAddPart ? "Close" : "+ Add"}
                      </button>
                    </div>
                  </div>

                  {showQuickAddPart && (
                    <form onSubmit={handleQuickAddPart} className="bg-slate-950 p-3 rounded-lg border border-amber-500/20 space-y-2 text-xs">
                      <div className="flex justify-between items-center border-b border-slate-850 pb-1.5">
                        <span className="font-bold text-[10px] text-amber-500 font-mono">Create Part in Store</span>
                        <span className="text-[9px] text-slate-500">Adds to inventory</span>
                      </div>

                      {quickAddPartError && (
                        <div className="text-[10px] text-red-400 bg-red-500/10 border border-red-500/20 p-1.5 rounded">
                          {quickAddPartError}
                        </div>
                      )}

                      <div className="space-y-2">
                        <div>
                          <label className="block text-[9px] text-slate-500 font-bold uppercase mb-0.5">Part Name</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Front Brake Pads"
                            value={newPartName}
                            onChange={(e) => setNewPartName(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 text-white rounded px-2 py-1 text-xs focus:outline-none focus:border-amber-500"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[9px] text-slate-500 font-bold uppercase mb-0.5">Net Price (Rs.) (Optional)</label>
                            <input
                              type="number"
                              min="0"
                              placeholder="0 (Optional)"
                              value={newPartSalePrice || ""}
                              onChange={(e) => setNewPartSalePrice(Number(e.target.value))}
                              className="w-full bg-slate-900 border border-slate-800 text-white rounded px-2 py-1 text-xs focus:outline-none focus:border-amber-500"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] text-slate-500 font-bold uppercase mb-0.5">Qty</label>
                            <input
                              type="number"
                              required
                              min="1"
                              placeholder="10"
                              value={newPartQty || ""}
                              onChange={(e) => setNewPartQty(Number(e.target.value))}
                              className="w-full bg-slate-900 border border-slate-800 text-white rounded px-2 py-1 text-xs focus:outline-none focus:border-amber-500"
                            />
                          </div>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={quickAddLoading}
                        className="w-full py-1.5 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-800 text-slate-950 font-bold rounded text-xs transition-colors cursor-pointer"
                      >
                        {quickAddLoading ? "Saving to Store..." : "Save to Store & Add to Bill"}
                      </button>
                    </form>
                  )}

                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {inventory
                      .filter((item) => (item.partName || "").toLowerCase().includes(partsSearch.toLowerCase()))
                      .map((item) => (
                        <div
                          key={item._id}
                          onClick={() => addInventoryItemToBill(item)}
                          className="p-2 bg-slate-950 hover:bg-slate-850/60 rounded border border-slate-850 flex justify-between items-center text-xs cursor-pointer transition-all"
                        >
                          <div className="truncate pr-2">
                            <span className="font-bold text-slate-300 block truncate">{item.partName || "Unnamed Part"}</span>
                            <span className="text-[9px] font-mono text-slate-500">Qty: {item.quantity}</span>
                          </div>
                          <span className="font-bold text-amber-500 font-mono shrink-0">Rs. {Number(item.salePrice || 0).toFixed(2)}</span>
                        </div>
                      ))}
                    {inventory.filter((item) => (item.partName || "").toLowerCase().includes(partsSearch.toLowerCase())).length === 0 && (
                      <span className="text-[10px] text-slate-500 block text-center py-2">No matching parts.</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Checkout Calculation and build */}
              <div className="bg-slate-900 border border-slate-850 p-5 rounded-xl space-y-4 shadow-sm text-xs">
                <h3 className="text-xs uppercase tracking-wider font-bold text-slate-400 border-b border-slate-800 pb-2">
                  Invoice Summary Checkout
                </h3>

                <div className="space-y-3 font-mono">
                  <div className="flex justify-between text-slate-400">
                    <span>Lines Subtotal:</span>
                    <span className="text-slate-200">Rs. {calculateSubtotal().toFixed(2)}</span>
                  </div>

                  <div>
                    <label className="block text-slate-450 mb-1 uppercase tracking-wider text-[9px] font-bold">Discount Amount (Rs)</label>
                    <input
                      type="number"
                      value={billHeader.discountAmount}
                      onChange={(e) => setBillHeader({ ...billHeader, discountAmount: Number(e.target.value || 0) })}
                      className="w-full bg-slate-950 border border-slate-800 text-white rounded px-2.5 py-1.5 text-xs text-right font-mono"
                    />
                  </div>

                  <div className="flex justify-between text-slate-400">
                    <span>Tax percent ({settings?.taxRatePercent || 0}%):</span>
                    <span>Rs. {((Math.max(0, calculateSubtotal() - billHeader.discountAmount) * (settings?.taxRatePercent || 0)) / 100).toFixed(2)}</span>
                  </div>

                  {/* Payment selection details */}
                  <div className="grid grid-cols-2 gap-2 pt-2 text-[10px] font-sans font-bold uppercase">
                    <div>
                      <label className="block text-[9px] font-mono text-slate-500 mb-1">Method</label>
                      <select
                        value={billHeader.paymentMethod}
                        onChange={(e) => setBillHeader({ ...billHeader, paymentMethod: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 text-white rounded px-2 py-1.5 text-[10px]"
                      >
                        <option value="cash">Cash</option>
                        <option value="upi">UPI</option>
                        <option value="card">Card</option>
                        <option value="unpaid">Unpaid</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[9px] font-mono text-slate-500 mb-1">Status</label>
                      <select
                        value={billHeader.status}
                        onChange={(e) => setBillHeader({ ...billHeader, status: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 text-white rounded px-2 py-1.5 text-[10px]"
                      >
                        <option value="paid">PAID</option>
                        <option value="unpaid">UNPAID</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-between text-sm font-bold text-amber-400 border-t border-slate-800/80 pt-3">
                    <span>Grand Total:</span>
                    <span>Rs. {calculateGrandTotal().toFixed(2)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleGenerateInvoice}
                  className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-amber-500/10"
                >
                  <Receipt size={14} />
                  {editingInvoiceId ? "Update & Print Receipt" : "Compile & Print Receipt"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PDF PRINT POPUP */}
      {selectedInvoice && settings && (
        <InvoicePDF
          invoice={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
          garageSettings={{
            garageName: settings.garageName,
            phone: settings.phone,
            address: settings.address,
            upiId: settings.upiId,
            upiName: settings.upiName,
          }}
        />
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {invoiceIdToDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl p-6 space-y-6 text-center">
            <div className="mx-auto w-12 h-12 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-full flex items-center justify-center">
              <Trash2 size={24} />
            </div>

            <div className="space-y-2">
              <h3 className="text-base font-bold text-white tracking-tight">
                Delete Invoice
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed px-2">
                This invoice will be permanently deleted and item quantities will be restored back to inventory.
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setInvoiceIdToDelete(null)}
                disabled={deleteLoading}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-bold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteInvoice}
                disabled={deleteLoading}
                className="flex-1 py-2 bg-rose-650 hover:bg-rose-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {deleteLoading ? (
                  <span>Deleting...</span>
                ) : (
                  <>
                    <Trash2 size={13} />
                    <span>Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

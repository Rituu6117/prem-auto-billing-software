import React, { useState, useEffect, useRef } from "react";
import { api } from "../services/api";
import { Invoice } from "../types";
import { Receipt, Printer, AlertTriangle, CheckCircle, Smartphone } from "lucide-react";

interface PublicInvoiceProps {
  invoiceId: string;
}

export default function PublicInvoice({ invoiceId }: PublicInvoiceProps) {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const printAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchInvoiceAndSettings = async () => {
      try {
        const [invData, settingsData] = await Promise.all([
          api.invoices.getPublic(invoiceId),
          api.settings.get().catch(() => ({
            garageName: "Prem Auto Service Center",
            phone: "+91 9876543210",
            address: "Opp. Railway Station, Main Road",
          })),
        ]);
        setInvoice(invData);
        setSettings(settingsData);
      } catch (err: any) {
        setError(err.message || "Failed to load invoice or settings.");
      } finally {
        setLoading(false);
      }
    };
    fetchInvoiceAndSettings();
  }, [invoiceId]);

  const handlePrint = () => {
    const printContent = printAreaRef.current?.innerHTML;
    if (printContent && invoice) {
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Invoice - ${invoice.invoiceNumber}</title>
              <style>
                body {
                  font-family: system-ui, -apple-system, sans-serif;
                  color: #0f172a;
                  padding: 40px;
                }
                .text-right { text-align: right; }
                .text-center { text-align: center; }
                .text-bold { font-weight: bold; }
                .text-muted { color: #64748b; }
                .uppercase { text-transform: uppercase; }
                .font-mono { font-family: monospace; }
                .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
                .header { border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 20px; }
                .meta { margin-bottom: 25px; }
                table { width: 100%; border-collapse: collapse; margin-bottom: 25px; }
                th { background-color: #f8fafc; border-bottom: 2px solid #cbd5e1; padding: 10px; font-size: 13px; text-transform: uppercase; text-align: left; }
                td { border-bottom: 1px solid #e2e8f0; padding: 10px; font-size: 14px; }
                .totals { margin-top: 20px; border-top: 2px solid #cbd5e1; padding-top: 15px; }
                .footer { border-top: 1px dashed #cbd5e1; margin-top: 40px; padding-top: 15px; font-size: 12px; text-align: center; color: #64748b; }
                .badge { padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: bold; text-transform: uppercase; display: inline-block; }
                .badge-paid { background-color: #d1fae5; color: #065f46; }
                .badge-unpaid { background-color: #fee2e2; color: #991b1b; }
              </style>
            </head>
            <body>
              ${printContent}
              <script>
                window.onload = function() {
                  window.print();
                  window.close();
                }
              </script>
            </body>
          </html>
        `);
        printWindow.document.close();
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4">
        <p className="text-amber-500 font-mono text-xs font-bold tracking-widest animate-pulse">
          FETCHING INVOICE DETAILS...
        </p>
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 text-center">
        <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl max-w-md space-y-4">
          <AlertTriangle className="text-red-500 mx-auto" size={48} />
          <h2 className="text-lg font-bold text-slate-100">Invoice Link Expired or Invalid</h2>
          <p className="text-xs text-slate-400">We could not retrieve this invoice record. Please check the URL again or contact support.</p>
        </div>
      </div>
    );
  }

  const garageName = settings?.garageName || "Prem Auto Service Center";
  const garagePhone = settings?.phone || "+91 9876543210";
  const garageAddress = settings?.address || "Opp. Railway Station, Main Road";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center py-6 px-4 md:py-12">
      <div className="w-full max-w-3xl space-y-6">
        
        {/* Top Header / Public branding */}
        <div className="flex flex-col sm:flex-row justify-between items-center bg-slate-900 border border-slate-850 p-6 rounded-2xl gap-4">
          <div className="text-center sm:text-left">
            <h1 className="text-lg font-black tracking-tight text-white flex items-center gap-2 justify-center sm:justify-start">
              <Receipt className="text-amber-500" size={20} />
              {garageName}
            </h1>
            <p className="text-xs text-slate-400 mt-1">Authorized Customer Digital Invoice Desk</p>
          </div>
          <button
            onClick={handlePrint}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-md shadow-amber-500/10 shrink-0"
          >
            <Printer size={14} />
            Print / Save PDF
          </button>
        </div>

        {/* Paper Invoice Container */}
        <div className="bg-white text-slate-900 rounded-2xl p-6 md:p-8 shadow-xl" ref={printAreaRef}>
          {/* Header */}
          <div className="border-b-2 border-slate-200 pb-5 mb-5 flex flex-col sm:flex-row justify-between items-start gap-4">
            <div>
              <h1 className="text-2xl font-black uppercase tracking-tight text-slate-950">{garageName}</h1>
              <p className="text-xs text-slate-500 mt-1 whitespace-pre-line max-w-xs">{garageAddress}</p>
              <p className="text-xs text-slate-700 font-semibold mt-2">Ph: {garagePhone}</p>
            </div>
            
            <div className="text-left sm:text-right">
              <span className="text-xs uppercase font-bold text-slate-400 font-mono">Tax Invoice</span>
              <h2 className="text-xl font-bold font-mono text-slate-900 mt-1">{invoice.invoiceNumber}</h2>
              <div className="mt-2.5">
                {invoice.status === "paid" ? (
                  <span className="badge badge-paid px-2.5 py-1 text-xs bg-emerald-100 text-emerald-800 font-bold rounded uppercase">PAID</span>
                ) : (
                  <span className="badge badge-unpaid px-2.5 py-1 text-xs bg-rose-100 text-rose-800 font-bold rounded uppercase">UNPAID</span>
                )}
              </div>
            </div>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
            <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
              <h3 className="text-xs uppercase font-bold text-slate-400 mb-2">Billed To</h3>
              <p className="text-sm font-bold text-slate-900">{invoice.customerName}</p>
              <p className="text-xs text-slate-600 mt-1">Mobile: {invoice.customerMobile}</p>
            </div>

            <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
              <h3 className="text-xs uppercase font-bold text-slate-400 mb-2">Vehicle Details</h3>
              <p className="text-sm font-bold text-slate-900">{invoice.bikeModel}</p>
              <p className="text-xs text-slate-700 font-mono font-bold mt-1 uppercase">Reg No: {invoice.bikeNumber}</p>
              <p className="text-[10px] text-slate-500 mt-2">
                Date: {invoice.createdAt ? new Date(invoice.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "N/A"}
              </p>
            </div>
          </div>

          {/* Billing Items Table */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse mb-6 min-w-[500px]">
              <thead>
                <tr className="border-b-2 border-slate-300">
                  <th className="py-2 text-xs uppercase font-bold text-slate-500 text-left">No.</th>
                  <th className="py-2 text-xs uppercase font-bold text-slate-500 text-left">Description</th>
                  <th className="py-2 text-xs uppercase font-bold text-slate-500 text-center">Type</th>
                  <th className="py-2 text-xs uppercase font-bold text-slate-500 text-right">Qty</th>
                  <th className="py-2 text-xs uppercase font-bold text-slate-500 text-right">Rate (Rs)</th>
                  <th className="py-2 text-xs uppercase font-bold text-slate-500 text-right">Total (Rs)</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, index) => (
                  <tr key={index} className="border-b border-slate-100">
                    <td className="py-2.5 text-xs text-slate-500">{index + 1}</td>
                    <td className="py-2.5 text-sm font-bold text-slate-900">{item.name}</td>
                    <td className="py-2.5 text-xs text-center">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-bold ${
                        item.type === "part" ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-800"
                      }`}>
                        {item.type}
                      </span>
                    </td>
                    <td className="py-2.5 text-sm text-center font-mono">{item.quantity}</td>
                    <td className="py-2.5 text-sm text-right font-mono">{item.unitPrice.toFixed(2)}</td>
                    <td className="py-2.5 text-sm font-bold text-right font-mono">{item.totalPrice.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary / Calculation panel */}
          <div className="flex flex-col sm:flex-row justify-between items-start mt-4 gap-6">
            {/* Left side: Personal UPI Payment QR code always shown */}
            {(settings?.upiId || "premauto@ybl") ? (
              <div className="flex flex-col md:flex-row items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 max-w-sm w-full">
                <div className="flex flex-col items-center shrink-0">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${encodeURIComponent(
                      `upi://pay?pa=${settings?.upiId || "premauto@ybl"}&pn=${encodeURIComponent(
                        settings?.upiName || garageName
                      )}&am=${invoice.grandTotal.toFixed(2)}&tn=${invoice.invoiceNumber}&cu=INR`
                    )}`}
                    alt="UPI QR Code"
                    className="w-[110px] h-[110px] border border-slate-200 p-1 bg-white rounded"
                    referrerPolicy="no-referrer"
                  />
                  <a
                    href={`upi://pay?pa=${settings?.upiId || "premauto@ybl"}&pn=${encodeURIComponent(
                      settings?.upiName || garageName
                    )}&am=${invoice.grandTotal.toFixed(2)}&tn=${invoice.invoiceNumber}&cu=INR`}
                    className="mt-2 text-[10px] bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-2 py-1 rounded flex items-center gap-1 sm:hidden cursor-pointer"
                  >
                    <Smartphone size={10} />
                    Pay via UPI App
                  </a>
                </div>
                <div className="text-center md:text-left space-y-1">
                  <p className="text-xs font-black tracking-wider text-slate-800 uppercase flex flex-col gap-0.5">
                    <span>Pay via UPI</span>
                    <span className="text-[10px] text-slate-500">Scan QR Code to Pay</span>
                  </p>
                  <p className="text-[10px] text-slate-500 font-mono leading-tight">Payee: {settings?.upiName || garageName}</p>
                  <p className="text-[10px] text-slate-500 font-mono leading-tight">UPI ID: {settings?.upiId || "premauto@ybl"}</p>
                  <p className="text-[10px] text-amber-600 font-bold font-mono">Amount: Rs. {invoice.grandTotal.toFixed(2)}</p>
                  <p className="text-[9px] text-slate-400 leading-normal">Supports Google Pay, PhonePe, Paytm, BHIM & all banking apps.</p>
                </div>
              </div>
            ) : (
              <div />
            )}

            <div className="w-full sm:w-64 space-y-2 border-t-2 border-slate-300 pt-3">
              <div className="flex justify-between text-xs text-slate-500">
                <span>Subtotal:</span>
                <span className="font-mono font-medium">Rs. {invoice.subtotal.toFixed(2)}</span>
              </div>
              {invoice.discountAmount > 0 && (
                <div className="flex justify-between text-xs text-rose-600">
                  <span>Discount:</span>
                  <span className="font-mono font-medium">-Rs. {invoice.discountAmount.toFixed(2)}</span>
                </div>
              )}
              {invoice.taxAmount > 0 && (
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Tax Amount:</span>
                  <span className="font-mono font-medium">Rs. {invoice.taxAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-slate-900 border-t border-slate-200 pt-2">
                <span>Total Due:</span>
                <span className="font-mono">Rs. {invoice.grandTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Footer note */}
          <div className="border-t border-dashed border-slate-200 text-center mt-12 pt-4">
            <p className="text-sm font-bold text-slate-800">Thank you for visiting {garageName}!</p>
            <p className="text-[10px] text-slate-400 mt-1">Please bring this invoice receipt for any guarantee-related checkups within 15 days.</p>
          </div>
        </div>

        {/* Informative Footer */}
        <div className="text-center text-slate-500 text-[10px] font-mono">
          Prem Auto Digital Receipt Portal • Secured connection
        </div>
      </div>
    </div>
  );
}

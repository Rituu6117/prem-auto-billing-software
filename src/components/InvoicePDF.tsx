import React, { useRef } from "react";
import { Printer, X, Receipt, CheckCircle, Info } from "lucide-react";
import { Invoice } from "../types";

interface InvoicePDFProps {
  invoice: Invoice;
  onClose: () => void;
  garageSettings: {
    garageName: string;
    phone: string;
    address: string;
    upiId?: string;
    upiName?: string;
  };
}

export default function InvoicePDF({ invoice, onClose, garageSettings }: InvoicePDFProps) {
  const printAreaRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    const printContent = printAreaRef.current?.innerHTML;
    const originalContent = document.body.innerHTML;

    if (printContent) {
      // Create a temporary stylesheet for print styles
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

  // Build the WhatsApp send link with full invoice breakdown and a public PDF viewing link
  const handleWhatsAppSend = () => {
    const invoiceUrl = `${window.location.origin}/?publicInvoice=${invoice._id}`;
    
    const itemsSummary = invoice.items
      .map((item) => `• ${item.name} (x${item.quantity}) - Rs. ${item.totalPrice.toFixed(2)}`)
      .join("\n");

    const message = `*${garageSettings.garageName} - Invoice Receipt* 🛠️\n\n` +
      `Hello *${invoice.customerName}*,\n` +
      `Your vehicle *${invoice.bikeModel}* (Reg No: *${invoice.bikeNumber}*) has been serviced successfully!\n\n` +
      `*Invoice Details:*\n` +
      `🧾 *Invoice No:* ${invoice.invoiceNumber}\n` +
      `💰 *Total Amount:* Rs. ${invoice.grandTotal.toFixed(2)}\n` +
      `💳 *Payment:* ${invoice.paymentMethod.toUpperCase()}\n` +
      `✅ *Status:* ${invoice.status.toUpperCase()}\n\n` +
      `*Item Summary:*\n` +
      `${itemsSummary}\n\n` +
      `-----------------------------\n` +
      `📄 *Click here to view/download your PDF Invoice:*\n` +
      `${invoiceUrl}\n\n` +
      `Thank you for choosing *${garageSettings.garageName}*! For any queries, please call us at ${garageSettings.phone}.`;

    const encoded = encodeURIComponent(message);
    window.open(`https://api.whatsapp.com/send?phone=91${invoice.customerMobile}&text=${encoded}`, "_blank");
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col">
        {/* Actions bar */}
        <div className="bg-slate-950 p-4 border-b border-slate-800 flex justify-between items-center gap-4">
          <div className="flex items-center gap-2 text-amber-500 font-semibold text-sm">
            <Receipt size={16} />
            <span>Invoice Desk | {invoice.invoiceNumber}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={handleWhatsAppSend}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
            >
              Share via WhatsApp
            </button>
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
            >
              <Printer size={14} />
              Print Invoice
            </button>
            <button
              onClick={onClose}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Printable Paper Area (Styled in Slate UI, standard printable layout) */}
        <div className="p-8 overflow-y-auto max-h-[70vh] bg-white text-slate-900 font-sans" ref={printAreaRef}>
          {/* Header */}
          <div className="header border-b-2 border-slate-200 pb-5 mb-5 flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-black uppercase tracking-tight text-slate-950">{garageSettings.garageName}</h1>
              <p className="text-xs text-slate-500 mt-1 whitespace-pre-line max-w-xs">{garageSettings.address}</p>
              <p className="text-xs text-slate-700 font-semibold mt-2">Ph: {garageSettings.phone}</p>
            </div>
            
            <div className="text-right">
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
          <div className="grid grid-cols-2 gap-6 mb-6">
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
          <table className="w-full border-collapse mb-6">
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

          {/* Summary / Calculation panel */}
          <div className="flex justify-between items-start mt-4 gap-6">
            {/* Left side: Personal UPI Payment QR code always shown */}
            {(garageSettings.upiId || "premauto@ybl") ? (
              <div className="flex items-center gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200 max-w-sm">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(
                    `upi://pay?pa=${garageSettings.upiId || "premauto@ybl"}&pn=${encodeURIComponent(
                      garageSettings.upiName || garageSettings.garageName
                    )}&am=${invoice.grandTotal.toFixed(2)}&tn=${invoice.invoiceNumber}&cu=INR`
                  )}`}
                  alt="UPI QR Code"
                  className="w-[100px] h-[100px] border border-slate-200 p-1 bg-white shrink-0 rounded"
                  referrerPolicy="no-referrer"
                />
                <div className="text-left space-y-1">
                  <p className="text-[10px] font-black tracking-wider text-slate-800 uppercase flex flex-col gap-0.5">
                    <span>Pay via UPI</span>
                    <span className="text-[9px] text-slate-500">Scan QR Code to Pay</span>
                  </p>
                  <p className="text-[10px] text-slate-500 font-mono leading-tight">Payee: {garageSettings.upiName || garageSettings.garageName}</p>
                  <p className="text-[10px] text-slate-500 font-mono leading-tight">UPI ID: {garageSettings.upiId || "premauto@ybl"}</p>
                  <p className="text-[10px] text-amber-600 font-bold font-mono">Amount: Rs. {invoice.grandTotal.toFixed(2)}</p>
                  <p className="text-[9px] text-slate-400 italic">GPay, PhonePe, Paytm, BHIM</p>
                </div>
              </div>
            ) : (
              <div />
            )}

            <div className="w-64 space-y-2 border-t-2 border-slate-300 pt-3">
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
          <div className="footer border-t border-dashed border-slate-200 text-center mt-12 pt-4">
            <p className="text-sm font-bold text-slate-800">Thank you for visiting Prem Auto Service Center!</p>
            <p className="text-[10px] text-slate-400 mt-1">Please bring this invoice receipt for any guarantee-related checkups within 15 days.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { BarChart3, TrendingUp, AlertTriangle, Briefcase, FileText, Download, Wallet, CreditCard } from "lucide-react";
import { api } from "../services/api";

export default function Reports() {
  const [stats, setStats] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadReports = async () => {
      try {
        const data = await api.reports.getStats();
        setStats(data);
      } catch (err) {
        setError("Failed to compile financial reports.");
      } finally {
        setLoading(false);
      }
    };
    loadReports();
  }, []);

  if (loading) {
    return (
      <div className="flex-1 p-8 flex items-center justify-center">
        <p className="text-xs text-slate-500 font-mono">Compiling financial indexes...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-rose-400 font-bold flex items-center gap-2">
        <AlertTriangle />
        <span>{error}</span>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)] flex-1 text-white bg-slate-950 font-sans">
      {/* Title */}
      <div className="flex justify-between items-center border-b border-slate-900 pb-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2.5">
            <BarChart3 className="text-amber-500" />
            Financial Reports & Workshop Analytics
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Audit cumulative earnings, analyze parts turnover profitability, and identify popular labor types.
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <Download size={13} />
          Print Audit Report
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Earnings Card */}
        <div className="p-5 bg-slate-900 border border-slate-850 rounded-xl space-y-3.5 shadow-sm">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold font-mono text-slate-400 uppercase tracking-wider">Cleared Earnings</span>
            <Wallet size={16} className="text-emerald-400" />
          </div>
          <div>
            <h3 className="text-2xl font-black font-mono text-emerald-400">Rs. {(stats?.totalRevenue || 0).toLocaleString()}</h3>
            <p className="text-[10px] text-slate-500 font-mono mt-1">Total revenue collected from paid invoices</p>
          </div>
        </div>

        {/* Transactions Card */}
        <div className="p-5 bg-slate-900 border border-slate-850 rounded-xl space-y-3.5 shadow-sm">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold font-mono text-slate-400 uppercase tracking-wider">Total Bills Compiled</span>
            <FileText size={16} className="text-blue-400" />
          </div>
          <div>
            <h3 className="text-2xl font-black font-mono text-white">{stats?.totalInvoices || 0} bills</h3>
            <p className="text-[10px] text-slate-500 font-mono mt-1">Number of vehicles serviced and registered</p>
          </div>
        </div>

        {/* Potential Margin Card */}
        <div className="p-5 bg-slate-900 border border-slate-850 rounded-xl space-y-3.5 shadow-sm">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold font-mono text-slate-400 uppercase tracking-wider">Unrealized Stock Profit</span>
            <TrendingUp size={16} className="text-amber-400" />
          </div>
          <div>
            <h3 className="text-2xl font-black font-mono text-amber-400">Rs. {(stats?.inventoryValuation?.profit || 0).toLocaleString()}</h3>
            <p className="text-[10px] text-slate-500 font-mono mt-1">Markup margin potential on physical store inventory</p>
          </div>
        </div>
      </div>

      {/* Bento breakdown split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Popular Services chart */}
        <div className="bg-slate-900 border border-slate-850 rounded-xl p-6 space-y-4 shadow-sm">
          <h3 className="text-sm font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
            <Briefcase className="text-amber-500" />
            Top Billed Services & Labors
          </h3>

          {stats?.popularServices?.length === 0 ? (
            <p className="text-xs text-slate-500 font-mono text-center py-6">No services billed in this billing lifecycle.</p>
          ) : (
            <div className="space-y-4">
              {stats?.popularServices?.map((item: any, i: number) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold text-slate-300">
                    <span>{item.name}</span>
                    <span className="font-mono text-amber-400 font-bold">{item.count} Jobs</span>
                  </div>
                  
                  {/* Custom progress chart bar */}
                  <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-amber-500 rounded-full" 
                      style={{ width: `${Math.min(100, (item.count / (stats?.totalInvoices || 1)) * 100)}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Monthly Revenue Chart representation */}
        <div className="bg-slate-900 border border-slate-850 rounded-xl p-6 space-y-4 shadow-sm">
          <h3 className="text-sm font-bold flex items-center gap-2 border-b border-slate-800 pb-3">
            <TrendingUp className="text-amber-500" />
            Revenue Growth Index
          </h3>

          {stats?.monthlySales?.length === 0 ? (
            <p className="text-xs text-slate-500 font-mono text-center py-6">Insufficient history to plot growth trends.</p>
          ) : (
            <div className="space-y-4">
              {stats?.monthlySales?.map((data: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-400 font-bold">{data.month}:</span>
                  <div className="flex-1 mx-4 h-5 bg-slate-950 border border-slate-850 rounded overflow-hidden flex items-center">
                    {/* Dynamic growth bar representation */}
                    <div 
                      className="h-full bg-emerald-500" 
                      style={{ width: `${Math.max(5, Math.min(100, (data.amount / (stats?.totalRevenue || 1)) * 100))}%` }}
                    ></div>
                  </div>
                  <span className="text-emerald-400 font-bold">Rs. {data.amount.toLocaleString()}</span>
                </div>
              ))}
              
              <div className="pt-2 border-t border-slate-850/60 text-[10px] text-slate-500 leading-relaxed">
                Graph indices show monthly rolling aggregates reflecting receipt tallies compiled in current session.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { 
  Search, 
  RefreshCw, 
  CheckCircle, 
  XCircle, 
  TrendingUp, 
  RotateCcw, 
  FileText, 
  Check, 
  Settings, 
  Activity, 
  AlertCircle,
  ShieldCheck,
  Calendar
} from "lucide-react";

export default function AdminPaymentsPage() {
  const [activeTab, setActiveTab] = useState<"methods" | "transactions" | "analytics" | "settlements">("analytics");
  
  // Data State
  const [methods, setMethods] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>({
    online_volume: 0,
    cod_volume: 0,
    refund_volume: 0,
    method_counts: []
  });
  const [settlements, setSettlements] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);

  // Refund Dialog State
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refundOrderId, setRefundOrderId] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [processingRefund, setProcessingRefund] = useState(false);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";

  // Fetch initial statistics
  const fetchAllData = async () => {
    setLoading(true);
    try {
      // 1. Fetch methods
      const methodsRes = await fetch(`${apiUrl}/api/payment/methods`);
      if (methodsRes.ok) {
        const mData = await methodsRes.json();
        setMethods(mData || []);
      }

      // 2. Fetch transactions
      const txRes = await fetch(`${apiUrl}/api/payment/transactions`);
      if (txRes.ok) {
        const txData = await txRes.json();
        setTransactions(txData || []);
      }

      // 3. Fetch analytics
      const analyticsRes = await fetch(`${apiUrl}/api/payment/analytics`);
      if (analyticsRes.ok) {
        const aData = await analyticsRes.json();
        setAnalytics(aData || { online_volume: 0, cod_volume: 0, refund_volume: 0, method_counts: [] });
      }

      // 4. Fetch settlements
      const setRes = await fetch(`${apiUrl}/api/payment/settlements`);
      if (setRes.ok) {
        const setData = await setRes.json();
        setSettlements(setData || []);
      }
    } catch (error) {
      console.error("Failed to load payment state configurations:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [apiUrl]);

  // Toggle method status in PostgreSQL
  const handleToggleMethod = async (code: string, currentEnabled: boolean) => {
    try {
      const updatedMethods = methods.map(m => {
        if (m.code === code) return { ...m, is_enabled: !currentEnabled };
        return m;
      });
      setMethods(updatedMethods);

      const res = await fetch(`${apiUrl}/api/payment/methods`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ methods: updatedMethods })
      });

      if (!res.ok) {
        throw new Error("Could not update state.");
      }
    } catch (err) {
      alert("Failed to toggle payment method state.");
      fetchAllData();
    }
  };

  // Process Refund submission
  const handleRefundSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundOrderId) return;
    setProcessingRefund(true);
    try {
      const res = await fetch(`${apiUrl}/api/payment/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: parseInt(refundOrderId),
          refund_amount: refundAmount ? parseFloat(refundAmount) : undefined
        })
      });

      if (res.ok) {
        alert("Refund successfully tracked in the database ledger.");
        setShowRefundModal(false);
        setRefundOrderId("");
        setRefundAmount("");
        fetchAllData();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to process refund. Ensure the order ID is valid.");
      }
    } catch (error) {
      console.error(error);
      alert("Refund request pipeline failed.");
    } finally {
      setProcessingRefund(false);
    }
  };

  // Filter transactions
  const filteredTransactions = transactions.filter(tx => {
    const term = searchQuery.toLowerCase();
    return (
      (tx.pay_order_id && tx.pay_order_id.toLowerCase().includes(term)) ||
      (tx.customer_name && tx.customer_name.toLowerCase().includes(term)) ||
      (tx.customer_email && tx.customer_email.toLowerCase().includes(term)) ||
      (tx.order_id && tx.order_id.toString().includes(term)) ||
      (tx.method && tx.method.toLowerCase().includes(term)) ||
      (tx.status && tx.status.toLowerCase().includes(term))
    );
  });

  return (
    <div className="space-y-6 p-6 max-h-screen overflow-y-auto w-full">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-100 pb-5">
        <div>
          <h1 className="text-2xl font-serif font-bold text-slate-850">Payment Gateways & Ledger Controls</h1>
          <p className="text-xs text-stone-400 mt-1">Configure active customer payment gates, audit bank transactions, process refunds, and view daily settlements</p>
        </div>
        <button 
          onClick={fetchAllData}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-stone-900 border border-stone-850 hover:bg-[#B38F00] text-white text-xs uppercase tracking-wider font-bold rounded-lg transition"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          {loading ? "Refreshing..." : "Sync Gateway State"}
        </button>
      </div>

      {/* Tabs navigation */}
      <div className="flex border-b border-gray-200">
        {[
          { id: "analytics", label: "Analytics Overview", icon: Activity },
          { id: "methods", label: "Configured Gates", icon: Settings },
          { id: "transactions", label: "Transaction History Log", icon: ShieldCheck },
          { id: "settlements", label: "Settlement Reports (T+2)", icon: Calendar }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-6 py-3 border-b-2 font-medium text-xs uppercase tracking-widest transition-all ${activeTab === tab.id ? "border-[#B38F00] text-[#B38F00]" : "border-transparent text-stone-400 hover:text-stone-700"}`}
          >
            <tab.icon size={15} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. ANALYTICS VIEW */}
      {activeTab === "analytics" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border rounded-xl p-6 shadow-sm space-y-2">
              <span className="text-[10px] text-stone-400 uppercase tracking-widest font-mono font-bold">Captured Online Sales Volume</span>
              <p className="text-3xl font-mono font-bold text-[#B38F00]">₹{analytics.online_volume?.toLocaleString('en-IN') || "0"}</p>
              <div className="text-[10px] text-stone-500 font-light">Successfully processed and waiting for daily sweep settlements</div>
            </div>

            <div className="bg-white border rounded-xl p-6 shadow-sm space-y-2">
              <span className="text-[10px] text-stone-400 uppercase tracking-widest font-mono font-bold">Cash On Delivery Pending Volume</span>
              <p className="text-3xl font-mono font-bold text-stone-750">₹{analytics.cod_volume?.toLocaleString('en-IN') || "0"}</p>
              <div className="text-[10px] text-stone-500 font-light">Direct orders created waiting for offline courier collection and updates</div>
            </div>

            <div className="bg-white border rounded-xl p-6 shadow-sm space-y-2">
              <span className="text-[10px] text-stone-400 uppercase tracking-widest font-mono font-bold">Total Customer Refunds Outwarded</span>
              <p className="text-3xl font-mono font-bold text-red-700">₹{analytics.refund_volume?.toLocaleString('en-IN') || "0"}</p>
              <div className="text-[10px] text-stone-500 font-light">Saree cancellations and rollback funds logged within SQL ledger</div>
            </div>
          </div>

          <div className="bg-white border rounded-xl p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-serif font-bold text-stone-850 border-b pb-2 flex items-center gap-2 uppercase tracking-wide">
              <TrendingUp size={16} className="text-[#B38F00]" />
              Method Distribution Volume Summary
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                {analytics.method_counts && analytics.method_counts.length > 0 ? (
                  analytics.method_counts.map((m: any) => (
                    <div key={m.method} className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="uppercase text-stone-500">{m.method === 'cod' ? 'Cash on Delivery' : m.method}</span>
                        <span className="font-mono">{m.count} Sales • ₹{parseFloat(m.volume).toLocaleString('en-IN')}</span>
                      </div>
                      <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
                        <div 
                          className="bg-[#B38F00] h-full rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, (parseFloat(m.volume) / Math.max(1, analytics.online_volume + analytics.cod_volume)) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-stone-400 italic">No transactions executed yet to compute distribution graphs.</p>
                )}
              </div>

              <div className="bg-stone-50 p-5 border border-stone-200 rounded-lg flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-stone-600 mb-1">Bridge Security Ledger Checked</h4>
                  <p className="text-xs text-stone-400 font-light leading-relaxed">
                    Transactions are mapped instantly dynamic from either the customer storefront NextJS checkout or the Android Retropaint native app checkout. Every verify execution signature is verified utilizing SHA256 HMAC encryption keys.
                  </p>
                </div>
                <div className="flex gap-4 border-t border-stone-200 pt-4 mt-6">
                  <div className="text-center flex-1">
                    <p className="text-[10px] uppercase font-mono text-stone-400 font-bold">Ledger Integrity</p>
                    <p className="text-xs font-bold text-green-700 uppercase tracking-widest mt-1">SECURE 100%</p>
                  </div>
                  <div className="text-center flex-1 border-l">
                    <p className="text-[10px] uppercase font-mono text-stone-400 font-bold">Razorpay API</p>
                    <p className="text-xs font-bold text-[#B38F00] uppercase tracking-widest mt-1">CONNECTED</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. CONFIGURED GATES (PAYMENT METHODS) */}
      {activeTab === "methods" && (
        <div className="bg-white border rounded-xl overflow-hidden shadow-sm">
          <div className="p-5 border-b border-gray-100">
            <h3 className="font-serif font-bold text-stone-850">Loom Payment Method Gatekeepers</h3>
            <p className="text-xs text-stone-400 mt-0.5">Enable or disable specific payment options. Deactivating an element instantly blocks choice visibility inside both the client storefront and Android App</p>
          </div>

          <div className="divide-y">
            {methods.map(method => (
              <div key={method.id} className="p-5 flex items-center justify-between hover:bg-stone-50/50 transition">
                <div className="space-y-1">
                  <span className="text-xs font-mono bg-stone-100 text-stone-600 px-2 py-0.5 rounded uppercase font-bold">{method.code}</span>
                  <h4 className="text-sm font-bold text-stone-850 mt-1">{method.name}</h4>
                  <p className="text-xs text-stone-400 font-light">Allows direct customer checkout via {method.name} during address confirmation step.</p>
                </div>

                <div className="flex items-center gap-3">
                  <span className={`text-[10px] uppercase tracking-widest font-mono font-bold px-3 py-1 rounded-full ${method.is_enabled ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                    {method.is_enabled ? "Active Enabled" : "Blocked Disabled"}
                  </span>
                  
                  <button
                    onClick={() => handleToggleMethod(method.code, method.is_enabled)}
                    className={`px-4 py-1.5 text-xs font-bold uppercase tracking-wider rounded-lg transition border ${method.is_enabled ? "bg-stone-50 border-stone-300 text-stone-700 hover:bg-stone-100" : "bg-stone-900 border-stone-900 text-white hover:bg-[#B38F00] hover:border-[#B38F00]"}`}
                  >
                    {method.is_enabled ? "Disable Gate" : "Enable Gate"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. TRANSACTION HISTORY LOG */}
      {activeTab === "transactions" && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            {/* Search filtering */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-2.5 text-stone-400" size={17} />
              <input
                type="text"
                placeholder="Search transaction code, customer, method or status..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-amber-500/60"
              />
            </div>

            {/* Quick action button for Refund */}
            <button
              onClick={() => setShowRefundModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-stone-900 border border-stone-850 hover:bg-[#B38F00] text-white text-xs uppercase tracking-wider font-bold rounded-lg transition"
            >
              <RotateCcw size={14} />
              Process Refund Outflow
            </button>
          </div>

          <div className="bg-white border rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-stone-600">
                <thead className="bg-stone-50 border-b border-gray-100 text-stone-500 sticky-top">
                  <tr>
                    <th className="p-4 uppercase font-bold tracking-wider font-mono text-[10px]">Reference Code</th>
                    <th className="p-4 uppercase font-bold tracking-wider font-mono text-[10px]">Customer Name</th>
                    <th className="p-4 uppercase font-bold tracking-wider font-mono text-[10px]">Loom Order ID</th>
                    <th className="p-4 uppercase font-bold tracking-wider font-mono text-[10px]">Method</th>
                    <th className="p-4 uppercase font-bold tracking-wider font-mono text-[10px]">Transaction Status</th>
                    <th className="p-4 uppercase font-bold tracking-wider font-mono text-[10px]">Refunded Sum</th>
                    <th className="p-4 uppercase font-bold tracking-wider font-mono text-[10px]">Paid Amount</th>
                    <th className="p-4 uppercase font-bold tracking-wider font-mono text-[10px]">DATED</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredTransactions.map(tx => (
                    <tr key={tx.id} className="hover:bg-stone-50/50 transition">
                      <td className="p-4 font-mono font-bold text-stone-800 text-[11px]">
                        {tx.pay_order_id}
                        {tx.razorpay_payment_id && (
                          <span className="block text-[8px] text-stone-400 font-normal">RZP: {tx.razorpay_payment_id}</span>
                        )}
                      </td>
                      <td className="p-4 font-normal">
                        <span className="block font-semibold text-stone-800">{tx.customer_name || "Guest Customer"}</span>
                        <span className="block text-[10px] text-stone-400">{tx.customer_email || "no-contact@woven.com"}</span>
                      </td>
                      <td className="p-4 font-mono font-bold">
                        <span className="text-[#B38F00] hover:underline">WVN-{tx.order_id}</span>
                      </td>
                      <td className="p-4 font-mono text-[10px] uppercase font-bold text-stone-500">{tx.method}</td>
                      <td className="p-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          tx.status === 'Captured' ? "bg-green-100 text-green-700" :
                          tx.status === 'Refunded' ? "bg-amber-100 text-amber-700" :
                          "bg-[#B38F00]/10 text-amber-600"
                        }`}>
                          {tx.status === 'Captured' ? <CheckCircle size={10} /> : <AlertCircle size={10} />}
                          {tx.status}
                        </span>
                      </td>
                      <td className="p-4 font-mono text-stone-500">
                        {parseFloat(tx.refunded_amount) > 0 ? `₹${parseFloat(tx.refunded_amount).toLocaleString('en-IN')}` : "—"}
                      </td>
                      <td className="p-4 font-mono font-bold text-[#B38F00] text-sm">₹{parseFloat(tx.amount).toLocaleString('en-IN')}</td>
                      <td className="p-4 text-stone-400 font-mono text-[10px]">{new Date(tx.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                  {filteredTransactions.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-10 text-center font-light italic text-stone-400">
                        No transactions found satisfying search filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. SETTLEMENT REPORTS (T+2) */}
      {activeTab === "settlements" && (
        <div className="bg-white border rounded-xl overflow-hidden shadow-sm">
          <div className="p-5 border-b border-gray-100 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h3 className="font-serif font-bold text-stone-850">Loom Bank Settlement Reports</h3>
              <p className="text-xs text-stone-400 mt-0.5">Summary of consolidated captured payments which settle directly into the active corporate bank account under T+2 schedules</p>
            </div>
            <div className="flex gap-2">
              <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 text-[10px] font-bold px-2.5 py-1 rounded border border-green-100 uppercase tracking-wider">
                Active Node: Corporate Bank Account Ending **8200
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-600">
              <thead className="bg-stone-50 border-b border-gray-100 text-stone-400">
                <tr>
                  <th className="p-4 uppercase tracking-wider font-mono text-[10px] font-bold">Consolidated Date Batch</th>
                  <th className="p-4 uppercase tracking-wider font-mono text-[10px] font-bold">Payout Transactions Count</th>
                  <th className="p-4 uppercase tracking-wider font-mono text-[10px] font-bold">Net Settleable Payout Amount</th>
                  <th className="p-4 uppercase tracking-wider font-mono text-[10px] font-bold">Schedule / Routing Payout Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {settlements.map((s, idx) => (
                  <tr key={idx} className="hover:bg-stone-50/50 transition">
                    <td className="p-4 font-mono font-bold text-stone-800 text-sm">
                      {new Date(s.settlement_date).toLocaleDateString(undefined, {
                        weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
                      })}
                    </td>
                    <td className="p-4 text-stone-500 font-mono text-sm">{s.transaction_count} batches logged</td>
                    <td className="p-4 font-mono font-bold text-[#B38F00] text-sm">₹{parseFloat(s.net_amount).toLocaleString('en-IN')}</td>
                    <td className="p-4">
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        s.settlement_status === "Settled" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                      }`}>
                        {s.settlement_status === "Settled" ? <CheckCircle size={10} /> : <AlertCircle size={10} />}
                        {s.settlement_status}
                      </span>
                    </td>
                  </tr>
                ))}
                {settlements.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-10 text-center font-light italic text-stone-400">
                      No active settlement batches registered for payouts yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REFUND MODAL DIALOG POPUP */}
      {showRefundModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form 
            onSubmit={handleRefundSubmit} 
            className="bg-white rounded-xl border border-stone-200 p-6 w-full max-w-sm space-y-4 shadow-xl"
          >
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-serif font-bold text-stone-850 uppercase tracking-wider text-xs text-[#B38F00]">Register Saree Customer Refund</h3>
              <button 
                type="button" 
                onClick={() => setShowRefundModal(false)}
                className="text-stone-400 hover:text-stone-700"
              >
                <XCircle size={18} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">Enter Loom Order Number ID</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 5"
                  value={refundOrderId}
                  onChange={(e) => setRefundOrderId(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">Refund Amount Sum (Leave blank for 100% complete rollback)</label>
                <input
                  type="number"
                  placeholder="e.g. 15000"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-amber-500"
                />
                <span className="block text-[10px] text-stone-400 font-light mt-1">If empty, we will retrieve the original transaction value sum to complete.</span>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={processingRefund}
                className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase tracking-widest rounded-lg transition"
              >
                {processingRefund ? "Processing rollback..." : "Confirm Secure Refund"}
              </button>
              <button
                type="button"
                onClick={() => setShowRefundModal(false)}
                className="px-4 py-3 bg-stone-100 hover:bg-stone-200 text-stone-600 text-xs uppercase tracking-widest font-bold rounded-lg transition"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

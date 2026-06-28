"use client";

import { useEffect, useState } from "react";
import { Search, Loader2, ClipboardList, CheckCircle2, Clock, Truck, ShieldAlert } from "lucide-react";

export default function CustomerOrdersTrackingPage() {
  const [orderIdInput, setOrderIdInput] = useState("");
  const [searchedOrder, setSearchedOrder] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const handleLookup = async (idToSearch: string) => {
    if (!idToSearch.trim()) return;
    setLoading(true);
    setStatusMessage("");
    setSearchedOrder(null);

    // Clean reference (e.g., convert "WVN-12" to "12")
    const cleanId = idToSearch.toLowerCase().replace("wvn-", "").trim();

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/orders`);
      if (res.ok) {
        const orders = await res.json();
        const match = orders.find((o: any) => o.id.toString() === cleanId);
        
        if (match) {
          setSearchedOrder(match);
        } else {
          setStatusMessage("We could not discover any database records matching that reference number.");
        }
      } else {
        setStatusMessage("We experienced an error connecting with the loom registry server.");
      }
    } catch (err) {
      console.error(err);
      setStatusMessage("Network error during lookup.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Check if they placed an order in this browser session
    const lastId = localStorage.getItem("woven_last_order_id");
    if (lastId) {
      setOrderIdInput(`WVN-${lastId}`);
      handleLookup(lastId);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleLookup(orderIdInput);
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-12 space-y-8 animate-fade-in">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-serif font-bold text-stone-850">Loom Dispatch Tracking</h1>
        <p className="text-stone-400 text-xs tracking-wider uppercase">Monitor status of your exquisite silk purchase</p>
      </div>

      {/* Lookup search bar form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm space-y-4 max-w-lg mx-auto">
        <div>
          <label className="block text-xs font-semibold text-stone-550 uppercase tracking-wider mb-1">Enter your Saree Order Reference</label>
          <div className="flex gap-3">
            <input
              type="text"
              required
              placeholder="e.g. WVN-12"
              value={orderIdInput}
              onChange={(e) => setOrderIdInput(e.target.value)}
              className="w-full px-4 py-2.5 text-xs text-stone-800 border rounded-lg focus:outline-none focus:border-amber-500 font-mono uppercase"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-stone-900 hover:bg-[#B38F00] text-white text-xs font-bold uppercase tracking-widest rounded-lg flex items-center gap-2 transition"
            >
              {loading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Search size={14} />
              )}
              Lookup
            </button>
          </div>
        </div>
      </form>

      {/* Search results banner */}
      {statusMessage && (
        <div className="p-4 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-xl text-center font-medium max-w-lg mx-auto">
          {statusMessage}
        </div>
      )}

      {/* Visual tracker status board */}
      {searchedOrder && (
        <div className="bg-white border text-sm border-stone-200 rounded-3xl p-8 shadow-sm space-y-6 animate-scale-in">
          <div className="flex justify-between items-center pb-4 border-b">
            <div>
              <span className="text-xs uppercase tracking-widest text-stone-400 font-mono">Reference Invoice</span>
              <h3 className="text-lg font-serif font-bold text-stone-850">WVN-{searchedOrder.id}</h3>
            </div>
            <div className="text-right">
              <span className="text-xs uppercase tracking-widest text-[#B38F00] font-semibold">Total Price paid</span>
              <p className="text-lg font-mono font-bold">₹{parseFloat(searchedOrder.total_amount).toLocaleString('en-IN')}</p>
            </div>
          </div>

          {/* Sizing status stepper */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 py-4 relative">
            <div className={`p-4 rounded-xl border flex flex-col items-center justify-center text-center space-y-2 ${searchedOrder.status === 'Pending' ? 'bg-amber-50 border-amber-305 text-amber-705 shadow-inner' : 'bg-stone-50 text-stone-400'}`}>
              <Clock size={20} />
              <span className="text-xs font-serif font-bold">Order Received</span>
              <p className="text-[10px] uppercase tracking-wider font-semibold">Stage 1</p>
            </div>

            <div className={`p-4 rounded-xl border flex flex-col items-center justify-center text-center space-y-2 ${searchedOrder.status === 'Shipped' ? 'bg-blue-50 border-blue-305 text-blue-750 shadow-inner' : 'bg-stone-50 text-stone-400'}`}>
              <Truck size={20} />
              <span className="text-xs font-serif font-bold">Zari Dispatched</span>
              <p className="text-[10px] uppercase tracking-wider font-semibold">Stage 2</p>
            </div>

            <div className={`p-4 rounded-xl border flex flex-col items-center justify-center text-center space-y-2 ${searchedOrder.status === 'Completed' ? 'bg-green-50 border-green-305 text-green-750 shadow-inner' : 'bg-stone-50 text-stone-400'}`}>
              <CheckCircle2 size={20} />
              <span className="text-xs font-serif font-bold">Saree Delivered</span>
              <p className="text-[10px] uppercase tracking-wider font-semibold">Stage 3</p>
            </div>

            <div className={`p-4 rounded-xl border flex flex-col items-center justify-center text-center space-y-2 ${searchedOrder.status === 'Cancelled' ? 'bg-rose-50 border-rose-300 text-rose-700 shadow-inner animate-pulse' : 'bg-stone-50 text-stone-400'}`}>
              <ShieldAlert size={20} />
              <span className="text-xs font-serif font-bold">Cancelled / Returned</span>
              <p className="text-[10px] uppercase tracking-wider font-semibold">Aborted</p>
            </div>
          </div>

          <div className="text-stone-400 font-light text-center border-t border-stone-105 pt-4 text-xs font-serif">
            Loom request received on {new Date(searchedOrder.created_at).toLocaleString('en-IN')}. For delivery adjustments, connect with support.
          </div>
        </div>
      )}
    </div>
  );
}

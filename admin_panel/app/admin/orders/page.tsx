"use client";

import { useEffect, useState } from "react";
import { 
  Package, Truck, Check, XCircle, Search, Filter, Eye, X, 
  MapPin, Phone, Mail, DollarSign, RefreshCw, Save, Info, AlertCircle 
} from "lucide-react";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  
  // Selected order details drawer state
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [loadingOrderDetails, setLoadingOrderDetails] = useState(false);

  // Edit fields for selected order
  const [editStatus, setEditStatus] = useState("Pending");
  const [editPaymentStatus, setEditPaymentStatus] = useState("Unpaid");
  const [editTrackingNumber, setEditTrackingNumber] = useState("");
  const [editCourierDetails, setEditCourierDetails] = useState("");

  const fetchOrders = () => {
    setLoading(true);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
    fetch(`${apiUrl}/api/orders`)
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        setOrders(data || []);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrderDetails = async (id: number) => {
    setLoadingOrderDetails(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/orders/${id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedOrder(data);
        setEditStatus(data.status || "Pending");
        setEditPaymentStatus(data.payment_status || "Unpaid");
        setEditTrackingNumber(data.tracking_number || "");
        setEditCourierDetails(data.courier_details || "");
        setSelectedOrderId(id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingOrderDetails(false);
    }
  };

  const handleUpdateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderId) return;

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/orders/${selectedOrderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: editStatus,
          payment_status: editPaymentStatus,
          tracking_number: editTrackingNumber,
          courier_details: editCourierDetails
        })
      });
      if (res.ok) {
        setSelectedOrderId(null);
        setSelectedOrder(null);
        fetchOrders();
      } else {
        alert("Failed to save order updates.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleFastStatusUpdate = async (id: number, newStatus: string) => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/orders/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchOrders();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Filters and search logic
  const filteredOrders = orders.filter((o: any) => {
    const matchQuery = 
      (o.id?.toString() || "").includes(searchQuery) ||
      (o.customer_name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (o.customer_email || "").toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchStatus = statusFilter === "All" || o.status === statusFilter;

    return matchQuery && matchStatus;
  });

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-stone-900 text-white p-6 rounded-2xl shadow-xl">
        <div>
          <h1 className="text-3xl font-serif font-bold text-amber-100">Order Flow & Dispatch Control</h1>
          <p className="text-xs text-stone-300 mt-1 max-w-xl">
            Audit patron orders, authorize shipments, document logistics tracking codes, and record payment ledger entries.
          </p>
        </div>
        <button 
          onClick={fetchOrders}
          className="bg-stone-800 border border-stone-700 hover:bg-stone-750 text-amber-100 px-4 py-2.5 rounded-xl text-xs uppercase tracking-widest font-extrabold flex items-center justify-center gap-2 transition"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Sync Ledger
        </button>
      </div>

      {/* Filter and search control board */}
      <div className="bg-white border border-stone-200 rounded-2xl shadow-sm p-4 flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Search Input */}
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-stone-400" size={16} />
          <input
            type="text"
            placeholder="Search Order Ref, customer name, email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-xs border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-800"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-2 w-full md:w-auto">
          {["All", "Pending", "Shipped", "Completed", "Cancelled"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition select-none ${
                statusFilter === status
                  ? "bg-stone-900 text-white border border-stone-900"
                  : "bg-stone-50 text-stone-500 hover:bg-stone-100 border border-stone-200/60"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table Catalog */}
      <div className="bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-24 text-center text-stone-400 animate-pulse text-sm flex flex-col items-center justify-center gap-3">
            <RefreshCw className="animate-spin text-amber-500" size={24} />
            <span>Loading Banarasi order pipelines...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#FAF9F5] border-b border-stone-200 text-stone-500 uppercase tracking-wider font-extrabold">
                <tr>
                  <th className="px-6 py-4">Order Code</th>
                  <th className="px-6 py-4">Patron Details</th>
                  <th className="px-6 py-4">Payments</th>
                  <th className="px-6 py-4">Courier & Logs</th>
                  <th className="px-6 py-4">Fulfillment Control</th>
                  <th className="px-6 py-4 text-right">Sum Total</th>
                  <th className="px-6 py-4 text-center">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-600 font-medium">
                {filteredOrders.map((o: any) => (
                  <tr key={o.id} className="hover:bg-stone-50/50 transition">
                    {/* Order Code */}
                    <td className="px-6 py-4">
                      <span className="font-mono font-extrabold text-stone-900 text-xs">#WB-{o.id}</span>
                      <p className="text-[9px] text-stone-400 mt-0.5 font-mono">
                        {new Date(o.created_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric"
                        })}
                      </p>
                    </td>

                    {/* Patron Details */}
                    <td className="px-6 py-4">
                      <div className="font-bold text-stone-900">{o.customer_name || "Guest Patron"}</div>
                      <div className="text-[10px] text-stone-400 font-mono mt-0.5">{o.customer_email || "no-email@wovenbanaras.com"}</div>
                    </td>

                    {/* Payments Status */}
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        o.payment_status === "Paid" 
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                          : "bg-rose-50 text-rose-700 border-rose-200"
                      }`}>
                        {o.payment_status || "Unpaid"}
                      </span>
                      <p className="text-[9px] uppercase font-bold text-stone-400 font-mono mt-1">Method: {o.payment_method?.toUpperCase() || "COD"}</p>
                    </td>

                    {/* Logistics */}
                    <td className="px-6 py-4">
                      {o.tracking_number ? (
                        <div>
                          <div className="font-bold text-stone-800 text-[11px] truncate max-w-[130px]">{o.courier_details || "Courier"}</div>
                          <div className="text-[9px] font-mono text-stone-400 select-all" title="Click to copy">{o.tracking_number}</div>
                        </div>
                      ) : (
                        <span className="text-stone-400 italic text-[10px]">Unassigned</span>
                      )}
                    </td>

                    {/* Fulfillment Quick Selector */}
                    <td className="px-6 py-4">
                      <select
                        value={o.status || "Pending"}
                        onChange={(e) => handleFastStatusUpdate(o.id, e.target.value)}
                        className={`text-[10px] px-2.5 py-1.5 border rounded-lg font-bold uppercase tracking-wider focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer ${
                          o.status === "Completed" ? "bg-emerald-50 text-emerald-800 border-emerald-200" :
                          o.status === "Shipped" ? "bg-blue-50 text-blue-800 border-blue-200" :
                          o.status === "Cancelled" ? "bg-rose-50 text-rose-800 border-rose-200" :
                          "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                      >
                        <option value="Pending">🕒 Pending</option>
                        <option value="Shipped">🚚 Shipped</option>
                        <option value="Completed">✅ Completed</option>
                        <option value="Cancelled">❌ Cancelled</option>
                      </select>
                    </td>

                    {/* Total */}
                    <td className="px-6 py-4 text-right">
                      <span className="font-mono font-bold text-stone-900 text-sm">
                        ₹{(parseFloat(o.total_amount) || 0).toLocaleString()}
                      </span>
                    </td>

                    {/* Inspect Button */}
                    <td className="px-6 py-4 text-center">
                      <button 
                        onClick={() => fetchOrderDetails(o.id)}
                        className="p-1.5 bg-stone-100 hover:bg-stone-900 text-stone-600 hover:text-white rounded-lg transition"
                      >
                        <Eye size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-20 text-stone-400">
                      No matching orders registered in database pipeline ledger.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* INSPECTION MODAL */}
      {selectedOrderId && selectedOrder && (
        <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto border border-stone-250">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b">
              <div>
                <h2 className="text-lg font-serif font-bold text-stone-900">Inspect Order Ref: #WB-{selectedOrder.id}</h2>
                <p className="text-[10px] text-stone-400 font-mono mt-0.5">Purchased on {new Date(selectedOrder.created_at).toLocaleString()}</p>
              </div>
              <button 
                onClick={() => { setSelectedOrderId(null); setSelectedOrder(null); }}
                className="text-stone-400 hover:text-stone-700 transition"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content segments */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Left Column: Patron and Shipping Details */}
              <div className="space-y-4">
                <div className="bg-stone-50 p-4 rounded-xl border border-stone-100 space-y-2">
                  <h4 className="text-[10px] uppercase font-bold tracking-widest text-stone-400 flex items-center gap-1">
                    <Info size={11} /> Patron Information
                  </h4>
                  <div className="text-xs space-y-1 font-semibold text-stone-850">
                    <p className="text-sm font-bold text-stone-900">{selectedOrder.customer_name || "Guest Patron"}</p>
                    <p className="flex items-center gap-1.5 text-stone-500 font-mono text-[11px] select-all">
                      <Mail size={12} /> {selectedOrder.customer_email || "no-email@wovenbanaras.com"}
                    </p>
                    <p className="flex items-center gap-1.5 text-stone-500 font-mono text-[11px] select-all">
                      <Phone size={12} /> {selectedOrder.customer_phone || "No contact digits registered."}
                    </p>
                  </div>
                </div>

                <div className="bg-stone-50 p-4 rounded-xl border border-stone-100 space-y-2">
                  <h4 className="text-[10px] uppercase font-bold tracking-widest text-stone-400 flex items-center gap-1">
                    <MapPin size={11} /> Shipping Address
                  </h4>
                  <p className="text-xs text-stone-700 italic leading-relaxed whitespace-pre-line">
                    {selectedOrder.customer_address || "No shipping address details found in guest register profile."}
                  </p>
                </div>
              </div>

              {/* Right Column: Order Items */}
              <div className="bg-stone-50 p-4 rounded-xl border border-stone-100 space-y-3 flex flex-col justify-between">
                <div>
                  <h4 className="text-[10px] uppercase font-bold tracking-widest text-stone-400 flex items-center gap-1 mb-2">
                    <Package size={11} /> Handloom Items Checked-out
                  </h4>
                  <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                    {selectedOrder.items?.map((item: any, idx: number) => {
                      const api = process.env.NEXT_PUBLIC_API_URL || "";
                      const imgPath = item.product_image ? item.product_image.split(",")[0].trim() : "";
                      const imgUrl = imgPath.startsWith("/public/") ? `${api}${imgPath}` : imgPath;
                      return (
                        <div key={idx} className="flex gap-3 items-center border-b border-stone-200/50 pb-2 last:border-b-0 last:pb-0">
                          {imgUrl ? (
                            <img src={imgUrl} className="w-10 h-10 object-cover rounded border flex-shrink-0" alt="" />
                          ) : (
                            <div className="w-10 h-10 bg-stone-200 rounded flex items-center justify-center text-stone-400 flex-shrink-0">
                              <Package size={14} />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-stone-900 truncate">{item.product_title || "Unknown Saree"}</p>
                            <p className="text-[9px] text-stone-400 font-mono">SKU: {item.product_sku || "N/A"}</p>
                            <p className="text-[10px] text-stone-500 font-semibold">Qty: {item.quantity} × ₹{parseFloat(item.price).toLocaleString()}</p>
                          </div>
                        </div>
                      );
                    })}
                    {(!selectedOrder.items || selectedOrder.items.length === 0) && (
                      <p className="text-xs text-stone-400 italic">No checkout items mapped in this order transaction.</p>
                    )}
                  </div>
                </div>

                <div className="border-t border-stone-200 pt-3 flex justify-between items-end">
                  <span className="text-[10px] uppercase font-bold text-stone-400">Transaction Sum:</span>
                  <span className="font-mono text-base font-extrabold text-amber-900">
                    ₹{(parseFloat(selectedOrder.total_amount) || 0).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* FORM LOGISTICS EDIT */}
            <form onSubmit={handleUpdateOrder} className="bg-stone-50 p-6 rounded-2xl border border-stone-200/80 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 border-b pb-2">Logistics Dispatch and Transaction Ledger</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wider mb-1">Order Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-3 py-2 text-xs border rounded-xl bg-white focus:outline-none"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Shipped">Shipped</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wider mb-1">Payment Status</label>
                  <select
                    value={editPaymentStatus}
                    onChange={(e) => setEditPaymentStatus(e.target.value)}
                    className="w-full px-3 py-2 text-xs border rounded-xl bg-white focus:outline-none"
                  >
                    <option value="Unpaid">Unpaid</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wider mb-1">Courier Service Details</label>
                  <input
                    type="text"
                    placeholder="e.g., DHL Express / BlueDart Logistics"
                    value={editCourierDetails}
                    onChange={(e) => setEditCourierDetails(e.target.value)}
                    className="w-full px-3 py-2 text-xs border rounded-xl bg-white focus:outline-none text-stone-850"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wider mb-1">Logistics Tracking Code</label>
                  <input
                    type="text"
                    placeholder="e.g., TRK890123456"
                    value={editTrackingNumber}
                    onChange={(e) => setEditTrackingNumber(e.target.value)}
                    className="w-full px-3 py-2 text-xs border rounded-xl bg-white focus:outline-none text-stone-850 font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => { setSelectedOrderId(null); setSelectedOrder(null); }}
                  className="px-4 py-2 border text-[10px] font-bold uppercase tracking-wider rounded-lg text-stone-500 hover:bg-stone-50"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-[10px] bg-stone-900 hover:bg-amber-600 hover:text-stone-950 text-white uppercase tracking-wider font-bold rounded-lg transition flex items-center gap-1.5"
                >
                  <Save size={12} />
                  Authorize Updates
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

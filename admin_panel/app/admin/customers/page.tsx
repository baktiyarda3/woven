"use client";

import { useEffect, useState } from "react";
import { 
  Users, Mail, Phone, Calendar, Plus, Search, Edit, Eye, X, 
  MapPin, ShieldAlert, ShieldCheck, RefreshCw, Save, ShoppingBag 
} from "lucide-react";

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form State
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  // Inspect customer state
  const [inspectCustomer, setInspectCustomer] = useState<any | null>(null);
  const [inspectOrders, setInspectOrders] = useState<any[]>([]);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const fetchCustomers = () => {
    setLoading(true);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
    fetch(`${apiUrl}/api/customers`)
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        setCustomers(data || []);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleOpenAdd = () => {
    setEditingId(null);
    setName("");
    setEmail("");
    setPhone("");
    setAddress("");
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c: any) => {
    setEditingId(c.id);
    setName(c.name || "");
    setEmail(c.email || "");
    setPhone(c.phone || "");
    setAddress(c.address || "");
    setIsModalOpen(true);
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email) return;

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      let res;
      if (editingId) {
        // Edit customer (backend handles edit via PUT /api/customers/:id)
        res = await fetch(`${apiUrl}/api/customers/${editingId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, phone, address })
        });
      } else {
        // Create customer
        res = await fetch(`${apiUrl}/api/customers`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, phone, address })
        });
      }

      if (res.ok) {
        setIsModalOpen(false);
        fetchCustomers();
      } else {
        const errData = await res.json();
        alert(`Error saving customer: ${errData.error || "Server issue"}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleBlock = async (c: any) => {
    const actionText = c.is_blocked ? "unblock" : "block";
    if (!confirm(`Are you sure you want to ${actionText} customer ${c.name}?`)) return;

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/customers/${c.id}/block`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_blocked: !c.is_blocked })
      });
      if (res.ok) {
        fetchCustomers();
        if (inspectCustomer && inspectCustomer.id === c.id) {
          // Refresh open profile inspector
          handleInspectCustomer(c.id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleInspectCustomer = async (id: number) => {
    setLoadingProfile(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/customers/${id}/profile`);
      if (res.ok) {
        const data = await res.json();
        setInspectCustomer(data.customer);
        setInspectOrders(data.orders || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingProfile(false);
    }
  };

  const filteredCustomers = customers.filter((c: any) => {
    const query = searchQuery.toLowerCase();
    return (
      (c.name || "").toLowerCase().includes(query) ||
      (c.email || "").toLowerCase().includes(query) ||
      (c.phone || "").toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-stone-900 text-white p-6 rounded-2xl shadow-xl">
        <div>
          <h1 className="text-3xl font-serif font-bold text-amber-100">Customer Directory</h1>
          <p className="text-xs text-stone-300 mt-1 max-w-xl">
            Audit buyer lists, investigate order transaction tracking histories, and regulate client access block states instantly.
          </p>
        </div>
        <button 
          onClick={handleOpenAdd} 
          className="bg-amber-600 hover:bg-amber-500 text-stone-950 px-5 py-3 rounded-xl text-xs uppercase tracking-widest font-bold flex items-center justify-center gap-2 transition shadow-lg self-stretch md:self-auto"
        >
          <Plus size={16} />
          Register Contact
        </button>
      </div>

      {/* Control panel */}
      <div className="bg-white border border-stone-200 rounded-2xl shadow-sm p-4 flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Search Input */}
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-stone-400" size={16} />
          <input
            type="text"
            placeholder="Search customers by name, email, or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-xs border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-800"
          />
        </div>

        <button 
          onClick={fetchCustomers}
          className="p-2 border rounded-xl hover:bg-stone-50 text-stone-600 flex items-center gap-1 text-xs font-bold uppercase transition"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Sync lists
        </button>
      </div>

      {/* Customers Table List */}
      <div className="bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-24 text-center text-stone-400 animate-pulse text-sm flex flex-col items-center justify-center gap-3">
            <RefreshCw className="animate-spin text-amber-500" size={24} />
            <span>Retrieving customer listings...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#FAF9F5] border-b border-stone-200 text-stone-500 uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-4 w-12 text-center">Avatar</th>
                  <th className="px-6 py-4">Patron ID & Name</th>
                  <th className="px-6 py-4">Email Address</th>
                  <th className="px-6 py-4">Phone Digits</th>
                  <th className="px-6 py-4">Joined Date</th>
                  <th className="px-6 py-4 text-center">Status</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-600 font-medium">
                {filteredCustomers.map((c: any) => {
                  const initial = c.name ? c.name.charAt(0).toUpperCase() : "?";
                  return (
                    <tr key={c.id} className="hover:bg-stone-50/50 transition">
                      {/* Avatar initial */}
                      <td className="px-6 py-4 text-center">
                        <div className="w-9 h-9 rounded-full bg-stone-100 border border-stone-200 text-stone-700 flex items-center justify-center font-serif font-bold text-xs">
                          {initial}
                        </div>
                      </td>

                      {/* ID & Name */}
                      <td className="px-6 py-4">
                        <div className="font-serif font-bold text-stone-900 text-sm">{c.name}</div>
                        <div className="text-[10px] text-stone-400 font-mono mt-0.5">ID: CUST-{c.id}</div>
                      </td>

                      {/* Email */}
                      <td className="px-6 py-4 font-mono text-stone-700 select-all">
                        <span className="flex items-center gap-1">
                          <Mail size={12} className="text-stone-300" />
                          {c.email}
                        </span>
                      </td>

                      {/* Phone */}
                      <td className="px-6 py-4 font-mono text-stone-500">
                        {c.phone ? (
                          <span className="flex items-center gap-1">
                            <Phone size={12} className="text-stone-300" />
                            {c.phone}
                          </span>
                        ) : (
                          <span className="text-stone-300 italic">Unregistered</span>
                        )}
                      </td>

                      {/* Created date */}
                      <td className="px-6 py-4 font-mono text-stone-400">
                        {new Date(c.created_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric"
                        })}
                      </td>

                      {/* Blocked Status */}
                      <td className="px-6 py-4 text-center">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider border ${
                          c.is_blocked 
                            ? "bg-rose-50 text-rose-700 border-rose-200" 
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}>
                          {c.is_blocked ? "Blocked" : "Active"}
                        </span>
                      </td>

                      {/* Action buttons */}
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button 
                            onClick={() => handleInspectCustomer(c.id)}
                            className="p-1.5 bg-stone-100 text-stone-700 hover:text-white hover:bg-stone-850 rounded-lg transition"
                            title="Inspect History"
                          >
                            <Eye size={14} />
                          </button>
                          <button 
                            onClick={() => handleOpenEdit(c)}
                            className="p-1.5 bg-stone-100 text-stone-700 hover:text-white hover:bg-stone-850 rounded-lg transition"
                            title="Edit Profile"
                          >
                            <Edit size={14} />
                          </button>
                          <button 
                            onClick={() => handleToggleBlock(c)}
                            className={`p-1.5 rounded-lg transition border ${
                              c.is_blocked 
                                ? "bg-emerald-50 border-emerald-200 text-emerald-600 hover:bg-emerald-600 hover:text-white" 
                                : "bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white"
                            }`}
                            title={c.is_blocked ? "Unblock Patron" : "Block Patron"}
                          >
                            {c.is_blocked ? <ShieldCheck size={14} /> : <ShieldAlert size={14} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredCustomers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-20 text-stone-400">
                      No patrons found matching the search criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* DETAILED INSPECTION DRAWER / MODAL */}
      {inspectCustomer && (
        <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto border border-stone-250">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b">
              <div>
                <h2 className="text-lg font-serif font-bold text-stone-900">Patron Audit: {inspectCustomer.name}</h2>
                <p className="text-[10px] text-stone-400 font-mono mt-0.5">Contact Registration ID: CUST-{inspectCustomer.id}</p>
              </div>
              <button 
                onClick={() => setInspectCustomer(null)}
                className="text-stone-400 hover:text-stone-700 transition"
              >
                <X size={20} />
              </button>
            </div>

            {loadingProfile ? (
              <div className="py-12 text-center text-stone-400 animate-pulse text-xs flex items-center justify-center gap-2">
                <RefreshCw className="animate-spin text-amber-500" size={16} />
                <span>Syncing profile log history...</span>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Visual Metadata block */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-stone-50 p-4 rounded-xl border border-stone-100 space-y-2">
                    <h4 className="text-[10px] uppercase font-bold tracking-widest text-stone-400 flex items-center gap-1">Contact coordinates</h4>
                    <div className="text-xs space-y-1.5 font-semibold text-stone-800">
                      <p className="flex items-center gap-1.5"><Mail size={12} className="text-stone-300" /> {inspectCustomer.email}</p>
                      <p className="flex items-center gap-1.5">
                        <Phone size={12} className="text-stone-300" /> {inspectCustomer.phone || <span className="italic text-stone-300">No contact digits</span>}
                      </p>
                      <p className="flex items-center gap-1.5 font-mono text-[10px] text-stone-400">
                        <Calendar size={12} /> Registered on {new Date(inspectCustomer.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="bg-stone-50 p-4 rounded-xl border border-stone-100 space-y-2">
                    <h4 className="text-[10px] uppercase font-bold tracking-widest text-stone-400 flex items-center gap-1">Physical address index</h4>
                    <p className="text-xs text-stone-700 leading-relaxed italic whitespace-pre-line">
                      {inspectCustomer.address || "No custom delivery address profile logged in this client record."}
                    </p>
                  </div>
                </div>

                {/* Orders Log */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900 border-b pb-2 flex items-center gap-1">
                    <ShoppingBag size={14} /> Transactions Ledger History ({inspectOrders.length})
                  </h3>

                  <div className="overflow-x-auto max-h-[250px] overflow-y-auto border rounded-xl divide-y">
                    {inspectOrders.map((order: any) => (
                      <div key={order.id} className="flex justify-between items-center p-3 hover:bg-stone-50/50 text-xs">
                        <div>
                          <p className="font-mono font-bold text-stone-900">#WB-{order.id}</p>
                          <p className="text-[9px] text-stone-400 mt-0.5 font-mono">{new Date(order.created_at).toLocaleDateString()}</p>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                            order.status === "Completed" ? "bg-emerald-50 text-emerald-700 border border-emerald-100" :
                            order.status === "Cancelled" ? "bg-rose-50 text-rose-700 border border-rose-100" :
                            "bg-amber-50 text-amber-700 border border-amber-100"
                          }`}>
                            {order.status}
                          </span>
                          <span className="font-mono font-bold text-stone-850">₹{(parseFloat(order.total_amount) || 0).toLocaleString()}</span>
                        </div>
                      </div>
                    ))}
                    {inspectOrders.length === 0 && (
                      <p className="text-xs text-stone-400 italic text-center py-8">No order transactions saved under this account.</p>
                    )}
                  </div>
                </div>

                {/* Regulation actions */}
                <div className="bg-stone-50 p-4 rounded-xl border border-rose-100 flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-rose-950">Catalog Regulation Enforcement</h4>
                    <p className="text-[10px] text-stone-400 mt-0.5">Enforcing blocks restricts this customer account from completing checkouts.</p>
                  </div>
                  <button
                    onClick={() => handleToggleBlock(inspectCustomer)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition shadow ${
                      inspectCustomer.is_blocked
                        ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                        : "bg-rose-600 hover:bg-rose-700 text-white"
                    }`}
                  >
                    {inspectCustomer.is_blocked ? "Authorize Unblock" : "Regulate Block Access"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ADD / EDIT RECORD MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 md:p-8 space-y-6 border border-stone-250">
            <div className="flex items-center justify-between pb-3 border-b">
              <h2 className="text-lg font-serif font-bold text-stone-900">
                {editingId ? "Modify Patron Record" : "Register Patron Account"}
              </h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-stone-400 hover:text-stone-700 transition"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Ananya Sengupta"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-850"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  disabled={!!editingId}
                  placeholder="ananya@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-850 ${
                    editingId ? "bg-stone-50 text-stone-400 cursor-not-allowed" : ""
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1">Phone Digits</label>
                <input
                  type="text"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-850 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1">Delivery Address</label>
                <textarea
                  placeholder="Street, City, Pin, State..."
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-850"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 border text-xs font-bold uppercase tracking-wider rounded-xl text-stone-500 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs bg-stone-900 hover:bg-amber-600 hover:text-stone-950 text-white uppercase tracking-wider font-bold rounded-xl transition flex items-center gap-1.5 shadow"
                >
                  <Save size={14} />
                  Authorize Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

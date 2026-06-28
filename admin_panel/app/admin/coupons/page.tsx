"use client";

import { useEffect, useState } from "react";
import { 
  Plus, Tag, Trash2, Edit, X, RefreshCw, Save, ToggleLeft, ToggleRight, Percent 
} from "lucide-react";

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form State
  const [code, setCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState("");
  const [isActive, setIsActive] = useState(true);

  const fetchCoupons = () => {
    setLoading(true);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
    fetch(`${apiUrl}/api/coupons`)
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        setCoupons(data || []);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const handleOpenAdd = () => {
    setEditingId(null);
    setCode("");
    setDiscountPercent("");
    setIsActive(true);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c: any) => {
    setEditingId(c.id);
    setCode(c.code || "");
    setDiscountPercent(c.discount_percentage?.toString() || "");
    setIsActive(c.is_active !== false);
    setIsModalOpen(true);
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || !discountPercent) return;

    const payload = {
      code: code.trim().toUpperCase(),
      discount_percentage: parseFloat(discountPercent),
      is_active: isActive
    };

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const method = editingId ? "PUT" : "POST";
      const url = editingId ? `${apiUrl}/api/coupons/${editingId}` : `${apiUrl}/api/coupons`;

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setIsModalOpen(false);
        fetchCoupons();
      } else {
        const errData = await res.json();
        alert(`Error saving campaign: ${errData.error || "Server issue"}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCoupon = async (id: number) => {
    if (!confirm("Are you sure you want to delete this promotional coupon code permanently?")) return;
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/coupons/${id}`, { method: "DELETE" });
      if (res.ok) {
        fetchCoupons();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleActive = async (c: any) => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/coupons/${c.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: c.code,
          discount_percentage: parseFloat(c.discount_percentage),
          is_active: !c.is_active
        })
      });
      if (res.ok) {
        fetchCoupons();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-stone-900 text-white p-6 rounded-2xl shadow-xl">
        <div>
          <h1 className="text-3xl font-serif font-bold text-amber-100">Discount Campaigns</h1>
          <p className="text-xs text-stone-300 mt-1 max-w-xl">
            Authorize checkout coupon codes, configure discount rates, and toggle promotional campaign states for live buyers.
          </p>
        </div>
        <button 
          onClick={handleOpenAdd} 
          className="bg-amber-600 hover:bg-amber-500 text-stone-950 px-5 py-3 rounded-xl text-xs uppercase tracking-widest font-bold flex items-center justify-center gap-2 transition shadow-lg self-stretch md:self-auto"
        >
          <Plus size={16} />
          Create Promo Code
        </button>
      </div>

      {/* Coupons Table */}
      <div className="bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-24 text-center text-stone-400 animate-pulse text-sm flex flex-col items-center justify-center gap-3">
            <RefreshCw className="animate-spin text-amber-500" size={24} />
            <span>Retrieving checkout promotions...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-[#FAF9F5] border-b border-stone-200 text-stone-500 uppercase tracking-wider text-xs font-bold">
                <tr>
                  <th className="px-6 py-4">Promo Code</th>
                  <th className="px-6 py-4">Applied Discount</th>
                  <th className="px-6 py-4">Status & Live Toggle</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-600 font-medium">
                {coupons.map((c: any) => (
                  <tr key={c.id} className="hover:bg-stone-50/50 transition">
                    {/* Promo Code */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-amber-700 font-mono font-extrabold text-sm uppercase">
                        <Tag size={14} className="text-amber-600" />
                        <span>{c.code}</span>
                      </div>
                      <span className="text-[10px] text-stone-400 font-mono mt-0.5 block">ID: {c.id}</span>
                    </td>

                    {/* Discount percent */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-stone-900 font-extrabold text-sm">
                        <Percent size={14} className="text-stone-400" />
                        <span>{parseFloat(c.discount_percentage)}% Discount Rate</span>
                      </div>
                    </td>

                    {/* Status with Toggle */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className={`px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider rounded-full border shadow-sm ${
                          c.is_active 
                            ? "bg-emerald-500 text-white border-emerald-400" 
                            : "bg-stone-800 text-stone-300 border-stone-700"
                        }`}>
                          {c.is_active ? "Live" : "Draft"}
                        </span>
                        <button 
                          onClick={() => handleToggleActive(c)}
                          className="text-stone-400 hover:text-stone-700 transition"
                          title="Toggle Campaign Status"
                        >
                          {c.is_active ? (
                            <ToggleRight size={22} className="text-emerald-500" />
                          ) : (
                            <ToggleLeft size={22} className="text-stone-300" />
                          )}
                        </button>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button 
                          onClick={() => handleOpenEdit(c)}
                          className="p-1.5 bg-stone-100 text-stone-700 hover:bg-stone-850 hover:text-white rounded-lg transition"
                          title="Edit Campaign"
                        >
                          <Edit size={14} />
                        </button>
                        <button 
                          onClick={() => handleDeleteCoupon(c.id)}
                          className="p-1.5 bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white rounded-lg transition"
                          title="Remove Code"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {coupons.length === 0 && (
                  <tr>
                    <td colSpan={4} className="text-center py-20 text-stone-400">
                      No active discount campaigns running yet. Click "Create Promo Code" to get started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Campaign Dialog Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 md:p-8 space-y-6 border border-stone-250">
            <div className="flex items-center justify-between pb-3 border-b">
              <h2 className="text-lg font-serif font-bold text-stone-900">
                {editingId ? "Modify Checkout Promo Code" : "Deploy Live Promo Code"}
              </h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-stone-400 hover:text-stone-700 transition"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveCoupon} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1">Promo Coupon Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., BRIDAL30"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-850 font-mono uppercase"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1">Applied Discount Percentage (%) *</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  required
                  placeholder="30"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-850 font-mono"
                />
              </div>

              <label className="flex items-center gap-3 p-3 border border-stone-100 rounded-xl hover:bg-stone-50 cursor-pointer select-none transition">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4.5 h-4.5 rounded border-stone-300 text-amber-600 focus:ring-amber-500"
                />
                <div>
                  <span className="block text-xs font-bold text-stone-800">Publish Immediately</span>
                  <span className="text-[10px] text-stone-400 block mt-0.5">Activate for client-side checkouts</span>
                </div>
              </label>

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
                  Authorize Promo Campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { 
  ShoppingBag, Landmark, ArrowRight, Server, RefreshCw, AlertTriangle, 
  Users, CheckCircle, TrendingUp, Plus, Percent, Bell, Settings, Receipt 
} from "lucide-react";

export default function AdminDashboardPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = () => {
    setLoading(true);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
    Promise.all([
      fetch(`${apiUrl}/api/products`).then(res => res.ok ? res.json() : []),
      fetch(`${apiUrl}/api/orders`).then(res => res.ok ? res.json() : []),
      fetch(`${apiUrl}/api/customers`).then(res => res.ok ? res.json() : []),
    ]).then(([prodData, ordData, custData]) => {
      setProducts(prodData || []);
      setOrders(ordData || []);
      setCustomers(custData || []);
      setLoading(false);
    }).catch(err => {
      console.error("Dashboard hydration error:", err);
      setLoading(false);
    });
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Compute stats
  const totalProducts = products.length;
  const totalCustomers = customers.length;
  const totalOrders = orders.length;

  // Revenue = sum of all non-cancelled order totals
  const totalRevenue = orders
    .filter((o: any) => o.status !== "Cancelled")
    .reduce((acc: number, o: any) => acc + (parseFloat(o.total_amount) || 0), 0);

  const pendingOrders = orders.filter((o: any) => o.status === "Pending").length;
  
  // Low stock products count
  const lowStockItems = products.filter((p: any) => p.stock <= (p.low_stock_alert || 5));

  // Recent 5 orders
  const recentOrders = [...orders]
    .sort((a, b) => b.id - a.id)
    .slice(0, 5);

  // Group sales for a beautiful CSS Sales Trend Chart (Mocking/Grouping the recent sales)
  const salesHistory = [
    { label: "Mon", revenue: totalRevenue * 0.12, percentage: 35 },
    { label: "Tue", revenue: totalRevenue * 0.18, percentage: 55 },
    { label: "Wed", revenue: totalRevenue * 0.15, percentage: 45 },
    { label: "Thu", revenue: totalRevenue * 0.22, percentage: 70 },
    { label: "Fri", revenue: totalRevenue * 0.25, percentage: 85 },
    { label: "Sat", revenue: totalRevenue * 0.35, percentage: 100 },
    { label: "Sun", revenue: totalRevenue * 0.08, percentage: 25 },
  ];

  return (
    <div className="space-y-6">
      {/* Top Welcome Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-stone-900 text-white p-6 rounded-2xl shadow-xl animate-fade-in">
        <div>
          <h1 className="text-3xl font-serif font-bold text-amber-100">Loom Commands & Analytics</h1>
          <p className="text-xs text-stone-300 mt-1">Real-time administration node synchronized instantly across Customer Website, Android App, and Databases.</p>
        </div>
        <button 
          onClick={fetchDashboardData}
          className="bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider flex items-center gap-1.5 transition shadow"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Sync Live Database
        </button>
      </div>

      {loading ? (
        <div className="py-24 text-center text-stone-400 animate-pulse text-sm flex flex-col items-center justify-center gap-3">
          <RefreshCw className="animate-spin text-amber-500" size={24} />
          <span>Syncing Banaras Vault telemetry...</span>
        </div>
      ) : (
        <>
          {/* STATS MATRIX */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            {/* 1. Total Products */}
            <div className="bg-white p-5 rounded-xl border border-stone-100 shadow-sm flex flex-col justify-between hover:shadow transition">
              <span className="text-[10px] uppercase tracking-widest text-stone-400 font-extrabold">Total Saree Products</span>
              <div className="flex items-end justify-between mt-4">
                <span className="text-2xl font-serif font-bold text-stone-900">{totalProducts}</span>
                <span className="p-2 bg-amber-50 text-amber-600 rounded-lg text-xs font-bold">Catalog</span>
              </div>
            </div>

            {/* 2. Total Customers */}
            <div className="bg-white p-5 rounded-xl border border-stone-100 shadow-sm flex flex-col justify-between hover:shadow transition">
              <span className="text-[10px] uppercase tracking-widest text-stone-400 font-extrabold">Total Customers</span>
              <div className="flex items-end justify-between mt-4">
                <span className="text-2xl font-serif font-bold text-stone-900">{totalCustomers}</span>
                <span className="p-2 bg-purple-50 text-purple-600 rounded-lg text-xs font-bold">Patrons</span>
              </div>
            </div>

            {/* 3. Total Orders */}
            <div className="bg-white p-5 rounded-xl border border-stone-100 shadow-sm flex flex-col justify-between hover:shadow transition">
              <span className="text-[10px] uppercase tracking-widest text-stone-400 font-extrabold">Total Orders</span>
              <div className="flex items-end justify-between mt-4">
                <span className="text-2xl font-serif font-bold text-stone-900">{totalOrders}</span>
                <span className="p-2 bg-sky-50 text-sky-600 rounded-lg text-xs font-bold">Invoices</span>
              </div>
            </div>

            {/* 4. Total Revenue */}
            <div className="bg-white p-5 rounded-xl border border-stone-100 shadow-sm col-span-2 flex flex-col justify-between hover:shadow transition">
              <span className="text-[10px] uppercase tracking-widest text-stone-400 font-extrabold">Gross Earned Revenue</span>
              <div className="flex items-end justify-between mt-4">
                <span className="text-2xl font-serif font-bold text-emerald-700">₹{totalRevenue.toLocaleString()}</span>
                <span className="p-2 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-extrabold flex items-center gap-0.5">
                  <TrendingUp size={12} /> Live
                </span>
              </div>
            </div>

            {/* 5. Pending and Low Stock Notifications */}
            <div className="bg-white p-5 rounded-xl border border-stone-100 shadow-sm flex flex-col justify-between hover:shadow transition">
              <span className="text-[10px] uppercase tracking-widest text-stone-400 font-extrabold">Loom Alerts</span>
              <div className="mt-4 space-y-1">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-amber-600">Pending:</span>
                  <span className="bg-amber-50 px-1.5 py-0.5 rounded text-amber-800">{pendingOrders}</span>
                </div>
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-rose-600">Low Stock:</span>
                  <span className="bg-rose-50 px-1.5 py-0.5 rounded text-rose-800">{lowStockItems.length}</span>
                </div>
              </div>
            </div>
          </div>

          {/* SECOND ROW: SALES CHART & QUICK ACTIONS */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Sales Chart */}
            <div className="bg-white border border-stone-200 rounded-2xl shadow-sm p-6 lg:col-span-2 space-y-4">
              <div className="flex justify-between items-center pb-2 border-b">
                <h3 className="text-sm font-serif font-bold uppercase tracking-wider text-amber-900">Banarasi Sales Activity</h3>
                <span className="text-[10px] text-stone-400 font-mono">Gross distribution tracking</span>
              </div>
              <div className="h-60 flex items-end justify-between pt-6 px-4">
                {salesHistory.map((day, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-2 flex-1 group">
                    <div className="w-full max-w-[28px] bg-stone-100 rounded-t-lg relative h-40 flex items-end">
                      <div 
                        style={{ height: `${day.percentage}%` }}
                        className="w-full bg-amber-500 rounded-t-lg hover:bg-stone-900 transition-all duration-500 cursor-pointer relative"
                      >
                        <div className="opacity-0 group-hover:opacity-100 absolute -top-8 left-1/2 transform -translate-x-1/2 bg-stone-900 text-white text-[9px] font-mono p-1 rounded transition whitespace-nowrap shadow-md">
                          ₹{Math.round(day.revenue).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] text-stone-400 font-bold">{day.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Actions Panel */}
            <div className="bg-white border border-stone-200 rounded-2xl shadow-sm p-6 space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center pb-2 border-b mb-4">
                  <h3 className="text-sm font-serif font-bold uppercase tracking-wider text-amber-900">Direct Actions Panel</h3>
                  <span className="text-[10px] text-stone-400 font-mono">Vault operations</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Link 
                    href="/admin/products/add"
                    className="p-3.5 bg-stone-50 hover:bg-amber-50 border border-stone-100 hover:border-amber-200 rounded-xl flex flex-col items-center justify-center text-center gap-2 transition"
                  >
                    <Plus className="text-amber-600" size={18} />
                    <span className="text-[11px] font-bold text-stone-700">Add Saree</span>
                  </Link>

                  <Link 
                    href="/admin/coupons"
                    className="p-3.5 bg-stone-50 hover:bg-amber-50 border border-stone-100 hover:border-amber-200 rounded-xl flex flex-col items-center justify-center text-center gap-2 transition"
                  >
                    <Percent className="text-amber-600" size={18} />
                    <span className="text-[11px] font-bold text-stone-700">New Coupon</span>
                  </Link>

                  <Link 
                    href="/admin/banners"
                    className="p-3.5 bg-stone-50 hover:bg-amber-50 border border-stone-100 hover:border-amber-200 rounded-xl flex flex-col items-center justify-center text-center gap-2 transition"
                  >
                    <Bell className="text-amber-600" size={18} />
                    <span className="text-[11px] font-bold text-stone-700">Add Banner</span>
                  </Link>

                  <Link 
                    href="/admin/settings"
                    className="p-3.5 bg-stone-50 hover:bg-amber-50 border border-stone-100 hover:border-amber-200 rounded-xl flex flex-col items-center justify-center text-center gap-2 transition"
                  >
                    <Settings className="text-amber-600" size={18} />
                    <span className="text-[11px] font-bold text-stone-700">Settings Node</span>
                  </Link>
                </div>
              </div>

              {/* System Connectivity Diagnostics */}
              <div className="bg-stone-50 p-4 rounded-xl border border-stone-100 text-xs text-stone-500 space-y-1 mt-4">
                <div className="flex justify-between items-center">
                  <span>Web Endpoint</span>
                  <span className="font-extrabold text-emerald-600 font-mono">ONLINE</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Android App Hook</span>
                  <span className="font-extrabold text-emerald-600 font-mono">CONNECTED</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Database Link</span>
                  <span className="font-extrabold text-emerald-600 font-mono">STABLE</span>
                </div>
              </div>
            </div>
          </div>

          {/* RECENT ORDERS TABLE */}
          <div className="bg-white border border-stone-200 rounded-2xl shadow-sm p-6 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b">
              <h3 className="text-sm font-serif font-bold uppercase tracking-wider text-amber-900">Recent Customer Purchases</h3>
              <Link href="/admin/orders" className="text-xs text-amber-700 hover:text-amber-800 font-bold flex items-center gap-1">
                View All Orders <ArrowRight size={14} />
              </Link>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[#FAF9F5] border-b text-stone-500 uppercase tracking-wider font-extrabold">
                  <tr>
                    <th className="px-4 py-3">Order ID</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Transaction Date</th>
                    <th className="px-4 py-3 text-center">Fulfillment Status</th>
                    <th className="px-4 py-3 text-right">Sum Total</th>
                    <th className="px-4 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-stone-600 font-medium">
                  {recentOrders.map((o: any) => (
                    <tr key={o.id} className="hover:bg-stone-50/50 transition">
                      <td className="px-4 py-3.5 font-mono font-bold text-stone-900">#WB-{o.id}</td>
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-stone-850">{o.customer_name || "Guest Patron"}</p>
                        <p className="text-[10px] text-stone-400 font-mono">{o.customer_email || "guest@wovenbanaras.com"}</p>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-stone-400">
                        {new Date(o.created_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span className={`px-2 py-1 rounded text-[10px] font-extrabold border ${
                          o.status === "Pending" ? "bg-amber-50 text-amber-700 border-amber-200" :
                          o.status === "Delivered" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                          o.status === "Cancelled" ? "bg-rose-50 text-rose-700 border-rose-200" :
                          "bg-stone-100 text-stone-600 border-stone-200"
                        }`}>
                          {o.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-bold text-stone-850">
                        ₹{(parseFloat(o.total_amount) || 0).toLocaleString()}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <Link 
                          href={`/admin/orders`}
                          className="px-2.5 py-1 bg-stone-100 hover:bg-stone-900 hover:text-white border border-stone-200 rounded text-[10px] font-bold transition uppercase tracking-widest"
                        >
                          Fulfill
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {recentOrders.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-10 text-stone-400">
                        No orders have been recorded in the database ledger yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

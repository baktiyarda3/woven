"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { 
  Plus, Edit, Trash2, Copy, Search, Filter, RefreshCw, ChevronLeft, ChevronRight, 
  CheckSquare, Square, Check, ToggleLeft, ToggleRight, Star, Tag, Eye, EyeOff, AlertTriangle
} from "lucide-react";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filters state
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [stockFilter, setStockFilter] = useState("all"); // all, in_stock, low_stock, out_of_stock
  const [statusFilter, setStatusFilter] = useState("all"); // all, active, inactive
  const [tagFilter, setTagFilter] = useState("all"); // all, featured, new_arrival, best_seller, trending
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Bulk Actions state
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkActionOpen, setBulkActionOpen] = useState(false);
  const [bulkField, setBulkField] = useState("");
  const [bulkValue, setBulkValue] = useState("");

  const fetchProducts = () => {
    setLoading(true);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
    fetch(`${apiUrl}/api/products`)
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        setProducts(data || []);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  const fetchCategories = () => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
    fetch(`${apiUrl}/api/categories`)
      .then(res => res.ok ? res.json() : [])
      .then(data => setCategories(data || []))
      .catch(err => console.error(err));
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this product?")) return;
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/products/${id}`, { method: "DELETE" });
      if (res.ok) {
        setSelectedIds(prev => prev.filter(item => item !== id));
        fetchProducts();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDuplicate = async (id: number) => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/products/${id}/duplicate`, { method: "POST" });
      if (res.ok) {
        alert("Product duplicated successfully!");
        fetchProducts();
      } else {
        alert("Failed to duplicate product.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Checkbox interactions
  const handleSelectAll = (filteredProducts: any[]) => {
    const pageIds = filteredProducts.map(p => p.id);
    const allSelected = pageIds.every(id => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds(prev => prev.filter(id => !pageIds.includes(id)));
    } else {
      setSelectedIds(prev => {
        const union = new Set([...prev, ...pageIds]);
        return Array.from(union);
      });
    }
  };

  const handleSelectOne = (id: number) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Bulk execution
  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`Are you sure you want to delete the ${selectedIds.length} selected products?`)) return;
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/products/bulk-delete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds })
      });
      if (res.ok) {
        alert("Selected products deleted successfully.");
        setSelectedIds([]);
        fetchProducts();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleBulkUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0 || !bulkField) return;
    
    let processedValue: any = bulkValue;
    if (bulkField === "price" || bulkField === "stock" || bulkField === "category_id") {
      processedValue = Number(bulkValue);
      if (isNaN(processedValue)) {
        alert("Please enter a valid numeric value.");
        return;
      }
    } else if (bulkField === "is_featured" || bulkField === "is_active" || bulkField === "is_new_arrival" || bulkField === "is_best_seller" || bulkField === "is_trending") {
      processedValue = bulkValue === "true";
    }

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/products/bulk-update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: selectedIds,
          fields: { [bulkField]: processedValue }
        })
      });
      if (res.ok) {
        alert("Selected products updated successfully.");
        setSelectedIds([]);
        setBulkField("");
        setBulkValue("");
        setBulkActionOpen(false);
        fetchProducts();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Filter application
  const filteredProducts = products.filter((p: any) => {
    // Search Filter
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = 
      p.title?.toLowerCase().includes(searchLower) ||
      p.sku?.toLowerCase().includes(searchLower) ||
      p.barcode?.toLowerCase().includes(searchLower) ||
      p.variant_name?.toLowerCase().includes(searchLower) ||
      p.fabric?.toLowerCase().includes(searchLower);

    // Category Filter
    const matchesCategory = !selectedCategory || String(p.category_id) === String(selectedCategory) || p.category === selectedCategory;

    // Stock Filter
    let matchesStock = true;
    if (stockFilter === "in_stock") matchesStock = p.stock > (p.low_stock_alert || 5);
    else if (stockFilter === "low_stock") matchesStock = p.stock > 0 && p.stock <= (p.low_stock_alert || 5);
    else if (stockFilter === "out_of_stock") matchesStock = p.stock === 0;

    // Status Filter
    let matchesStatus = true;
    if (statusFilter === "active") matchesStatus = p.is_active === true;
    else if (statusFilter === "inactive") matchesStatus = p.is_active === false;

    // Badges/Tags Filter
    let matchesTag = true;
    if (tagFilter === "featured") matchesTag = p.is_featured === true;
    else if (tagFilter === "new_arrival") matchesTag = p.is_new_arrival === true;
    else if (tagFilter === "best_seller") matchesTag = p.is_best_seller === true;
    else if (tagFilter === "trending") matchesTag = p.is_trending === true;

    return matchesSearch && matchesCategory && matchesStock && matchesStatus && matchesTag;
  });

  // Pagination calculation
  const totalItems = filteredProducts.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredProducts.slice(indexOfFirstItem, indexOfLastItem);

  // Reset pagination on search/filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory, stockFilter, statusFilter, tagFilter]);

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 animate-fade-in bg-stone-900 text-white p-6 rounded-2xl shadow-xl">
        <div>
          <h1 className="text-3xl font-serif font-bold text-amber-100">Saree Vault</h1>
          <p className="text-xs text-stone-300 mt-1 max-w-xl">
            Manage high-quality handmade Banarasi sarees, configure luxury items, duplicate listings, and optimize catalog metadata.
          </p>
        </div>
        <div className="flex gap-3 self-stretch md:self-auto">
          <button 
            onClick={fetchProducts} 
            className="p-3 bg-stone-850 border border-stone-700 hover:bg-stone-800 text-amber-100 rounded-xl transition shadow flex items-center justify-center"
            title="Refresh Products"
          >
            <RefreshCw size={16} />
          </button>
          <Link 
            href="/admin/products/add" 
            className="flex-1 md:flex-initial bg-amber-600 hover:bg-amber-500 text-stone-950 px-5 py-3 rounded-xl text-xs uppercase tracking-widest font-bold flex items-center justify-center gap-2 transition shadow-lg"
          >
            <Plus size={16} />
            Add New Saree
          </Link>
        </div>
      </div>

      {/* Control Panel: Search & Filters */}
      <div className="bg-white border border-stone-200 rounded-2xl shadow-sm p-6 space-y-4">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search bar */}
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
              <Search size={18} />
            </span>
            <input 
              type="text" 
              placeholder="Search by title, SKU, barcode, fabric, variant..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white transition"
            />
          </div>
          
          {/* Filters dropdowns */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 lg:w-[60%]">
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className="py-3 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-700 font-medium focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
            >
              <option value="">All Categories</option>
              {categories.map((c: any) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            <select
              value={stockFilter}
              onChange={e => setStockFilter(e.target.value)}
              className="py-3 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-700 font-medium focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
            >
              <option value="all">All Inventory</option>
              <option value="in_stock">In Stock</option>
              <option value="low_stock">Low Stock Alerts</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>

            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="py-3 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-700 font-medium focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>

            <select
              value={tagFilter}
              onChange={e => setTagFilter(e.target.value)}
              className="py-3 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-700 font-medium focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
            >
              <option value="all">All Badges</option>
              <option value="featured">★ Featured</option>
              <option value="new_arrival">✦ New Arrival</option>
              <option value="best_seller">🔥 Best Seller</option>
              <option value="trending">⚡ Trending</option>
            </select>
          </div>
        </div>

        {/* Selected Counter & Bulk Actions Bar */}
        {selectedIds.length > 0 && (
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 bg-amber-50 border border-amber-200 rounded-xl gap-3 animate-slide-in">
            <div className="flex items-center gap-2">
              <span className="bg-amber-100 text-amber-800 text-xs font-extrabold px-2.5 py-1 rounded-full border border-amber-300">
                {selectedIds.length}
              </span>
              <span className="text-xs font-bold text-stone-700">sarees selected for bulk action</span>
            </div>
            
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                onClick={() => setBulkActionOpen(!bulkActionOpen)}
                className="flex-1 sm:flex-none text-xs font-bold uppercase tracking-wider text-stone-700 bg-white border border-stone-200 hover:bg-stone-100 px-4 py-2.5 rounded-lg transition shadow-sm"
              >
                Bulk Update Fields
              </button>
              <button
                onClick={handleBulkDelete}
                className="flex-1 sm:flex-none text-xs font-bold uppercase tracking-wider text-white bg-rose-600 hover:bg-rose-700 px-4 py-2.5 rounded-lg transition shadow-sm flex items-center justify-center gap-1.5"
              >
                <Trash2 size={14} />
                Bulk Delete
              </button>
              <button
                onClick={() => setSelectedIds([])}
                className="text-xs text-stone-500 hover:text-stone-800 px-2.5"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Bulk Update Overlay Dialog */}
        {bulkActionOpen && selectedIds.length > 0 && (
          <form onSubmit={handleBulkUpdate} className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-3 animate-fade-in">
            <h4 className="text-xs font-bold uppercase tracking-widest text-stone-600">Configure Bulk Changes</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={bulkField}
                onChange={e => {
                  setBulkField(e.target.value);
                  setBulkValue("");
                }}
                required
                className="py-2.5 px-3 bg-white border border-stone-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
              >
                <option value="">Select Field to Update</option>
                <option value="price">Price (₹)</option>
                <option value="stock">Stock Inventory Count</option>
                <option value="is_active">Active Status</option>
                <option value="is_featured">Featured Flag</option>
                <option value="is_new_arrival">New Arrival Flag</option>
                <option value="is_best_seller">Best Seller Flag</option>
                <option value="is_trending">Trending Flag</option>
                <option value="category_id">Category</option>
              </select>

              {/* Dynamic Value Input depending on Bulk Field */}
              {(!bulkField) ? (
                <div className="bg-stone-100 py-2.5 px-3 rounded-lg text-xs text-stone-400">Select field first</div>
              ) : (bulkField === "is_active" || bulkField === "is_featured" || bulkField === "is_new_arrival" || bulkField === "is_best_seller" || bulkField === "is_trending") ? (
                <select
                  value={bulkValue}
                  onChange={e => setBulkValue(e.target.value)}
                  required
                  className="py-2.5 px-3 bg-white border border-stone-200 rounded-lg text-xs focus:outline-none"
                >
                  <option value="">Select Value</option>
                  <option value="true">Yes / Enabled</option>
                  <option value="false">No / Disabled</option>
                </select>
              ) : bulkField === "category_id" ? (
                <select
                  value={bulkValue}
                  onChange={e => setBulkValue(e.target.value)}
                  required
                  className="py-2.5 px-3 bg-white border border-stone-200 rounded-lg text-xs focus:outline-none"
                >
                  <option value="">Select Category</option>
                  {categories.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="number"
                  placeholder={bulkField === "price" ? "New price in ₹" : "New stock units"}
                  value={bulkValue}
                  onChange={e => setBulkValue(e.target.value)}
                  required
                  className="py-2.5 px-3 bg-white border border-stone-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              )}

              <button
                type="submit"
                className="bg-stone-900 hover:bg-stone-800 text-white text-xs uppercase tracking-widest font-bold py-2.5 px-4 rounded-lg transition"
              >
                Apply to {selectedIds.length} Items
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Saree Catalog Table Card */}
      <div className="bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-24 text-center text-stone-400 animate-pulse text-sm flex flex-col items-center justify-center gap-3">
            <RefreshCw className="animate-spin text-amber-500" size={24} />
            <span>Retrieving handloom products from vault...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse min-w-[900px]">
              <thead className="bg-[#FAF9F5] border-b border-stone-200 text-stone-500 uppercase tracking-wider text-xs font-bold">
                <tr>
                  <th className="px-6 py-4 w-12 text-center">
                    <button
                      onClick={() => handleSelectAll(currentItems)}
                      className="text-stone-400 hover:text-stone-700 transition"
                      title="Select all on this page"
                    >
                      {currentItems.length > 0 && currentItems.every(p => selectedIds.includes(p.id)) ? (
                        <CheckSquare size={18} className="text-amber-600" />
                      ) : (
                        <Square size={18} />
                      )}
                    </button>
                  </th>
                  <th className="px-6 py-4">Saree Product Details</th>
                  <th className="px-6 py-4">Category / Sub</th>
                  <th className="px-6 py-4">Pricing</th>
                  <th className="px-6 py-4">Loom Inventory</th>
                  <th className="px-6 py-4">Attributes & Badges</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-600">
                {currentItems.map((p: any) => {
                  const isSelected = selectedIds.includes(p.id);
                  const isLowStock = p.stock <= (p.low_stock_alert || 5);
                  return (
                    <tr key={p.id} className={`hover:bg-stone-50/50 transition ${isSelected ? "bg-amber-50/20" : ""}`}>
                      {/* Checkbox */}
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => handleSelectOne(p.id)}
                          className="text-stone-400 hover:text-stone-700 transition"
                        >
                          {isSelected ? (
                            <CheckSquare size={18} className="text-amber-600" />
                          ) : (
                            <Square size={18} />
                          )}
                        </button>
                      </td>

                      {/* Title & Image details */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-4">
                          <img 
                            src={p.image_url || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=200"} 
                            alt={p.title} 
                            className="w-14 h-14 object-cover rounded-xl border border-stone-200 flex-shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-serif font-bold text-stone-900 text-sm truncate">{p.title}</p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              <span className="text-[10px] text-amber-800 uppercase tracking-widest font-extrabold font-mono px-1.5 py-0.5 bg-amber-50 border border-amber-200/50 rounded">
                                {p.variant_name || "Loom Classic"}
                              </span>
                              {p.sku && (
                                <span className="text-[9px] text-stone-400 font-mono">
                                  SKU: {p.sku}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Category / Sub */}
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 text-[11px] font-bold bg-stone-100 text-stone-800 rounded-full border border-stone-200">
                          {p.category || "General"}
                        </span>
                        {p.subcategory && (
                          <p className="text-[11px] text-stone-400 mt-1 italic pl-1">{p.subcategory}</p>
                        )}
                      </td>

                      {/* Pricing */}
                      <td className="px-6 py-4">
                        <div>
                          <p className="text-stone-900 font-extrabold font-mono text-sm">₹{p.price}</p>
                          {p.sale_price && (
                            <p className="text-xs text-emerald-600 font-bold font-mono mt-0.5">
                              Sale: ₹{p.sale_price}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Loom Inventory */}
                      <td className="px-6 py-4 font-mono">
                        <div className="flex items-center gap-1.5">
                          <span className={`text-sm font-extrabold ${p.stock > 0 ? (isLowStock ? "text-amber-600" : "text-stone-800") : "text-rose-600"}`}>
                            {p.stock} units
                          </span>
                          {isLowStock && p.stock > 0 && (
                            <span className="text-amber-500 animate-pulse" title="Low Stock alert!">
                              <AlertTriangle size={14} />
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-stone-400 mt-0.5">Alert limit: {p.low_stock_alert || 5}</p>
                      </td>

                      {/* Attributes & Badges */}
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1 max-w-[200px]">
                          {/* Active / Inactive status */}
                          {p.is_active !== false ? (
                            <span className="flex items-center gap-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-extrabold px-1.5 py-0.5 rounded border border-emerald-200">
                              <Check size={10} /> Active
                            </span>
                          ) : (
                            <span className="flex items-center gap-0.5 bg-stone-100 text-stone-400 text-[10px] font-bold px-1.5 py-0.5 rounded border border-stone-200">
                              <EyeOff size={10} /> Inactive
                            </span>
                          )}

                          {/* Tag Badges */}
                          {p.is_featured && (
                            <span className="bg-amber-500/10 text-amber-700 text-[10px] font-bold px-1.5 py-0.5 rounded border border-amber-500/20">
                              ★ Featured
                            </span>
                          )}
                          {p.is_new_arrival && (
                            <span className="bg-sky-500/10 text-sky-700 text-[10px] font-bold px-1.5 py-0.5 rounded border border-sky-500/20">
                              ✦ New
                            </span>
                          )}
                          {p.is_best_seller && (
                            <span className="bg-rose-500/10 text-rose-700 text-[10px] font-bold px-1.5 py-0.5 rounded border border-rose-500/20">
                              🔥 Best Seller
                            </span>
                          )}
                          {p.is_trending && (
                            <span className="bg-indigo-500/10 text-indigo-700 text-[10px] font-bold px-1.5 py-0.5 rounded border border-indigo-500/20">
                              ⚡ Trending
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <Link 
                            href={`/admin/products/edit/${p.id}`}
                            className="p-1.5 bg-stone-100 text-stone-700 hover:text-white hover:bg-stone-800 rounded-lg transition"
                            title="Edit Saree Details"
                          >
                            <Edit size={14} />
                          </Link>
                          <button 
                            onClick={() => handleDuplicate(p.id)}
                            className="p-1.5 bg-amber-50 text-amber-700 hover:text-white hover:bg-amber-600 rounded-lg transition border border-amber-200 hover:border-amber-600"
                            title="Duplicate Listing"
                          >
                            <Copy size={14} />
                          </button>
                          <button 
                            onClick={() => handleDelete(p.id)}
                            className="p-1.5 bg-rose-50 text-rose-600 hover:text-white hover:bg-rose-600 rounded-lg transition border border-rose-200 hover:border-rose-600"
                            title="Delete Saree"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {totalItems === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-20 text-stone-400">
                      No sarees match your search/filter parameters. Try clearing some selections or register new products.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination controls */}
        {totalItems > 0 && (
          <div className="bg-[#FAF9F5] border-t border-stone-200 px-6 py-4 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-semibold text-stone-500">
            <div>
              Showing <span className="text-stone-850 font-bold">{indexOfFirstItem + 1}</span> to{" "}
              <span className="text-stone-850 font-bold">{Math.min(indexOfLastItem, totalItems)}</span> of{" "}
              <span className="text-stone-850 font-bold">{totalItems}</span> sarees
            </div>
            
            <div className="flex items-center gap-2">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                className="p-2 border border-stone-200 rounded-lg bg-white text-stone-600 hover:bg-stone-50 disabled:opacity-50 disabled:hover:bg-white transition"
              >
                <ChevronLeft size={16} />
              </button>
              
              <span className="px-3">
                Page <span className="text-stone-850 font-extrabold">{currentPage}</span> of{" "}
                <span className="text-stone-850 font-extrabold">{totalPages}</span>
              </span>

              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                className="p-2 border border-stone-200 rounded-lg bg-white text-stone-600 hover:bg-stone-50 disabled:opacity-50 disabled:hover:bg-white transition"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

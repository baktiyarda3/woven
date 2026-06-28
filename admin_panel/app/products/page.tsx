"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Search, Filter, SlidersHorizontal, ShoppingBag, Heart } from "lucide-react";

function CatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const catParam = searchParams.get("category");

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(catParam || "all");
  const [sortBy, setSortBy] = useState("newest"); // newest, price-asc, price-desc
  const [wishlistItems, setWishlistItems] = useState<any[]>([]);

  useEffect(() => {
    try {
      const list = JSON.parse(localStorage.getItem("woven_wishlist") || "[]");
      setWishlistItems(list);
    } catch (err) {
      setWishlistItems([]);
    }
  }, []);

  const handleToggleWishlist = (prod: any) => {
    try {
      const list = JSON.parse(localStorage.getItem("woven_wishlist") || "[]");
      const exists = list.some((item: any) => item.id === prod.id);
      let updated;
      if (exists) {
        updated = list.filter((item: any) => item.id !== prod.id);
      } else {
        list.push({
          id: prod.id,
          title: prod.title,
          price: prod.price,
          image_url: prod.image_url,
          variant_name: prod.variant_name,
          fabric: prod.fabric
        });
        updated = list;
      }
      setWishlistItems(updated);
      localStorage.setItem("woven_wishlist", JSON.stringify(updated));
      if ((window as any).refreshWishlistCount) {
        (window as any).refreshWishlistCount();
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    setSelectedCategory(catParam || "all");
  }, [catParam]);

  useEffect(() => {
    setLoading(true);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
    Promise.all([
      fetch(`${apiUrl}/api/products`).then(res => res.ok ? res.json() : []),
      fetch(`${apiUrl}/api/categories`).then(res => res.ok ? res.json() : [])
    ]).then(([prodData, catData]) => {
      setProducts(prodData || []);
      setCategories(catData || []);
      setLoading(false);
    }).catch(err => {
      console.error(err);
      setLoading(false);
    });
  }, []);

  // Filter and sort items based on dynamic criteria
  const filteredProducts = products.filter((p: any) => {
    const matchesSearch = p.title?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.variant_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          p.fabric?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = selectedCategory === "all" || p.category_id?.toString() === selectedCategory;
    
    return matchesSearch && matchesCategory;
  }).sort((a: any, b: any) => {
    if (sortBy === "price-asc") {
      return parseFloat(a.price) - parseFloat(b.price);
    }
    if (sortBy === "price-desc") {
      return parseFloat(b.price) - parseFloat(a.price);
    }
    // newest
    return b.id - a.id;
  });

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 pb-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-stone-850">Explore Sacred Sarees</h1>
          <p className="text-stone-400 text-xs tracking-wider uppercase mt-1">Authentic handloom items straight from native loom pits</p>
        </div>

        {/* Search Input Bar */}
        <div className="relative w-full md:w-80">
          <span className="absolute left-3 top-3 text-stone-400">
            <Search size={18} />
          </span>
          <input
            type="text"
            placeholder="Search silk, weave types, zari craftsmanship..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs border border-amber-900/10 rounded-lg focus:outline-none focus:border-amber-500 bg-white"
          />
        </div>
      </div>

      {/* Catalog Filters Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Category Pill Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setSelectedCategory("all");
              router.push("/products");
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition ${selectedCategory === "all" ? "bg-[#B38F00] text-white shadow" : "bg-white text-stone-605 hover:bg-stone-100 border border-stone-200/60"}`}
          >
            All Looms
          </button>
          {categories.map((c: any) => (
            <button
              key={c.id}
              onClick={() => {
                setSelectedCategory(c.id.toString());
                router.push(`/products?category=${c.id}`);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition ${selectedCategory === c.id.toString() ? "bg-[#B38F00] text-white shadow" : "bg-white text-stone-605 hover:bg-stone-100 border border-stone-200/60"}`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Sorting Dropdown */}
        <div className="flex items-center gap-2 text-xs">
          <SlidersHorizontal size={14} className="text-stone-400" />
          <span className="text-stone-500 uppercase tracking-widest font-semibold">Sort By</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-white border text-xs px-3 py-1.5 rounded-lg focus:outline-none focus:border-amber-500 font-semibold text-stone-700 cursor-pointer"
          >
            <option value="newest">Loom Additions (Newest)</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Saree Grid */}
      {loading ? (
        <div className="py-24 text-center text-stone-450 animate-pulse text-sm">Warping silk threads, fetching catalog...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
          {filteredProducts.map((p: any) => (
            <div 
              key={p.id} 
              className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition duration-300"
            >
              <div className="relative h-80 bg-stone-50 overflow-hidden">
                <img 
                  src={p.image_url || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=400"} 
                  alt={p.title} 
                  className="w-full h-full object-cover hover:scale-105 transition duration-500" 
                />

                {/* Heart/Wishlist Toggle Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleToggleWishlist(p);
                  }}
                  className="absolute top-3 right-3 p-2 bg-white/95 text-stone-550 hover:text-red-500 rounded-full shadow-sm border border-stone-100/60 transition z-10"
                  title="Save to Wishlist"
                >
                  <Heart size={13} className={wishlistItems.some((item: any) => item.id === p.id) ? "fill-red-500 text-red-500" : ""} />
                </button>
                
                {p.stock === 0 && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <span className="px-4 py-2 bg-stone-900 text-white font-sans text-xs font-extrabold uppercase tracking-widest rounded-lg">
                      Out of Stock
                    </span>
                  </div>
                )}
                {p.stock > 0 && p.stock <= 2 && (
                  <div className="absolute bottom-3 left-3">
                    <span className="px-2.5 py-1 bg-red-100 border border-red-200 text-red-700 font-sans text-[9px] font-bold uppercase tracking-wider rounded-md">
                      Only {p.stock} Left!
                    </span>
                  </div>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="font-serif font-bold text-stone-850 text-base mb-1 line-clamp-1">{p.title}</h3>
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] uppercase font-bold text-[#B38F00] tracking-widest">{p.variant_name || "Handloom Classics"}</p>
                    <span className="text-[10px] text-stone-400 font-medium italic">{p.fabric || "Pure Silk"}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-stone-105 pt-3">
                  <span className="font-mono text-[#B38F00] font-bold text-md">₹{parseFloat(p.price).toLocaleString('en-IN')}</span>
                  <Link 
                    href={`/products/${p.id}`}
                    className="px-4 py-2 bg-stone-900 hover:bg-[#B38F00] text-white text-[10px] font-bold uppercase tracking-widest rounded-md transition inline-flex items-center gap-1"
                  >
                    Inspect Details
                  </Link>
                </div>
              </div>
            </div>
          ))}

          {filteredProducts.length === 0 && (
            <div className="col-span-1 sm:col-span-2 md:col-span-4 bg-white border rounded-2xl p-20 text-center text-stone-400 font-serif">
               No sarees match your filter. Try adjusting terms.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function CustomerProductsPage() {
  return (
    <Suspense fallback={<div className="py-24 text-center">Loading Saree Catalog...</div>}>
      <CatalogContent />
    </Suspense>
  );
}

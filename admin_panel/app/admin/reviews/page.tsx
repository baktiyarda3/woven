"use client";

import { useEffect, useState } from "react";
import { Star, Trash2, Search, Filter, RefreshCw, MessageSquare } from "lucide-react";

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [ratingFilter, setRatingFilter] = useState<string>("All");

  const fetchReviews = () => {
    setLoading(true);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
    fetch(`${apiUrl}/api/reviews`)
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        setReviews(data || []);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const handleDeleteReview = async (id: number) => {
    if (!confirm("Are you sure you want to delete this customer review?")) return;
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/reviews/${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        fetchReviews();
      } else {
        alert("Failed to delete review.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Filter reviews
  const filteredReviews = reviews.filter((r: any) => {
    const matchQuery = 
      (r.product_title || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.customer_name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.comment || "").toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchRating = ratingFilter === "All" || r.rating?.toString() === ratingFilter;

    return matchQuery && matchRating;
  });

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-stone-900 text-white p-6 rounded-2xl shadow-xl">
        <div>
          <h1 className="text-3xl font-serif font-bold text-amber-100">Reviews & Feedback Audit</h1>
          <p className="text-xs text-stone-300 mt-1 max-w-xl">
            Audit customer product reviews, aggregate five-star ratings, and delete spam comments to maintain pristine presentation.
          </p>
        </div>
        <button 
          onClick={fetchReviews}
          className="bg-stone-800 border border-stone-700 hover:bg-stone-750 text-amber-100 px-4 py-2.5 rounded-xl text-xs uppercase tracking-widest font-extrabold flex items-center justify-center gap-2 transition shadow"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Sync Feedback
        </button>
      </div>

      {/* Control panel */}
      <div className="bg-white border border-stone-200 rounded-2xl shadow-sm p-4 flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Search Input */}
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-stone-400" size={16} />
          <input
            type="text"
            placeholder="Search reviews by customer, product, comment..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-xs border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-800"
          />
        </div>

        {/* Rating Filters */}
        <div className="flex gap-2 items-center w-full md:w-auto">
          <span className="text-[10px] uppercase font-bold text-stone-400 font-sans tracking-wider hidden lg:inline">Filter Rating:</span>
          {["All", "5", "4", "3", "2", "1"].map((star) => (
            <button
              key={star}
              onClick={() => setRatingFilter(star)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition select-none flex items-center gap-1 ${
                ratingFilter === star
                  ? "bg-stone-900 text-white border border-stone-900"
                  : "bg-stone-50 text-stone-500 hover:bg-stone-100 border border-stone-200/60"
              }`}
            >
              <span>{star}</span>
              {star !== "All" && <Star size={11} fill="currentColor" />}
            </button>
          ))}
        </div>
      </div>

      {/* Reviews Table */}
      <div className="bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-24 text-center text-stone-400 animate-pulse text-sm flex flex-col items-center justify-center gap-3">
            <RefreshCw className="animate-spin text-amber-500" size={24} />
            <span>Retrieving customer opinions...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#FAF9F5] border-b border-stone-200 text-stone-500 uppercase tracking-wider font-bold">
                <tr>
                  <th className="px-6 py-4">Saree Product</th>
                  <th className="px-6 py-4">Patron Name</th>
                  <th className="px-6 py-4">Star Rating</th>
                  <th className="px-6 py-4">Fulfillment Comment</th>
                  <th className="px-6 py-4 text-center">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-600 font-medium">
                {filteredReviews.map((r: any) => (
                  <tr key={r.id} className="hover:bg-stone-50/50 transition">
                    {/* Product */}
                    <td className="px-6 py-4">
                      <div className="font-serif font-bold text-stone-900 text-sm">
                        {r.product_title || `Saree (ID: ${r.product_id})`}
                      </div>
                      <span className="text-[10px] text-stone-400 font-mono block mt-0.5">Product ID: #{r.product_id}</span>
                    </td>

                    {/* Customer */}
                    <td className="px-6 py-4">
                      <div className="font-bold text-stone-800">{r.customer_name || "Anonymous Buyer"}</div>
                      <span className="text-[10px] text-stone-400 font-mono block mt-0.5 select-all">{r.customer_email || "no-email@wovenbanaras.com"}</span>
                    </td>

                    {/* Star Rating */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-0.5 text-amber-500">
                        {[...Array(5)].map((_, i) => (
                          <Star 
                            key={i} 
                            size={12} 
                            fill={i < (r.rating || 5) ? "currentColor" : "none"} 
                            className={i < (r.rating || 5) ? "text-amber-500" : "text-stone-200"} 
                          />
                        ))}
                      </div>
                    </td>

                    {/* Comment text */}
                    <td className="px-6 py-4 max-w-sm">
                      <p className="text-xs font-serif text-stone-700 italic leading-relaxed">
                        "{r.comment || "No written opinion submitted."}"
                      </p>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-center">
                      <button 
                        onClick={() => handleDeleteReview(r.id)}
                        className="p-1.5 bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white rounded-lg transition"
                        title="Remove Comment"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredReviews.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center py-20 text-stone-400">
                      No customer reviews found matching criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/router";
import { 
  ArrowLeft, 
  ShoppingCart, 
  Star, 
  ShieldCheck, 
  Award, 
  Sparkles, 
  CheckCircle, 
  MessageSquare,
  Plus,
  Minus,
  Heart
} from "lucide-react";

export default function CustomerProductDetailPage() {
  const params = useParams();
  const router = useRouter();

  const [product, setProduct] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [isInWishlist, setIsInWishlist] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Check if product in wishlist on load
  useEffect(() => {
    if (product) {
      try {
        const list = JSON.parse(localStorage.getItem("woven_wishlist") || "[]");
        setIsInWishlist(list.some((item: any) => item.id === product.id));
      } catch (err) {
        setIsInWishlist(false);
      }
    }
  }, [product]);

  const handleToggleWishlist = () => {
    if (!product) return;
    try {
      const list = JSON.parse(localStorage.getItem("woven_wishlist") || "[]");
      const exists = list.some((item: any) => item.id === product.id);
      let updated;
      if (exists) {
        updated = list.filter((item: any) => item.id !== product.id);
        setIsInWishlist(false);
      } else {
        list.push({
          id: product.id,
          title: product.title,
          price: product.price,
          image_url: product.image_url,
          variant_name: product.variant_name,
          fabric: product.fabric
        });
        updated = list;
        setIsInWishlist(true);
      }
      localStorage.setItem("woven_wishlist", JSON.stringify(updated));
      if ((window as any).refreshWishlistCount) {
        (window as any).refreshWishlistCount();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Review states
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [reviewerEmail, setReviewerEmail] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState(false);
  const [reviewError, setReviewError] = useState("");

  const fetchProductAndReviews = () => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
    setLoading(true);
    
    Promise.all([
      fetch(`${apiUrl}/api/products/${params.id}`).then(res => res.ok ? res.json() : null),
      fetch(`${apiUrl}/api/reviews/product/${params.id}`).then(res => res.ok ? res.json() : [])
    ]).then(([prodData, revData]) => {
      setProduct(prodData);
      setReviews(revData || []);
      setLoading(false);
    }).catch(err => {
      console.error(err);
      setLoading(false);
    });
  };

  useEffect(() => {
    fetchProductAndReviews();
  }, [params.id]);

  const handleAddToCart = () => {
    if (!product) return;
    try {
      const cart = JSON.parse(localStorage.getItem("woven_cart") || "[]");
      const existingIndex = cart.findIndex((item: any) => item.id === product.id);

      if (existingIndex !== -1) {
        cart[existingIndex].quantity = (cart[existingIndex].quantity || 1) + quantity;
      } else {
        cart.push({
          id: product.id,
          title: product.title,
          price: product.price,
          image_url: product.image_url,
          variant_name: product.variant_name,
          fabric: product.fabric,
          quantity: quantity
        });
      }

      localStorage.setItem("woven_cart", JSON.stringify(cart));
      
      // Update global header cart count
      if ((window as any).refreshCartCount) {
        (window as any).refreshCartCount();
      }

      router.push("/cart");
    } catch (err) {
      console.error("Cart error", err);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError("");
    setReviewSuccess(false);

    if (!reviewerName || !reviewerEmail || !comment) {
      setReviewError("Please fill out all fields.");
      return;
    }

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      
      // 1. Create OR fetch customer from backend PostgreSQL database
      const customerRes = await fetch(`${apiUrl}/api/customers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: reviewerName, email: reviewerEmail, phone: "" })
      });
      
      let customerId;
      if (customerRes.status === 201 || customerRes.status === 200) {
        const custData = await customerRes.json();
        customerId = custData.id;
      } else {
        // Fallback: If email exists, find match or use a baseline ID
        const listRes = await fetch(`${apiUrl}/api/customers`);
        const listCustomers = await listRes.json();
        const match = listCustomers.find((c: any) => c.email.toLowerCase() === reviewerEmail.toLowerCase());
        customerId = match ? match.id : 1;
      }

      // 2. Insert Review rating record
      const reviewRes = await fetch(`${apiUrl}/api/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: parseInt(params.id as string),
          customer_id: customerId,
          rating,
          comment
        })
      });

      if (reviewRes.ok) {
        setReviewSuccess(true);
        setComment("");
        setReviewerName("");
        setReviewerEmail("");
        // Reload all reviews to display the submitted entry
        fetchProductAndReviews();
      } else {
        setReviewError("Could not submit feedback. Try again.");
      }
    } catch (err) {
      console.error(err);
      setReviewError("Network failure submitting review feedback.");
    }
  };

  if (loading) {
    return <div className="py-24 text-center text-stone-400 font-serif">Unreeling saree measurements from vault...</div>;
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-20 text-center space-y-4">
        <h2 className="text-2xl font-serif font-bold text-stone-800">Loom listing not found</h2>
        <p className="text-stone-500">The saree you're trying to inspect does not exist in our active archives.</p>
        <button onClick={() => router.push("/products")} className="px-6 py-2.5 bg-stone-900 text-white rounded-lg text-xs uppercase tracking-widest font-bold">
          See main catalog
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-12 animate-fade-in">
      {/* Back Button */}
      <button 
        onClick={() => router.push("/products")} 
        className="inline-flex items-center gap-2 text-stone-600 hover:text-[#B38F00] text-xs font-semibold uppercase tracking-wider group"
      >
        <ArrowLeft size={16} className="transform group-hover:-translate-x-1 transition-transform" />
        Return to collection
      </button>

      {/* Main product showcase */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Product image */}
        <div className="flex flex-col">
          <div className="bg-stone-100 rounded-3xl overflow-hidden shadow-sm aspect-square relative border border-amber-900/5">
            <img 
              src={product.image_urls?.[activeImageIndex] || product.image_url || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=800"} 
              alt={product.title} 
              className="w-full h-full object-cover" 
            />
            {product.stock === 0 && (
              <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                <span className="px-5 py-2.5 bg-stone-900 border text-white text-xs font-bold uppercase tracking-widest rounded-lg">Out of stock</span>
              </div>
            )}
          </div>

          {/* Multiple Image Thumbnails Gallery */}
          {product.image_urls && product.image_urls.length > 1 && (
            <div className="flex gap-2.5 mt-4 overflow-x-auto pb-1 max-w-full">
              {product.image_urls.map((url: string, index: number) => (
                <button
                  key={index}
                  onClick={() => setActiveImageIndex(index)}
                  className={`w-16 h-20 rounded-lg overflow-hidden border-2 transition flex-shrink-0 ${activeImageIndex === index ? 'border-[#B38F00] shadow-sm' : 'border-stone-200/65 hover:border-stone-300 bg-white'}`}
                >
                  <img src={url} alt={`Thumbnail ${index + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product details specs panel */}
        <div className="space-y-6 flex flex-col justify-between">
          <div className="space-y-4">
            <span className="px-3.5 py-1.5 bg-amber-50 rounded-full text-[10px] font-bold uppercase tracking-widest text-[#B38F00] border border-amber-100 shadow-sm inline-block">
              {product.category || "Banarasi Weave"}
            </span>
            <h1 className="text-3xl md:text-4xl font-serif font-bold tracking-wide text-stone-850 leading-tight">
              {product.title}
            </h1>
            <p className="text-[#B38F00] font-sans font-bold uppercase tracking-widest text-xs">
              {product.variant_name || "Artisan Weave"}
            </p>
            
            <p className="text-2xl font-mono font-bold text-[#B38F00] border-y border-stone-200/60 py-3">
              ₹{parseFloat(product.price).toLocaleString('en-IN')}
            </p>

            {/* In-depth specifications - strictly from the app DB columns */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-stone-50 border border-amber-900/5 p-4 rounded-xl text-xs">
              <div className="space-y-1">
                <span className="text-stone-400 font-semibold uppercase tracking-wider text-[10px]">Fabric Selection</span>
                <p className="font-semibold text-stone-800 flex items-center gap-1">
                  <Award size={13} className="text-[#B38F00]" />
                  {product.fabric || "Pure Banaras Silk"}
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-stone-400 font-semibold uppercase tracking-wider text-[10px]">Warp & Weft Zari</span>
                <p className="font-semibold text-stone-805 flex items-center gap-1">
                  <Sparkles size={13} className="text-[#B38F00]" />
                  {product.warp_weft || "Pure Zari Thread"}
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-stone-400 font-semibold uppercase tracking-wider text-[10px]">Weaver Craftsmanship</span>
                <p className="font-semibold text-stone-800 flex items-center gap-1">
                  <CheckCircle size={13} className="text-green-600" />
                  {product.craftsmanship || "Genuine Handloom"}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-stone-605 text-sm font-light leading-relaxed">
              <p>
                Each Banarasi saree is structured step-by-step using ancestral silver-gilt thread designs. Its intricate weaving produces a dynamic sheen that alters tone relative to incident lighting angles.
              </p>
              <p className="text-xs text-stone-400 italic font-serif">
                Registered loom reference ID: #{product.id}. Sourced securely from certified local weaver lineages.
              </p>
            </div>
          </div>

          {/* Checkout triggers */}
          <div className="space-y-4 pt-6 mt-auto">
            {product.stock > 0 ? (
              <div className="space-y-4">
                {/* Quantity Controls */}
                <div className="flex items-center gap-4 text-xs font-semibold uppercase tracking-wider text-stone-600">
                  <span>Saree Yards Order:</span>
                  <div className="flex items-center border rounded-lg bg-white overflow-hidden">
                    <button 
                      type="button"
                      onClick={() => setQuantity(prev => Math.max(1, prev - 1))}
                      className="p-2.5 text-stone-500 hover:bg-stone-50 transition border-r"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="px-4 font-mono text-sm">{quantity}</span>
                    <button 
                      type="button"
                      onClick={() => setQuantity(prev => Math.min(product.stock, prev + 1))}
                      className="p-2.5 text-stone-500 hover:bg-stone-50 transition border-l"
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                  <span className="text-stone-400 text-[11px] font-mono">({product.stock} units available)</span>
                </div>

                <div className="flex gap-4">
                  <button 
                    onClick={handleAddToCart}
                    className="flex-1 py-4 bg-stone-900 hover:bg-[#B38F00] text-white rounded-xl text-xs uppercase tracking-widest font-bold flex items-center justify-center gap-2 transition shadow-md"
                  >
                    <ShoppingCart size={16} />
                    Add Saree to Shopping Bag
                  </button>

                  <button
                    onClick={handleToggleWishlist}
                    className={`px-4.5 rounded-xl border flex items-center justify-center transition ${isInWishlist ? 'bg-red-50 border-red-200 text-red-500 shadow-inner animate-scale-in' : 'bg-white border-stone-200 text-stone-605 hover:text-red-550 hover:border-red-200 hover:bg-red-50/10'}`}
                    title={isInWishlist ? "Saved in Wishlist" : "Add to Wishlist"}
                  >
                    <Heart size={18} className={isInWishlist ? "fill-current" : ""} />
                  </button>
                </div>
              </div>
            ) : (
              <button 
                disabled 
                className="w-full py-4 bg-stone-200 text-stone-500 rounded-xl text-xs uppercase tracking-widest font-bold cursor-not-allowed text-center"
              >
                Loom Out of stock (Draft mode)
              </button>
            )}

            <div className="flex items-center gap-2 text-xs text-stone-400 justify-center">
              <ShieldCheck size={14} className="text-stone-500" />
              <span>Tested Saree Certificate & Genuine Weaver seal included.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="border-t border-stone-200/80 pt-12 grid grid-cols-1 md:grid-cols-3 gap-12 animate-fade-in">
        {/* Left side: reviews count and dynamic rating summary */}
        <div className="space-y-4">
          <h2 className="text-xl font-serif font-bold text-stone-850 flex items-center gap-2">
            <MessageSquare size={18} className="text-[#B38F00]" />
            Loom Thread Reviews
          </h2>
          <div className="flex items-center gap-2">
            <div className="flex items-center text-amber-500">
              {[...Array(5)].map((_, i) => (
                <Star key={i} size={16} fill="currentColor" />
              ))}
            </div>
            <span className="text-stone-700 font-bold text-sm">
              {reviews.length} reviews left
            </span>
          </div>
          <p className="text-xs text-stone-500 font-light leading-relaxed">
            All customer stars are recorded as permanent database traces. Reviews can be managed or audited directly from the integrated Admin reviews command panel.
          </p>

          {/* Star review listings */}
          <div className="space-y-4 pt-6 max-h-96 overflow-y-auto pr-2 divide-y">
            {reviews.map((rev: any) => (
              <div key={rev.id} className="pt-4 space-y-2 first:pt-0">
                <div className="flex items-center justify-between text-xs">
                  <p className="font-bold text-stone-800">{rev.customer_name || "Anonymous Client"}</p>
                  <span className="text-stone-400 font-mono text-[10px]">{new Date(rev.created_at).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center text-amber-500 gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star 
                      key={i} 
                      size={11} 
                      fill={i < rev.rating ? "currentColor" : "none"} 
                      className={i < rev.rating ? "text-amber-500" : "text-stone-200"} 
                    />
                  ))}
                </div>
                <p className="text-stone-600 text-xs italic font-light">"{rev.comment}"</p>
              </div>
            ))}
            {reviews.length === 0 && (
              <p className="text-stone-400 font-serif italic text-xs pt-4">No reviews left for this artifact yet. Be the first to add one!</p>
            )}
          </div>
        </div>

        {/* Right side: Write dynamic review form */}
        <div className="md:col-span-2 bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
          <h3 className="text-md font-serif font-bold text-stone-800 mb-4">Leave an Artisan Review</h3>
          
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            {reviewSuccess && (
              <div className="p-3 bg-green-50 border border-green-220 text-green-700 text-xs rounded-lg flex items-center gap-1.5 font-semibold">
                <CheckCircle size={14} />
                Your loom review was successfully pushed into live SQL database!
              </div>
            )}
            {reviewError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-750 text-xs rounded-lg">
                {reviewError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-550 uppercase tracking-wider mb-1">Your Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Priya Sharma"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-amber-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-550 uppercase tracking-wider mb-1">Your Email</label>
                <input
                  type="email"
                  required
                  placeholder="priya@example.com"
                  value={reviewerEmail}
                  onChange={(e) => setReviewerEmail(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:border-amber-500 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-550 uppercase tracking-wider mb-1">Star Score</label>
              <div className="flex items-center gap-1.5 pt-1 text-amber-500">
                {[1, 2, 3, 4, 5].map((stars) => (
                  <button
                    key={stars}
                    type="button"
                    onClick={() => setRating(stars)}
                    className="p-1 hover:scale-110 transition focus:outline-none"
                  >
                    <Star size={20} fill={stars <= rating ? "currentColor" : "none"} />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-550 uppercase tracking-wider mb-1">Review Comments</label>
              <textarea
                required
                placeholder="Talk about yarn silk texture, details of the border zari weave..."
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-amber-500 text-xs resize-none"
              />
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 bg-stone-900 hover:bg-[#B38F00] text-white text-xs uppercase tracking-widest font-bold rounded-lg transition"
            >
              Submit Review
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}

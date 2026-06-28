"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Heart, Trash2, ShoppingBag, ArrowRight } from "lucide-react";

export default function WishlistPage() {
  const router = useRouter();
  const [wishlist, setWishlist] = useState<any[]>([]);

  useEffect(() => {
    try {
      const items = JSON.parse(localStorage.getItem("woven_wishlist") || "[]");
      setWishlist(items);
    } catch (err) {
      setWishlist([]);
    }
  }, []);

  const handleRemoveFromWishlist = (id: number) => {
    const updated = wishlist.filter(item => item.id !== id);
    setWishlist(updated);
    localStorage.setItem("woven_wishlist", JSON.stringify(updated));
    // Trigger sync callback on layout
    if ((window as any).refreshWishlistCount) {
      (window as any).refreshWishlistCount();
    }
  };

  const handleAddToCart = (item: any) => {
    try {
      const cart = JSON.parse(localStorage.getItem("woven_cart") || "[]");
      const existingIndex = cart.findIndex((i: any) => i.id === item.id);

      if (existingIndex !== -1) {
        cart[existingIndex].quantity = (cart[existingIndex].quantity || 1) + 1;
      } else {
        cart.push({
          id: item.id,
          title: item.title,
          price: item.price,
          image_url: item.image_url,
          variant_name: item.variant_name,
          fabric: item.fabric,
          quantity: 1
        });
      }

      localStorage.setItem("woven_cart", JSON.stringify(cart));
      
      // Update header bag count
      if ((window as any).refreshCartCount) {
        (window as any).refreshCartCount();
      }

      router.push("/cart");
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-10 animate-fade-in">
      <div>
        <h1 className="text-3xl font-serif font-bold text-stone-850">Your Wishlist</h1>
        <p className="text-stone-400 text-xs tracking-wider uppercase mt-1">Hand-picked sarees waiting for your loom request slot</p>
      </div>

      {wishlist.length === 0 ? (
        <div className="bg-white border text-center p-20 rounded-2xl max-w-lg mx-auto space-y-4">
          <div className="w-12 h-12 bg-stone-50 text-[#B38F00] flex items-center justify-center rounded-full mx-auto border">
            <Heart size={20} className="fill-current" />
          </div>
          <h3 className="font-serif font-bold text-stone-800 text-lg">Your wishlist is empty.</h3>
          <p className="text-xs text-stone-400 font-light max-w-xs mx-auto">Explore our mastercrafted sarees, tap the heart icon on your favorite weaves, and save them for later!</p>
          <button 
            onClick={() => router.push("/products")}
            className="px-6 py-2.5 bg-stone-900 text-white rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-[#B38F00] transition inline-block"
          >
            Explore Catalogues
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
          {wishlist.map((item: any) => (
            <div 
              key={item.id} 
              className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition duration-300 group"
            >
              <div className="relative h-80 bg-stone-50 overflow-hidden">
                <img 
                  src={item.image_url || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=400"} 
                  alt={item.title} 
                  className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
                />
                
                {/* Remove button at top right */}
                <button 
                  onClick={() => handleRemoveFromWishlist(item.id)}
                  className="absolute top-3 right-3 p-2 bg-white/90 text-red-500 hover:text-red-700 hover:bg-white rounded-full transition shadow-sm border border-stone-100"
                  title="Remove from Wishlist"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-1">
                  <h3 className="font-serif font-bold text-stone-850 text-sm hover:text-[#B38F00] transition">
                    <Link href={`/products/${item.id}`}>{item.title}</Link>
                  </h3>
                  <p className="text-[10px] text-[#B38F00] font-sans font-bold uppercase tracking-wider">{item.variant_name}</p>
                  <p className="text-[10px] text-stone-400 font-light">{item.fabric || "Loom Mulberry Silk"}</p>
                </div>

                <div className="flex items-center justify-between border-t pt-3">
                  <span className="font-mono text-stone-800 font-bold text-xs">₹{parseFloat(item.price).toLocaleString('en-IN')}</span>
                  
                  <button 
                    onClick={() => handleAddToCart(item)}
                    className="px-3.5 py-1.5 bg-stone-900 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider hover:bg-[#B38F00] transition flex items-center gap-1"
                  >
                    <ShoppingBag size={11} /> Move to Bag
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

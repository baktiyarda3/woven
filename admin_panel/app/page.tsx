"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Star, Disc, Shield, Truck, Award } from "lucide-react";

export default function CustomerHomePage() {
  const [banners, setBanners] = useState([]);
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
    
    // Dynamic parallel fetching from database APIs
    Promise.all([
      fetch(`${apiUrl}/api/banners`).then(res => res.ok ? res.json() : []),
      fetch(`${apiUrl}/api/categories`).then(res => res.ok ? res.json() : []),
      fetch(`${apiUrl}/api/products`).then(res => res.ok ? res.json() : []),
      fetch(`${apiUrl}/api/reviews`).then(res => res.ok ? res.json() : [])
    ]).then(([bannersData, catData, prodData, revData]) => {
      setBanners(bannersData || []);
      setCategories(catData || []);
      setFeaturedProducts((prodData || []).slice(0, 4));
      setReviews((revData || []).slice(0, 3));
    }).catch(console.error);
  }, []);

  // Automatic slide rotation
  useEffect(() => {
    if (banners.length === 0) return;
    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % banners.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [banners.length]);

  return (
    <div className="space-y-16">
      {/* 1. Dynamic Hero Slideshow */}
      <section className="relative h-[550px] w-full bg-stone-900 overflow-hidden">
        {banners.length > 0 ? (
          banners.map((banner: any, index: number) => (
            <div 
              key={banner.id} 
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${index === currentSlide ? "opacity-100 z-10" : "opacity-0 z-0"}`}
            >
              <div className="absolute inset-0 bg-black/40 z-10" />
              <img src={banner.image_url} alt={banner.title} className="w-full h-full object-cover transform scale-105 transition-transform duration-[6s]" />
              <div className="absolute inset-x-6 bottom-20 z-20 max-w-7xl mx-auto px-6 text-white space-y-4">
                <span className="text-[10px] font-semibold tracking-[0.3em] uppercase text-amber-300 bg-amber-900/40 px-3 py-1.5 rounded-full border border-amber-500/30">Loom Master Collection</span>
                <h1 className="text-4xl md:text-6xl font-serif font-bold tracking-wide max-w-3xl leading-tight">
                  {banner.title}
                </h1>
                <p className="text-stone-200 max-w-xl font-light text-sm md:text-base">
                  Woven exquisitely using authentic legacy silks and pure zari threads by direct generational weavers.
                </p>
                <div className="pt-2">
                  <Link 
                    href={banner.link_url || "/products"}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-white hover:bg-amber-500 hover:text-white text-stone-900 text-xs font-bold uppercase tracking-widest rounded-lg transition"
                  >
                    View Collection
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          ))
        ) : (
          /* Fallback Elegant Slide in absence of initial database banners */
          <div className="absolute inset-0 flex flex-col justify-center items-center text-center p-6 text-white space-y-6">
            <div className="absolute inset-0 bg-stone-950/60 z-10" />
            <img 
              src="https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=1600" 
              alt="Handwoven Banarasi" 
              className="absolute inset-0 w-full h-full object-cover opacity-80"
            />
            <div className="relative z-20 space-y-4 max-w-3xl">
              <span className="text-xs tracking-[0.3em] text-[#D4AF37] uppercase font-semibold">Genuine Weaver Heritage</span>
              <h1 className="text-4xl md:text-6xl font-serif font-bold tracking-wide">The Sacred Loom Heritage</h1>
              <p className="max-w-xl mx-auto text-stone-200 text-sm md:text-base font-light font-serif">
                Directly sourcing pure Katan Silks, Flowing Organzas, and wedding gold zari luxury.
              </p>
              <div className="pt-2">
                <Link 
                  href="/products"
                  className="inline-flex items-center gap-2 px-6 py-3.5 bg-amber-500 text-white hover:bg-amber-600 text-xs font-bold uppercase tracking-widest rounded-lg transition"
                >
                  Explore Sarees Catalog
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 2. Brand Core Pillars */}
      <section className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="bg-white p-6 rounded-2xl border border-amber-900/5 text-center space-y-3 shadow-sm hover:shadow-md transition">
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center mx-auto">
            <Award size={24} />
          </div>
          <h4 className="font-serif font-bold text-md text-stone-850">Genuine Mastercraft</h4>
          <p className="text-xs text-stone-500 font-light leading-relaxed">Genuine handloom certified weaving from Banaras, supporting native artisan looms.</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-amber-900/5 text-center space-y-3 shadow-sm hover:shadow-md transition">
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center mx-auto">
            <Shield size={24} />
          </div>
          <h4 className="font-serif font-bold text-md text-stone-850">Pure Luxury Silks</h4>
          <p className="text-xs text-stone-500 font-light leading-relaxed">Thread-by-thread authentic Mulberry and high-index silk certifications.</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-amber-900/5 text-center space-y-3 shadow-sm hover:shadow-md transition">
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center mx-auto">
            <Disc size={24} />
          </div>
          <h4 className="font-serif font-bold text-md text-stone-850">Gold Silver Zari</h4>
          <p className="text-xs text-stone-500 font-light leading-relaxed">Premium tested zari threads that prevent oxidation or fade over centuries.</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-amber-900/5 text-center space-y-3 shadow-sm hover:shadow-md transition">
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center mx-auto">
            <Truck size={24} />
          </div>
          <h4 className="font-serif font-bold text-md text-[#B38F00]">Secure Dispatch</h4>
          <p className="text-xs text-stone-500 font-light leading-relaxed">Encased wood-chest premium packaging with secure delivery transit.</p>
        </div>
      </section>

      {/* 3. Browse categories by Loom */}
      <section className="max-w-7xl mx-auto px-6 space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-serif font-bold text-stone-850 tracking-wider">Heritage Loom Weaves</h2>
          <p className="text-stone-400 text-xs uppercase tracking-widest font-sans font-medium">Classified by traditional loom textures</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {categories.map((cat: any) => (
            <Link 
              key={cat.id}
              href={`/products?category=${cat.id}`}
              className="group relative h-64 rounded-2xl overflow-hidden border border-amber-900/10 shadow-sm flex flex-col justify-end p-6"
            >
              <div className="absolute inset-0 bg-stone-900/30 group-hover:bg-stone-900/50 transition-colors duration-300 z-11" />
              <img 
                src={
                  cat.name.includes("Katan") ? "https://images.unsplash.com/photo-1610030470214-72213d2f2ded?auto=format&fit=crop&q=80&w=400" :
                  cat.name.includes("Organza") ? "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&q=80&w=400" :
                  "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&q=80&w=400"
                } 
                alt={cat.name} 
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
              />
              <div className="relative z-20 text-white space-y-1">
                <h4 className="font-serif font-bold text-xl tracking-wide">{cat.name}</h4>
                <p className="text-xs text-stone-200 line-clamp-2 leading-relaxed font-light">{cat.description || "Traditional Banaras handloomed weave."}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Featured Masterpieces */}
      <section className="bg-[#FAF8F2] py-16 border-y border-amber-900/5">
        <div className="max-w-7xl mx-auto px-6 space-y-10">
          <div className="flex justify-between items-end">
            <div>
              <p className="text-[#B38F00] text-xs uppercase tracking-widest font-sans font-semibold mb-1">Spotlight Masterpieces</p>
              <h2 className="text-3xl font-serif font-bold text-stone-800 tracking-wide">Featured Sarees</h2>
            </div>
            <Link href="/products" className="text-stone-700 hover:text-[#B38F00] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition">
              View All Catalogues
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {featuredProducts.map((p: any) => (
              <div 
                key={p.id} 
                className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition"
              >
                <div className="relative h-72 bg-stone-100 overflow-hidden">
                  <img 
                    src={p.image_url || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=400"} 
                    alt={p.title} 
                    className="w-full h-full object-cover hover:scale-105 transition duration-500" 
                  />
                  <div className="absolute top-3 right-3">
                    <span className="px-3 py-1 bg-amber-500 text-white font-sans text-[10px] font-bold uppercase tracking-widest rounded-full shadow-md">
                      {p.category || "Classic"}
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <h3 className="font-serif font-bold text-stone-800 text-base mb-1">{p.title}</h3>
                    <p className="text-[10px] uppercase font-bold text-[#B38F00] tracking-widest">{p.variant_name || "Loom Special"}</p>
                  </div>

                  <div className="flex items-center justify-between border-t border-stone-100 pt-3">
                    <span className="font-mono text-[#B38F00] font-bold text-md">₹{parseFloat(p.price).toLocaleString('en-IN')}</span>
                    <Link 
                      href={`/products/${p.id}`}
                      className="px-4 py-2 bg-stone-900 hover:bg-[#B38F00] text-white text-[10px] font-bold uppercase tracking-widest rounded-md transition"
                    >
                      Inspect Loom
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Heartfelt Stories of Woven Banaras */}
      <section className="max-w-3xl mx-auto px-6 text-center space-y-4 py-8">
        <h3 className="text-2xl font-serif font-bold text-stone-850 italic">"The loom represents continuity, weaving together generational knowledge of silk, gold, and heritage values."</h3>
        <p className="text-stone-400 text-xs uppercase tracking-widest">— Sabyasachi Weaver Legacy</p>
      </section>
    </div>
  );
}

"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { 
  ShoppingBag, 
  User, 
  Menu, 
  X, 
  LogOut, 
  LayoutDashboard, 
  Boxes, 
  FolderTree, 
  ClipboardList, 
  Users, 
  Tag, 
  Image as ImageIcon, 
  Settings as SettingsIcon, 
  Star,
  CreditCard,
  Heart
} from "lucide-react";

export default function ClientLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [cartCount, setCartCount] = useState(0);
  const [customer, setCustomer] = useState<any | null>(null);
  const [wishlistCount, setWishlistCount] = useState(0);

  // Dynamic Page Titles
  useEffect(() => {
    if (pathname === "/admin") {
      document.title = "Admin Login - Woven Banaras";
    } else if (pathname?.startsWith("/admin")) {
      document.title = "Woven Banaras - Admin Workspace";
    } else {
      document.title = "Woven Banaras | Premium Handwoven Banarasi Sarees";
    }
  }, [pathname]);

  // Sync admin authentication and redirect rules
  useEffect(() => {
    const checkAuth = () => {
      const auth = localStorage.getItem("woven_admin_auth");
      if (auth === "true") {
        setIsAdminAuthenticated(true);
        // If they are on the login landing page, push to dashboard
        if (pathname === "/admin") {
          router.push("/admin/dashboard");
        }
      } else {
        setIsAdminAuthenticated(false);
        // If inside any admin subpath, force redirection to login
        if (pathname?.startsWith("/admin") && pathname !== "/admin") {
          router.push("/admin");
        }
      }
    };

    checkAuth();
    // Re-check on pathname transitions
    const handleStorageChange = () => checkAuth();
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [pathname, router]);

  // Read customer shopping cart item count
  useEffect(() => {
    const updateCartCount = () => {
      try {
        const cart = JSON.parse(localStorage.getItem("woven_cart") || "[]");
        const count = cart.reduce((acc: number, item: any) => acc + (item.quantity || 1), 0);
        setCartCount(count);
      } catch (err) {
        setCartCount(0);
      }
    };

    const updateSession = () => {
      try {
        const stored = localStorage.getItem("woven_customer");
        setCustomer(stored ? JSON.parse(stored) : null);
      } catch (err) {
        setCustomer(null);
      }
    };

    const updateWishlistCount = () => {
      try {
        const list = JSON.parse(localStorage.getItem("woven_wishlist") || "[]");
        setWishlistCount(list.length);
      } catch (err) {
        setWishlistCount(0);
      }
    };

    updateCartCount();
    updateSession();
    updateWishlistCount();

    // Expose update dynamic callbacks on window to force refresh easily
    (window as any).refreshCartCount = updateCartCount;
    (window as any).refreshCustomerSession = updateSession;
    (window as any).refreshWishlistCount = updateWishlistCount;

    window.addEventListener("storage", () => {
      updateCartCount();
      updateSession();
      updateWishlistCount();
    });
  }, [pathname]);

  const handleCustomerLogout = () => {
    localStorage.removeItem("woven_customer");
    setCustomer(null);
    router.push("/");
  };

  const handleAdminLogout = () => {
    localStorage.removeItem("woven_admin_auth");
    setIsAdminAuthenticated(false);
    router.push("/admin");
  };

  const isInsideAdmin = pathname?.startsWith("/admin");

  if (isInsideAdmin) {
    // 1. Admin Login Form (rendered without sidebar or global header)
    if (pathname === "/admin") {
      return (
        <div className="bg-gradient-to-tr from-gray-50 to-gray-100 text-gray-900 font-sans antialiased min-h-screen flex items-center justify-center">
          {children}
        </div>
      );
    }

    // 2. Full Admin Dashboard Workspace with Sidebar & Command Header
    return (
      <div className="bg-gray-50 text-gray-900 font-sans antialiased min-h-screen">
        <div className="flex h-screen overflow-hidden">
          {/* Sidebar */}
          <aside className={`w-64 bg-slate-900 text-slate-100 flex flex-col transition-all duration-300 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0 lg:w-0"}`}>
            <div className="p-6 border-b border-slate-800 flex justify-between items-center">
              <div>
                <h1 className="text-lg font-serif font-semibold tracking-widest text-[#D4AF37]">WOVEN BANARAS</h1>
                <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">Control Center</p>
              </div>
            </div>
            
            <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
              <Link href="/admin/dashboard" className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition ${pathname === "/admin/dashboard" ? "bg-slate-800 font-semibold text-white shadow-inner" : "text-slate-300 hover:bg-slate-800/50 hover:text-white"}`}>
                <LayoutDashboard size={18} className="text-[#D4AF37]" />
                Dashboard
              </Link>
              <Link href="/admin/products" className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition ${pathname?.startsWith("/admin/products") ? "bg-slate-800 font-semibold text-white shadow-inner" : "text-slate-300 hover:bg-slate-800/50 hover:text-white"}`}>
                <Boxes size={18} className="text-[#D4AF37]" />
                Saree Vault (CRUD)
              </Link>
              <Link href="/admin/categories" className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition ${pathname?.startsWith("/admin/categories") ? "bg-slate-800 font-semibold text-white shadow-inner" : "text-slate-300 hover:bg-slate-800/50 hover:text-white"}`}>
                <FolderTree size={18} className="text-[#D4AF37]" />
                Looms & Categories
              </Link>
              <Link href="/admin/orders" className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition ${pathname?.startsWith("/admin/orders") ? "bg-slate-800 font-semibold text-white shadow-inner" : "text-slate-300 hover:bg-slate-800/50 hover:text-white"}`}>
                <ClipboardList size={18} className="text-[#D4AF37]" />
                Orders Tracker
              </Link>
              <Link href="/admin/customers" className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition ${pathname?.startsWith("/admin/customers") ? "bg-slate-800 font-semibold text-white shadow-inner" : "text-slate-300 hover:bg-slate-800/50 hover:text-white"}`}>
                <Users size={18} className="text-[#D4AF37]" />
                Customers Directory
              </Link>
              <Link href="/admin/coupons" className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition ${pathname?.startsWith("/admin/coupons") ? "bg-slate-800 font-semibold text-white shadow-inner" : "text-slate-300 hover:bg-slate-800/50 hover:text-white"}`}>
                <Tag size={18} className="text-[#D4AF37]" />
                Campaign Coupons
              </Link>
              <Link href="/admin/banners" className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition ${pathname?.startsWith("/admin/banners") ? "bg-slate-800 font-semibold text-white shadow-inner" : "text-slate-300 hover:bg-slate-800/50 hover:text-white"}`}>
                <ImageIcon size={18} className="text-[#D4AF37]" />
                Hero Banners
              </Link>
              <Link href="/admin/reviews" className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition ${pathname?.startsWith("/admin/reviews") ? "bg-slate-800 font-semibold text-white shadow-inner" : "text-slate-300 hover:bg-slate-800/50 hover:text-white"}`}>
                <Star size={18} className="text-[#D4AF37]" />
                Customer Reviews
              </Link>
              <Link href="/admin/payments" className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition ${pathname?.startsWith("/admin/payments") ? "bg-slate-800 font-semibold text-white shadow-inner" : "text-slate-300 hover:bg-slate-800/50 hover:text-white"}`}>
                <CreditCard size={18} className="text-[#D4AF37]" />
                Payment Controls
              </Link>
              <Link href="/admin/settings" className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition ${pathname?.startsWith("/admin/settings") ? "bg-slate-800 font-semibold text-white shadow-inner" : "text-slate-300 hover:bg-slate-800/50 hover:text-white"}`}>
                <SettingsIcon size={18} className="text-[#D4AF37]" />
                App Settings
              </Link>
            </nav>

            <div className="p-4 border-t border-slate-800">
              <button 
                onClick={handleAdminLogout}
                className="w-full flex items-center justify-between px-4 py-3 text-red-400 hover:bg-red-500/10 hover:text-red-300 rounded-lg transition text-sm"
              >
                <span>Retire Session</span>
                <LogOut size={16} />
              </button>
            </div>
          </aside>

          {/* Workplace Content Container */}
          <main className="flex-1 flex flex-col h-screen overflow-hidden">
            <header className="bg-white border-b border-gray-200 px-8 py-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="lg:hidden text-gray-500 hover:text-gray-800 focus:outline-none">
                  <Menu size={24} />
                </button>
                <h2 className="text-xl font-serif text-gray-800 capitalize">
                  {pathname === '/admin/dashboard' ? 'Overview' : pathname?.split('/').pop()?.replace('-', ' ')}
                </h2>
              </div>
              <div className="flex items-center gap-3 bg-gray-100 px-4 py-2 rounded-lg text-xs font-semibold text-gray-600">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-ping"></div>
                Database Connected (PG SQL)
              </div>
            </header>
            <div className="flex-1 overflow-y-auto p-8">{children}</div>
            <footer className="px-8 py-4 bg-white border-t border-gray-200 text-center">
              <p className="text-xs text-gray-400 font-serif">Created by Woven Banaras</p>
            </footer>
          </main>
        </div>
      </div>
    );
  }

  // 3. Customer Storefront Layout
  return (
    <div className="min-h-screen flex flex-col justify-between bg-stone-50 text-stone-900">
      {/* Customer Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-amber-100 shadow-sm transition-all duration-300">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link href="/" className="flex flex-col">
            <span className="text-2xl font-serif font-bold tracking-widest text-[#B38F00]">WOVEN BANARAS</span>
            <span className="text-[9px] uppercase tracking-[0.25em] text-stone-400 font-sans font-medium">Sacred Loom of heritage</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm uppercase tracking-wider font-semibold text-stone-600">
            <Link href="/" className={`hover:text-[#B38F00] transition ${pathname === '/' ? 'text-[#B38F00] font-bold border-b-2 border-[#B38F00] pb-1' : ''}`}>Home</Link>
            <Link href="/products" className={`hover:text-[#B38F00] transition ${pathname?.startsWith('/products') ? 'text-[#B38F00] font-bold border-b-2 border-[#B38F00] pb-1' : ''}`}>Explore Sarees</Link>
            <Link href="/orders" className={`hover:text-[#B38F00] transition ${pathname?.startsWith('/orders') ? 'text-[#B38F00] font-bold border-b-2 border-[#B38F00] pb-1' : ''}`}>My Orders</Link>
          </nav>

          <div className="flex items-center gap-5">
            {/* Wishlist Link */}
            <Link href="/wishlist" className="relative p-2 text-stone-700 hover:text-[#B38F00] transition" title="Wishlist">
              <Heart size={21} className={wishlistCount > 0 ? "fill-red-500 text-red-500" : ""} />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white font-sans font-bold text-[9px] w-4.5 h-4.5 flex items-center justify-center rounded-full shadow-sm">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Shopping Bag Link */}
            <Link href="/cart" className="relative p-2 text-stone-700 hover:text-[#B38F00] transition" title="Shopping Bag">
              <ShoppingBag size={21} />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-amber-600 text-white font-sans font-bold text-[10px] w-5 h-5 flex items-center justify-center rounded-full shadow-md animate-bounce">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* Customer Session / Profile Check */}
            {customer ? (
              <div className="flex items-center gap-3 pl-2 border-l border-stone-200">
                <div className="flex flex-col text-right">
                  <span className="text-[10px] text-stone-400 font-medium uppercase tracking-wider">Namaste</span>
                  <span className="text-xs font-bold text-stone-850 max-w-[100px] truncate">{customer.name}</span>
                </div>
                <button 
                  onClick={handleCustomerLogout}
                  className="p-1.5 text-stone-400 hover:text-[#B38F00] transition hover:bg-stone-100 rounded-lg"
                  title="Sign Out"
                >
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <Link href="/login" className="p-2 text-stone-550 hover:text-[#B38F00] transition text-xs flex items-center gap-1 font-semibold uppercase tracking-wider">
                <User size={18} />
                <span className="hidden sm:inline">Sign In</span>
              </Link>
            )}

            <Link href="/admin" className="p-2 text-stone-400 hover:text-[#B38F00] transition text-[10px] flex items-center gap-1 font-bold uppercase tracking-widest border-l pl-3 border-stone-200">
              Vault
            </Link>
          </div>
        </div>
      </header>

      {/* Primary Page Canvas */}
      <main className="flex-1 w-full bg-[#FCFAF6] pb-16">
        {children}
      </main>

      {/* Storefront Footer */}
      <footer className="bg-stone-900 text-stone-300 border-t border-amber-900/10">
        <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
          <div>
            <h4 className="font-serif font-bold text-lg text-white mb-4 tracking-wider">Woven Banaras</h4>
            <p className="text-stone-400 leading-relaxed font-light">
              Bringing the legacy patterns of ancient weavers directly to you. Hand-loomed with silver and golden zari thread, pure mulberry silk, and raw artistic devotion.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-stone-200 mb-4 uppercase tracking-wider">Heritage Catalogs</h4>
            <ul className="space-y-2 font-light text-stone-400">
              <li><Link href="/products" className="hover:text-[#B38F00]">Katan Silk Classics</Link></li>
              <li><Link href="/products" className="hover:text-[#B38F00]">Flowing Organza Weaves</Link></li>
              <li><Link href="/products" className="hover:text-[#B38F00]">Zari Bridal Treasures</Link></li>
              <li><Link href="/products" className="hover:text-[#B38F00]">Loom Heritage Stories</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-stone-200 mb-4 uppercase tracking-wider">Secure Support</h4>
            <p className="text-stone-400 font-light mb-2">Have inquiries about loom density or order transit?</p>
            <p className="font-semibold text-[#B38F00] font-mono">+91 99887 76655</p>
            <p className="text-xs text-stone-500 mt-1">support@wovenbanaras.com</p>
          </div>
        </div>
        <div className="bg-stone-950 py-6 border-t border-stone-800 text-center">
          <p className="text-xs text-stone-500 tracking-widest uppercase">Created by Woven Banaras</p>
        </div>
      </footer>
    </div>
  );
}

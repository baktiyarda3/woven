"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { User, Mail, Lock, Phone, MapPin, Key, Sparkles, LogIn, UserPlus } from "lucide-react";

export default function CustomerLoginPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"login" | "signup">("login");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    address: ""
  });

  useEffect(() => {
    // If already logged in, redirect to home or cart
    const customer = localStorage.getItem("woven_customer");
    if (customer) {
      router.push("/cart");
    }
  }, [router]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const validateForm = () => {
    setError("");
    if (activeTab === "signup") {
      if (!formData.name.trim()) return "Full Name is required.";
      if (formData.name.trim().length < 3) return "Name must be at least 3 characters.";
      if (!formData.phone.trim()) return "Phone number is required.";
    }
    if (!formData.email.trim()) return "Email address is required.";
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) return "Please enter a valid email address.";
    if (!formData.password) return "Password is required.";
    if (formData.password.length < 6) return "Password must be at least 6 characters.";
    return "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
    const endpoint = activeTab === "login" ? "/api/auth/login" : "/api/auth/register";

    try {
      const res = await fetch(`${apiUrl}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email.toLowerCase().trim(),
          phone: formData.phone,
          password: formData.password,
          address: formData.address
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "An error occurred. Please try again.");
      }

      setSuccess(activeTab === "login" ? "Welcome back to Woven Banaras!" : "Account created successfully!");
      
      // Save customer session details
      localStorage.setItem("woven_customer", JSON.stringify(data.customer));
      
      // Refresh dynamic layout header
      if ((window as any).refreshCustomerSession) {
        (window as any).refreshCustomerSession();
      }

      setTimeout(() => {
        // Go back or to cart page
        router.push("/cart");
      }, 1000);

    } catch (err: any) {
      setError(err.message || "Failed to establish secure loom connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-12 px-6">
      <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
        {/* Decorative Header Banner */}
        <div className="bg-stone-900 text-stone-100 p-8 text-center space-y-2 relative overflow-hidden border-b border-[#B38F00]/20">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#B38F00_1px,transparent_1px)] [background-size:16px_16px]"></div>
          <span className="text-[#B38F00] text-[9px] uppercase tracking-[0.25em] font-bold inline-flex items-center gap-1">
            <Sparkles size={10} /> Heritage Membership
          </span>
          <h2 className="text-2xl font-serif font-bold text-white">Woven Banaras</h2>
          <p className="text-xs text-stone-400 font-light max-w-xs mx-auto">Access saved orders, address profiles, and secure loom reservation slots</p>
        </div>

        {/* Tab Selector Switches */}
        <div className="flex border-b text-xs uppercase tracking-wider font-bold">
          <button
            onClick={() => {
              setActiveTab("login");
              setError("");
            }}
            className={`flex-1 py-4 text-center border-b-2 transition ${activeTab === "login" ? "border-[#B38F00] text-stone-850 bg-stone-50/40" : "border-transparent text-stone-400 hover:text-stone-600"}`}
          >
            <span className="inline-flex items-center gap-1.5 justify-center w-full">
              <LogIn size={14} /> Sign In
            </span>
          </button>
          <button
            onClick={() => {
              setActiveTab("signup");
              setError("");
            }}
            className={`flex-1 py-4 text-center border-b-2 transition ${activeTab === "signup" ? "border-[#B38F00] text-stone-850 bg-stone-50/40" : "border-transparent text-stone-400 hover:text-stone-600"}`}
          >
            <span className="inline-flex items-center gap-1.5 justify-center w-full">
              <UserPlus size={14} /> Create Account
            </span>
          </button>
        </div>

        {/* Main interactive form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium">
              {error}
            </div>
          )}
          {success && (
            <div className="p-3 bg-green-50 border border-green-200 text-green-700 text-xs rounded-xl font-medium animate-pulse">
              {success}
            </div>
          )}

          {activeTab === "signup" && (
            <>
              <div>
                <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wider mb-1">Full Name *</label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-stone-400">
                    <User size={14} />
                  </span>
                  <input
                    type="text"
                    name="name"
                    required
                    placeholder="e.g. Priya Sharma"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="w-full pl-9 pr-3 py-2.5 text-xs border rounded-lg focus:outline-none focus:border-amber-500 bg-white text-stone-850"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wider mb-1">Phone Number *</label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-stone-400">
                    <Phone size={14} />
                  </span>
                  <input
                    type="tel"
                    name="phone"
                    required
                    placeholder="e.g. +91 99887 76655"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="w-full pl-9 pr-3 py-2.5 text-xs border rounded-lg focus:outline-none focus:border-amber-500 bg-white text-stone-850"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wider mb-1">Email Address *</label>
            <div className="relative">
              <span className="absolute left-3 top-3 text-stone-400">
                <Mail size={14} />
              </span>
              <input
                type="email"
                name="email"
                required
                placeholder="priya@example.com"
                value={formData.email}
                onChange={handleInputChange}
                className="w-full pl-9 pr-3 py-2.5 text-xs border rounded-lg focus:outline-none focus:border-amber-500 bg-white text-stone-850"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wider mb-1">Password *</label>
            <div className="relative">
              <span className="absolute left-3 top-3 text-stone-400">
                <Lock size={14} />
              </span>
              <input
                type="password"
                name="password"
                required
                placeholder="••••••"
                value={formData.password}
                onChange={handleInputChange}
                className="w-full pl-9 pr-3 py-2.5 text-xs border rounded-lg focus:outline-none focus:border-amber-500 bg-white text-stone-850"
              />
            </div>
          </div>

          {activeTab === "signup" && (
            <div>
              <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-wider mb-1">Saved Shipping Address</label>
              <div className="relative">
                <span className="absolute left-3 top-3.5 text-stone-400">
                  <MapPin size={14} />
                </span>
                <textarea
                  name="address"
                  rows={2}
                  placeholder="Street name, landmark, city, state, ZIP code..."
                  value={formData.address}
                  onChange={handleInputChange}
                  className="w-full pl-9 pr-3 py-2.5 text-xs border rounded-lg focus:outline-none focus:border-amber-500 bg-white text-stone-850 resize-none"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-stone-900 border border-stone-800 hover:bg-[#B38F00] hover:border-[#B38F00] text-white text-xs uppercase tracking-widest font-bold rounded-lg transition shadow-md flex items-center justify-center gap-2 mt-4"
          >
            {loading ? "Authenticating security..." : activeTab === "login" ? "Sign In to Profile" : "Register Credentials"}
          </button>
        </form>
      </div>
    </div>
  );
}

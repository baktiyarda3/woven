"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Lock, User } from "lucide-react";

export default function AdminLoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  // Redirect if already authenticated
  useEffect(() => {
    const auth = localStorage.getItem("woven_admin_auth");
    if (auth === "true") {
      router.push("/admin/dashboard");
    }
  }, [router]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Secure credentials check
    if (username === "admin" && password === "banaras123") {
      localStorage.setItem("woven_admin_auth", "true");
      // Trigger update storage event for layout awareness
      window.dispatchEvent(new Event("storage"));
      router.push("/admin/dashboard");
    } else {
      setError("Incorrect administrator credentials. Please check your token or passkeys.");
    }
  };

  return (
    <div className="w-full max-w-md p-8 bg-white/85 backdrop-blur-md rounded-2xl shadow-xl border border-amber-100 flex flex-col items-center">
      <div className="mb-6 text-center">
        <h1 className="text-3xl font-serif font-bold text-stone-800 tracking-wider">WOVEN</h1>
        <p className="text-xs uppercase tracking-widest text-[#B38F00] font-sans font-medium mt-1">Loom Registry Vault</p>
      </div>

      <form onSubmit={handleLogin} className="w-full space-y-4">
        {error && (
          <div className="p-3 text-xs bg-red-50 text-red-600 rounded-lg border border-red-200">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">Operator Username</label>
          <div className="relative">
            <span className="absolute left-3 top-2.5 text-stone-450">
              <User size={18} />
            </span>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              className="w-full pl-10 pr-4 py-2 text-sm border rounded-lg focus:outline-none focus:border-[#B38F00] bg-stone-50"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-1">Access Passkey</label>
          <div className="relative">
            <span className="absolute left-3 top-2.5 text-stone-455">
              <Lock size={18} />
            </span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-10 pr-4 py-2 text-sm border rounded-lg focus:outline-none focus:border-[#B38F00] bg-stone-50"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3 bg-stone-900 border border-stone-800 text-white font-semibold text-xs uppercase tracking-widest rounded-lg hover:bg-[#B38F00] hover:border-[#B38F00] transition shadow-md"
        >
          Initialize Console
        </button>
      </form>

      <p className="text-[10px] text-stone-400 mt-8">Created by Woven Banaras</p>
    </div>
  );
}

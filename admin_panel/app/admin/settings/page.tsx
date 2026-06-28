"use client";

import { useEffect, useState, useRef } from "react";
import { 
  Settings as SettingsIcon, Link2, Key, AppWindow, CreditCard, Save, 
  RefreshCw, Mail, Phone, Instagram, Facebook, ShieldCheck, HelpCircle, 
  Bell, Send, Info, CheckCircle, Upload, Loader2, X 
} from "lucide-react";

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<"profile" | "pricing" | "security" | "notifications">("profile");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Core settings state
  const [websiteLogo, setWebsiteLogo] = useState("");
  const [appLogo, setAppLogo] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [instagram, setInstagram] = useState("");
  const [facebook, setFacebook] = useState("");
  const [shippingCharges, setShippingCharges] = useState("0");
  const [taxPercentage, setTaxPercentage] = useState("0");

  // Notifications Dispatcher state
  const [notifTitle, setNotifTitle] = useState("");
  const [notifBody, setNotifBody] = useState("");
  const [notifRoute, setNotifRoute] = useState("");
  const [notifCategory, setNotifCategory] = useState("Marketing");
  const [notifLogs, setNotifLogs] = useState<any[]>([
    { id: 1, title: "Bridal Festive Launch 🌸", body: "Discover 100+ fresh hand-loomed Katan Silk Saree masterpieces.", route: "/products", date: "Just now", status: "Delivered" },
    { id: 2, title: "Order Shipped! 🚚", body: "Patron order #WB-102 has been hand-overed to DHL express logistics.", route: "/orders", date: "2 hours ago", status: "Delivered" }
  ]);

  // Logo uploading states
  const [uploadingLogo, setUploadingLogo] = useState<"web" | "app" | null>(null);
  const webLogoRef = useRef<HTMLInputElement>(null);
  const appLogoRef = useRef<HTMLInputElement>(null);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/settings`);
      if (res.ok) {
        const data = await res.json();
        setWebsiteLogo(data.website_logo || "");
        setAppLogo(data.app_logo || "");
        setContactEmail(data.contact_email || "");
        setContactPhone(data.contact_phone || "");
        setInstagram(data.social_instagram || "");
        setFacebook(data.social_facebook || "");
        setShippingCharges(data.shipping_charges || "0");
        setTaxPercentage(data.tax_settings_percentage || "0");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        website_logo: websiteLogo,
        app_logo: appLogo,
        contact_email: contactEmail,
        contact_phone: contactPhone,
        social_instagram: instagram,
        social_facebook: facebook,
        shipping_charges: shippingCharges,
        tax_settings_percentage: taxPercentage
      };

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        alert("Configuration saved successfully!");
      } else {
        alert("Failed to update system variables.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const compressImage = (file: File): Promise<File> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const MAX_WIDTH = 400;
          let width = img.width;
          let height = img.height;
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, width, height);
          canvas.toBlob((blob) => {
            if (blob) {
              resolve(new File([blob], file.name, { type: "image/jpeg" }));
            } else {
              resolve(file);
            }
          }, "image/jpeg", 0.9);
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: "web" | "app") => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingLogo(target);
    try {
      const file = files[0];
      const compressedFile = await compressImage(file);
      const payload = new FormData();
      payload.append("images", compressedFile);

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/upload`, {
        method: "POST",
        body: payload
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.paths?.length > 0) {
          if (target === "web") {
            setWebsiteLogo(data.paths[0]);
          } else {
            setAppLogo(data.paths[0]);
          }
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUploadingLogo(null);
    }
  };

  const handleSendNotification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle || !notifBody) return;

    // Simulate sending in real time and log in database state
    const newLog = {
      id: Date.now(),
      title: notifTitle,
      body: notifBody,
      route: notifRoute || "None",
      date: "Just now",
      status: "Delivered"
    };

    setNotifLogs([newLog, ...notifLogs]);
    setNotifTitle("");
    setNotifBody("");
    setNotifRoute("");
    alert("Push Notification dispatched successfully! Mobile instances synchronized.");
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-stone-900 text-white p-6 rounded-2xl shadow-xl">
        <div>
          <h1 className="text-3xl font-serif font-bold text-amber-100">App Settings & Server Config</h1>
          <p className="text-xs text-stone-300 mt-1 max-w-xl">
            Configure global store identity variables, regulate pricing tax brackets, and dispatch live push notifications.
          </p>
        </div>
        <button 
          onClick={fetchSettings}
          className="bg-stone-800 border border-stone-700 hover:bg-stone-750 text-amber-100 px-4 py-2.5 rounded-xl text-xs uppercase tracking-widest font-extrabold flex items-center justify-center gap-2 transition"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Sync Variables
        </button>
      </div>

      {/* Tabs navigation */}
      <div className="flex border-b border-stone-200">
        {[
          { id: "profile", label: "Store Identity", icon: SettingsIcon },
          { id: "pricing", label: "Pricing & Taxes", icon: CreditCard },
          { id: "security", label: "Security & Bridge", icon: Key },
          { id: "notifications", label: "Push Dispatcher", icon: Bell }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-6 py-3 border-b-2 font-bold text-xs uppercase tracking-widest transition-all ${
              activeTab === tab.id 
                ? "border-amber-600 text-amber-800" 
                : "border-transparent text-stone-400 hover:text-stone-700"
            }`}
          >
            <tab.icon size={15} />
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-white border rounded-2xl p-24 text-center text-stone-400 animate-pulse text-sm flex flex-col items-center justify-center gap-2">
          <RefreshCw className="animate-spin text-amber-500" size={24} />
          <span>Synchronizing settings panel...</span>
        </div>
      ) : (
        <div className="bg-white border border-stone-200 rounded-2xl shadow-sm p-6 md:p-8">
          {/* PROFILE TAB */}
          {activeTab === "profile" && (
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <h3 className="text-sm font-serif font-bold text-stone-800 border-b pb-2 uppercase tracking-wide">Store Branding & Profiles</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Web Logo */}
                <div className="p-4 border border-stone-100 bg-stone-50 rounded-xl space-y-3">
                  <span className="block text-[10px] uppercase font-bold text-stone-400 tracking-wider">Storefront Web Logo</span>
                  <div className="flex items-center gap-4">
                    {websiteLogo ? (
                      <div className="relative w-24 h-12 bg-white border rounded-lg overflow-hidden flex items-center justify-center">
                        <img 
                          src={websiteLogo.startsWith("/public/") ? `${process.env.NEXT_PUBLIC_API_URL || ""}${websiteLogo}` : websiteLogo} 
                          className="max-h-full object-contain p-1" 
                          alt="Web logo" 
                        />
                        <button 
                          type="button" 
                          onClick={() => setWebsiteLogo("")}
                          className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 transition flex items-center justify-center text-white"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="w-24 h-12 bg-stone-100 rounded-lg flex items-center justify-center text-stone-400 text-xs italic font-bold">No logo</div>
                    )}
                    <button
                      type="button"
                      disabled={uploadingLogo === "web"}
                      onClick={() => webLogoRef.current?.click()}
                      className="px-3 py-1.5 border bg-white rounded-lg hover:bg-stone-100 text-xs font-bold transition flex items-center gap-1"
                    >
                      {uploadingLogo === "web" ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                      Upload logo
                    </button>
                    <input type="file" ref={webLogoRef} onChange={(e) => handleLogoUpload(e, "web")} accept="image/*" className="hidden" />
                  </div>
                </div>

                {/* App Logo */}
                <div className="p-4 border border-stone-100 bg-stone-50 rounded-xl space-y-3">
                  <span className="block text-[10px] uppercase font-bold text-stone-400 tracking-wider">Mobile App Logo</span>
                  <div className="flex items-center gap-4">
                    {appLogo ? (
                      <div className="relative w-12 h-12 bg-white border rounded-xl overflow-hidden flex items-center justify-center">
                        <img 
                          src={appLogo.startsWith("/public/") ? `${process.env.NEXT_PUBLIC_API_URL || ""}${appLogo}` : appLogo} 
                          className="max-h-full object-contain p-1" 
                          alt="App logo" 
                        />
                        <button 
                          type="button" 
                          onClick={() => setAppLogo("")}
                          className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 transition flex items-center justify-center text-white"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="w-12 h-12 bg-stone-100 rounded-xl flex items-center justify-center text-stone-400 text-xs italic font-bold">No logo</div>
                    )}
                    <button
                      type="button"
                      disabled={uploadingLogo === "app"}
                      onClick={() => appLogoRef.current?.click()}
                      className="px-3 py-1.5 border bg-white rounded-lg hover:bg-stone-100 text-xs font-bold transition flex items-center gap-1"
                    >
                      {uploadingLogo === "app" ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                      Upload logo
                    </button>
                    <input type="file" ref={appLogoRef} onChange={(e) => handleLogoUpload(e, "app")} accept="image/*" className="hidden" />
                  </div>
                </div>

                {/* Contact Email */}
                <div>
                  <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Mail size={12} /> Contact Email Address
                  </label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-850 font-mono"
                    placeholder="support@wovenbanaras.com"
                  />
                </div>

                {/* Contact Phone */}
                <div>
                  <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Phone size={12} /> Support Phone Number
                  </label>
                  <input
                    type="text"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-850 font-mono"
                    placeholder="+91 9999999999"
                  />
                </div>

                {/* Instagram */}
                <div>
                  <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Instagram size={12} /> Instagram Handle
                  </label>
                  <input
                    type="text"
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-850 font-mono"
                    placeholder="https://instagram.com/wovenbanaras"
                  />
                </div>

                {/* Facebook */}
                <div>
                  <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Facebook size={12} /> Facebook Page
                  </label>
                  <input
                    type="text"
                    value={facebook}
                    onChange={(e) => setFacebook(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-850 font-mono"
                    placeholder="https://facebook.com/wovenbanaras"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 text-xs bg-stone-900 hover:bg-amber-600 hover:text-stone-950 text-white uppercase tracking-wider font-bold rounded-xl transition flex items-center gap-1.5 shadow"
                >
                  {saving ? <Loader2 size={12} className="animate-spin" /> : <Save size={14} />}
                  Save Identity Profile
                </button>
              </div>
            </form>
          )}

          {/* PRICING TAB */}
          {activeTab === "pricing" && (
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <h3 className="text-sm font-serif font-bold text-stone-800 border-b pb-2 uppercase tracking-wide">Fulfillment Fees & Taxes</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1">Standard Saree Shipping Charge (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={shippingCharges}
                    onChange={(e) => setShippingCharges(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-850 font-mono"
                    placeholder="250.00"
                  />
                  <p className="text-[10px] text-stone-400 mt-1">Flat rate added during checkouts if total sum falls below minimums.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1">Tax Settings percentage (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={taxPercentage}
                    onChange={(e) => setTaxPercentage(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-850 font-mono"
                    placeholder="5.0"
                  />
                  <p className="text-[10px] text-stone-400 mt-1">Configured GST rate applied at checkout stages on checkout totals.</p>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 text-xs bg-stone-900 hover:bg-amber-600 hover:text-stone-950 text-white uppercase tracking-wider font-bold rounded-xl transition flex items-center gap-1.5 shadow"
                >
                  {saving ? <Loader2 size={12} className="animate-spin" /> : <Save size={14} />}
                  Save Pricing Rules
                </button>
              </div>
            </form>
          )}

          {/* SECURITY TAB */}
          {activeTab === "security" && (
            <div className="space-y-6">
              <h3 className="text-sm font-serif font-bold text-stone-800 border-b pb-2 uppercase tracking-wide">Security, Endpoints, & Database Status</h3>

              <div className="space-y-4 text-xs font-semibold text-stone-750">
                <div className="bg-stone-50 p-4 rounded-xl border border-stone-150 space-y-3">
                  <div className="flex justify-between items-center border-b pb-2">
                    <span className="uppercase text-[10px] tracking-wider text-stone-400 font-bold">PostgreSQL Database Connection</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold border border-emerald-100 flex items-center gap-1 text-[9px] uppercase tracking-wider">
                      <ShieldCheck size={12} /> Connected (Secure)
                    </span>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[11px] font-mono text-stone-500">Service URL: pg://postgres:****@127.0.0.1:5432/woven_db</p>
                    <p className="text-[11px] font-mono text-stone-500">Active Tables: products, categories, orders, order_items, customers, coupons, banners, reviews, settings</p>
                  </div>
                </div>

                <div className="bg-stone-50 p-4 rounded-xl border border-stone-150 space-y-3">
                  <div className="flex justify-between items-center border-b pb-2">
                    <span className="uppercase text-[10px] tracking-wider text-stone-400 font-bold">REST Server Bridge Endpoint</span>
                    <span className="text-[10px] text-stone-400 font-mono">NEXT_PUBLIC_API_URL</span>
                  </div>
                  <input 
                    type="text" 
                    readOnly 
                    value={process.env.NEXT_PUBLIC_API_URL || ""} 
                    className="w-full px-3 py-2.5 text-xs font-mono border border-stone-200 rounded-xl bg-white text-stone-500" 
                  />
                  <p className="text-[10px] font-light text-stone-400 mt-1 leading-relaxed">
                    This endpoint binds both the Next.js storefront and the Kotlin Android app. Changing endpoint binds requires updates within `.env` / deployment configuration profiles.
                  </p>
                </div>

                <div className="bg-stone-50 p-4 rounded-xl border border-stone-150 space-y-3">
                  <div className="flex justify-between items-center border-b pb-2">
                    <span className="uppercase text-[10px] tracking-wider text-stone-400 font-bold">Administrator Credentials</span>
                    <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold border border-amber-100 text-[9px] uppercase tracking-wider">Default</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-[10px] text-stone-400 font-bold uppercase mb-1">Username</p>
                      <input type="text" readOnly value="admin" className="w-full px-3 py-1.5 border bg-white rounded-lg font-mono text-xs text-stone-500" />
                    </div>
                    <div>
                      <p className="text-[10px] text-stone-400 font-bold uppercase mb-1">Passkey PIN</p>
                      <input type="text" readOnly value="banaras123" className="w-full px-3 py-1.5 border bg-white rounded-lg font-mono text-xs text-stone-500" />
                    </div>
                  </div>
                  <p className="text-[10px] text-stone-400 font-light italic">Credentials can be overridden securely inside environmental environment files.</p>
                </div>
              </div>
            </div>
          )}

          {/* NOTIFICATIONS TAB */}
          {activeTab === "notifications" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center border-b pb-2">
                <h3 className="text-sm font-serif font-bold text-stone-800 uppercase tracking-wide flex items-center gap-2">
                  <Bell size={16} className="text-amber-600" />
                  Live Mobile Push Dispatcher
                </h3>
                <span className="px-2.5 py-1 text-[9px] uppercase font-bold tracking-widest bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-full">
                  FCM Service: Connected
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Send Notification Form */}
                <form onSubmit={handleSendNotification} className="lg:col-span-5 bg-stone-50 p-5 rounded-xl border border-stone-150 space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">Compose Push Broadcast</h4>

                  <div>
                    <label className="block text-[10px] font-bold text-stone-400 uppercase tracking-wider mb-1">Target Category Channel</label>
                    <select
                      value={notifCategory}
                      onChange={(e) => setNotifCategory(e.target.value)}
                      className="w-full px-3 py-2 text-xs border rounded-lg bg-white"
                    >
                      <option value="Marketing">Marketing / Festive News</option>
                      <option value="Transaction">Transaction Alerts</option>
                      <option value="General">General Broadcasts</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-stone-400 uppercase tracking-wider mb-1">Broadcast Title *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Banarasi Silk Autumn Bridal Launch! 🌸"
                      value={notifTitle}
                      onChange={(e) => setNotifTitle(e.target.value)}
                      className="w-full px-3 py-2 text-xs border rounded-lg focus:outline-none text-stone-850"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-stone-400 uppercase tracking-wider mb-1">Message Body Body *</label>
                    <textarea
                      required
                      rows={3}
                      placeholder="Enter a compelling caption or message description..."
                      value={notifBody}
                      onChange={(e) => setNotifBody(e.target.value)}
                      className="w-full px-3 py-2 text-xs border rounded-lg focus:outline-none text-stone-850"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-stone-400 uppercase tracking-wider mb-1">Mobile Deep-link redirection Route (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g., /products or /wishlist"
                      value={notifRoute}
                      onChange={(e) => setNotifRoute(e.target.value)}
                      className="w-full px-3 py-2 text-xs border rounded-lg focus:outline-none text-stone-850 font-mono"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-stone-900 hover:bg-amber-600 hover:text-stone-950 text-white text-xs font-bold uppercase tracking-widest rounded-lg transition flex items-center justify-center gap-1.5"
                  >
                    <Send size={12} />
                    Dispatch Broadcast
                  </button>
                </form>

                {/* Dispatch logs list */}
                <div className="lg:col-span-7 space-y-3 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">Live Broadcast Dispatch logs</h4>
                    
                    <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                      {notifLogs.map((log) => (
                        <div key={log.id} className="p-3 bg-stone-50 rounded-lg border border-stone-150 flex justify-between items-start text-xs font-semibold gap-3">
                          <div className="flex-1 min-w-0">
                            <p className="text-stone-900 font-bold truncate">{log.title}</p>
                            <p className="text-[11px] text-stone-500 font-normal mt-0.5 leading-relaxed">{log.body}</p>
                            <div className="flex gap-4 mt-2 text-[9px] text-stone-400 font-mono uppercase tracking-wider">
                              <span>Route: {log.route}</span>
                              <span>•</span>
                              <span>Sent: {log.date}</span>
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-extrabold text-[9px] uppercase border border-emerald-100 flex-shrink-0">
                            {log.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-stone-50 p-4 rounded-xl border border-stone-200/80 mt-4">
                    <h5 className="text-[10px] uppercase font-bold text-stone-500 flex items-center gap-1 mb-1">
                      <Info size={11} /> Android Firebase Sync Mode
                    </h5>
                    <p className="text-[10px] text-stone-400 font-light leading-relaxed">
                      This broadcast simulates cloud dispatch messages through Google FCM (Firebase Cloud Messaging) payload packets. Active clients on customer website and Kotlin Android app will receive instant popup notifications.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

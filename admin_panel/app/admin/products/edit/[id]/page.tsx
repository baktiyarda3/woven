"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import { 
  ArrowLeft, Save, Upload, X, Loader2, ArrowLeftRight, Check, Eye, EyeOff, 
  Sparkles, Tag, Layers, Info, DollarSign, Package, FileText, ChevronLeft, ChevronRight
} from "lucide-react";

export default function AdminEditProductPage() {
  const router = useRouter();
  const params = useParams();
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [uploadError, setUploadError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    title: "",
    slug: "",
    category_id: "",
    subcategory: "",
    sku: "",
    barcode: "",
    brand: "Woven Banaras",
    fabric: "Pure Silk",
    color: "",
    size: "Standard (5.5m + 0.8m blouse)",
    weight: "0.8 kg",
    price: "",
    sale_price: "",
    cost_price: "",
    stock: "",
    low_stock_alert: "5",
    description: "",
    specifications: "",
    tags: "",
    is_featured: false,
    is_new_arrival: false,
    is_best_seller: false,
    is_trending: false,
    is_active: true,
    image_url: ""
  });

  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
    Promise.all([
      fetch(`${apiUrl}/api/categories`).then(res => res.ok ? res.json() : []),
      fetch(`${apiUrl}/api/products/${params.id}`).then(res => res.ok ? res.json() : null)
    ]).then(([catData, prodData]) => {
      setCategories(catData || []);
      if (prodData) {
        setFormData({
          title: prodData.title || "",
          slug: prodData.slug || "",
          category_id: prodData.category_id?.toString() || "",
          subcategory: prodData.subcategory || "",
          sku: prodData.sku || "",
          barcode: prodData.barcode || "",
          brand: prodData.brand || "Woven Banaras",
          fabric: prodData.fabric || "Pure Silk",
          color: prodData.color || "",
          size: prodData.size || "Standard (5.5m + 0.8m blouse)",
          weight: prodData.weight || "0.8 kg",
          price: prodData.price?.toString() || "",
          sale_price: prodData.sale_price?.toString() || "",
          cost_price: prodData.cost_price?.toString() || "",
          stock: prodData.stock?.toString() || "0",
          low_stock_alert: prodData.low_stock_alert?.toString() || "5",
          description: prodData.description || "",
          specifications: prodData.specifications || "",
          tags: prodData.tags || "",
          is_featured: prodData.is_featured === true,
          is_new_arrival: prodData.is_new_arrival === true,
          is_best_seller: prodData.is_best_seller === true,
          is_trending: prodData.is_trending === true,
          is_active: prodData.is_active !== false,
          image_url: prodData.image_url || ""
        });

        const rawUrlField = prodData.image_url || "";
        const urls = rawUrlField ? rawUrlField.split(",").map((u: string) => u.trim()) : [];
        setUploadedImages(urls);
      }
      setLoading(false);
    }).catch(err => {
      console.error(err);
      setLoading(false);
    });
  }, [params.id]);

  // Client-side auto image compression using Canvas
  const compressImage = (file: File): Promise<File> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const MAX_WIDTH = 1200;
          const MAX_HEIGHT = 1200;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, width, height);

          canvas.toBlob((blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name.replace(/\.[^/.]+$/, "") + ".jpg", {
                type: "image/jpeg",
                lastModified: Date.now()
              });
              resolve(compressedFile);
            } else {
              resolve(file);
            }
          }, "image/jpeg", 0.82); // 82% JPEG Quality
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  // Process files (compress and upload)
  const processAndUploadFiles = async (files: FileList) => {
    if (files.length === 0) return;
    setUploading(true);
    setUploadError("");

    try {
      const payload = new FormData();
      let count = 0;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file.type.startsWith("image/")) continue;
        
        const compressedFile = await compressImage(file);
        payload.append("images", compressedFile);
        count++;
        if (count >= 10) break;
      }

      if (count === 0) {
        setUploading(false);
        return;
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/upload`, {
        method: "POST",
        body: payload
      });

      if (!res.ok) {
        throw new Error("Server rejected image upload request.");
      }

      const data = await res.json();
      if (data.success && data.paths) {
        const nextImages = [...uploadedImages, ...data.paths].slice(0, 10);
        setUploadedImages(nextImages);
        setFormData(prev => ({ ...prev, image_url: nextImages.join(",") }));
      }
    } catch (err: any) {
      setUploadError(err.message || "Failed to compress or upload image files.");
    } finally {
      setUploading(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) processAndUploadFiles(files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files) processAndUploadFiles(files);
  };

  const handleRemoveImage = (index: number) => {
    const nextImages = uploadedImages.filter((_, i) => i !== index);
    setUploadedImages(nextImages);
    setFormData(prev => ({ ...prev, image_url: nextImages.join(",") }));
  };

  const handleMoveImage = (index: number, direction: "left" | "right") => {
    const nextImages = [...uploadedImages];
    if (direction === "left" && index > 0) {
      const temp = nextImages[index];
      nextImages[index] = nextImages[index - 1];
      nextImages[index - 1] = temp;
    } else if (direction === "right" && index < nextImages.length - 1) {
      const temp = nextImages[index];
      nextImages[index] = nextImages[index + 1];
      nextImages[index + 1] = temp;
    }
    setUploadedImages(nextImages);
    setFormData(prev => ({ ...prev, image_url: nextImages.join(",") }));
  };

  const handleTitleChange = (val: string) => {
    const generatedSlug = val
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    setFormData(prev => ({ ...prev, title: val, slug: generatedSlug }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.price || !formData.category_id) {
      alert("Please enter title, category, and standard price.");
      return;
    }

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const payload = {
        ...formData,
        category_id: parseInt(formData.category_id),
        price: parseFloat(formData.price),
        sale_price: formData.sale_price ? parseFloat(formData.sale_price) : null,
        cost_price: formData.cost_price ? parseFloat(formData.cost_price) : null,
        stock: parseInt(formData.stock) || 0,
        low_stock_alert: parseInt(formData.low_stock_alert) || 5,
        is_featured: formData.is_featured,
        is_new_arrival: formData.is_new_arrival,
        is_best_seller: formData.is_best_seller,
        is_trending: formData.is_trending,
        is_active: formData.is_active
      };

      const res = await fetch(`${apiUrl}/api/products/${params.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        router.push("/admin/products");
      } else {
        const errData = await res.json();
        alert(`Error saving saree modifications: ${errData.error || "Unknown response"}`);
      }
    } catch (err: any) {
      console.error(err);
      alert(`Network error saving modifications: ${err.message}`);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top action bar */}
      <div className="flex items-center gap-3">
        <button 
          type="button"
          onClick={() => router.push("/admin/products")}
          className="p-2 border rounded-xl bg-white shadow-sm hover:bg-stone-50 text-stone-500 transition"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-3xl font-serif font-bold text-stone-900">Modify Saree Metrics</h1>
          <p className="text-xs text-stone-400 mt-0.5 font-medium">Fine-tune luxury catalog details, price structures, metadata, and loom storage.</p>
        </div>
      </div>

      {loading ? (
        <div className="py-24 text-center text-stone-400 animate-pulse text-sm flex flex-col items-center justify-center gap-3 bg-white border border-stone-200 rounded-2xl">
          <Loader2 className="animate-spin text-amber-500" size={24} />
          <span>Retrieving handloom masterpiece coordinates...</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* SECTION 1: DESIGN PROFILE */}
          <div className="bg-white border border-stone-200 rounded-2xl shadow-sm p-6 md:p-8 space-y-6">
            <div className="flex items-center gap-2 pb-3 border-b border-stone-100">
              <Sparkles className="text-amber-600" size={18} />
              <h2 className="text-sm font-serif font-bold uppercase tracking-wider text-amber-900">Aesthetic Design Profile</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Product Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Katan Silk Crimson Kadhwa Saree"
                  value={formData.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">URL Slug (Auto Generated)</label>
                <input
                  type="text"
                  placeholder="katan-silk-crimson-kadhwa-saree"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl bg-stone-50 text-stone-600 font-mono focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Weave Variant / Signature</label>
                <input
                  type="text"
                  placeholder="e.g., Kadwa Weave / Banarasi Shalu"
                  value={formData.variant_name}
                  onChange={(e) => setFormData({ ...formData, variant_name: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Brand Name</label>
                <input
                  type="text"
                  placeholder="Woven Banaras"
                  value={formData.brand}
                  onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Loom Category *</label>
                <select
                  required
                  value={formData.category_id}
                  onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-700"
                >
                  <option value="">Select Loom Category...</option>
                  {categories.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Subcategory</label>
                <input
                  type="text"
                  placeholder="e.g., Kora Organza, Tanchoi, Georgette"
                  value={formData.subcategory}
                  onChange={(e) => setFormData({ ...formData, subcategory: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Narrative Story / Description</label>
              <textarea
                placeholder="Tell the grand story behind this masterpiece's handloom weaving, its historic pattern origin, and design concept..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={4}
                className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
              />
            </div>
          </div>

          {/* SECTION 2: CRAFT & MATERIAL SPECIFICATIONS */}
          <div className="bg-white border border-stone-200 rounded-2xl shadow-sm p-6 md:p-8 space-y-6">
            <div className="flex items-center gap-2 pb-3 border-b border-stone-100">
              <Layers className="text-amber-600" size={18} />
              <h2 className="text-sm font-serif font-bold uppercase tracking-wider text-amber-900">Craftsmanship & Material Specs</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Fabric Sourcing</label>
                <input
                  type="text"
                  placeholder="e.g., 100% Katan Mulberry Silk"
                  value={formData.fabric}
                  onChange={(e) => setFormData({ ...formData, fabric: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Warp & Weft / Zari</label>
                <input
                  type="text"
                  placeholder="e.g., Pure Gold & Silver Kalabattu Zari"
                  value={formData.warp_weft}
                  onChange={(e) => setFormData({ ...formData, warp_weft: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Weaving Craft / Pattern</label>
                <input
                  type="text"
                  placeholder="e.g., Kadhwa Jamdani / Booti motifs"
                  value={formData.craftsmanship}
                  onChange={(e) => setFormData({ ...formData, craftsmanship: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Color Shade</label>
                <input
                  type="text"
                  placeholder="e.g., Royal Crimson Red"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Saree Dimensions / Size</label>
                <input
                  type="text"
                  placeholder="Standard Saree (5.5m + 0.8m blouse)"
                  value={formData.size}
                  onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Saree Weight</label>
                <input
                  type="text"
                  placeholder="0.85 kg"
                  value={formData.weight}
                  onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Technical Specifications</label>
                <textarea
                  placeholder="e.g., Border Width: 8 inches; Pallu length: 1.2m; Thread density: 120 count..."
                  value={formData.specifications}
                  onChange={(e) => setFormData({ ...formData, specifications: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Product Tags (Comma separated)</label>
                <textarea
                  placeholder="e.g., katan, crimson, wedding, banarasi-silk, kadhwa"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition font-mono"
                />
              </div>
            </div>
          </div>

          {/* SECTION 3: PRICING, SKUs & INVENTORY */}
          <div className="bg-white border border-stone-200 rounded-2xl shadow-sm p-6 md:p-8 space-y-6">
            <div className="flex items-center gap-2 pb-3 border-b border-stone-100">
              <DollarSign className="text-amber-600" size={18} />
              <h2 className="text-sm font-serif font-bold uppercase tracking-wider text-amber-900">Inventory & Pricing Details</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Standard Price (INR ₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="45000"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Sale Price / Discounted (INR ₹)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="39999"
                  value={formData.sale_price}
                  onChange={(e) => setFormData({ ...formData, sale_price: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Cost Price / Loom Cost (INR ₹)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="21000"
                  value={formData.cost_price}
                  onChange={(e) => setFormData({ ...formData, cost_price: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">SKU Code</label>
                <input
                  type="text"
                  placeholder="e.g., WB-KTN-CRIM-01"
                  value={formData.sku}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Barcode ID</label>
                <input
                  type="text"
                  placeholder="e.g., 8901234567890"
                  value={formData.barcode}
                  onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Loom Stock Count *</label>
                <input
                  type="number"
                  required
                  placeholder="10"
                  value={formData.stock}
                  onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1">Low Stock Alert Level</label>
                <input
                  type="number"
                  placeholder="3"
                  value={formData.low_stock_alert}
                  onChange={(e) => setFormData({ ...formData, low_stock_alert: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono transition"
                />
              </div>
            </div>
          </div>

          {/* SECTION 4: LUXURY GRAPHICS AND GALLERY */}
          <div className="bg-white border border-stone-200 rounded-2xl shadow-sm p-6 md:p-8 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <Upload className="text-amber-600" size={18} />
                <h2 className="text-sm font-serif font-bold uppercase tracking-wider text-amber-900">Artisan Gallery & Media</h2>
              </div>
              <span className="text-[10px] uppercase font-bold text-stone-400 font-mono">Accepts up to 10 images</span>
            </div>

            <div className="space-y-4">
              {/* Drag & Drop Canvas-Compressed Image Uploader Area */}
              <div 
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex flex-col items-center justify-center w-full h-44 border-2 border-dashed rounded-2xl cursor-pointer transition text-center px-4 select-none ${
                  isDragging 
                    ? "border-amber-500 bg-amber-50/40" 
                    : "border-stone-200 bg-stone-50/50 hover:bg-stone-50 hover:border-amber-500"
                }`}
              >
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  {uploading ? (
                    <Loader2 size={32} className="text-amber-600 animate-spin mb-3" />
                  ) : (
                    <Upload size={32} className="text-stone-400 mb-3" />
                  )}
                  <p className="mb-1 text-xs text-stone-700 font-extrabold uppercase tracking-widest">
                    {uploading ? "Compressing & Uploading Saree Images..." : "Drag & Drop Saree Images here"}
                  </p>
                  <p className="text-[10px] text-stone-400 font-bold mt-1">
                    Or click to browse your computer. Supports auto image compression (Up to 10MB each).
                  </p>
                </div>
                <input 
                  type="file" 
                  ref={fileInputRef}
                  className="hidden" 
                  multiple 
                  accept="image/*" 
                  disabled={uploading}
                  onChange={handleImageUpload} 
                />
              </div>

              {uploadError && (
                <p className="text-xs text-rose-600 font-semibold">{uploadError}</p>
              )}

              {/* Premium Preview Gallery with sorting and deleting capabilities */}
              {uploadedImages.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-[10px] uppercase font-extrabold tracking-widest text-stone-400">Preview Saree Images (Click arrows to reorder)</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-1">
                    {uploadedImages.map((img, index) => {
                      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
                      const previewUrl = img.startsWith("/public/") ? `${apiUrl}${img}` : img;
                      return (
                        <div key={index} className="relative group rounded-xl overflow-hidden aspect-square border border-stone-200 shadow-sm bg-stone-100">
                          <img 
                            src={previewUrl} 
                            alt={`Saree Frame ${index + 1}`} 
                            className="w-full h-full object-cover transition duration-300 group-hover:scale-105" 
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(index)}
                            className="absolute top-1.5 right-1.5 p-1 bg-rose-600 hover:bg-rose-700 text-white rounded-full shadow transition"
                            title="Remove Image"
                          >
                            <X size={12} />
                          </button>
                          
                          {/* Left / Right sorting buttons */}
                          <div className="absolute bottom-1.5 right-1.5 flex gap-1">
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => handleMoveImage(index, "left")}
                              className="p-1 bg-stone-900/70 hover:bg-stone-900 text-white rounded disabled:opacity-30 transition"
                              title="Move Image Left"
                            >
                              <ChevronLeft size={10} />
                            </button>
                            <button
                              type="button"
                              disabled={index === uploadedImages.length - 1}
                              onClick={() => handleMoveImage(index, "right")}
                              className="p-1 bg-stone-900/70 hover:bg-stone-900 text-white rounded disabled:opacity-30 transition"
                              title="Move Image Right"
                            >
                              <ChevronRight size={10} />
                            </button>
                          </div>

                          <div className="absolute bottom-1.5 left-1.5 bg-black/60 text-amber-100 px-1.5 py-0.5 rounded text-[8px] font-bold font-mono">
                            {index === 0 ? "Cover" : `#${index + 1}`}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* SECTION 5: SYSTEM AND BADGES SETTINGS */}
          <div className="bg-white border border-stone-200 rounded-2xl shadow-sm p-6 md:p-8 space-y-6">
            <div className="flex items-center gap-2 pb-3 border-b border-stone-100">
              <Tag className="text-amber-600" size={18} />
              <h2 className="text-sm font-serif font-bold uppercase tracking-wider text-amber-900">System Visibility & Collections</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
              <label className="flex items-center justify-between p-3.5 border border-stone-100 rounded-xl hover:bg-stone-50 cursor-pointer transition select-none">
                <div>
                  <span className="block text-xs font-bold text-stone-850">Featured Item</span>
                  <span className="text-[10px] text-stone-400 mt-0.5 block">Show on main sliders</span>
                </div>
                <input
                  type="checkbox"
                  checked={formData.is_featured}
                  onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                  className="w-4.5 h-4.5 rounded border-stone-300 text-amber-600 focus:ring-amber-500 focus:ring-offset-0 focus:ring-0 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 border border-stone-100 rounded-xl hover:bg-stone-50 cursor-pointer transition select-none">
                <div>
                  <span className="block text-xs font-bold text-stone-850">New Arrival</span>
                  <span className="text-[10px] text-stone-400 mt-0.5 block">Mark with 'New' flag</span>
                </div>
                <input
                  type="checkbox"
                  checked={formData.is_new_arrival}
                  onChange={(e) => setFormData({ ...formData, is_new_arrival: e.target.checked })}
                  className="w-4.5 h-4.5 rounded border-stone-300 text-amber-600 focus:ring-amber-500 focus:ring-offset-0 focus:ring-0 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 border border-stone-100 rounded-xl hover:bg-stone-50 cursor-pointer transition select-none">
                <div>
                  <span className="block text-xs font-bold text-stone-850">Best Seller</span>
                  <span className="text-[10px] text-stone-400 mt-0.5 block">Indicate fast sales</span>
                </div>
                <input
                  type="checkbox"
                  checked={formData.is_best_seller}
                  onChange={(e) => setFormData({ ...formData, is_best_seller: e.target.checked })}
                  className="w-4.5 h-4.5 rounded border-stone-300 text-amber-600 focus:ring-amber-500 focus:ring-offset-0 focus:ring-0 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 border border-stone-100 rounded-xl hover:bg-stone-50 cursor-pointer transition select-none">
                <div>
                  <span className="block text-xs font-bold text-stone-850">Trending Item</span>
                  <span className="text-[10px] text-stone-400 mt-0.5 block">Hot demand badge</span>
                </div>
                <input
                  type="checkbox"
                  checked={formData.is_trending}
                  onChange={(e) => setFormData({ ...formData, is_trending: e.target.checked })}
                  className="w-4.5 h-4.5 rounded border-stone-300 text-amber-600 focus:ring-amber-500 focus:ring-offset-0 focus:ring-0 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 border border-stone-100 rounded-xl hover:bg-stone-50 cursor-pointer transition select-none">
                <div>
                  <span className="block text-xs font-bold text-stone-850">Active Catalog</span>
                  <span className="text-[10px] text-stone-400 mt-0.5 block">Visible to consumers</span>
                </div>
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-4.5 h-4.5 rounded border-stone-300 text-amber-600 focus:ring-amber-500 focus:ring-offset-0 focus:ring-0 cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Form controls */}
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => router.push("/admin/products")}
              className="px-6 py-3.5 border border-stone-200 text-xs font-extrabold uppercase tracking-widest text-stone-500 hover:bg-stone-50 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-3.5 bg-stone-900 border border-stone-800 hover:bg-amber-600 hover:border-amber-600 hover:text-stone-950 text-white text-xs font-extrabold uppercase tracking-widest rounded-xl flex items-center gap-2 transition shadow-lg"
            >
              <Save size={16} />
              Save Modifications
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

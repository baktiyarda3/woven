"use client";

import { useEffect, useState, useRef } from "react";
import { 
  Plus, Trash2, Edit, Upload, X, Loader2, Image as ImageIcon, 
  Link as LinkIcon, RefreshCw, Save, ToggleLeft, ToggleRight, Check 
} from "lucide-react";

export default function AdminBannersPage() {
  const [banners, setBanners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form State
  const [title, setTitle] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchBanners = () => {
    setLoading(true);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
    fetch(`${apiUrl}/api/banners`)
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        setBanners(data || []);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchBanners();
  }, []);

  // Client-side image canvas compression
  const compressImage = (file: File): Promise<File> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const MAX_WIDTH = 1440; // larger max width for banners
          const MAX_HEIGHT = 700;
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
          }, "image/jpeg", 0.85);
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setUploadError("");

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

      if (!res.ok) {
        throw new Error("Upload failed on server.");
      }

      const data = await res.json();
      if (data.success && data.paths && data.paths.length > 0) {
        setImageUrl(data.paths[0]);
      }
    } catch (err: any) {
      setUploadError(err.message || "Failed to process photo.");
    } finally {
      setUploading(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingId(null);
    setTitle("");
    setImageUrl("");
    setLinkUrl("");
    setIsActive(true);
    setUploadError("");
    setIsModalOpen(true);
  };

  const handleOpenEdit = (b: any) => {
    setEditingId(b.id);
    setTitle(b.title || "");
    setImageUrl(b.image_url || "");
    setLinkUrl(b.link_url || "");
    setIsActive(b.is_active !== false);
    setUploadError("");
    setIsModalOpen(true);
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl) {
      setUploadError("Please upload an image for the visual slide.");
      return;
    }

    const payload = {
      title: title.trim(),
      image_url: imageUrl,
      link_url: linkUrl.trim(),
      is_active: isActive
    };

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const method = editingId ? "PUT" : "POST";
      const url = editingId ? `${apiUrl}/api/banners/${editingId}` : `${apiUrl}/api/banners`;

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setIsModalOpen(false);
        fetchBanners();
      } else {
        const errData = await res.json();
        alert(`Error saving banner: ${errData.error || "Server issue"}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteBanner = async (id: number) => {
    if (!confirm("Are you sure you want to retire this promotional slide?")) return;
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/banners/${id}`, { method: "DELETE" });
      if (res.ok) {
        fetchBanners();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleActive = async (b: any) => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/banners/${b.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: b.title,
          image_url: b.image_url,
          link_url: b.link_url,
          is_active: !b.is_active
        })
      });
      if (res.ok) {
        fetchBanners();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-stone-900 text-white p-6 rounded-2xl shadow-xl">
        <div>
          <h1 className="text-3xl font-serif font-bold text-amber-100">Visual Hero Banners</h1>
          <p className="text-xs text-stone-300 mt-1 max-w-xl">
            Design showcase visual billboards, select target redirect links, and toggle drafts for active carousels on Web and Mobile.
          </p>
        </div>
        <button 
          onClick={handleOpenAdd} 
          className="bg-amber-600 hover:bg-amber-500 text-stone-950 px-5 py-3 rounded-xl text-xs uppercase tracking-widest font-bold flex items-center justify-center gap-2 transition shadow-lg self-stretch md:self-auto"
        >
          <Plus size={16} />
          Add Hero Banner
        </button>
      </div>

      {loading ? (
        <div className="py-24 text-center text-stone-400 animate-pulse text-sm flex flex-col items-center justify-center gap-3">
          <RefreshCw className="animate-spin text-amber-500" size={24} />
          <span>Synchronizing visual sliders...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {banners.map((b: any) => {
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
            const displayUrl = b.image_url?.startsWith("/public/") ? `${apiUrl}${b.image_url}` : b.image_url;
            return (
              <div key={b.id} className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between group hover:shadow transition duration-300">
                {/* Visual Cover */}
                <div className="relative h-48 w-full bg-stone-100 overflow-hidden">
                  <img 
                    src={displayUrl} 
                    alt={b.title || "Banner"} 
                    className="w-full h-full object-cover transition duration-300 group-hover:scale-102" 
                  />
                  <div className="absolute top-3 right-3 flex gap-2">
                    <span className={`px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider rounded-full border shadow-sm ${
                      b.is_active 
                        ? "bg-emerald-500 text-white border-emerald-400" 
                        : "bg-stone-800 text-stone-300 border-stone-700"
                    }`}>
                      {b.is_active ? "Live" : "Draft"}
                    </span>
                  </div>
                </div>

                {/* Info and Actions */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <h3 className="font-serif font-bold text-stone-900 text-lg leading-snug">{b.title || "Untitled Showcase Banner"}</h3>
                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-stone-400 mt-1.5">
                      <LinkIcon size={12} className="text-stone-300" />
                      <span className="truncate" title={b.link_url}>{b.link_url || "No Redirect Target Link"}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-stone-100">
                    <button 
                      onClick={() => handleToggleActive(b)}
                      className="text-xs font-bold text-stone-500 hover:text-stone-800 flex items-center gap-1.5"
                    >
                      {b.is_active ? (
                        <>
                          <ToggleRight className="text-emerald-500" size={20} />
                          <span>Switch to Draft</span>
                        </>
                      ) : (
                        <>
                          <ToggleLeft className="text-stone-400" size={20} />
                          <span>Switch to Live</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => handleOpenEdit(b)}
                        className="p-1.5 bg-stone-100 text-stone-700 hover:bg-stone-850 hover:text-white rounded-lg transition"
                        title="Edit Slider"
                      >
                        <Edit size={14} />
                      </button>
                      <button 
                        onClick={() => handleDeleteBanner(b.id)}
                        className="p-1.5 bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-600 hover:text-white rounded-lg transition"
                        title="Retire Slide"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {banners.length === 0 && (
            <div className="col-span-2 bg-white border border-stone-200 rounded-2xl p-20 text-center text-stone-400 flex flex-col items-center justify-center gap-2">
              <ImageIcon size={32} className="text-stone-300" />
              <p className="font-bold text-stone-800">No Hero Banners created yet.</p>
              <p className="text-xs text-stone-400">Deploy beautiful slideshow boards to capture customers' interest instantly.</p>
            </div>
          )}
        </div>
      )}

      {/* Slide Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 md:p-8 space-y-6 border border-stone-250">
            <div className="flex items-center justify-between pb-3 border-b">
              <h2 className="text-lg font-serif font-bold text-stone-900">
                {editingId ? "Modify Hero Banner" : "Deploy Live Hero Banner"}
              </h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-stone-400 hover:text-stone-700 transition"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveBanner} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1">Banner Headline Title</label>
                <input
                  type="text"
                  placeholder="e.g., Silk Autumn Festive Bridal Luxe"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-850"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1.5">Promotion Slide Graphic *</label>
                
                <div className="space-y-3">
                  <div className="flex items-center gap-4">
                    {/* Cover Preview */}
                    {imageUrl ? (
                      <div className="relative w-20 h-14 rounded-xl overflow-hidden border border-stone-200 flex-shrink-0 bg-stone-100">
                        <img 
                          src={imageUrl.startsWith("/public/") ? `${process.env.NEXT_PUBLIC_API_URL || ""}${imageUrl}` : imageUrl} 
                          alt="Cover preview" 
                          className="w-full h-full object-cover" 
                        />
                        <button
                          type="button"
                          onClick={() => setImageUrl("")}
                          className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 flex items-center justify-center text-white transition rounded-xl"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="w-20 h-14 bg-stone-50 border-2 border-dashed border-stone-200 rounded-xl flex items-center justify-center text-stone-400 flex-shrink-0">
                        <ImageIcon size={20} />
                      </div>
                    )}

                    {/* Upload button uploader */}
                    <div className="flex-1">
                      <button
                        type="button"
                        disabled={uploading}
                        onClick={() => fileInputRef.current?.click()}
                        className="bg-stone-50 hover:bg-stone-100 text-stone-700 border border-stone-200 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
                      >
                        {uploading ? (
                          <Loader2 size={12} className="animate-spin text-amber-500" />
                        ) : (
                          <Upload size={12} />
                        )}
                        Upload cover
                      </button>
                      <p className="text-[9px] text-stone-400 mt-1">Accepts PNG, JPG, JPEG. Compressed automatically.</p>
                    </div>
                  </div>
                  <input 
                    type="file" 
                    ref={fileInputRef}
                    className="hidden" 
                    accept="image/*" 
                    disabled={uploading}
                    onChange={handleImageUpload} 
                  />
                  {uploadError && <p className="text-xs text-rose-600 font-semibold">{uploadError}</p>}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1">Destination Target Route / Url</label>
                <input
                  type="text"
                  placeholder="e.g., /products or /categories/1"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-850 font-mono text-xs"
                />
              </div>

              <label className="flex items-center gap-3 p-3 border border-stone-100 rounded-xl hover:bg-stone-50 cursor-pointer select-none transition">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4.5 h-4.5 rounded border-stone-300 text-amber-600 focus:ring-amber-500"
                />
                <div>
                  <span className="block text-xs font-bold text-stone-800">Publish Immediately</span>
                  <span className="text-[10px] text-stone-400 block mt-0.5">Visible to customers in main slideshow</span>
                </div>
              </label>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 border text-xs font-bold uppercase tracking-wider rounded-xl text-stone-500 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs bg-stone-900 hover:bg-amber-600 hover:text-stone-950 text-white uppercase tracking-wider font-bold rounded-xl transition flex items-center gap-1.5 shadow"
                >
                  <Save size={14} />
                  Deploy Banner Slide
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState, useRef } from "react";
import { 
  Plus, Trash2, Edit, Upload, X, Loader2, Image as ImageIcon, 
  Layers, ChevronRight, RefreshCw, FolderTree, Save 
} from "lucide-react";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [parentId, setParentId] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchCategories = () => {
    setLoading(true);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
    fetch(`${apiUrl}/api/categories`)
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        setCategories(data || []);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // Compress image before upload
  const compressImage = (file: File): Promise<File> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 800;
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
        throw new Error("Category image upload failed.");
      }

      const data = await res.json();
      if (data.success && data.paths && data.paths.length > 0) {
        setImageUrl(data.paths[0]);
      }
    } catch (err: any) {
      setUploadError(err.message || "Upload error.");
    } finally {
      setUploading(false);
    }
  };

  const handleOpenAddModal = () => {
    setEditingId(null);
    setName("");
    setDescription("");
    setParentId("");
    setImageUrl("");
    setUploadError("");
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (cat: any) => {
    setEditingId(cat.id);
    setName(cat.name || "");
    setDescription(cat.description || "");
    setParentId(cat.parent_id?.toString() || "");
    setImageUrl(cat.image_url || "");
    setUploadError("");
    setIsModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const payload = {
      name: name.trim(),
      description: description.trim(),
      parent_id: parentId ? parseInt(parentId) : null,
      image_url: imageUrl
    };

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const method = editingId ? "PUT" : "POST";
      const url = editingId ? `${apiUrl}/api/categories/${editingId}` : `${apiUrl}/api/categories`;

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setIsModalOpen(false);
        fetchCategories();
      } else {
        const errData = await res.json();
        alert(`Failed to save category: ${errData.error || "Unknown server response"}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCategory = async (id: number) => {
    if (!confirm("Are you sure you want to delete this category? All subcategories may loose their parent status.")) return;
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
      const res = await fetch(`${apiUrl}/api/categories/${id}`, { method: "DELETE" });
      if (res.ok) {
        fetchCategories();
      } else {
        alert("Unable to delete category. Ensure no products are currently mapped to this category.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 animate-fade-in bg-stone-900 text-white p-6 rounded-2xl shadow-xl">
        <div>
          <h1 className="text-3xl font-serif font-bold text-amber-100">Loom & Fabric Classification</h1>
          <p className="text-xs text-stone-300 mt-1 max-w-xl">
            Register weaving categories (e.g., Katan, Organza, Georgette) and create subcategory hierarchies for precise client-side navigation.
          </p>
        </div>
        <button 
          onClick={handleOpenAddModal} 
          className="bg-amber-600 hover:bg-amber-500 text-stone-950 px-5 py-3 rounded-xl text-xs uppercase tracking-widest font-bold flex items-center justify-center gap-2 transition shadow-lg self-stretch md:self-auto"
        >
          <Plus size={16} />
          Register Category
        </button>
      </div>

      {/* Categories Catalog */}
      <div className="bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-24 text-center text-stone-400 animate-pulse text-sm flex flex-col items-center justify-center gap-3">
            <RefreshCw className="animate-spin text-amber-500" size={24} />
            <span>Loading loom categorization indexes...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-[#FAF9F5] border-b border-stone-200 text-stone-500 uppercase tracking-wider text-xs font-bold">
                <tr>
                  <th className="px-6 py-4 w-20 text-center">Image</th>
                  <th className="px-6 py-4">Loom Name / ID</th>
                  <th className="px-6 py-4">Fabric Hierarchy</th>
                  <th className="px-6 py-4">Loom Description</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-600">
                {categories.map((c: any) => {
                  const isSubcategory = !!c.parent_id;
                  return (
                    <tr key={c.id} className="hover:bg-stone-50/50 transition">
                      {/* Image Thumbnail */}
                      <td className="px-6 py-4 text-center">
                        {c.image_url ? (
                          <img 
                            src={c.image_url} 
                            alt={c.name} 
                            className="w-12 h-12 object-cover rounded-xl border border-stone-200 mx-auto"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-stone-100 rounded-xl border border-stone-200 flex items-center justify-center text-stone-400 mx-auto">
                            <ImageIcon size={18} />
                          </div>
                        )}
                      </td>

                      {/* Name & ID */}
                      <td className="px-6 py-4">
                        <div className="font-serif font-bold text-stone-900 text-sm">{c.name}</div>
                        <div className="text-[10px] text-stone-400 font-mono mt-0.5">ID: {c.id}</div>
                      </td>

                      {/* Subcategory Status */}
                      <td className="px-6 py-4">
                        {isSubcategory ? (
                          <div className="flex items-center gap-1.5 text-xs text-amber-800 font-bold bg-amber-50 border border-amber-200/50 px-2.5 py-1 rounded-full w-fit">
                            <FolderTree size={12} />
                            <span>Sub: {c.parent_name}</span>
                          </div>
                        ) : (
                          <div className="text-xs text-stone-500 font-bold bg-stone-100 border border-stone-200 px-2.5 py-1 rounded-full w-fit">
                            Root Category
                          </div>
                        )}
                      </td>

                      {/* Description */}
                      <td className="px-6 py-4 text-xs max-w-sm italic text-stone-500 font-light truncate">
                        {c.description || "No artisan description details cataloged."}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button 
                            onClick={() => handleOpenEditModal(c)}
                            className="p-1.5 bg-stone-100 text-stone-700 hover:text-white hover:bg-stone-850 rounded-lg transition"
                            title="Edit Category"
                          >
                            <Edit size={14} />
                          </button>
                          <button 
                            onClick={() => handleDeleteCategory(c.id)}
                            className="p-1.5 bg-rose-50 text-rose-600 hover:text-white hover:bg-rose-600 rounded-lg transition border border-rose-200 hover:border-rose-600"
                            title="Delete Category"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {categories.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center py-20 text-stone-400">
                      No loom categories created yet. Click "Register Category" above to initialize your fabrics.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Category Creation / Modification Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto border border-stone-250">
            <div className="flex items-center justify-between pb-3 border-b">
              <h2 className="text-lg font-serif font-bold text-stone-900">
                {editingId ? "Modify Category Register" : "Register Category Master"}
              </h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-stone-400 hover:text-stone-700 transition"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Banarasi Organza"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-850"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1">Weave / Fabric Description</label>
                <textarea
                  placeholder="Tell the artisan story or physical textures of this loom category (e.g., light-weight warp, floral weft patterns)..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-850"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1">Designate Parent Category (Subcategory Support)</label>
                <select
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 transition text-stone-700"
                >
                  <option value="">None (Keep as Root Category)</option>
                  {categories
                    .filter((c: any) => !c.parent_id && c.id !== editingId)
                    .map((c: any) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                </select>
                <p className="text-[10px] text-stone-400 mt-1 pl-1">Selecting a parent organizes this category as a subcategory of the parent.</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-1">Category Cover Photo</label>
                
                <div className="mt-2 space-y-3">
                  <div className="flex items-center gap-4">
                    {/* Cover Preview */}
                    {imageUrl ? (
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-stone-200 flex-shrink-0">
                        <img src={imageUrl.startsWith("/public/") ? `${process.env.NEXT_PUBLIC_API_URL || ""}${imageUrl}` : imageUrl} alt="Category preview" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setImageUrl("")}
                          className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 flex items-center justify-center text-white transition rounded-xl"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="w-16 h-16 bg-stone-50 border-2 border-dashed border-stone-200 rounded-xl flex items-center justify-center text-stone-400 flex-shrink-0">
                        <ImageIcon size={20} />
                      </div>
                    )}

                    {/* Upload Controls */}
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
                        Upload cover image
                      </button>
                      <p className="text-[10px] text-stone-400 mt-1">Accepts PNG, JPG, JPEG. Compressed automatically.</p>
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
                  Save Category Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState, useRef } from "react";
import { Upload, X, ArrowLeft, Shirt, Sparkles, Check, AlertCircle, Crop } from "lucide-react";
import { WardrobeItem } from "../types";
import ImageCropper from "./ImageCropper";

interface AddClothesScreenProps {
  token: string;
  onBack: () => void;
  onItemAdded: (item: WardrobeItem) => void;
  ownerEmail?: string;
}

const COLOR_PRESETS_BY_GROUP: Record<string, { name: string; hex: string }[]> = {
  "Neutrals & Earths": [
    { name: "White", hex: "#ffffff" },
    { name: "Off-White", hex: "#fafaf9" },
    { name: "Cream", hex: "#fef3c7" },
    { name: "Beige", hex: "#f5f5dc" },
    { name: "Sand", hex: "#ebdcca" },
    { name: "Khaki", hex: "#f0e68c" },
    { name: "Camel", hex: "#c2410c" },
    { name: "Tan", hex: "#d2b48c" },
    { name: "Taupe", hex: "#b38b6d" },
    { name: "Brown", hex: "#5c4033" },
    { name: "Gray", hex: "#9ca3af" },
    { name: "Charcoal", hex: "#4b5563" },
    { name: "Black", hex: "#111827" }
  ],
  "Blues & Cools": [
    { name: "Navy Blue", hex: "#1e3a8a" },
    { name: "Midnight Blue", hex: "#0f172a" },
    { name: "Classic Blue", hex: "#2563eb" },
    { name: "Royal Blue", hex: "#1d4ed8" },
    { name: "Sky Blue", hex: "#bae6fd" },
    { name: "Baby Blue", hex: "#e0f2fe" },
    { name: "Teal", hex: "#0f766e" },
    { name: "Turquoise", hex: "#2dd4bf" },
    { name: "Slate Blue", hex: "#64748b" }
  ],
  "Greens": [
    { name: "Sage", hex: "#a7f3d0" },
    { name: "Olive", hex: "#3f6212" },
    { name: "Forest Green", hex: "#064e3b" },
    { name: "Emerald", hex: "#10b981" },
    { name: "Mint", hex: "#34d399" }
  ],
  "Warms & Reds": [
    { name: "Burgundy", hex: "#7f1d1d" },
    { name: "Maroon", hex: "#800000" },
    { name: "Crimson Red", hex: "#dc2626" },
    { name: "Rust", hex: "#b45309" },
    { name: "Coral", hex: "#f87171" },
    { name: "Mustard", hex: "#ca8a04" },
    { name: "Peach", hex: "#ffedd5" },
    { name: "Muted Yellow", hex: "#fef08a" }
  ],
  "Pinks & Purples": [
    { name: "Lavender", hex: "#e9d5ff" },
    { name: "Lilac", hex: "#f3e8ff" },
    { name: "Plum", hex: "#581c87" },
    { name: "Rose Pink", hex: "#fda4af" },
    { name: "Blush Pink", hex: "#fbcfe8" },
    { name: "Mauve", hex: "#e0b0ff" }
  ]
};

const COLOR_PRESETS = Object.values(COLOR_PRESETS_BY_GROUP).flat();

const SUBCATEGORIES: Record<string, string[]> = {
  Top: ["T-Shirts", "Shirts", "Sweatshirts", "Other"],
  Bottom: ["Pants", "Shorts", "Skirts", "Other"],
  Outerwear: ["Jackets", "Coats", "Blazers", "Other"]
};

export default function AddClothesScreen({ token, onBack, onItemAdded, ownerEmail }: AddClothesScreenProps) {
  const [name, setName] = useState<string>("");
  const [category, setCategory] = useState<"Top" | "Bottom" | "Outerwear">("Top");
  const [subcategory, setSubcategory] = useState<string>("T-Shirts");
  const [color, setColor] = useState<string>("White");
  const [material, setMaterial] = useState<string>("Cotton");
  const [selectedOccasions, setSelectedOccasions] = useState<string[]>(["Casual"]);
  const [imageContent, setImageContent] = useState<string>("");
  const [tempImageForCropping, setTempImageForCropping] = useState<string>("");
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [adding, setAdding] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle category shifting to update subcategory defaults
  const handleCategoryChoice = (cat: "Top" | "Bottom" | "Outerwear") => {
    setCategory(cat);
    const subcats = SUBCATEGORIES[cat];
    setSubcategory(subcats[0]);
  };

  const parseFileIntoBase64 = (file: File) => {
    if (file.size > 100 * 1024 * 1024) {
      setError("Clothing image size is too large. Image files must be under 100MB limit.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        setTempImageForCropping(e.target.result as string);
        setError("");
      }
    };
    reader.onerror = () => {
      setError("Failed to read image content. Please choose another image file.");
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      parseFileIntoBase64(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      parseFileIntoBase64(e.target.files[0]);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleOccasionToggle = (occ: string) => {
    if (selectedOccasions.includes(occ)) {
      setSelectedOccasions(selectedOccasions.filter((o) => o !== occ));
    } else {
      setSelectedOccasions([...selectedOccasions, occ]);
    }
  };

  const handleSaveGarment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Please key in a name for this garment item first.");
      return;
    }
    if (!imageContent) {
      setError("Please drop/upload a photo of your wardrobe garment.");
      return;
    }

    setAdding(true);

    try {
      const url = ownerEmail 
        ? `/api/wardrobe?ownerEmail=${encodeURIComponent(ownerEmail)}` 
        : "/api/wardrobe";
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: name.trim(),
          category,
          subcategory,
          color,
          material,
          occasions: selectedOccasions,
          imageUrl: imageContent
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create clothing item.");
      }

      onItemAdded(data.item);
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl py-6 px-4 sm:px-6 lg:px-8">
      {/* Header Back Button */}
      <div className="mb-6 flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 active:bg-gray-100 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Wardrobe
        </button>
        <span className="font-mono text-xs font-semibold text-gray-400">Add Wardrobe Asset</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Image drag-and-drop */}
        <div className="lg:col-span-5 space-y-4">
          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500">
            Garment Image Asset
          </label>

          {imageContent ? (
            <div className="space-y-3">
              <div className="group relative aspect-square w-full overflow-hidden rounded-2xl border border-gray-200 bg-gray-50 shadow-sm">
                <img
                  src={imageContent}
                  alt="Garment Preview"
                  className="h-full w-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <button
                  type="button"
                  onClick={() => setImageContent("")}
                  className="absolute right-3.5 top-3.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-all hover:bg-red-600 hover:scale-110"
                  title="Remove Image"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setTempImageForCropping(imageContent)}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50/40 hover:bg-purple-100/60 text-violet-700 py-2 text-xs font-semibold transition-all cursor-pointer shadow-xs"
                >
                  <Crop className="h-3.5 w-3.5" />
                  Crop / Adjust Layout
                </button>
                <button
                  type="button"
                  onClick={triggerFileInput}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 py-2 text-xs font-semibold transition-all cursor-pointer shadow-xs"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Change Image
                </button>
              </div>
            </div>
          ) : (
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={triggerFileInput}
              className={`flex aspect-square w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-all ${
                dragActive
                  ? "border-gray-950 bg-gray-50"
                  : "border-gray-200 hover:border-gray-400 hover:bg-gray-50/50"
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-50 text-gray-500 mb-4 border border-gray-100">
                <Upload className="h-5.5 w-5.5 text-gray-400" />
              </div>
              <p className="text-sm font-semibold text-gray-900">Drag or drop clothing photo here</p>
              <p className="mt-1 text-xs text-gray-400 max-w-[200px]">
                Accepts standard image files. File size limit is under 100MB.
              </p>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileInput}
            className="hidden"
          />

          {/* Render the Cropper Dialog when an image is ready to be parsed or adjusted */}
          {tempImageForCropping && (
            <ImageCropper
              imageSrc={tempImageForCropping}
              onCropComplete={(croppedBase64) => {
                setImageContent(croppedBase64);
                setTempImageForCropping("");
              }}
              onCancel={() => {
                setTempImageForCropping("");
              }}
            />
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-800 border border-red-100">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
              <p className="leading-relaxed font-medium">{error}</p>
            </div>
          )}
        </div>

        {/* Right Column: Information form fields */}
        <div className="lg:col-span-12 xl:col-span-7">
          <form onSubmit={handleSaveGarment} className="rounded-2xl border border-gray-100 bg-white p-6 md:p-8 space-y-6">
            <h3 className="font-display text-lg font-bold tracking-tight text-gray-900">
              Garment Specifications
            </h3>

            {/* Title / Name */}
            <div>
              <label htmlFor="item-name" className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                Garment Name
              </label>
              <input
                id="item-name"
                type="text"
                placeholder="e.g. Vintage Indigo Denim Jeans"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-gray-200 py-2.5 px-4 text-sm outline-none focus:border-gray-950 focus:ring-2 focus:ring-gray-100 transition-all font-medium"
              />
            </div>

            {/* Category / Subcategory Choices */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                  Category
                </label>
                <div className="flex rounded-lg border border-gray-200 p-1 bg-gray-50/50">
                  {["Top", "Bottom", "Outerwear"].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleCategoryChoice(cat as any)}
                      className={`flex-1 text-center py-1.5 text-xs font-semibold rounded-md transition-all ${
                        category === cat
                          ? "bg-white text-gray-950 shadow-sm border border-gray-100"
                          : "text-gray-500 hover:text-gray-950"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="item-sub" className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                  Style Template Subtype
                </label>
                <select
                  id="item-sub"
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 py-2 px-3 text-sm outline-none focus:border-gray-950 bg-white font-medium"
                >
                  {SUBCATEGORIES[category].map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Material & Color Setup */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="item-material" className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                  Material Substance
                </label>
                <select
                  id="item-material"
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 py-2.5 px-3 text-sm outline-none focus:border-gray-950 bg-white font-medium"
                >
                  {["Pima Cotton", "Cashmere Wool", "Linen", "Denim Pants", "Suede Leather", "Wool Blend", "Silk", "Polyester"].map(
                    (mat) => (
                      <option key={mat} value={mat}>
                        {mat}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="item-color-text" className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                  Color Value
                </label>
                <input
                  id="item-color-text"
                  type="text"
                  required
                  placeholder="e.g. Forest Green, Off-white"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 py-2.5 px-4 text-sm outline-none focus:border-gray-950 bg-white font-medium"
                />
              </div>
            </div>

            {/* Custom Interactive Color Picker buttons */}
            <div className="space-y-4">
              <span className="block text-xs font-semibold uppercase tracking-wider text-gray-500">
                Quick Palette Swatches
              </span>
              
              <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1 scrollbar-thin">
                {Object.entries(COLOR_PRESETS_BY_GROUP).map(([groupName, presets]) => (
                  <div key={groupName} className="space-y-1.5">
                    <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-none">
                      {groupName}
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {presets.map((preset) => (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => setColor(preset.name)}
                          className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer ${
                            color.toLowerCase() === preset.name.toLowerCase()
                              ? "border-violet-600 bg-violet-50/40 text-violet-900 ring-1 ring-violet-600 font-semibold"
                              : "border-gray-200/80 hover:border-violet-300 text-gray-600 bg-white"
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-black/10 shadow-xs shrink-0"
                            style={{ backgroundColor: preset.hex }}
                          />
                          {preset.name}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Target occasions checkboxes */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                Matching Occasions
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {["Casual", "Formal", "Business", "Sport", "Travel", "Night Out"].map((occ) => {
                  const active = selectedOccasions.includes(occ);
                  return (
                    <button
                      key={occ}
                      type="button"
                      onClick={() => handleOccasionToggle(occ)}
                      className={`flex items-center justify-between rounded-lg border p-2.5 text-xs font-semibold transition-all ${
                        active
                          ? "border-gray-900 bg-gray-950 text-white shadow-sm"
                          : "border-gray-200 hover:border-gray-400 text-gray-600 bg-white"
                      }`}
                    >
                      <span>{occ}</span>
                      {active && <Check className="h-3.5 w-3.5 text-white stroke-[2.5]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={onBack}
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 active:bg-gray-100"
              >
                Discard
              </button>
              <button
                type="submit"
                disabled={adding}
                className="flex items-center gap-1.5 rounded-lg bg-gray-950 px-5 py-2.5 text-xs font-semibold text-white hover:bg-opacity-90 transition-all shadow-md active:scale-95"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {adding ? "Archiving..." : "Archive Garment"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

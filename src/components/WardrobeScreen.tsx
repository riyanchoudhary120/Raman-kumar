import React, { useState } from "react";
import { Plus, Search, HelpCircle, Sparkles, Filter, Trash2, ShieldAlert } from "lucide-react";
import { WardrobeItem } from "../types";
import ClothingVisualizer from "./ClothingVisualizer";

interface WardrobeScreenProps {
  wardrobe: WardrobeItem[];
  onAddNew: () => void;
  onDeleteItem: (id: string) => void;
  onInstantSeed: () => void;
  seeding: boolean;
}

export default function WardrobeScreen({ wardrobe, onAddNew, onDeleteItem, onInstantSeed, seeding }: WardrobeScreenProps) {
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedOccasion, setSelectedOccasion] = useState<string>("all");
  const [selectedColor, setSelectedColor] = useState<string>("all");

  // Comprehensive color presets list to populate color selection filter next to occasions
  const PRESET_COLORS = [
    "White", "Off-White", "Cream", "Beige", "Sand", "Khaki", "Camel", "Tan", "Taupe", "Brown", "Gray", "Charcoal", "Black",
    "Navy Blue", "Midnight Blue", "Classic Blue", "Royal Blue", "Sky Blue", "Baby Blue", "Teal", "Turquoise", "Slate Blue",
    "Sage", "Olive", "Forest Green", "Emerald", "Mint",
    "Burgundy", "Maroon", "Crimson Red", "Rust", "Coral", "Mustard", "Peach", "Muted Yellow",
    "Lavender", "Lilac", "Plum", "Rose Pink", "Blush Pink", "Mauve"
  ];

  // Derive filter list values dynamically from wardrobe (to capture any custom typed inputs)
  const dbColors = Array.from(
    new Set(wardrobe.map((item) => item.color.trim()).filter(Boolean))
  );

  // Merge presets and database custom colors uniquely
  const availableColors = Array.from(new Set([
    ...PRESET_COLORS,
    ...dbColors
  ]));

  const availableOccasions = ["Casual", "Formal", "Business", "Sport", "Travel", "Night Out"];

  // Filter logic
  const filteredItems = wardrobe.filter((item) => {
    // Search with AI Semantic Color Matching
    const searchLower = searchTerm.trim().toLowerCase();
    
    // Comprehensive map of parent color families to their synonyms / shades / derivatives
    const COLOR_FAMILIES: Record<string, string[]> = {
      pink: ["pink", "rose", "blush", "peach", "coral", "lavender", "lilac", "magenta", "fuchsia", "mauve", "plum", "salmon", "ruby", "strawberry", "watermelon", "cherry", "cerise", "carnation", "pinkish", "hot-pink", "bubblegum", "flamingo", "taffy", "crepe", "fondant", "blossom", "fuschia"],
      red: ["red", "burgundy", "maroon", "crimson", "rust", "coral", "ruby", "scarlet", "terracotta", "cherry", "brick", "wine"],
      blue: ["blue", "navy", "midnight", "sky", "baby", "teal", "turquoise", "slate", "indigo", "cobalt", "azure", "cyan", "sapphire", "denim", "aqua"],
      green: ["green", "sage", "olive", "forest", "emerald", "mint", "khaki", "lime", "jade", "moss", "pistachio", "seafoam", "army"],
      yellow: ["yellow", "mustard", "gold", "lemon", "cream", "butter", "sand", "khaki", "ochre", "canary", "banana"],
      orange: ["orange", "rust", "coral", "tangerine", "peach", "apricot", "terracotta", "burnt orange", "amber"],
      purple: ["purple", "violet", "lavender", "lilac", "plum", "mauve", "orchid", "magenta", "indigo", "amethyst", "eggplant", "grape"],
      brown: ["brown", "tan", "camel", "beige", "taupe", "sand", "khaki", "chocolate", "bronze", "espresso", "cognac", "terracotta", "caramel", "cinnamon"],
      white: ["white", "off-white", "cream", "ivory", "pearl", "alabaster", "snow", "vanilla"],
      gray: ["gray", "grey", "charcoal", "slate", "silver", "ash", "platinum", "lead", "pewter", "heather"],
      black: ["black", "midnight", "charcoal", "ebony", "obsidian", "onyx", "jet"]
    };

    let matchesSearch = true;

    if (searchLower) {
      const tokens = searchLower.split(/\s+/).filter(Boolean);
      
      // Every single token must match somewhere on this garment (or semantically)
      matchesSearch = tokens.every(token => {
        // Direct checks
        const directFieldMatch =
          ((item.name || "").toLowerCase().includes(token)) ||
          ((item.subcategory || "").toLowerCase().includes(token)) ||
          ((item.material || "").toLowerCase().includes(token)) ||
          ((item.category || "").toLowerCase().includes(token)) ||
          ((item.color || "").toLowerCase().includes(token)) ||
          (item.occasions || []).some(o => o.toLowerCase().includes(token));

        if (directFieldMatch) {
          return true;
        }

        // Semantic Check
        const itemColorLower = (item.color || "").trim().toLowerCase();
        
        // Find families associated with the token (e.g. if token is "pink", family is "pink")
        const queryFamilies: string[] = [];
        for (const [family, members] of Object.entries(COLOR_FAMILIES)) {
          if (family === token || members.some(m => token.includes(m) || m.includes(token))) {
            queryFamilies.push(family);
          }
        }

        // If the token matches certain color families, check if the item's color is inside that family
        if (queryFamilies.length > 0) {
          return queryFamilies.some(family => {
            const members = COLOR_FAMILIES[family];
            return members.some(m => itemColorLower.includes(m) || m.includes(itemColorLower));
          });
        }

        return false;
      });
    }

    // Category
    const matchesCategory =
      selectedCategory === "all" || item.category.toLowerCase() === selectedCategory.toLowerCase();

    // Occasion
    const matchesOccasion =
      selectedOccasion === "all" || item.occasions.includes(selectedOccasion);

    // Color
    const matchesColor =
      selectedColor === "all" || item.color.trim().toLowerCase() === selectedColor.trim().toLowerCase();

    // Prioritize search text globally so passive dropdowns never lock matching results out
    if (searchLower) {
      return matchesSearch;
    }

    return matchesCategory && matchesOccasion && matchesColor;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top action layout */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-5">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-gray-900">
            Digital Collective
          </h2>
          <p className="text-xs text-gray-500">
            Currently displaying <span className="font-semibold text-gray-800">{filteredItems.length}</span> of {wardrobe.length} digital garments
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onAddNew}
            className="flex items-center gap-1.5 rounded-lg bg-gray-950 px-4 py-2 text-xs font-semibold text-white hover:bg-opacity-90 active:scale-[0.98] transition-all shadow-md shadow-gray-950/10"
          >
            <Plus className="h-4 w-4" />
            Add Garment
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
        {/* Search bar */}
        <div className="relative md:col-span-4 flex flex-col gap-1">
          <div className="relative">
            <input
              type="text"
              placeholder="Search style, color, or shade (e.g. 'pink', 'rose')..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-4 text-xs outline-none focus:border-gray-950 focus:ring-1 focus:ring-gray-950 bg-gray-50/50 transition-colors font-medium text-gray-800"
            />
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          </div>
          {searchTerm.trim().length > 0 && (
            <div className="flex items-center gap-1 text-[9.5px] font-semibold text-violet-600 animate-pulse pl-1 mt-0.5">
              <Sparkles className="h-3 w-3 text-violet-500 shrink-0" />
              <span>AI Intelligent Color &amp; Shade Matcher active</span>
            </div>
          )}
        </div>

        {/* Categories Dropdown */}
        <div className="md:col-span-2 relative">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full rounded-lg border border-gray-200 py-2 px-3 text-xs outline-none focus:border-gray-950 bg-white font-semibold text-gray-600 cursor-pointer"
          >
            <option value="all">Categories (All)</option>
            <option value="top">Tops</option>
            <option value="bottom">Bottoms</option>
            <option value="outerwear">Outerwear</option>
          </select>
        </div>

        {/* Occasion Switch */}
        <div className="md:col-span-3 relative">
          <select
            value={selectedOccasion}
            onChange={(e) => setSelectedOccasion(e.target.value)}
            className="w-full rounded-lg border border-gray-200 py-2 px-3 text-xs outline-none focus:border-gray-950 bg-white font-semibold text-gray-600 cursor-pointer"
          >
            <option value="all">Occasions (All)</option>
            {availableOccasions.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>

        {/* Color Switch */}
        <div className="md:col-span-3 relative">
          <select
            value={selectedColor}
            onChange={(e) => setSelectedColor(e.target.value)}
            className="w-full rounded-lg border border-gray-200 py-2 px-3 text-xs outline-none focus:border-gray-950 bg-white font-semibold text-gray-600 cursor-pointer"
          >
            <option value="all">Colors (All)</option>
            {availableColors.map((col) => (
              <option key={col} value={col}>
                {col}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Wardrobe Grid Items */}
      {filteredItems.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xs hover:shadow-md transition-all duration-300"
            >
              {/* Image element / vector sketch visualizer */}
              <div className="aspect-square w-full overflow-hidden bg-gray-50 relative">
                <ClothingVisualizer
                  imageUrl={item.imageUrl}
                  name={item.name}
                  className="h-full w-full group-hover:scale-105 transition-transform duration-500"
                />

                {/* Individual delete operation */}
                <button
                  onClick={() => onDeleteItem(item.id)}
                  title="Remove asset"
                  className="absolute right-3.5 top-3.5 flex h-8 w-8 scale-90 items-center justify-center rounded-full bg-white/90 text-gray-400 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-red-600 shadow-sm border border-gray-100 transition-all duration-250 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {/* Garment Details */}
              <div className="flex flex-1 flex-col p-4 space-y-1 bg-white">
                <span className="font-mono text-[9px] font-bold text-gray-400 uppercase tracking-widest">
                  {item.category} • {item.subcategory}
                </span>
                <h4 className="font-display font-semibold text-gray-950 text-xs tracking-tight truncate leading-tight">
                  {item.name}
                </h4>

                <div className="flex items-center gap-1.5 pt-1.5 flex-wrap">
                  <span className="inline-block px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-tight rounded bg-gray-100 text-gray-500">
                    {item.material}
                  </span>
                  <span className="inline-block px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-tight rounded bg-gray-100 text-gray-500">
                    {item.color}
                  </span>
                </div>

                <div className="pt-2 flex flex-wrap gap-1">
                  {item.occasions.slice(0, 2).map((occ) => (
                    <span
                      key={occ}
                      className="inline-block bg-gray-50 text-gray-400 font-medium tracking-tight rounded px-1.5 py-0.5 text-[8px] uppercase font-sans"
                    >
                      {occ}
                    </span>
                  ))}
                  {item.occasions.length > 2 && (
                    <span className="inline-block bg-gray-50 text-gray-400 font-medium rounded px-1.5 py-0.5 text-[8px]">
                      +{item.occasions.length - 2}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 p-8 text-center max-w-xl mx-auto">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-50 text-gray-400 mb-4 border border-gray-100">
            <HelpCircle className="h-5.5 w-5.5 text-gray-400" />
          </div>
          <h3 className="font-display text-lg font-bold text-gray-900 leading-tight">
            Closet is Empty
          </h3>
          <p className="mt-1 text-xs text-gray-500 max-w-sm">
            {wardrobe.length === 0
              ? "We noticed your digital cabinet doesn't contain clothing yet. Let's start digitizing your beautiful wardrobe!"
              : "No digital garments matched your current filter search. Try relaxing your filters or check search keywords."}
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
            <button
              onClick={onAddNew}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-gray-950 px-4 py-2 text-xs font-semibold text-white hover:bg-opacity-95 transition-all shadow-md cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add First Garment
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

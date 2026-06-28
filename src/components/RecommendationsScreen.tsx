import React, { useState } from "react";
import { Sparkles, Sun, CloudSnow, Flame, Star, Bookmark, Check, ShieldAlert, Loader2, RefreshCw } from "lucide-react";
import { WardrobeItem, OutfitRecommendation } from "../types";
import ClothingVisualizer from "./ClothingVisualizer";

interface RecommendationsProps {
  wardrobe: WardrobeItem[];
  token: string;
  onOutfitSaved: () => void;
  ownerEmail?: string;
}

const OCCASIONS = [
  "Casual Hangout",
  "Business Meeting",
  "Cocktail Gala",
  "Date Night",
  "Athletic Training",
  "Weekend Lazy Lounge",
  "Formal Wedding"
];

const MOODS = [
  { name: "Minimalist Gray", desc: "Monochromatic, off-whites, black sand" },
  { name: "Vibrant Retro", desc: "Primary tones, energetic high-contrast colors" },
  { name: "Dark Academic", desc: "Burgundy, forest olives, custom charcoal" },
  { name: "Coastal Nautical", desc: "Sky blues, linen whites, warm sand" },
  { name: "Warm Autumnal", desc: "Camel, mustard, burgundy, dark chocolate" }
];

export default function RecommendationsScreen({ wardrobe, token, onOutfitSaved, ownerEmail }: RecommendationsProps) {
  const [weather, setWeather] = useState<"Cold" | "Warm" | "Sunny">("Sunny");
  const [mood, setMood] = useState<string>("Coastal Nautical");
  const [customMood, setCustomMood] = useState<string>("");
  const [occasion, setOccasion] = useState<string>("Casual Hangout");

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [outfitResults, setOutfitResults] = useState<OutfitRecommendation[]>([]);
  const [savedCombinationIds, setSavedCombinationIds] = useState<string[]>([]);

  const handleGenerateOutfit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    setOutfitResults([]);

    const selectedMoodTheme = customMood.trim() || mood;

    try {
      const res = await fetch("/api/recommendations/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          weather,
          mood: selectedMoodTheme,
          occasion,
          ownerEmail
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to orchestrate recommendations.");
      }

      setOutfitResults(data.recommendations || []);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred during AI styling.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCombo = async (rec: OutfitRecommendation, index: number) => {
    try {
      const url = ownerEmail
        ? `/api/saved-outfits?ownerEmail=${encodeURIComponent(ownerEmail)}`
        : "/api/saved-outfits";
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          recommendationId: rec.id,
          name: rec.name,
          vibe: rec.vibe,
          explanation: rec.explanation,
          top: rec.top,
          bottom: rec.bottom,
          outerwear: rec.outerwear,
          weather: rec.weather,
          mood: rec.mood,
          occasion: rec.occasion,
          colorHarmony: rec.colorHarmony
        })
      });

      if (!res.ok) {
        throw new Error("Unable to save look.");
      }

      setSavedCombinationIds([...savedCombinationIds, rec.id]);
      onOutfitSaved();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Title Header */}
      <div className="border-b border-gray-100 pb-5">
        <h2 className="font-display text-2xl font-bold tracking-tight text-gray-900">
          AI Styling Engine
        </h2>
        <p className="text-xs text-gray-500">
          Leverage Gemini reasoning to composite outfits directly from your active digital clothes
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Preference Selectors Form */}
        <div className="lg:col-span-4 rounded-2xl border border-gray-100 bg-white p-6 md:p-8 space-y-6">
          <form onSubmit={handleGenerateOutfit} className="space-y-6">
            <h3 className="font-display text-sm font-bold tracking-tight text-gray-950 uppercase">
              Styling Criteria
            </h3>

            {/* Weather select (Story 4) */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2.5">
                Current Weather
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: "Cold", name: "Cold", icon: CloudSnow, desc: "Seeks layers", color: "text-blue-500" },
                  { value: "Warm", name: "Warm", icon: Flame, desc: "Light apparel", color: "text-rose-500" },
                  { value: "Sunny", name: "Sunny", icon: Sun, desc: "Classic cover", color: "text-amber-500" }
                ].map((item) => {
                  const Icon = item.icon;
                  const active = weather === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setWeather(item.value as any)}
                      className={`flex flex-col items-center justify-center rounded-xl border p-3 text-center transition-all ${
                        active
                          ? "border-gray-950 bg-gray-50 ring-2 ring-gray-100 ring-offset-1"
                          : "border-gray-100 hover:border-gray-300 hover:bg-gray-50/50"
                      }`}
                    >
                      <Icon className={`h-5 w-5 ${item.color} mb-1.5`} />
                      <span className="text-xs font-bold text-gray-900">{item.name}</span>
                      <span className="text-[8px] font-semibold text-gray-400 uppercase tracking-tight mt-0.5 leading-none">
                        {item.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Occasion dropdown select */}
            <div>
              <label htmlFor="sty-occ" className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                Occasion Context
              </label>
              <select
                id="sty-occ"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                className="w-full rounded-lg border border-gray-200 py-2.5 px-3 text-xs outline-none focus:border-gray-950 bg-white font-semibold text-gray-700 cursor-pointer"
              >
                {OCCASIONS.map((occ) => (
                  <option key={occ} value={occ}>
                    {occ}
                  </option>
                ))}
              </select>
            </div>

            {/* Mood palettes checkboxes / buttons */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                Aesthetic Style Palette
              </span>
              <div className="space-y-2">
                {MOODS.map((m) => {
                  const active = mood === m.name && !customMood;
                  return (
                    <button
                      key={m.name}
                      type="button"
                      onClick={() => {
                        setMood(m.name);
                        setCustomMood("");
                      }}
                      className={`w-full flex flex-col p-3 rounded-lg border text-left transition-all ${
                        active
                          ? "border-gray-950 bg-gray-50"
                          : "border-gray-100 hover:border-gray-300 text-gray-600 hover:bg-gray-50/50"
                      }`}
                    >
                      <span className="text-xs font-bold text-gray-900">{m.name}</span>
                      <span className="text-[10px] text-gray-400 mt-0.5 leading-none font-medium">
                        {m.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Mood/Color Palette entry (Story 6) */}
            <div>
              <label htmlFor="sty-custom" className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                Or custom mood text
              </label>
              <input
                id="sty-custom"
                type="text"
                placeholder="e.g. pastel picnic, parisian chic autumn"
                value={customMood}
                onChange={(e) => setCustomMood(e.target.value)}
                className="w-full rounded-lg border border-gray-200 py-2 px-3 text-xs outline-none focus:border-gray-950 font-medium text-gray-800"
              />
              <span className="text-[10px] text-gray-400 mt-1 block">
                Typing overrides selected presets with AI-driven custom palettes.
              </span>
            </div>

            {/* Submission button */}
            <button
              type="submit"
              disabled={loading || wardrobe.length === 0}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-gray-950 py-2.5 text-xs font-bold text-white hover:bg-opacity-95 transition-all shadow-md shadow-gray-950/10 active:scale-95 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4 text-amber-500 animate-pulse" />
              <span>Assemble AI Outfit</span>
            </button>
          </form>
        </div>

        {/* Right Column: AI Output suggestions results Display */}
        <div className="lg:col-span-8">
          {error && (
            <div className="mb-6 flex items-start gap-3 rounded-xl bg-red-50 p-4 text-xs text-red-800 border border-red-100">
              <ShieldAlert className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">Recommendation Error</p>
                <p className="leading-relaxed font-semibold">{error}</p>
              </div>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 text-center shadow-xs">
              <Loader2 className="h-10 w-10 text-gray-900 animate-spin mb-4" strokeWidth={1.5} />
              <h3 className="font-display font-bold text-base text-gray-900">Curating Tailored Combinations</h3>
              
              {/* Dynamic fashion prompt statements inside loaders */}
              <div className="mt-2 space-y-1 max-w-sm">
                <p className="text-xs text-amber-600 font-semibold animate-pulse uppercase tracking-wider font-mono">
                  Gemini Flash 3.5 Processing
                </p>
                <p className="text-xs text-gray-400 font-medium">
                  Applying weather restrictions...
                </p>
                <p className="text-[10px] text-gray-400">
                  Selecting ideal combinations from your digitised garments list. Weaving stylish color harmonics for the mood.
                </p>
              </div>
            </div>
          ) : outfitResults.length > 0 ? (
            <div className="space-y-8">
              {outfitResults.map((rec, index) => {
                const isSaved = savedCombinationIds.includes(rec.id);
                return (
                  <div
                    key={rec.id}
                    className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-md hover:shadow-lg transition-all duration-300"
                  >
                    {/* Look Header block */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-gray-50/50 p-5 gap-3 border-b border-gray-100">
                      <div>
                        <span className="font-mono text-[9px] font-extrabold tracking-widest text-amber-600 uppercase">
                          CURATED LOOK {index + 1}
                        </span>
                        <h3 className="font-display text-lg font-bold text-gray-900 leading-tight">
                          {rec.name}
                        </h3>
                        <p className="font-mono text-[9px] font-semibold tracking-wider text-gray-400 uppercase mt-0.5">
                          Style DNA: {rec.vibe}
                        </p>
                      </div>

                      <button
                        onClick={() => handleSaveCombo(rec, index)}
                        disabled={isSaved}
                        className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-all ${
                          isSaved
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-100"
                            : "bg-gray-950 text-white hover:bg-gray-800 shadow-sm active:scale-95 cursor-pointer"
                        }`}
                      >
                        {isSaved ? (
                          <>
                            <Check className="h-4 w-4 stroke-[2.5]" />
                            Journaled Loop
                          </>
                        ) : (
                          <>
                            <Bookmark className="h-4 w-4" />
                            Save to Journal
                          </>
                        )}
                      </button>
                    </div>

                    {/* Wardrobe Items compositing layout */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6">
                      {/* Grid representation */}
                      <div className="md:col-span-7 grid grid-cols-2 gap-4">
                        {/* Top item card */}
                        <div className="rounded-xl border border-gray-100 p-3 bg-white text-center flex flex-col justify-between">
                          <span className="font-mono text-[8px] font-bold text-gray-400 block uppercase mb-1">Top</span>
                          <div className="aspect-square bg-gray-50 rounded-lg overflow-hidden relative mb-2">
                            <ClothingVisualizer imageUrl={rec.top.imageUrl} name={rec.top.name} />
                            {!rec.top.id.startsWith("seed_") && (
                              <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded-full bg-violet-600 text-[6.5px] tracking-wider uppercase font-extrabold text-white z-10 shadow-sm animate-pulse">
                                Your Piece
                              </span>
                            )}
                          </div>
                          <div>
                            <p className="font-display font-bold text-[11px] truncate text-gray-950 leading-tight">
                              {rec.top.name}
                            </p>
                            <span className="text-[9px] text-gray-400 font-semibold">{rec.top.material} • {rec.top.color}</span>
                          </div>
                        </div>

                        {/* Bottom item card */}
                        <div className="rounded-xl border border-gray-100 p-3 bg-white text-center flex flex-col justify-between">
                          <span className="font-mono text-[8px] font-bold text-gray-400 block uppercase mb-1">Bottom</span>
                          <div className="aspect-square bg-gray-50 rounded-lg overflow-hidden relative mb-2">
                            <ClothingVisualizer imageUrl={rec.bottom.imageUrl} name={rec.bottom.name} />
                            {!rec.bottom.id.startsWith("seed_") && (
                              <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded-full bg-violet-600 text-[6.5px] tracking-wider uppercase font-extrabold text-white z-10 shadow-sm animate-pulse">
                                Your Piece
                              </span>
                            )}
                          </div>
                          <div>
                            <p className="font-display font-bold text-[11px] truncate text-gray-950 leading-tight">
                              {rec.bottom.name}
                            </p>
                            <span className="text-[9px] text-gray-400 font-semibold">{rec.bottom.material} • {rec.bottom.color}</span>
                          </div>
                        </div>

                        {/* Optional Outerwear card if applied */}
                        {rec.outerwear && (
                          <div className="col-span-2 rounded-xl border border-gray-100 p-3 bg-white flex items-center gap-4">
                            <div className="h-16 w-16 bg-gray-50 rounded-lg overflow-hidden relative shrink-0">
                              <ClothingVisualizer imageUrl={rec.outerwear.imageUrl} name={rec.outerwear.name} />
                              {!rec.outerwear.id.startsWith("seed_") && (
                                <span className="absolute top-0.5 right-0.5 h-2 w-2 rounded-full bg-violet-500 ring-1 ring-white z-10 animate-ping" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-[8px] font-bold text-gray-400 block uppercase">Layering Outerwear</span>
                                {!rec.outerwear.id.startsWith("seed_") && (
                                  <span className="bg-violet-50 text-[7px] text-violet-600 font-bold px-1.5 py-0.5 rounded uppercase leading-none shrink-0 font-display">Your Piece</span>
                                )}
                              </div>
                              <p className="font-display font-semibold text-xs text-gray-950 leading-tight mt-0.5 truncate">
                                {rec.outerwear.name}
                              </p>
                              <span className="text-[9px] text-gray-400 font-semibold">{rec.outerwear.material} • {rec.outerwear.color}</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* AI Reasoning comments and styling tips */}
                      <div className="md:col-span-5 flex flex-col justify-between space-y-4">
                        <div className="space-y-3.5">
                          {/* Color harmonic assessment tag */}
                          <div className="inline-block bg-gray-100 border border-gray-200/50 rounded-lg px-2.5 py-1">
                            <span className="text-[8px] font-extrabold uppercase tracking-widest text-gray-400 block leading-none">Color Harmony</span>
                            <span className="text-xs font-bold text-gray-800 leading-tight">{rec.colorHarmony}</span>
                          </div>

                          <div className="space-y-1.5">
                            <span className="text-[9px] font-mono tracking-wider font-extrabold uppercase text-gray-400 block">Editorial Guidance</span>
                            <p className="text-xs text-gray-600 leading-relaxed font-medium">
                              {rec.explanation}
                            </p>
                          </div>
                        </div>

                        {/* Summary styling context badges */}
                        <div className="pt-4 border-t border-gray-100 flex flex-wrap gap-1.5">
                          <span className="px-1.5 py-0.5 rounded bg-gray-100 text-[8px] uppercase font-bold text-gray-400">{rec.weather} weather</span>
                          <span className="px-1.5 py-0.5 rounded bg-gray-100 text-[8px] uppercase font-bold text-gray-400">{rec.mood} theme</span>
                          <span className="px-1.5 py-0.5 rounded bg-gray-100 text-[8px] uppercase font-bold text-gray-400">{rec.occasion}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 p-8 text-center max-w-xl mx-auto shadow-xs">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-50 text-gray-400 mb-4 border border-gray-100">
                <Sparkles className="h-5.5 w-5.5 text-gray-400" />
              </div>
              <h3 className="font-display text-lg font-bold text-gray-900 leading-tight">Configure Recommendations</h3>
              <p className="mt-1.5 text-xs text-gray-500 max-w-sm leading-relaxed">
                Select your weather parameters, color palettes or custom mood themes and occasion context values to activate the AI fashion styling recompositor. This combines matching clothes from your closet.
              </p>
              {wardrobe.length === 0 && (
                <div className="mt-4 bg-amber-50/70 rounded-lg p-3 text-start border border-amber-100 text-amber-800 text-[10.5px] font-semibold leading-relaxed">
                  Notice: Your digital cabinet is currently empty. Please add your custom garments under "My Wardrobe" first so the AI stylist can design personalized combinations out of them!
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

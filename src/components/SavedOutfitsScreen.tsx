import React, { useState } from "react";
import { Star, ThumbsUp, ThumbsDown, Trash2, Heart, Sparkles, Check } from "lucide-react";
import { SavedOutfit } from "../types";
import ClothingVisualizer from "./ClothingVisualizer";

interface SavedOutfitsProps {
  savedOutfits: SavedOutfit[];
  token: string;
  onRefresh: () => void;
  onDeleteSaved: (id: string) => void;
}

export default function SavedOutfitsScreen({ savedOutfits, token, onRefresh, onDeleteSaved }: SavedOutfitsProps) {
  const [updatingFeedbackId, setUpdatingFeedbackId] = useState<string | null>(null);

  const handleFeedback = async (id: string, type: "like" | "dislike" | null) => {
    setUpdatingFeedbackId(id);
    try {
      const res = await fetch(`/api/saved-outfits/${id}/feedback`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ feedback: type })
      });

      if (!res.ok) {
        throw new Error("Failed to update feedback.");
      }

      onRefresh();
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingFeedbackId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header section */}
      <div className="border-b border-gray-100 pb-5">
        <h2 className="font-display text-2xl font-bold tracking-tight text-gray-900">
          Saved Collections
        </h2>
        <p className="text-xs text-gray-500">
          Your personalized outfit diary. Rate combinations below to calibrate future styling guidelines.
        </p>
      </div>

      {savedOutfits.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {savedOutfits.map((outfit) => {
            const hasDisliked = outfit.feedback === "dislike";
            const hasLiked = outfit.feedback === "like";

            return (
              <div
                key={outfit.id}
                className={`overflow-hidden rounded-2xl border bg-white shadow-sm flex flex-col justify-between transition-all hover:shadow-md ${
                  hasLiked ? "border-emerald-200 ring-2 ring-emerald-50/50" : "border-gray-100"
                }`}
              >
                {/* Visual Composite Card Header */}
                <div className="bg-gray-50/50 p-4 border-b border-gray-100/50 flex items-center justify-between">
                  <div className="truncate max-w-[70%]">
                    <h4 className="font-display font-bold text-xs text-gray-900 truncate">
                      {outfit.name}
                    </h4>
                    <span className="font-mono text-[8px] uppercase tracking-wider text-gray-400 font-bold block mt-0.5">
                      Vibe: {outfit.vibe}
                    </span>
                  </div>

                  <button
                    onClick={() => onDeleteSaved(outfit.id)}
                    title="Delete Outfit"
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-gray-100 bg-white text-gray-400 hover:text-red-500 hover:border-red-100 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Clothing icons composited lists */}
                <div className="p-4 grid grid-cols-3 gap-3 bg-white">
                  {/* Top */}
                  <div className="text-center">
                    <div className="aspect-square bg-gray-50/50 rounded-lg overflow-hidden border border-gray-100 relative mb-1">
                      <ClothingVisualizer imageUrl={outfit.top.imageUrl} name={outfit.top.name} />
                    </div>
                    <p className="text-[9px] font-bold text-gray-800 truncate leading-none mb-0.5">{outfit.top.name}</p>
                    <span className="text-[8px] text-gray-400 font-semibold uppercase">{outfit.top.color}</span>
                  </div>

                  {/* Bottom */}
                  <div className="text-center">
                    <div className="aspect-square bg-gray-50/50 rounded-lg overflow-hidden border border-gray-100 relative mb-1">
                      <ClothingVisualizer imageUrl={outfit.bottom.imageUrl} name={outfit.bottom.name} />
                    </div>
                    <p className="text-[9px] font-bold text-gray-800 truncate leading-none mb-0.5">{outfit.bottom.name}</p>
                    <span className="text-[8px] text-gray-400 font-semibold uppercase">{outfit.bottom.color}</span>
                  </div>

                  {/* Outerwear if available */}
                  <div className="text-center">
                    {outfit.outerwear ? (
                      <>
                        <div className="aspect-square bg-gray-50/50 rounded-lg overflow-hidden border border-gray-100 relative mb-1">
                          <ClothingVisualizer imageUrl={outfit.outerwear.imageUrl} name={outfit.outerwear.name} />
                        </div>
                        <p className="text-[9px] font-bold text-gray-800 truncate leading-none mb-0.5">{outfit.outerwear.name}</p>
                        <span className="text-[8px] text-gray-400 font-semibold uppercase">{outfit.outerwear.color}</span>
                      </>
                    ) : (
                      <div className="aspect-square bg-gray-50/20 rounded-lg border border-dashed border-gray-200 flex flex-col items-center justify-center p-2 text-center select-none">
                        <span className="text-[8px] font-medium text-gray-400 uppercase leading-relaxed font-mono">No Layer</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Description details block */}
                <div className="px-4 py-3 bg-gray-50/30 border-t border-gray-100/50">
                  <span className="text-[8px] font-semibold text-gray-400 uppercase tracking-widest font-mono block mb-1">Color Palette harmony</span>
                  <p className="text-[10px] font-bold text-gray-700 leading-tight mb-2">
                    {outfit.colorHarmony}
                  </p>
                  <p className="text-[10px] text-gray-500 leading-normal font-medium">
                    {outfit.explanation}
                  </p>
                </div>

                {/* Feedback & Preferences ratings (Story 8) */}
                <div className="p-4 bg-white border-t border-gray-100 flex items-center justify-between">
                  <div className="flex bg-gray-100 rounded-lg p-0.5 gap-0.5">
                    <button
                      onClick={() => handleFeedback(outfit.id, hasLiked ? null : "like")}
                      disabled={updatingFeedbackId === outfit.id}
                      className={`flex h-7 px-2.5 items-center gap-1.5 rounded-md text-[10px] font-bold transition-all ${
                        hasLiked 
                          ? "bg-emerald-500 text-white shadow-xs" 
                          : "text-gray-500 hover:text-gray-900"
                      }`}
                    >
                      <ThumbsUp className="h-3 w-3" />
                      <span>{hasLiked ? "Loved look" : "Love"}</span>
                    </button>

                    <button
                      onClick={() => handleFeedback(outfit.id, hasDisliked ? null : "dislike")}
                      disabled={updatingFeedbackId === outfit.id}
                      className={`flex h-7 px-2.5 items-center gap-1.5 rounded-md text-[10px] font-bold transition-all ${
                        hasDisliked 
                          ? "bg-red-500 text-white shadow-xs" 
                          : "text-gray-500 hover:text-red-500"
                      }`}
                    >
                      <ThumbsDown className="h-3 w-3" />
                      <span>{hasDisliked ? "Archived" : "Dislike"}</span>
                    </button>
                  </div>

                  <span className="font-mono text-[8px] uppercase tracking-wider font-bold text-gray-400">
                    Saved {new Date(outfit.savedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 p-8 text-center max-w-xl mx-auto shadow-xs">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-50 text-gray-400 mb-4 border border-gray-100">
            <Heart className="h-5.5 w-5.5 text-gray-400" />
          </div>
          <h3 className="font-display text-lg font-bold text-gray-900 leading-tight">No Saved Outfits</h3>
          <p className="mt-1.5 text-xs text-gray-500 max-w-sm leading-relaxed">
            Your diary is currently empty. Head over to the "AI Recommendations" section, select your criteria, and click "Save to Journal" on outfit suggestion boards to log favorite combinations.
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Types and interfaces for the Digital Wardrobe & AI Stylist
 */

export interface User {
  id: string;
  email: string;
  profileName?: string;
  stylePreferences?: {
    accentColors?: string[]; // e.g. ["Bright", "Muted", "Dark", "Neutral"]
    preferredOccasions?: string[]; // e.g. ["Casual", "Formal", "Business"]
    stylingVibe?: string; // e.g. "Minimalist", "Streetwear", "Classic"
  };
}

export interface WardrobeItem {
  id: string;
  userId: string;
  name: string;
  category: 'Top' | 'Bottom' | 'Outerwear';
  subcategory: 'Blazers' | 'Coats' | 'Jackets' | 'Shirts' | 'T-Shirts' | 'Sweatshirts' | 'Pants' | 'Shorts' | 'Skirts' | 'Other';
  color: string;
  material: string;
  occasions: string[]; // e.g., ["Casual", "Formal", "Work", "Party"]
  imageUrl: string; // Base64 or URL
  createdAt: string;
}

export interface OutfitRecommendation {
  id: string;
  name: string;
  explanation: string;
  vibe: string;
  top: WardrobeItem;
  bottom: WardrobeItem;
  outerwear?: WardrobeItem;
  weather: 'Cold' | 'Warm' | 'Sunny';
  mood: string;
  occasion: string;
  colorHarmony: string;
  rating?: 'like' | 'dislike' | null;
}

export interface SavedOutfit {
  id: string;
  userId: string;
  recommendationId: string;
  name: string;
  vibe: string;
  explanation: string;
  top: WardrobeItem;
  bottom: WardrobeItem;
  outerwear?: WardrobeItem;
  weather: 'Cold' | 'Warm' | 'Sunny';
  mood: string;
  occasion: string;
  colorHarmony: string;
  feedback?: 'like' | 'dislike' | null;
  savedAt: string;
}

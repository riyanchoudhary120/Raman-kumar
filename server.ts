import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { WardrobeItem, OutfitRecommendation, SavedOutfit, User } from "./src/types";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase payload sizes to support base64 clothing item photos
app.use(express.json({ limit: "100mb" }));
app.use(express.urlencoded({ limit: "100mb", extended: true }));

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

// Define custom preset clothing seed definitions
const STYLE_SEEDS = [
  {
    name: "Classic White T-Shirt",
    category: "Top" as const,
    subcategory: "T-Shirts" as const,
    color: "White",
    material: "Pima Cotton",
    occasions: ["Casual", "Sport", "Everyday"],
    imageUrl: "svg:tshirt:#ffffff:#111827"
  },
  {
    name: "Linen Striped Resort Shirt",
    category: "Top" as const,
    subcategory: "Shirts" as const,
    color: "Blue & White Stripe",
    material: "Premium Linen",
    occasions: ["Casual", "Vacation", "Warm-day"],
    imageUrl: "svg:shirt:#bae6fd:#0369a1"
  },
  {
    name: "Charcoal Cashmere Crewneck",
    category: "Top" as const,
    subcategory: "Sweatshirts" as const,
    color: "Charcoal Gray",
    material: "Fine Cashmere",
    occasions: ["Casual", "Formal", "Business"],
    imageUrl: "svg:sweater:#374151:#f3f4f6"
  },
  {
    name: "Minimalist Sand Chinos",
    category: "Bottom" as const,
    subcategory: "Pants" as const,
    color: "Beige",
    material: "Stretch Cotton Twill",
    occasions: ["Casual", "Work", "Formal"],
    imageUrl: "svg:pants:#f5e0c3:#78350f"
  },
  {
    name: "Vintage Indigo Denim Jeans",
    category: "Bottom" as const,
    subcategory: "Pants" as const,
    color: "Medium Wash Blue",
    material: "14oz Selvedge Denim",
    occasions: ["Casual", "Everyday"],
    imageUrl: "svg:pants:#3b82f6:#1e3a8a"
  },
  {
    name: "Classic Pleated Trouser",
    category: "Bottom" as const,
    subcategory: "Pants" as const,
    color: "Jet Black",
    material: "Lightweight Wool",
    occasions: ["Formal", "Business", "Evening"],
    imageUrl: "svg:pants:#111827:#f3f4f6"
  },
  {
    name: "Tailored Navy Italian Blazer",
    category: "Outerwear" as const,
    subcategory: "Blazers" as const,
    color: "Navy Blue",
    material: "Super 120s Wool",
    occasions: ["Formal", "Business", "Smart Casual"],
    imageUrl: "svg:suit:#1e3a8a:#ffffff"
  },
  {
    name: "Double-Breasted Camel Trench",
    category: "Outerwear" as const,
    subcategory: "Coats" as const,
    color: "Camel Tan",
    material: "Rain-Resistant Cotton",
    occasions: ["Formal", "Work", "Rainy-day"],
    imageUrl: "svg:coat:#d97706:#311b02"
  },
  {
    name: "Olive Drab Suede Bomber Jacket",
    category: "Outerwear" as const,
    subcategory: "Jackets" as const,
    color: "Olive Green",
    material: "Plush Suede",
    occasions: ["Casual", "Night Out", "Everyday"],
    imageUrl: "svg:jacket:#3f6212:#fef08a"
  }
];

// Database structure
interface SharingAccess {
  id: string;
  ownerId: string;
  ownerEmail: string;
  ownerProfileName: string;
  friendEmail: string;
  createdAt: string;
}

interface LocalDBSchema {
  users: Array<User & { passwordHash: string }>;
  wardrobe: Record<string, WardrobeItem[]>; // userId -> items
  savedOutfits: Record<string, SavedOutfit[]>; // userId -> saved outfits
  sharingAccess?: SharingAccess[]; // optional/new field for sharing wardrobe with friends
}

let dbInMemory: LocalDBSchema = {
  users: [],
  wardrobe: {},
  savedOutfits: {},
  sharingAccess: []
};

// Initialize database
function initDb() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      try {
        dbInMemory = JSON.parse(data);
        if (!dbInMemory.users) dbInMemory.users = [];
        if (!dbInMemory.wardrobe) dbInMemory.wardrobe = {};
        if (!dbInMemory.savedOutfits) dbInMemory.savedOutfits = {};
        if (!dbInMemory.sharingAccess) dbInMemory.sharingAccess = [];
      } catch (e) {
        console.error("Error reading database file, resetting database to empty structure.", e);
        saveDb();
      }
    } else {
      saveDb();
    }
  } catch (err) {
    console.error("Failed to initialize database folder / structure:", err);
  }
}

function saveDb() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(dbInMemory, null, 2), "utf-8");
  } catch (e) {
    console.error("Failed to persist database file", e);
  }
}

initDb();

// Seed wardrobe items for a user
function seedUserWardrobe(userId: string) {
  const seedItems: WardrobeItem[] = STYLE_SEEDS.map((s, idx) => ({
    id: `seed_${idx}_${Date.now()}`,
    userId,
    name: s.name,
    category: s.category,
    subcategory: s.subcategory,
    color: s.color,
    material: s.material,
    occasions: s.occasions,
    imageUrl: s.imageUrl,
    createdAt: new Date().toISOString()
  }));
  dbInMemory.wardrobe[userId] = seedItems;
  saveDb();
  return seedItems;
}

// Set up Gemini AI API client with correct options (Telemetred User-Agent)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Helper function to generate content with exponential backoff and models fallback
async function generateWithRetryAndFallback(params: {
  contents: string;
  config: any;
}) {
  const modelsToTry = ["gemini-3.5-flash", "gemini-3.1-flash-lite"];
  let lastError: any = null;

  for (const model of modelsToTry) {
    let delay = 600; // start with 600ms backoff
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        console.log(`Querying Gemini with model ${model} (attempt ${attempt + 1}/3)...`);
        const response = await ai.models.generateContent({
          model,
          contents: params.contents,
          config: params.config,
        });
        return response;
      } catch (err: any) {
        lastError = err;
        const errMsg = err?.message || String(err);
        const isTransient = errMsg.includes("503") || 
                            errMsg.includes("high demand") || 
                            errMsg.includes("UNAVAILABLE") || 
                            errMsg.includes("ResourceExhausted") || 
                            errMsg.includes("429") ||
                            err?.status === 503 ||
                            err?.status === 429;
        
        console.warn(`Attempt ${attempt + 1} with model ${model} failed. Error: ${errMsg}`);
        
        // Wait with exponential backoff before next attempt
        await new Promise((resolve) => setTimeout(resolve, delay));
        delay *= 2;
      }
    }
    console.warn(`All attempts failed for model ${model}. Trying next available fallback model...`);
  }

  throw lastError || new Error("Failed to generate content with all fallback models.");
}

// Fallback offline dynamic matching helper logic if Gemini is completely offline or unavailable
function generateOfflineSuggestions(
  tops: WardrobeItem[],
  bottoms: WardrobeItem[],
  outerwear: WardrobeItem[],
  weather: string,
  mood: string,
  occasion: string
) {
  const suggestions: any[] = [];
  const defaultOptions = [
    { name: "Urban Comfort Classic", vibe: "Casual Minimalist", colorHarmony: "Monochromatic Neutral" },
    { name: "Smart Business Casual", vibe: "Workplace Elegant", colorHarmony: "Analogous Contrast" },
    { name: "Sunny Weekend Breeze", vibe: "Relaxed Contemporary", colorHarmony: "Breezy Pastel Neutral" }
  ];

  for (let i = 0; i < Math.min(3, tops.length * bottoms.length); i++) {
    const topItem = tops[i % tops.length];
    const bottomItem = bottoms[(i + 1) % bottoms.length];
    const outerItem = outerwear.length > 0 && weather !== "Warm" ? outerwear[i % outerwear.length] : undefined;
    const fallbackOption = defaultOptions[i % defaultOptions.length];

    suggestions.push({
      name: fallbackOption.name,
      vibe: fallbackOption.vibe,
      topId: topItem.id,
      bottomId: bottomItem.id,
      outerwearId: outerItem ? outerItem.id : null,
      explanation: `This curated lookup pairs your ${topItem.name} in ${topItem.color} elegantly with the ${bottomItem.name} to form a stunning ${occasion}-ready silhouette. Fits your ${mood} theme perfectly matching the prevailing ${weather} weather (Aesthetic Fallback).`,
      colorHarmony: fallbackOption.colorHarmony
    });
  }
  return suggestions;
}

// Weather pre-filtering implementation
function filterWardrobeItemsForWeather(items: WardrobeItem[], weather: "Cold" | "Warm" | "Sunny"): WardrobeItem[] {
  return items.filter(item => {
    const sub = item.subcategory?.toLowerCase() || "";
    if (weather === "Cold") {
      // Cold: Blazers, long coats, all other tops/bottoms.
      return true;
    } else if (weather === "Warm") {
      // Warm: Everything excluding blazers and coats.
      return !(sub === "blazers" || sub === "coats");
    } else if (weather === "Sunny") {
      // Sunny: Everything excluding coats, including jackets.
      return sub !== "coats";
    }
    return true;
  });
}

// Authentic user extraction middleware from simple simulation cookie/header
function getSessionUser(req: express.Request): User | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const email = Buffer.from(authHeader.split(" ")[1], "base64").toString("utf-8");
  let user = dbInMemory.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  
  // Re-constitute user session profile if they have a valid email token but the ephemeral db was recycled
  if (!user && email && email.includes("@")) {
    console.log(`Ephemeral state recovery: Reconstituting user database record for ${email}`);
    user = {
      id: `user_${Date.now()}`,
      email: email.toLowerCase(),
      passwordHash: "session_reconstituted",
      profileName: email.split("@")[0],
      stylePreferences: {
        accentColors: ["Neutral", "Dark"],
        preferredOccasions: ["Casual", "Formal"],
        stylingVibe: "Minimalist"
      }
    };
    dbInMemory.users.push(user);
    saveDb();
  }

  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    profileName: user.profileName,
    stylePreferences: user.stylePreferences
  };
}

// Target User Context helper to resolve sharing permissions
function getTargetUserId(req: express.Request, currentUser: User): { targetUserId: string, targetUserEmail: string, isSharedAccess: boolean } | { error: string } {
  const queryOwnerEmail = (req.query.ownerEmail as string || req.body.ownerEmail as string);
  if (!queryOwnerEmail || queryOwnerEmail.toLowerCase() === currentUser.email.toLowerCase()) {
    return { targetUserId: currentUser.id, targetUserEmail: currentUser.email, isSharedAccess: false };
  }

  // Check if queryOwnerEmail has given access to currentUser.email
  const shares = dbInMemory.sharingAccess || [];
  const hasAccess = shares.some(s => 
    s.ownerEmail.toLowerCase() === queryOwnerEmail.toLowerCase() &&
    s.friendEmail.toLowerCase() === currentUser.email.toLowerCase()
  );

  if (!hasAccess) {
    return { error: `You do not have permission to access the wardrobe of ${queryOwnerEmail}.` };
  }

  // Find target user by email
  const targetUser = dbInMemory.users.find(u => u.email.toLowerCase() === queryOwnerEmail.toLowerCase());
  if (!targetUser) {
    const emailKey = queryOwnerEmail.toLowerCase();
    const tempUser = {
      id: `user_${Date.now()}`,
      email: emailKey,
      passwordHash: "session_reconstituted",
      profileName: emailKey.split("@")[0],
      stylePreferences: {
        accentColors: ["Neutral", "Dark"],
        preferredOccasions: ["Casual", "Formal"],
        stylingVibe: "Minimalist"
      }
    };
    dbInMemory.users.push(tempUser);
    saveDb();
    return { targetUserId: tempUser.id, targetUserEmail: tempUser.email, isSharedAccess: true };
  }

  return { targetUserId: targetUser.id, targetUserEmail: targetUser.email, isSharedAccess: true };
}

// API Endpoints
app.post("/api/auth/register", (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required inputs." });
  }

  const existing = dbInMemory.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(400).json({ error: "An account with this email already exists." });
  }

  const newUser: User & { passwordHash: string } = {
    id: `user_${Date.now()}`,
    email: email.toLowerCase(),
    passwordHash: password, // simple storage hash/pass for local preview purposes
    profileName: name || email.split("@")[0],
    stylePreferences: {
      accentColors: ["Neutral", "Dark"],
      preferredOccasions: ["Casual", "Formal"],
      stylingVibe: "Minimalist"
    }
  };

  dbInMemory.users.push(newUser);
  saveDb();

  // Return session bearer token
  const token = Buffer.from(newUser.email).toString("base64");
  res.json({
    user: {
      id: newUser.id,
      email: newUser.email,
      profileName: newUser.profileName,
      stylePreferences: newUser.stylePreferences
    },
    token
  });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const user = dbInMemory.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user || user.passwordHash !== password) {
    return res.status(401).json({ error: "Invalid credentials. Please verify your email and password." });
  }

  const token = Buffer.from(user.email).toString("base64");
  res.json({
    user: {
      id: user.id,
      email: user.email,
      profileName: user.profileName,
      stylePreferences: user.stylePreferences
    },
    token
  });
});

app.post("/api/auth/google", (req, res) => {
  const { email, name, googleId } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Google primary email is required." });
  }

  let user = dbInMemory.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  
  if (!user) {
    // Dynamically register new Google federated identity
    user = {
      id: `user_${Date.now()}`,
      email: email.toLowerCase(),
      passwordHash: `google_${googleId || Date.now()}`, 
      profileName: name || email.split("@")[0],
      stylePreferences: {
        accentColors: ["Neutral", "Dark"],
        preferredOccasions: ["Casual", "Formal"],
        stylingVibe: "Minimalist"
      }
    };
    dbInMemory.users.push(user);
    saveDb();
  }

  const token = Buffer.from(user.email).toString("base64");
  res.json({
    user: {
      id: user.id,
      email: user.email,
      profileName: user.profileName,
      stylePreferences: user.stylePreferences
    },
    token
  });
});

app.post("/api/auth/reset-password", (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required." });
  }
  const user = dbInMemory.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    return res.status(404).json({ error: "No account found with this email." });
  }
  // Simulated basic reset
  res.json({ message: "Password reset instructions sent. For local dev preview, password is unchanged." });
});

app.get("/api/profile", (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized access" });
  res.json({ user });
});

app.post("/api/profile/update", (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized access" });

  const { profileName, stylePreferences } = req.body;
  const dbUserIndex = dbInMemory.users.findIndex(u => u.id === user.id);
  if (dbUserIndex === -1) return res.status(404).json({ error: "User not found" });

  if (profileName !== undefined) dbInMemory.users[dbUserIndex].profileName = profileName;
  if (stylePreferences !== undefined) dbInMemory.users[dbUserIndex].stylePreferences = stylePreferences;

  saveDb();
  res.json({
    user: {
      id: dbInMemory.users[dbUserIndex].id,
      email: dbInMemory.users[dbUserIndex].email,
      profileName: dbInMemory.users[dbUserIndex].profileName,
      stylePreferences: dbInMemory.users[dbUserIndex].stylePreferences
    }
  });
});

// WARDROBE ENDPOINTS
app.get("/api/wardrobe", (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized access" });
  
  const ctx = getTargetUserId(req, user);
  if ("error" in ctx) {
    return res.status(403).json({ error: ctx.error });
  }

  // Exclude any seeded garments; show only genuine user uploaded garments
  const wardrobe = (dbInMemory.wardrobe[ctx.targetUserId] || []).filter(item => !item.id.startsWith("seed_"));
  res.json({ wardrobe });
});

app.post("/api/wardrobe", (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized access" });

  const ctx = getTargetUserId(req, user);
  if ("error" in ctx) {
    return res.status(403).json({ error: ctx.error });
  }

  const { name, category, subcategory, color, material, occasions, imageUrl } = req.body;
  if (!name || !category || !subcategory || !imageUrl) {
    return res.status(400).json({ error: "Required fields missing. Please provide name, category, subcategory, and image." });
  }

  const newItem: WardrobeItem = {
    id: `item_${Date.now()}`,
    userId: ctx.targetUserId,
    name,
    category,
    subcategory,
    color: color || "Unknown",
    material: material || "Unknown",
    occasions: Array.isArray(occasions) ? occasions : ["Casual"],
    imageUrl,
    createdAt: new Date().toISOString()
  };

  if (!dbInMemory.wardrobe[ctx.targetUserId]) {
    dbInMemory.wardrobe[ctx.targetUserId] = [];
  }
  
  dbInMemory.wardrobe[ctx.targetUserId].unshift(newItem);
  saveDb();
  res.json({ item: newItem });
});

app.post("/api/wardrobe/seed", (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized access" });

  // No-op for seeding to support custom-only garments
  res.json({ wardrobe: [] });
});

app.delete("/api/wardrobe/:id", (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized access" });

  const ctx = getTargetUserId(req, user);
  if ("error" in ctx) {
    return res.status(403).json({ error: ctx.error });
  }

  const { id } = req.params;
  const items = dbInMemory.wardrobe[ctx.targetUserId] || [];
  const index = items.findIndex(item => item.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Clothing item not found." });
  }

  items.splice(index, 1);
  saveDb();
  res.json({ success: true, message: "Item deleted successfully." });
});

// RECOMMENDATIONS ENDPOINT (AI ASSISTED)
app.post("/api/recommendations/generate", async (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized access" });

  const ctx = getTargetUserId(req, user);
  if ("error" in ctx) {
    return res.status(403).json({ error: ctx.error });
  }

  const { weather, mood, occasion } = req.body;
  if (!weather || !mood || !occasion) {
    return res.status(400).json({ error: "Weather, mood, and occasion are required parameters." });
  }

  const allItems = dbInMemory.wardrobe[ctx.targetUserId] || [];
  if (allItems.length === 0) {
    return res.status(400).json({ 
      error: "This digital wardrobe is empty. Please add some clothes to construct combinations." 
    });
  }

  const targetProfile = dbInMemory.users.find(u => u.id === ctx.targetUserId) || user;

  // Weather pre-filtering
  const filteredItems = filterWardrobeItemsForWeather(allItems, weather);
  
  // Sort wardrobe items so that custom user-uploaded garments (IDs not starting with "seed_") come first before presets
  const sortByUploadPriority = (a: WardrobeItem, b: WardrobeItem) => {
    const aIsUploaded = !a.id.startsWith("seed_");
    const bIsUploaded = !b.id.startsWith("seed_");
    if (aIsUploaded && !bIsUploaded) return -1;
    if (!aIsUploaded && bIsUploaded) return 1;
    // Keep chronological order if same seed/upload group
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  };

  const sortedFilteredItems = [...filteredItems].sort(sortByUploadPriority);
  
  const tops = sortedFilteredItems.filter(i => i.category === "Top");
  const bottoms = sortedFilteredItems.filter(i => i.category === "Bottom");
  const outerwear = sortedFilteredItems.filter(i => i.category === "Outerwear");

  if (tops.length === 0 || bottoms.length === 0) {
    return res.status(400).json({ 
      error: `To create recommendations, we need at least one Top and one Bottom matching the ${weather} condition. Currently there are: ${tops.length} Tops and ${bottoms.length} Bottoms in this wardrobe for this weather.` 
    });
  }

  // Construct structured text prompt for Gemini AI model with high priority labeling for custom uploads
  const topsList = tops.map(t => {
    const priority = !t.id.startsWith("seed_") ? "[USER CUSTOM UPLOADED - HIGH PRIORITY]" : "[Starter Preset]";
    return `ID: ${t.id} - ${t.name} ${priority} (Color: ${t.color}, Material: ${t.material}, Occasions: ${t.occasions.join(", ")})`;
  }).join("\n");

  const bottomsList = bottoms.map(b => {
    const priority = !b.id.startsWith("seed_") ? "[USER CUSTOM UPLOADED - HIGH PRIORITY]" : "[Starter Preset]";
    return `ID: ${b.id} - ${b.name} ${priority} (Color: ${b.color}, Material: ${b.material}, Occasions: ${b.occasions.join(", ")})`;
  }).join("\n");

  const outerwearList = outerwear.map(o => {
    const priority = !o.id.startsWith("seed_") ? "[USER CUSTOM UPLOADED - HIGH PRIORITY]" : "[Starter Preset]";
    return `ID: ${o.id} - ${o.name} ${priority} (Color: ${o.color}, Material: ${o.material}, Occasions: ${o.occasions.join(", ")})`;
  }).join("\n");

  const prompt = `You are an expert AI Editorial Stylist representing a custom high-end Digital Wardrobe application.
The user wants outfits configured from their specific wardrobe lists. Do not invent items outside of these lists.
Select clothing items exclusively using their IDs from the provided lists below.

CRITICAL PRIORITIZATION MANDATE:
- The items marked with "[USER CUSTOM UPLOADED - HIGH PRIORITY]" represent real-world physical items uploaded by the user.
- You MUST prioritize selecting these high priority user-uploaded items for the outfit combinations.
- Only utilize "[Starter Preset]" items when absolutely necessary to build a complete outfit (e.g., if there are no user-uploaded bottoms or outerwear available).
- Highlight combinations showcasing the user's uploaded clothes in the styling feedback.

CONTEXT CRITERIA:
- Selected Weather: ${weather}
- Chosen Mood aesthetic or Color palette: ${mood}
- Occasion context: ${occasion}
- User normal styling taste: Vibe = ${targetProfile.stylePreferences?.stylingVibe || "Minimalist"}, Occasions = ${targetProfile.stylePreferences?.preferredOccasions?.join(", ") || "Casual"}, Accent preference = ${targetProfile.stylePreferences?.accentColors?.join(", ") || "Neutrals"}.

THE USER'S EXCLUSIVE WARDROBE LISTS:

TOP ITEMS:
${topsList || "None available"}

BOTTOM ITEMS:
${bottomsList || "None available"}

OUTERWEAR ITEMS (Optional, apply appropriate items if weather is cold or sunny as defined by rules):
${outerwearList || "None available"}

WEATHER STYLING RULES:
1. Cold Weather: Must prioritize outerwear options (Blazers, coats, jackets) alongside tops and bottoms.
2. Warm Weather: Must exclude blazer and wool coats completely. Suggest breezy light Tops + Bottoms.
3. Sunny Weather: May include light jackets/blazers but strictly exclude coats.

TASK:
Generate exactly 3 stylish outfit options. Ensure that each outfit represents a cohesive look that matches the Selected Weather, Chosen Mood, and Occasion.
For each outfit, select one Top ID, one Bottom ID, and optionally one Outerwear ID if appropriate.
Explain the color harmony (e.g., Mono-linear Neutral, Complementary bold contrasts, Analogous pairing).
Explain the choice in detail with premium editorial taste.

Return a JSON array where each entry conforms strictly to this schema structure:
[
  {
    "name": "Classy title of the outfit (e.g., Casual Indigo Breeze)",
    "vibe": "Quick look style tag (e.g., Tailored Minimalist, Relaxed Academic)",
    "topId": "The exact ID of the matching Top item",
    "bottomId": "The exact ID of the matching Bottom item",
    "outerwearId": "The exact ID of the matching Outerwear item or empty/null if none selected",
    "explanation": "High-fashion styling tips and rationale why this combination fits the chosen occasion, mood, weather, and profile style",
    "colorHarmony": "Analysis of the look's color layout theory"
  }
]`;

  try {
    const isGeminiEnabled = !!process.env.GEMINI_API_KEY;
    let suggestions: any[] = [];

    if (isGeminiEnabled) {
      try {
        const response = await generateWithRetryAndFallback({
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  vibe: { type: Type.STRING },
                  topId: { type: Type.STRING },
                  bottomId: { type: Type.STRING },
                  outerwearId: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  colorHarmony: { type: Type.STRING }
                },
                required: ["name", "vibe", "topId", "bottomId", "explanation", "colorHarmony"]
              }
            }
          }
        });

        const responseText = response.text || "[]";
        suggestions = JSON.parse(responseText.trim());
      } catch (geminiError: any) {
        console.error("Gemini API call failed even after retries and fallbacks. Falling back seamlessly to local matching model...", geminiError);
        suggestions = generateOfflineSuggestions(tops, bottoms, outerwear, weather, mood, occasion);
      }
    } else {
      console.log("Gemini API key not found, using responsive fashion-matcher logic");
      suggestions = generateOfflineSuggestions(tops, bottoms, outerwear, weather, mood, occasion);
    }

    // Map recommendation item IDs back into full WardrobeItem structures
    const recommendations: OutfitRecommendation[] = [];
    
    for (let i = 0; i < suggestions.length; i++) {
        const sug = suggestions[i];
        const resolvedTop = allItems.find(item => item.id === sug.topId);
        const resolvedBottom = allItems.find(item => item.id === sug.bottomId);
        const resolvedOuter = sug.outerwearId ? allItems.find(item => item.id === sug.outerwearId) : undefined;

        // Graceful fallback resolver if IDs don't match exactly due to LLM hallucinations
        const finalTop = resolvedTop || tops[i % tops.length];
        const finalBottom = resolvedBottom || bottoms[i % bottoms.length];
        const finalOuter = resolvedOuter || (outerwear.length > 0 && weather !== "Warm" ? outerwear[i % outerwear.length] : undefined);

        recommendations.push({
          id: `rec_${Date.now()}_${i}`,
          name: sug.name || "Curated Daily Look",
          vibe: sug.vibe || "Custom Style",
          explanation: sug.explanation || "A beautiful, weather-appropriate coordination built entirely from your digital closet.",
          top: finalTop,
          bottom: finalBottom,
          outerwear: finalOuter,
          weather,
          mood,
          occasion,
          colorHarmony: sug.colorHarmony || "Complementary Neutrals"
        });
    }

    res.json({ recommendations });
  } catch (error) {
    console.error("Failed to generate recommendations:", error);
    res.status(500).json({ error: "Failed to create recommendations. Please try again." });
  }
});

// SAVED OUTFITS ENDPOINTS
app.get("/api/saved-outfits", (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized access" });

  const ctx = getTargetUserId(req, user);
  if ("error" in ctx) {
    return res.status(403).json({ error: ctx.error });
  }

  const outfits = dbInMemory.savedOutfits[ctx.targetUserId] || [];
  res.json({ outfits });
});

app.post("/api/saved-outfits", (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized access" });

  const ctx = getTargetUserId(req, user);
  if ("error" in ctx) {
    return res.status(403).json({ error: ctx.error });
  }

  const { recommendationId, name, vibe, explanation, top, bottom, outerwear, weather, mood, occasion, colorHarmony } = req.body;
  if (!name || !top || !bottom) {
    return res.status(400).json({ error: "Details missing to save this outfit combo." });
  }

  const newSaved: SavedOutfit = {
    id: `saved_${Date.now()}`,
    userId: ctx.targetUserId,
    recommendationId: recommendationId || `custom_${Date.now()}`,
    name,
    vibe: vibe || "Custom curated",
    explanation: explanation || "",
    top,
    bottom,
    outerwear,
    weather,
    mood,
    occasion,
    colorHarmony,
    feedback: null,
    savedAt: new Date().toISOString()
  };

  if (!dbInMemory.savedOutfits[ctx.targetUserId]) {
    dbInMemory.savedOutfits[ctx.targetUserId] = [];
  }

  // Prevent duplicate saves of similar components
  const existing = dbInMemory.savedOutfits[ctx.targetUserId].find(o => 
    o.top.id === top.id && o.bottom.id === bottom.id && o?.outerwear?.id === outerwear?.id
  );

  if (existing) {
    return res.json({ outfit: existing, message: "Outfit is already saved in your wardrobe journal." });
  }

  dbInMemory.savedOutfits[ctx.targetUserId].unshift(newSaved);
  saveDb();
  res.json({ outfit: newSaved });
});

app.post("/api/saved-outfits/:id/feedback", (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized access" });

  const ctx = getTargetUserId(req, user);
  if ("error" in ctx) {
    return res.status(403).json({ error: ctx.error });
  }

  const { id } = req.params;
  const { feedback } = req.body; // 'like' | 'dislike' | null

  const outfits = dbInMemory.savedOutfits[ctx.targetUserId] || [];
  const outfit = outfits.find(o => o.id === id);
  if (!outfit) {
    return res.status(404).json({ error: "Saved outfit not found." });
  }

  outfit.feedback = feedback;
  saveDb();
  res.json({ outfit });
});

app.delete("/api/saved-outfits/:id", (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized access" });

  const ctx = getTargetUserId(req, user);
  if ("error" in ctx) {
    return res.status(403).json({ error: ctx.error });
  }

  const { id } = req.params;
  const outfits = dbInMemory.savedOutfits[ctx.targetUserId] || [];
  const index = outfits.findIndex(o => o.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Saved outfit not found." });
  }

  outfits.splice(index, 1);
  saveDb();
  res.json({ success: true, message: "Saved outfit deleted successfully." });
});


// SHARING ACCESS ENDPOINTS
app.get("/api/sharing/access", (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized access" });

  const shares = dbInMemory.sharingAccess || [];
  
  // People I've shared my wardrobe with
  const sharedAccessByMe = shares.filter(s => 
    s.ownerId === user.id || s.ownerEmail.toLowerCase() === user.email.toLowerCase()
  );

  // Wardrobes shared with me by friends
  const sharedAccessToMe = shares.filter(s => 
    s.friendEmail.toLowerCase() === user.email.toLowerCase()
  );

  res.json({ sharedAccessByMe, sharedAccessToMe });
});

app.post("/api/sharing/grant", (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized access" });

  let { friendEmail } = req.body;
  if (!friendEmail || typeof friendEmail !== "string") {
    return res.status(400).json({ error: "Friend email is a required payload value." });
  }

  friendEmail = friendEmail.trim().toLowerCase();
  if (friendEmail === user.email.toLowerCase()) {
    return res.status(400).json({ error: "You cannot share your wardrobe with your own email account." });
  }

  // Check email validation
  if (!friendEmail.includes("@") || friendEmail.length < 5) {
    return res.status(400).json({ error: "Please specify a valid friend email address." });
  }

  if (!dbInMemory.sharingAccess) {
    dbInMemory.sharingAccess = [];
  }

  const existingShare = dbInMemory.sharingAccess.find(s => 
    (s.ownerEmail.toLowerCase() === user.email.toLowerCase() || s.ownerId === user.id) &&
    s.friendEmail.toLowerCase() === friendEmail
  );

  if (existingShare) {
    return res.status(400).json({ error: "You have already shared access with this friend." });
  }

  const newShare: SharingAccess = {
    id: `share_${Date.now()}`,
    ownerId: user.id,
    ownerEmail: user.email.toLowerCase(),
    ownerProfileName: user.profileName || user.email.split("@")[0],
    friendEmail,
    createdAt: new Date().toISOString()
  };

  dbInMemory.sharingAccess.push(newShare);
  saveDb();

  res.json({ success: true, share: newShare });
});

app.post("/api/sharing/revoke", (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized access" });

  const { shareId } = req.body;
  if (!shareId) {
    return res.status(400).json({ error: "Access share record key is required." });
  }

  if (!dbInMemory.sharingAccess) {
    dbInMemory.sharingAccess = [];
  }

  const index = dbInMemory.sharingAccess.findIndex(s => s.id === shareId);
  if (index === -1) {
    return res.status(404).json({ error: "Sharing permission record not found." });
  }

  const shareRecord = dbInMemory.sharingAccess[index];
  
  // Only owner or the invited friend can revoke that access link
  const isOwner = shareRecord.ownerId === user.id || shareRecord.ownerEmail.toLowerCase() === user.email.toLowerCase();
  const isUserFriend = shareRecord.friendEmail.toLowerCase() === user.email.toLowerCase();

  if (!isOwner && !isUserFriend) {
    return res.status(403).json({ error: "You are not authorized to revoke this styling access." });
  }

  dbInMemory.sharingAccess.splice(index, 1);
  saveDb();

  res.json({ success: true, message: "Styling permission revoked successfully." });
});


// Dev & Production serving
const startServer = async () => {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Digital Wardrobe & AI Stylist server bootstrapped at http://localhost:${PORT}`);
  });
};

startServer();

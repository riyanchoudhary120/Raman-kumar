import React, { useState, useEffect } from "react";
import { User, WardrobeItem, SavedOutfit } from "./types";
import LoginScreen from "./components/LoginScreen";
import Navbar from "./components/Navbar";
import WardrobeScreen from "./components/WardrobeScreen";
import AddClothesScreen from "./components/AddClothesScreen";
import RecommendationsScreen from "./components/RecommendationsScreen";
import SavedOutfitsScreen from "./components/SavedOutfitsScreen";
import ProfileScreen from "./components/ProfileScreen";
import { Loader2, Sparkles, Shirt } from "lucide-react";

export default function App() {
  // Session states
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [appReady, setAppReady] = useState<boolean>(false);

  // Layout navigation states
  const [activeTab, setActiveTab] = useState<"closet" | "stylist" | "saves" | "settings">("closet");
  const [isAddingClothes, setIsAddingClothes] = useState<boolean>(false);

  // Application data store states
  const [wardrobe, setWardrobe] = useState<WardrobeItem[]>([]);
  const [savedOutfits, setSavedOutfits] = useState<SavedOutfit[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [seeding, setSeeding] = useState<boolean>(false);

  // Sharing & Co-Styling states
  const [activeWardrobeOwnerEmail, setActiveWardrobeOwnerEmail] = useState<string>("");
  const [sharedAccessByMe, setSharedAccessByMe] = useState<any[]>([]);
  const [sharedAccessToMe, setSharedAccessToMe] = useState<any[]>([]);

  // Check state on restore loads
  useEffect(() => {
    const savedToken = localStorage.getItem("aura_session_token");
    const savedUser = localStorage.getItem("aura_session_user");
    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        const parsedUser = JSON.parse(savedUser);
        setUser(parsedUser);
        setActiveWardrobeOwnerEmail(parsedUser.email);
      } catch (err) {
        localStorage.removeItem("aura_session_token");
        localStorage.removeItem("aura_session_user");
      }
    }
    setAppReady(true);
  }, []);

  // Sync active wardrobe domain when root logged-in user changes
  useEffect(() => {
    if (user?.email && !activeWardrobeOwnerEmail) {
      setActiveWardrobeOwnerEmail(user.email);
    }
  }, [user?.email]);

  // Fetch Wardrobe items with client-side local cache backup and auto-healing
  const fetchWardrobe = async (authToken: string, userEmail: string, ownerEmail: string) => {
    const backupKey = `vogue_wardrobe_${ownerEmail.toLowerCase()}`;
    const isSelf = userEmail.toLowerCase() === ownerEmail.toLowerCase();
    let baseItems: WardrobeItem[] = [];
    if (isSelf) {
      try {
        const cached = localStorage.getItem(backupKey);
        if (cached) {
          baseItems = JSON.parse(cached);
          setWardrobe(baseItems);
        }
      } catch (e) {
        console.error("Failed to restore cached wardrobe", e);
      }
    }

    try {
      const res = await fetch(`/api/wardrobe?ownerEmail=${encodeURIComponent(ownerEmail)}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (res.ok) {
        const serverItems: WardrobeItem[] = data.wardrobe || [];
        
        // Auto-heal missing server state: only for own emails to avoid pushing own custom clothes to a friend's wardrobe
        if (isSelf) {
          const missingOnServer = baseItems.filter(cachedItem => 
            !serverItems.some(srvItem => srvItem.id === cachedItem.id || srvItem.name === cachedItem.name)
          );

          if (missingOnServer.length > 0) {
            console.log(`Auto-healing: syncing ${missingOnServer.length} custom clothes to server`);
            await Promise.all(
              missingOnServer.map(item => 
                fetch(`/api/wardrobe?ownerEmail=${encodeURIComponent(ownerEmail)}`, {
                  method: "POST",
                  headers: { 
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${authToken}` 
                  },
                  body: JSON.stringify({
                    name: item.name,
                    category: item.category,
                    subcategory: item.subcategory,
                    color: item.color,
                    material: item.material,
                    occasions: item.occasions,
                    imageUrl: item.imageUrl
                  })
                }).catch(e => console.error("Error syncing item:", item.name, e))
              )
            );
            
            // Refresh the server-side state
            const refreshedRes = await fetch(`/api/wardrobe?ownerEmail=${encodeURIComponent(ownerEmail)}`, {
              headers: { Authorization: `Bearer ${authToken}` }
            });
            const refreshedData = await refreshedRes.json();
            if (refreshedRes.ok) {
              const finalWardrobe = refreshedData.wardrobe || [];
              setWardrobe(finalWardrobe);
              localStorage.setItem(backupKey, JSON.stringify(finalWardrobe));
              return;
            }
          }
        }

        setWardrobe(serverItems);
        if (isSelf) {
          localStorage.setItem(backupKey, JSON.stringify(serverItems));
        }
      }
    } catch (err) {
      console.error("Failed to load wardrobe elements.", err);
    }
  };

  // Fetch Saved Outfit collections with client-side local cache backup and auto-healing
  const fetchSavedOutfits = async (authToken: string, userEmail: string, ownerEmail: string) => {
    const backupKey = `vogue_saves_${ownerEmail.toLowerCase()}`;
    const isSelf = userEmail.toLowerCase() === ownerEmail.toLowerCase();
    let baseSaves: SavedOutfit[] = [];
    if (isSelf) {
      try {
        const cached = localStorage.getItem(backupKey);
        if (cached) {
          baseSaves = JSON.parse(cached);
          setSavedOutfits(baseSaves);
        }
      } catch (e) {
        console.error("Failed to restore cached outfits", e);
      }
    }

    try {
      const res = await fetch(`/api/saved-outfits?ownerEmail=${encodeURIComponent(ownerEmail)}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (res.ok) {
        const serverOutfits: SavedOutfit[] = data.outfits || [];

        if (isSelf) {
          // Auto-heal missing saved outfits on newly spun up container instances
          const missingOnServer = baseSaves.filter(cachedOutfit =>
            !serverOutfits.some(srvOutfit =>
              srvOutfit.top.name === cachedOutfit.top.name &&
              srvOutfit.bottom.name === cachedOutfit.bottom.name &&
              srvOutfit.name === cachedOutfit.name
            )
          );

          if (missingOnServer.length > 0) {
            console.log(`Auto-healing: syncing ${missingOnServer.length} saved outfits to server`);
            await Promise.all(
              missingOnServer.map(outfit =>
                fetch(`/api/saved-outfits?ownerEmail=${encodeURIComponent(ownerEmail)}`, {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${authToken}`
                  },
                  body: JSON.stringify(outfit)
                }).catch(e => console.error("Error syncing saved outfit:", outfit.name, e))
              )
            );

            // Refresh the server-side state
            const refreshedRes = await fetch(`/api/saved-outfits?ownerEmail=${encodeURIComponent(ownerEmail)}`, {
              headers: { Authorization: `Bearer ${authToken}` }
            });
            const refreshedData = await refreshedRes.json();
            if (refreshedRes.ok) {
              const finalSaves = refreshedData.outfits || [];
              setSavedOutfits(finalSaves);
              localStorage.setItem(backupKey, JSON.stringify(finalSaves));
              return;
            }
          }
        }

        setSavedOutfits(serverOutfits);
        if (isSelf) {
          localStorage.setItem(backupKey, JSON.stringify(serverOutfits));
        }
      }
    } catch (err) {
      console.error("Failed to load saved styling combos.", err);
    }
  };

  // Fetch sharing access profiles list
  const fetchSharingAccess = async (authToken: string) => {
    try {
      const res = await fetch("/api/sharing/access", {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (res.ok) {
        setSharedAccessByMe(data.sharedAccessByMe || []);
        setSharedAccessToMe(data.sharedAccessToMe || []);
      }
    } catch (e) {
      console.error("Failed to fetch sharing access profiles:", e);
    }
  };

  // Load all user data elements on successful user lock-in
  useEffect(() => {
    if (token && user?.email && activeWardrobeOwnerEmail) {
      setLoadingData(true);
      Promise.all([
        fetchWardrobe(token, user.email, activeWardrobeOwnerEmail),
        fetchSavedOutfits(token, user.email, activeWardrobeOwnerEmail),
        fetchSharingAccess(token)
      ]).finally(() => {
        setLoadingData(false);
      });
    }
  }, [token, user?.email, activeWardrobeOwnerEmail]);

  // Auth logins setup handlers
  const handleAuthSuccess = (u: User, t: string) => {
    setUser(u);
    setToken(t);
    localStorage.setItem("aura_session_token", t);
    localStorage.setItem("aura_session_user", JSON.stringify(u));
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    setWardrobe([]);
    setSavedOutfits([]);
    setIsAddingClothes(false);
    setActiveTab("closet");
    localStorage.removeItem("aura_session_token");
    localStorage.removeItem("aura_session_user");
  };

  // Wardrobe mutation utilities
  const handleItemAdded = (item: WardrobeItem) => {
    const updatedWardrobe = [item, ...wardrobe];
    setWardrobe(updatedWardrobe);
    setIsAddingClothes(false);
    if (activeWardrobeOwnerEmail) {
      const backupKey = `vogue_wardrobe_${activeWardrobeOwnerEmail.toLowerCase()}`;
      localStorage.setItem(backupKey, JSON.stringify(updatedWardrobe));
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!token || !user?.email || !activeWardrobeOwnerEmail) return;
    try {
      const res = await fetch(`/api/wardrobe/${itemId}?ownerEmail=${encodeURIComponent(activeWardrobeOwnerEmail)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const updated = wardrobe.filter((item) => item.id !== itemId);
        setWardrobe(updated);
        const backupKey = `vogue_wardrobe_${activeWardrobeOwnerEmail.toLowerCase()}`;
        localStorage.setItem(backupKey, JSON.stringify(updated));
      }
    } catch (err) {
      console.error("Failed to remove item", err);
    }
  };

  const handleInstantSeed = async () => {
    if (!token || !user?.email || !activeWardrobeOwnerEmail) return;
    setSeeding(true);
    try {
      const res = await fetch(`/api/wardrobe/seed?ownerEmail=${encodeURIComponent(activeWardrobeOwnerEmail)}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        const seedItems = data.wardrobe || [];
        setWardrobe(seedItems);
        const backupKey = `vogue_wardrobe_${activeWardrobeOwnerEmail.toLowerCase()}`;
        localStorage.setItem(backupKey, JSON.stringify(seedItems));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSeeding(false);
    }
  };

  const handleDeleteSavedOutfit = async (outfitId: string) => {
    if (!token || !user?.email || !activeWardrobeOwnerEmail) return;
    try {
      const res = await fetch(`/api/saved-outfits/${outfitId}?ownerEmail=${encodeURIComponent(activeWardrobeOwnerEmail)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const updated = savedOutfits.filter((o) => o.id !== outfitId);
        setSavedOutfits(updated);
        const backupKey = `vogue_saves_${activeWardrobeOwnerEmail.toLowerCase()}`;
        localStorage.setItem(backupKey, JSON.stringify(updated));
      }
    } catch (err) {
      console.error("Failed to delete saved look", err);
    }
  };

  const handleProfileUpdated = (updatedUser: User) => {
    setUser(updatedUser);
    localStorage.setItem("aura_session_user", JSON.stringify(updatedUser));
  };

  // Master loading container view
  if (!appReady) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f4effa] overflow-hidden relative">
        <div className="absolute inset-0 pointer-events-none z-0">
          <div className="absolute -left-10 -top-10 h-72 w-72 rounded-full bg-gradient-to-tr from-[#ebdcf9] to-[#d6c4f0] opacity-40 blur-[80px]" />
          <div className="absolute -right-10 -bottom-10 h-72 w-72 rounded-full bg-gradient-to-br from-[#eedeff] to-[#cdc1fb] opacity-40 blur-[80px]" />
        </div>
        <div className="relative z-10">
          <Loader2 className="h-8 w-8 text-violet-600 animate-spin" />
        </div>
      </div>
    );
  }

  // Not authenticated? Show authorization form screen
  if (!user || !token) {
    return (
      <main className="min-h-screen bg-[#f3edf9] overflow-x-hidden relative flex flex-col justify-between">
        {/* Ambient lavender background mix decoration */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
          <div className="absolute -left-[15%] top-[-10%] h-[40rem] w-[40rem] rounded-full bg-gradient-to-tr from-[#ebdcf9] to-[#d6c4f0] opacity-50 mix-blend-multiply blur-[120px] animate-pulse duration-[8000ms]" />
          <div className="absolute -right-[10%] top-[10%] h-[45rem] w-[45rem] rounded-full bg-gradient-to-br from-[#eedeff] to-[#cdc1fb] opacity-45 mix-blend-multiply blur-[140px] animate-pulse duration-[10000ms]" />
          <div className="absolute left-[25%] bottom-[15%] h-[35rem] w-[35rem] rounded-full bg-[#ebdcf9] opacity-40 mix-blend-multiply blur-[110px]" />
        </div>
        
        <div className="relative z-10 flex-grow flex items-center justify-center">
          <LoginScreen onSuccess={handleAuthSuccess} />
        </div>
        <footer className="relative z-10 w-full text-center py-6 text-[10px] font-mono font-medium text-gray-400 uppercase tracking-widest border-t border-violet-100 bg-white/70 backdrop-blur-md">
          Vogueabulary Digital Styling Vault • Built with Google AI Studio
        </footer>
      </main>
    );
  }

  // authenticated layout router
  return (
    <div className="min-h-screen bg-[#f3edf9] overflow-x-hidden relative flex flex-col">
      {/* Ambient lavender background mix decoration */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <div className="absolute -left-[15%] top-[-10%] h-[40rem] w-[40rem] rounded-full bg-gradient-to-tr from-[#ebdcf9] to-[#d6c4f0] opacity-50 mix-blend-multiply blur-[120px] animate-pulse duration-[8000ms]" />
        <div className="absolute -right-[10%] top-[10%] h-[45rem] w-[45rem] rounded-full bg-gradient-to-br from-[#eedeff] to-[#cdc1fb] opacity-45 mix-blend-multiply blur-[140px] animate-pulse duration-[10000ms]" />
        <div className="absolute left-[20%] bottom-[-5%] h-[45rem] w-[45rem] rounded-full bg-[#ebdcf9] opacity-40 mix-blend-multiply blur-[130px]" />
        <div className="absolute right-[15%] bottom-[20%] h-[35rem] w-[35rem] rounded-full bg-gradient-to-tr from-[#ece5f8] to-[#dbcdf4] opacity-45 mix-blend-multiply blur-[100px]" />
      </div>

      <div className="relative z-10 flex-1 flex flex-col">
        <Navbar
          user={user}
          activeTab={activeTab}
          setActiveTab={(tab) => {
            setActiveTab(tab);
            setIsAddingClothes(false);
          }}
          onLogout={handleLogout}
        />

        {/* Dynamic Wardrobe Switcher Bar for Co-Styling (Lavender themed) */}
        {user && activeWardrobeOwnerEmail && (
          <div className="bg-white/60 border-b border-violet-100/80 py-2 px-4 sm:px-6 lg:px-8 backdrop-blur-md">
            <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-violet-500"></span>
                </span>
                <span className="text-[10px] font-mono font-bold text-gray-500 uppercase tracking-wider">
                  Wardrobe Workspace:
                </span>
                <span className="text-[11px] font-bold text-violet-950 bg-violet-50 px-2 py-0.5 rounded-md">
                  {activeWardrobeOwnerEmail === user.email ? "My Wardrobe ✨" : `${activeWardrobeOwnerEmail}'s Closet 👥`}
                </span>
              </div>

              {/* Quick switch options */}
              {(sharedAccessToMe.length > 0 || activeWardrobeOwnerEmail !== user.email) && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-mono text-gray-400 font-semibold uppercase">Quick Switch:</span>
                  <button
                    onClick={() => setActiveWardrobeOwnerEmail(user.email)}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-all ${
                      activeWardrobeOwnerEmail === user.email
                        ? "bg-violet-950 text-white"
                        : "bg-white text-gray-650 border border-violet-150 hover:border-violet-300"
                    }`}
                  >
                    My Closet
                  </button>
                  {sharedAccessToMe.map(share => (
                    <button
                      key={share.id}
                      onClick={() => setActiveWardrobeOwnerEmail(share.ownerEmail)}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-all ${
                        activeWardrobeOwnerEmail === share.ownerEmail
                          ? "bg-violet-950 text-white"
                          : "bg-white text-gray-650 border border-violet-150 hover:border-violet-300"
                      }`}
                    >
                      {share.ownerProfileName}'s Closet
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <main className="flex-1 pb-16">
          {loadingData ? (
            <div className="flex flex-col items-center justify-center py-32 text-center space-y-3">
              <Loader2 className="h-8 w-8 text-gray-950 animate-spin" />
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest font-mono">Loading styling profile...</p>
            </div>
          ) : isAddingClothes ? (
            <AddClothesScreen
              token={token}
              onBack={() => setIsAddingClothes(false)}
              onItemAdded={handleItemAdded}
              ownerEmail={activeWardrobeOwnerEmail}
            />
          ) : (
            <React.Fragment>
              {activeTab === "closet" && (
                <WardrobeScreen
                  wardrobe={wardrobe}
                  onAddNew={() => setIsAddingClothes(true)}
                  onDeleteItem={handleDeleteItem}
                  onInstantSeed={handleInstantSeed}
                  seeding={seeding}
                />
              )}

              {activeTab === "stylist" && (
                <RecommendationsScreen
                  wardrobe={wardrobe}
                  token={token}
                  ownerEmail={activeWardrobeOwnerEmail}
                  onOutfitSaved={() => fetchSavedOutfits(token, user.email, activeWardrobeOwnerEmail)}
                />
              )}

              {activeTab === "saves" && (
                <SavedOutfitsScreen
                  savedOutfits={savedOutfits}
                  token={token}
                  onRefresh={() => fetchSavedOutfits(token, user.email, activeWardrobeOwnerEmail)}
                  onDeleteSaved={handleDeleteSavedOutfit}
                />
              )}

              {activeTab === "settings" && (
                <ProfileScreen
                  user={user}
                  token={token}
                  onProfileUpdated={handleProfileUpdated}
                  sharedAccessByMe={sharedAccessByMe}
                  sharedAccessToMe={sharedAccessToMe}
                  onRefreshSharing={() => fetchSharingAccess(token)}
                />
              )}
            </React.Fragment>
          )}
        </main>

        <footer className="w-full text-center py-5 text-[9px] font-mono font-bold text-violet-400 uppercase tracking-widest border-t border-violet-100/80 bg-white/60 backdrop-blur-md">
          VOGUEABULARY STYLING VAULT • CHANNELS SECURED VIA EXPRESS
        </footer>
      </div>
    </div>
  );
}

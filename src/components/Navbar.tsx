import React from "react";
import { Shirt, Bookmark, Sparkles, Sliders, LogOut } from "lucide-react";
import { User } from "../types";
import AppLogo from "./AppLogo";

interface NavbarProps {
  user: User;
  activeTab: "closet" | "stylist" | "saves" | "settings";
  setActiveTab: (tab: "closet" | "stylist" | "saves" | "settings") => void;
  onLogout: () => void;
}

export default function Navbar({ user, activeTab, setActiveTab, onLogout }: NavbarProps) {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-100 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo and Brand */}
        <div className="flex items-center gap-2.5">
          <AppLogo className="h-10 w-10 rounded-full" iconClassName="h-8.5 w-8.5" />
          <div>
            <h1 className="font-display text-lg font-bold tracking-tight text-gray-950">
              VOGUEABULARY
            </h1>
            <p className="font-mono text-[9px] font-semibold text-gray-400 uppercase tracking-widest leading-none">
              AI Stylist
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1.5">
          <button
            onClick={() => setActiveTab("closet")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 ${
              activeTab === "closet"
                ? "bg-gray-900 text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
            }`}
          >
            <Shirt className="h-4 w-4" />
            My Wardrobe
          </button>

          <button
            onClick={() => setActiveTab("stylist")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 ${
              activeTab === "stylist"
                ? "bg-gray-900 text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            AI Recommendations
          </button>

          <button
            onClick={() => setActiveTab("saves")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 ${
              activeTab === "saves"
                ? "bg-gray-900 text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
            }`}
          >
            <Bookmark className="h-4 w-4" />
            Saved Looks
          </button>

          <button
            onClick={() => setActiveTab("settings")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 ${
              activeTab === "settings"
                ? "bg-gray-900 text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
            }`}
          >
            <Sliders className="h-4 w-4" />
            Settings
          </button>
        </nav>

        {/* User profile & Logout */}
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-semibold text-gray-900">
              {user.profileName || user.email}
            </p>
            <p className="font-mono text-[9px] uppercase tracking-wider text-gray-400">
              Style: {user.stylePreferences?.stylingVibe || "Minimal"}
            </p>
          </div>
          <button
            onClick={onLogout}
            title="Log Out"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-red-500 active:bg-gray-100 transition-colors"
          >
            <LogOut className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {/* Mobile Sticky Bar */}
      <div className="flex md:hidden border-t border-gray-100 bg-white justify-around py-1">
        <button
          onClick={() => setActiveTab("closet")}
          className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${
            activeTab === "closet" ? "text-gray-950" : "text-gray-400"
          }`}
        >
          <Shirt className="h-5 w-5 mb-0.5" />
          Cabinet
        </button>

        <button
          onClick={() => setActiveTab("stylist")}
          className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${
            activeTab === "stylist" ? "text-gray-950" : "text-gray-400"
          }`}
        >
          <Sparkles className="h-5 w-5 mb-0.5" />
          Recommend
        </button>

        <button
          onClick={() => setActiveTab("saves")}
          className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${
            activeTab === "saves" ? "text-gray-950" : "text-gray-400"
          }`}
        >
          <Bookmark className="h-5 w-5 mb-0.5" />
          Favorites
        </button>

        <button
          onClick={() => setActiveTab("settings")}
          className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${
            activeTab === "settings" ? "text-gray-950" : "text-gray-400"
          }`}
        >
          <Sliders className="h-5 w-5 mb-0.5" />
          Profile
        </button>
      </div>
    </header>
  );
}

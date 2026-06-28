import React, { useState } from "react";
import { Sliders, User as UserIcon, Check, AlertCircle, RefreshCw, Share2, Users, UserPlus, Trash2 } from "lucide-react";
import { User } from "../types";

interface ProfileScreenProps {
  user: User;
  token: string;
  onProfileUpdated: (updatedUser: User) => void;
  sharedAccessByMe: any[];
  sharedAccessToMe: any[];
  onRefreshSharing: () => void;
}

const VIBE_OPTIONS = [
  "Minimalist",
  "Streetwear",
  "Coastal Cruise",
  "Retro Vintage",
  "Smart Tailored",
  "Gothic Dark Academic"
];

const ACCENT_COLOR_OPTIONS = ["Neutral", "Dark", "Bright", "Pastel", "Muted"];

const OCCASION_OVERRIDE_OPTIONS = ["Casual", "Formal", "Business", "Sport", "Night Out"];

export default function ProfileScreen({ 
  user, 
  token, 
  onProfileUpdated,
  sharedAccessByMe,
  sharedAccessToMe,
  onRefreshSharing
}: ProfileScreenProps) {
  const [profileName, setProfileName] = useState<string>(user.profileName || "");
  const [vibe, setVibe] = useState<string>(user.stylePreferences?.stylingVibe || "Minimalist");
  const [accentColors, setAccentColors] = useState<string[]>(user.stylePreferences?.accentColors || ["Neutral"]);
  const [preferredOccasions, setPreferredOccasions] = useState<string[]>(user.stylePreferences?.preferredOccasions || ["Casual"]);

  const [saving, setSaving] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");
  const [error, setError] = useState<string>("");

  // Sharing states
  const [friendEmail, setFriendEmail] = useState<string>("");
  const [sharingError, setSharingError] = useState<string>("");
  const [sharingSuccess, setSharingSuccess] = useState<string>("");
  const [sharingLoading, setSharingLoading] = useState<boolean>(false);

  const handleGrantAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendEmail.trim()) return;
    setSharingLoading(true);
    setSharingError("");
    setSharingSuccess("");
    try {
      const res = await fetch("/api/sharing/grant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ friendEmail: friendEmail.trim() })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to grant co-styling access.");
      }
      setSharingSuccess(`Co-styling access granted to ${friendEmail} successfully!`);
      setFriendEmail("");
      onRefreshSharing();
    } catch (err: any) {
      setSharingError(err.message || "Failed to share wardrobe access.");
    } finally {
      setSharingLoading(false);
    }
  };

  const handleRevokeAccess = async (shareId: string) => {
    setSharingError("");
    setSharingSuccess("");
    try {
      const res = await fetch("/api/sharing/revoke", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ shareId })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to revoke access.");
      }
      setSharingSuccess("Access successfully revoked.");
      onRefreshSharing();
    } catch (err: any) {
      setSharingError(err.message || "Failed to revoke access.");
    }
  };

  const handleColorToggle = (color: string) => {
    if (accentColors.includes(color)) {
      setAccentColors(accentColors.filter((c) => c !== color));
    } else {
      setAccentColors([...accentColors, color]);
    }
  };

  const handleOccasionToggle = (occ: string) => {
    if (preferredOccasions.includes(occ)) {
      setPreferredOccasions(preferredOccasions.filter((o) => o !== occ));
    } else {
      setPreferredOccasions([...preferredOccasions, occ]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const res = await fetch("/api/profile/update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          profileName: profileName.trim(),
          stylePreferences: {
            accentColors,
            preferredOccasions,
            stylingVibe: vibe
          }
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit settings changes");
      }

      onProfileUpdated(data.user);
      setMessage("Styling preferences persisted successfully! Futures recommendations are updated.");
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header boundary */}
      <div className="border-b border-gray-100 pb-5">
        <h2 className="font-display text-2xl font-bold tracking-tight text-gray-900">
          Preferences & Settings
        </h2>
        <p className="text-xs text-gray-500">
          Manage your persistent styling identity. Changes calibrating how the AI selects and ranks outfits.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Info Box column */}
        <div className="lg:col-span-4 rounded-2xl bg-gray-950 p-6 text-white space-y-4 shadow-lg shadow-gray-950/10">
          <div className="h-10 w-10 bg-white/10 rounded-xl flex items-center justify-center border border-white/5 shadow-inner">
            <Sliders className="h-5 w-5 text-gray-100" />
          </div>

          <div className="space-y-1.5 text-start">
            <h4 className="font-display font-extrabold text-sm tracking-tight text-white uppercase">Permanent Calibration</h4>
            <p className="text-[11px] text-gray-300 leading-relaxed font-semibold">
              The specifications you choose here act as overarching guidelines for our styling algorithms. 
              Even if you don't declare preferences per session under Recommendations, Gemini incorporates these rules into the curated looks.
            </p>
          </div>

          {/* User profile identifier values */}
          <div className="pt-4 border-t border-white/10 space-y-1 text-xs">
            <span className="font-mono text-[8px] uppercase text-gray-400 font-extrabold">Account Login</span>
            <p className="font-bold truncate text-gray-100">{user.email}</p>
          </div>
        </div>

        {/* Form settings column */}
        <div className="lg:col-span-8">
          <form onSubmit={handleSubmit} className="rounded-2xl border border-gray-100 bg-white p-6 md:p-8 space-y-6">
            <h3 className="font-display text-base font-bold text-gray-950">Styling Rules</h3>

            {/* Notification indicators */}
            {error && (
              <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3.5 text-xs text-red-800 border border-red-100">
                <AlertCircle className="h-4.5 w-4.5 text-red-600 mt-0.5 shrink-0" />
                <p className="font-medium leading-relaxed">{error}</p>
              </div>
            )}

            {message && (
              <div className="flex items-start gap-2 rounded-lg bg-emerald-50 p-3.5 text-xs text-emerald-800 border border-emerald-100">
                <Check className="h-4.5 w-4.5 text-emerald-600 mt-0.5 shrink-0 stroke-[2.5]" />
                <p className="font-medium leading-relaxed">{message}</p>
              </div>
            )}

            {/* Profile Name update */}
            <div>
              <label htmlFor="settings-name" className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                Profile Display Name
              </label>
              <div className="relative">
                <input
                  id="settings-name"
                  type="text"
                  required
                  placeholder="e.g. Avery Styles"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-gray-950 bg-white font-medium"
                />
                <UserIcon className="absolute left-3.5 top-3 h-4.5 w-4.5 text-gray-400" />
              </div>
            </div>

            {/* Style vibe selection dropdown */}
            <div>
              <label htmlFor="settings-vibe" className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                Core Styling Vibe
              </label>
              <select
                id="settings-vibe"
                value={vibe}
                onChange={(e) => setVibe(e.target.value)}
                className="w-full rounded-lg border border-gray-200 py-2.5 px-3 text-xs outline-none focus:border-gray-950 bg-white font-semibold text-gray-700 cursor-pointer"
              >
                {VIBE_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            {/* Preferred colors */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2.5">
                Preferred Accent Tone Groups
              </span>
              <div className="flex flex-wrap gap-2">
                {ACCENT_COLOR_OPTIONS.map((c) => {
                  const active = accentColors.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => handleColorToggle(c)}
                      className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                        active
                          ? "border-gray-900 bg-gray-950 text-white shadow-xs"
                          : "border-gray-200 hover:border-gray-400 text-gray-600 bg-white"
                      }`}
                    >
                      <span>{c}</span>
                      {active && <Check className="h-3 w-3 text-white stroke-[2.5]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary usage occasions */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2.5">
                Primary Clothes Occasions
              </span>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {OCCASION_OVERRIDE_OPTIONS.map((occ) => {
                  const active = preferredOccasions.includes(occ);
                  return (
                    <button
                      key={occ}
                      type="button"
                      onClick={() => handleOccasionToggle(occ)}
                      className={`flex items-center justify-between rounded-lg border p-2.5 text-xs font-semibold transition-all ${
                        active
                          ? "border-gray-900 bg-gray-950 text-white shadow-xs"
                          : "border-gray-200 hover:border-gray-400 text-gray-600 bg-white"
                      }`}
                    >
                      <span>{occ}</span>
                      {active && <Check className="h-3 w-3 text-white stroke-[2.5]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Save Action button */}
            <div className="flex justify-end pt-4 border-t border-gray-100">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-1.5 rounded-lg bg-gray-950 px-5 py-2.5 text-xs font-bold text-white hover:bg-opacity-90 transition-all shadow-md active:scale-95 disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Update Identity Preferences"
                )}
              </button>
            </div>
          </form>

          {/* Wardrobe Sharing & Co-Styling Block */}
          <div className="mt-8 rounded-2xl border border-gray-100 bg-white p-6 md:p-8 space-y-6">
            <div className="flex items-center gap-2">
              <Share2 className="h-5 w-5 text-gray-950" />
              <h3 className="font-display text-base font-bold text-gray-950">Wardrobe Co-Styling & Sharing</h3>
            </div>

            <p className="text-xs text-gray-500 leading-relaxed">
              Add friends, partners, or co-stylists to your digital closet. By giving them access, they can view your wardrobe, help you organize options or save exciting AI styling recommendations when you are away.
            </p>

            {/* Sharing Notifications */}
            {sharingError && (
              <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3.5 text-xs text-red-800 border border-red-100">
                <AlertCircle className="h-4.5 w-4.5 text-red-600 mt-0.5 shrink-0" />
                <p className="font-medium leading-relaxed">{sharingError}</p>
              </div>
            )}

            {sharingSuccess && (
              <div className="flex items-start gap-2 rounded-lg bg-emerald-50 p-3.5 text-xs text-emerald-800 border border-emerald-100">
                <Check className="h-4.5 w-4.5 text-emerald-600 mt-0.5 shrink-0 stroke-[2.5]" />
                <p className="font-medium leading-relaxed">{sharingSuccess}</p>
              </div>
            )}

            {/* Grant Access Form */}
            <form onSubmit={handleGrantAccess} className="space-y-3">
              <label htmlFor="friend-email-input" className="block text-xs font-semibold uppercase tracking-wider text-gray-500">
                Grant Access to a Friend
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    id="friend-email-input"
                    type="email"
                    placeholder="friend@example.com"
                    value={friendEmail}
                    onChange={(e) => setFriendEmail(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-xs outline-none focus:border-gray-950 bg-white font-medium"
                  />
                  <UserPlus className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
                </div>
                <button
                  type="submit"
                  disabled={sharingLoading}
                  className="rounded-lg bg-gray-950 px-4 py-2 text-xs font-bold text-white hover:bg-opacity-90 active:scale-95 disabled:opacity-50 flex items-center gap-1.5"
                >
                  {sharingLoading ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Users className="h-3.5 w-3.5" />}
                  Allow Access
                </button>
              </div>
            </form>

            {/* List of Who can see my closet */}
            <div className="space-y-3 pt-4 border-t border-gray-100">
              <span className="block text-xs font-semibold uppercase tracking-wider text-gray-500">
                Friends with access to my closet ({sharedAccessByMe.length})
              </span>
              
              {sharedAccessByMe.length === 0 ? (
                <p className="text-xs text-gray-400 italic">You haven't shared your wardrobe with anyone yet.</p>
              ) : (
                <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl bg-gray-50/30">
                  {sharedAccessByMe.map((share) => (
                    <div key={share.id} className="flex items-center justify-between p-3">
                      <div className="flex flex-col text-left">
                        <span className="text-xs font-bold text-gray-800">{share.friendEmail}</span>
                        <span className="text-[10px] text-gray-400">Granted access on {new Date(share.createdAt).toLocaleDateString()}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRevokeAccess(share.id)}
                        title="Revoke styling credentials"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* List of Closets Shared With Me */}
            <div className="space-y-3 pt-4 border-t border-gray-100">
              <span className="block text-xs font-semibold uppercase tracking-wider text-gray-500">
                Closets Shared With Me ({sharedAccessToMe.length})
              </span>
              
              {sharedAccessToMe.length === 0 ? (
                <p className="text-xs text-gray-400 italic font-medium">No one has shared their wardrobe with you yet. Give them your email so they can authorize you!</p>
              ) : (
                <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl bg-gray-50/30">
                  {sharedAccessToMe.map((share) => (
                    <div key={share.id} className="flex items-center justify-between p-3">
                      <div className="flex flex-col text-left">
                        <span className="text-xs font-bold text-gray-800">{share.ownerProfileName}'s Closet</span>
                        <span className="text-[10px] text-gray-400">Email: {share.ownerEmail}</span>
                      </div>
                      <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-600/10">
                        Authorized Stylist
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

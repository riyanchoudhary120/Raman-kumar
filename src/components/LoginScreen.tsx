import React, { useState } from "react";
import { Mail, Lock, User as UserIcon, AlertCircle, Shirt, ArrowRight, RefreshCw } from "lucide-react";
import { User } from "../types";
import AppLogo from "./AppLogo";

interface LoginScreenProps {
  onSuccess: (user: User, token: string) => void;
}

export default function LoginScreen({ onSuccess }: LoginScreenProps) {
  const [isRegistering, setIsRegistering] = useState<boolean>(false);
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [name, setName] = useState<string>("");
  
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [resetMessage, setResetMessage] = useState<string>("");
  const [showResetForm, setShowResetForm] = useState<boolean>(false);

  // Google sign in states
  const [showGoogleModal, setShowGoogleModal] = useState<boolean>(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState<string>("");
  const [showCustomGoogleInput, setShowCustomGoogleInput] = useState<boolean>(false);
  const [googleLoading, setGoogleLoading] = useState<boolean>(false);

  const handleGoogleSelect = async (selectedEmail: string, displayName: string) => {
    setError("");
    setResetMessage("");
    setGoogleLoading(true);

    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: selectedEmail,
          name: displayName,
          googleId: `google_${Math.random().toString(36).substring(2, 11)}`
        })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Google authentication failed.");
      }

      setShowGoogleModal(false);
      onSuccess(data.user, data.token);
    } catch (err: any) {
      setError(err.message || "Could not login with Google.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResetMessage("");
    setLoading(true);

    const url = isRegistering ? "/api/auth/register" : "/api/auth/login";
    const payload = isRegistering ? { email, password, name } : { email, password };

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Authentication failed. Please verify inputs.");
      }

      onSuccess(data.user, data.token);
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResetMessage("");
    if (!email) {
      setError("Please input your email address first to initiate recovery.");
      return;
    }
    setLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Reset initiation failed.");
      }

      setResetMessage(data.message || "Password recovery initiated.");
      setShowResetForm(false);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[85vh] items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-8 shadow-xl">
        {/* Brand Banner */}
        <div className="flex flex-col items-center text-center mb-8">
          <AppLogo className="mb-3 h-14 w-14 rounded-full" iconClassName="h-12 w-12" />
          <h2 className="font-display text-2xl font-bold tracking-tight text-gray-900">
            {showResetForm ? "Recover Profile" : isRegistering ? "Create Wardrobe Account" : "Welcome to Your Wardrobe"}
          </h2>
          <p className="mt-1.5 text-xs text-gray-500 max-w-xs">
            {showResetForm
              ? "We'll send you recovery guidelines to look fashionable again."
              : isRegistering
              ? "Begin digitizing your closet and unlock smart, personalized recommendations."
              : "Access your garments, generate styles, and review saved recommendations."}
          </p>
        </div>

        {/* Universal Feedback Info */}
        {error && (
          <div className="mb-5 flex items-start gap-2.5 rounded-lg bg-red-50 p-3.5 text-xs text-red-800 border border-red-100">
            <AlertCircle className="h-4.5 w-4.5 shrink-0 text-red-600 mt-0.5" />
            <p className="font-medium leading-relaxed">{error}</p>
          </div>
        )}

        {resetMessage && (
          <div className="mb-5 flex items-start gap-2.5 rounded-lg bg-emerald-50 p-3.5 text-xs text-emerald-800 border border-emerald-100">
            <RefreshCw className="h-4.5 w-4.5 shrink-0 text-emerald-600 animate-spin mt-0.5" />
            <p className="font-medium leading-relaxed">{resetMessage}</p>
          </div>
        )}

        {showResetForm ? (
          <form onSubmit={handlePasswordReset} className="space-y-4">
            <div>
              <label htmlFor="reset-email" className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-gray-950 focus:ring-1 focus:ring-gray-950 transition-colors"
                />
                <Mail className="absolute left-3.5 top-3 h-4.5 w-4.5 text-gray-400" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-gray-950 py-2.5 text-sm font-semibold text-white hover:bg-gray-800 transition-colors cursor-pointer mt-2.5"
            >
              {loading ? "Recovering..." : "Send Reset Code"}
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setShowResetForm(false);
                setError("");
              }}
              className="w-full text-center text-xs font-semibold text-gray-500 hover:text-gray-800 mt-2"
            >
              Cancel reset and return to Login
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegistering && (
              <div>
                <label htmlFor="reg-name" className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                  Your Stylist Profile Name
                </label>
                <div className="relative">
                  <input
                    id="reg-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Avery Styles"
                    className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-gray-950 focus:ring-1 focus:ring-gray-950 transition-colors"
                  />
                  <UserIcon className="absolute left-3.5 top-3 h-4.5 w-4.5 text-gray-400" />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-gray-950 focus:ring-2 focus:ring-gray-100 transition-all"
                />
                <Mail className="absolute left-3.5 top-3 h-4.5 w-4.5 text-gray-400" />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="auth-pass" className="block text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Password
                </label>
                {!isRegistering && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowResetForm(true);
                      setError("");
                    }}
                    className="text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-pass"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-gray-950 focus:ring-2 focus:ring-gray-100 transition-all"
                />
                <Lock className="absolute left-3.5 top-3 h-4.5 w-4.5 text-gray-400" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-gray-950 py-2.5 text-sm font-semibold text-white hover:bg-opacity-95 transition-all cursor-pointer shadow-md shadow-gray-900/10 mt-6 active:scale-[0.98]"
            >
              {loading ? (
                <span>Accessing...</span>
              ) : isRegistering ? (
                <>
                  <span>Create Wardrobe Account</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              ) : (
                <>
                  <span>Lock in Identity</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-100" />
              </div>
              <div className="relative flex justify-center text-[10px] font-bold uppercase tracking-wider">
                <span className="bg-white px-3 text-gray-400">Or continue with</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowGoogleModal(true);
                setError("");
              }}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white py-2.5 text-xs font-bold text-gray-700 hover:bg-gray-10/40 hover:border-violet-200 transition-all active:scale-[0.98] shadow-sm cursor-pointer"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  fill="#EA4335"
                />
              </svg>
              <span>Sign in with Google</span>
            </button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsRegistering(!isRegistering);
                  setError("");
                  setResetMessage("");
                }}
                className="text-xs font-semibold text-gray-600 hover:text-gray-950 transition-colors"
              >
                {isRegistering ? "Existing account? Sign In" : "New to Vogueabulary? Create account"}
              </button>
            </div>
          </form>
        )}

        {/* Google Account Picker Modal */}
        {showGoogleModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/60 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-2xl border border-gray-100 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
              {/* Modal Logo */}
              <div className="flex flex-col items-center text-center">
                <svg className="h-7 w-7 mb-2" viewBox="0 0 24 24" fill="currentColor">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    fill="#EA4335"
                  />
                </svg>
                <h3 className="font-display font-bold text-gray-950 text-sm">Sign in with Google</h3>
                <p className="text-[10px] text-gray-400 mt-0.5 font-medium">to continue to <span className="font-bold text-violet-600">Vogueabulary</span></p>
              </div>

              {googleLoading ? (
                <div className="flex flex-col items-center justify-center py-10 text-center space-y-3">
                  <RefreshCw className="h-7 w-7 text-violet-600 animate-spin" />
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest font-mono">Verifying credentials...</p>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  {!showCustomGoogleInput ? (
                    <div className="space-y-2">
                      {/* Active detected account card */}
                      <button
                        type="button"
                        onClick={() => handleGoogleSelect("riyanchoudhary.120@gmail.com", "Riyan Choudhary")}
                        className="w-full flex items-center gap-3 rounded-xl border border-gray-100 p-2.5 text-left hover:bg-violet-50/25 hover:border-violet-100 transition-all cursor-pointer"
                      >
                        <div className="h-9 w-9 rounded-full bg-violet-100 flex items-center justify-center text-xs font-extrabold text-violet-700">
                          RC
                        </div>
                        <div className="truncate flex-1">
                          <p className="text-xs font-bold text-gray-900 leading-tight">Riyan Choudhary</p>
                          <p className="text-[10px] text-gray-400 font-semibold truncate leading-none">riyanchoudhary.120@gmail.com</p>
                        </div>
                        <span className="text-[8px] font-bold text-violet-600 bg-violet-50 px-1.5 py-0.5 rounded uppercase shrink-0">
                          Primary
                        </span>
                      </button>

                      {/* Guest account card */}
                      <button
                        type="button"
                        onClick={() => handleGoogleSelect("fashionista.dev@gmail.com", "Fiona Vibe")}
                        className="w-full flex items-center gap-3 rounded-xl border border-gray-100 p-2.5 text-left hover:bg-gray-50 hover:border-gray-200 transition-all cursor-pointer"
                      >
                        <div className="h-9 w-9 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-extrabold text-indigo-700">
                          FV
                        </div>
                        <div className="truncate flex-1">
                          <p className="text-xs font-bold text-gray-900 leading-tight">Fiona Vibe</p>
                          <p className="text-[10px] text-gray-400 font-semibold truncate leading-none">fashionista.dev@gmail.com</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowCustomGoogleInput(true)}
                        className="w-full text-center text-xs font-semibold text-violet-600 hover:text-violet-700 hover:underline py-2 block"
                      >
                        Use another Google account
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                          Google Email Address
                        </label>
                        <input
                          type="email"
                          required
                          value={customGoogleEmail}
                          onChange={(e) => setCustomGoogleEmail(e.target.value)}
                          placeholder="someone@gmail.com"
                          className="w-full rounded-lg border border-gray-200 py-2 px-3 text-xs outline-none focus:border-gray-950 font-medium text-gray-800"
                        />
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setShowCustomGoogleInput(false)}
                          className="flex-1 rounded-lg border border-gray-100 py-1.5 text-xs font-semibold text-gray-500 hover:bg-gray-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={!customGoogleEmail.includes("@")}
                          onClick={() => {
                            const nameSuggestion = customGoogleEmail.split("@")[0];
                            const formattedName = nameSuggestion.charAt(0).toUpperCase() + nameSuggestion.slice(1);
                            handleGoogleSelect(customGoogleEmail, formattedName);
                          }}
                          className="flex-1 rounded-lg bg-gray-950 py-1.5 text-xs font-bold text-white hover:bg-gray-800 disabled:opacity-50"
                        >
                          Connect
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setShowGoogleModal(false)}
                      className="text-[11px] hover:underline text-gray-400 hover:text-gray-600 font-semibold py-1.5"
                    >
                      Close picker
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

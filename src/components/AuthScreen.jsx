import React, { useState } from "react";
import { Shield, Lock, Unlock, Eye, EyeOff, AlertTriangle, Sun, Moon, Upload } from "lucide-react";

export default function AuthScreen({
  hasExistingVault,
  onCreateVault,
  onUnlockVault,
  onImportBackup,
  darkMode,
  setDarkMode,
  lang,
  setLang,
  t,
}) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError(t.errMinLength);
      return;
    }

    if (!hasExistingVault && password !== confirmPassword) {
      setError(t.errMismatch);
      return;
    }

    setLoading(true);
    try {
      if (hasExistingVault) {
        await onUnlockVault(password);
      } else {
        await onCreateVault(password);
      }
    } catch {
      setError(t.errInvalid);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`min-h-screen flex flex-col items-center justify-center p-4 transition-colors duration-200 ${
        darkMode ? "bg-slate-950 text-slate-100" : "bg-slate-100 text-slate-900"
      }`}
    >
      {/* Top-right controls: Language & Theme */}
      <div className="fixed top-5 right-5 flex items-center gap-2">
        <button
          onClick={() => setLang(lang === "en" ? "es" : "en")}
          title={t.toggleLang}
          className={`px-3 py-2 rounded-xl border text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            darkMode
              ? "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800"
              : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm"
          }`}
        >
          {lang === "en" ? "ES" : "EN"}
        </button>

        <button
          onClick={() => setDarkMode(!darkMode)}
          title={t.toggleTheme}
          className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
            darkMode
              ? "bg-slate-900 border-slate-800 text-amber-400 hover:bg-slate-800"
              : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm"
          }`}
        >
          {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
      </div>

      {/* Auth Card */}
      <div
        className={`w-full max-w-md rounded-2xl border p-8 transition-all ${
          darkMode
            ? "bg-slate-900/90 border-slate-800 shadow-2xl shadow-black/50"
            : "bg-white border-slate-200 shadow-xl shadow-slate-200/60"
        }`}
      >
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600/15 border border-indigo-500/30 flex items-center justify-center mb-4">
            <Shield className="w-7 h-7 text-indigo-500" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{t.appName}</h1>
          <p className={`text-sm mt-1.5 ${darkMode ? "text-slate-400" : "text-slate-500"}`}>
            {hasExistingVault ? t.unlockSubtitle : t.createSubtitle}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 opacity-75">
              {t.masterPassword}
            </label>
            <div className="relative">
              <input
                type={showPwd ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                autoFocus
                className={`w-full px-4 py-3 pr-11 rounded-xl border text-sm outline-none transition-all ${
                  darkMode
                    ? "bg-slate-950 border-slate-800 focus:border-indigo-500 text-white"
                    : "bg-slate-50 border-slate-300 focus:border-indigo-600 text-slate-900"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100"
              >
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {!hasExistingVault && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 opacity-75">
                {t.confirmMasterPassword}
              </label>
              <input
                type={showPwd ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••••••"
                className={`w-full px-4 py-3 rounded-xl border text-sm outline-none transition-all ${
                  darkMode
                    ? "bg-slate-950 border-slate-800 focus:border-indigo-500 text-white"
                    : "bg-slate-50 border-slate-300 focus:border-indigo-600 text-slate-900"
                }`}
              />
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 text-xs text-rose-500 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-600/25 disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <span>{t.derivingKey}</span>
            ) : hasExistingVault ? (
              <>
                <Unlock className="w-4 h-4" />
                <span>{t.unlockVault}</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>{t.createVault}</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-800/40 flex flex-col items-center gap-3">
          <label className="text-xs text-indigo-400 hover:text-indigo-300 cursor-pointer flex items-center gap-1.5 font-medium">
            <Upload className="w-3.5 h-3.5" />
            <span>{t.restoreBackup}</span>
            <input type="file" accept=".json" onChange={onImportBackup} className="hidden" />
          </label>
          <p className="text-[11px] text-center opacity-50 leading-relaxed">
            {t.cryptoDisclaimer}
          </p>
        </div>
      </div>
    </div>
  );
}
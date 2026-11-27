import React, { useState, useEffect } from "react";
import { X, RefreshCw, Eye, EyeOff, Sliders } from "lucide-react";
import { generateSecurePassword, evaluateStrength } from "../utils/crypto";

const CATEGORY_KEYS = ["Personal", "Work", "Finance", "Development", "Social", "Other"];

export default function EntryModal({ isOpen, onClose, onSave, initialData, darkMode, t }) {
  const [title, setTitle] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [url, setUrl] = useState("");
  const [category, setCategory] = useState("Personal");
  const [notes, setNotes] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [showGenOptions, setShowGenOptions] = useState(false);

  const [genOptions, setGenOptions] = useState({
    length: 18,
    upper: true,
    lower: true,
    numbers: true,
    symbols: true,
  });

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || "");
      setUsername(initialData.username || "");
      setPassword(initialData.password || "");
      setUrl(initialData.url || "");
      setCategory(initialData.category || "Personal");
      setNotes(initialData.notes || "");
    } else {
      setTitle("");
      setUsername("");
      setPassword(generateSecurePassword(genOptions));
      setUrl("");
      setCategory("Personal");
      setNotes("");
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const strength = evaluateStrength(password);
  const strengthLabel = t.strength[strength.key];

  const handleGenerate = () => {
    setPassword(generateSecurePassword(genOptions));
    setShowPwd(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !password) return;
    onSave({
      id: initialData?.id || crypto.randomUUID(),
      title: title.trim(),
      username: username.trim(),
      password,
      url: url.trim(),
      category,
      notes: notes.trim(),
      updatedAt: new Date().toISOString(),
    });
    onClose();
  };

  const inputClass = `w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none transition-all ${
    darkMode
      ? "bg-slate-950 border-slate-800 focus:border-indigo-500 text-white"
      : "bg-slate-50 border-slate-300 focus:border-indigo-600 text-slate-900"
  }`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div
        className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl max-h-[90vh] overflow-y-auto ${
          darkMode ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-900"
        }`}
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-800/30">
          <h2 className="text-lg font-bold">
            {initialData ? t.editCredential : t.newCredential}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:bg-slate-500/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1 opacity-75">{t.serviceLabel}</label>
              <input
                type="text"
                required
                placeholder={t.servicePlaceholder}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1 opacity-75">{t.categoryLabel}</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={inputClass}
              >
                {CATEGORY_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {t.categories[key]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1 opacity-75">{t.usernameLabel}</label>
            <input
              type="text"
              placeholder={t.usernamePlaceholder}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold opacity-75">{t.passwordLabel}</label>
              <span className="text-[11px] font-mono opacity-75">
                {strengthLabel} (~{strength.bits} bits)
              </span>
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type={showPwd ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputClass} pr-10 font-mono`}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <button
                type="button"
                onClick={handleGenerate}
                title={t.generateTooltip}
                className="px-3 rounded-xl bg-indigo-600/15 text-indigo-500 border border-indigo-500/30 hover:bg-indigo-600/25 transition-all"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowGenOptions(!showGenOptions)}
                title={t.generatorOptionsTooltip}
                className={`px-3 rounded-xl border transition-all ${
                  showGenOptions
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : darkMode
                    ? "border-slate-800 hover:bg-slate-800"
                    : "border-slate-300 hover:bg-slate-100"
                }`}
              >
                <Sliders className="w-4 h-4" />
              </button>
            </div>

            {/* Entropy strength bar */}
            <div className="h-1.5 w-full bg-slate-500/20 rounded-full overflow-hidden mt-2">
              <div
                className={`h-full transition-all duration-300 ${strength.color}`}
                style={{ width: `${(strength.score / 4) * 100}%` }}
              />
            </div>

            {/* Password generator configuration */}
            {showGenOptions && (
              <div
                className={`mt-3 p-3.5 rounded-xl border text-xs space-y-3 ${
                  darkMode ? "bg-slate-950/80 border-slate-800" : "bg-slate-50 border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>{t.lengthLabel(genOptions.length)}</span>
                  <input
                    type="range"
                    min="8"
                    max="40"
                    value={genOptions.length}
                    onChange={(e) =>
                      setGenOptions({ ...genOptions, length: Number(e.target.value) })
                    }
                    className="w-36 accent-indigo-600"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { key: "upper", label: "A-Z" },
                    { key: "lower", label: "a-z" },
                    { key: "numbers", label: "0-9" },
                    { key: "symbols", label: "#$%&" },
                  ].map((opt) => (
                    <label
                      key={opt.key}
                      className="flex items-center gap-2 cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={genOptions[opt.key]}
                        onChange={(e) =>
                          setGenOptions({ ...genOptions, [opt.key]: e.target.checked })
                        }
                        className="accent-indigo-600 rounded"
                      />
                      <span className="font-mono">{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1 opacity-75">{t.urlLabel}</label>
            <input
              type="text"
              placeholder="https://..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1 opacity-75">{t.notesLabel}</label>
            <textarea
              rows="2"
              placeholder={t.notesPlaceholder}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-800/30">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium opacity-75 hover:opacity-100"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium shadow-md shadow-indigo-600/20"
            >
              {t.saveToVault}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
import React, { useState, useEffect, useRef } from "react";
import {
  Shield,
  Plus,
  Search,
  Copy,
  Check,
  Eye,
  EyeOff,
  Edit3,
  Trash2,
  Lock,
  Download,
  Upload,
  Sun,
  Moon,
  ExternalLink,
  KeyRound,
  Clock,
} from "lucide-react";
import { encryptVaultData, decryptVaultData } from "./utils/crypto";
import { translations } from "./utils/i18n";
import AuthScreen from "./components/AuthScreen";
import EntryModal from "./components/EntryModal";

const STORAGE_KEY = "local_vault_encrypted_v1";
const LANG_STORAGE_KEY = "local_vault_lang";
const CATEGORY_KEYS = ["All", "Personal", "Work", "Finance", "Development", "Social", "Other"];

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [lang, setLang] = useState(() => localStorage.getItem(LANG_STORAGE_KEY) || "en");

  const [encryptedVault, setEncryptedVault] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  });

  const [masterPassword, setMasterPassword] = useState(null);
  const [entries, setEntries] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [copiedId, setCopiedId] = useState(null);
  const [clipboardTimer, setClipboardTimer] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const clearTimerRef = useRef(null);

  const t = translations[lang] || translations.en;

  // Persist language preference
  useEffect(() => {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  }, [lang]);

  // Auto-clear clipboard countdown
  useEffect(() => {
    if (clipboardTimer <= 0) return;
    const interval = setInterval(() => {
      setClipboardTimer((prev) => {
        if (prev <= 1) {
          navigator.clipboard?.writeText("").catch(() => {});
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [clipboardTimer]);

  // Encrypt and save entries to localStorage
  const persistEntries = async (updatedEntries, pwd = masterPassword) => {
    const envelope = await encryptVaultData({ entries: updatedEntries }, pwd);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
    setEncryptedVault(envelope);
    setEntries(updatedEntries);
  };

  const handleCreateVault = async (pwd) => {
    const initialEntries = [];
    await persistEntries(initialEntries, pwd);
    setMasterPassword(pwd);
  };

  const handleUnlockVault = async (pwd) => {
    const decrypted = await decryptVaultData(encryptedVault, pwd);
    setEntries(decrypted.entries || []);
    setMasterPassword(pwd);
  };

  const handleLockVault = () => {
    setMasterPassword(null);
    setEntries([]);
    setVisiblePasswords({});
    setSearchQuery("");
  };

  const handleSaveEntry = async (entry) => {
    const exists = entries.some((item) => item.id === entry.id);
    const updated = exists
      ? entries.map((item) => (item.id === entry.id ? entry : item))
      : [entry, ...entries];
    await persistEntries(updated);
  };

  const handleDeleteEntry = async (id) => {
    const updated = entries.filter((item) => item.id !== id);
    await persistEntries(updated);
  };

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedId(key);
    setClipboardTimer(30);
    clearTimeout(clearTimerRef.current);
    clearTimerRef.current = setTimeout(() => setCopiedId(null), 2000);
  };

  const handleExportBackup = () => {
    if (!encryptedVault) return;
    const blob = new Blob([JSON.stringify(encryptedVault, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vault-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (!parsed.ciphertext || !parsed.salt || !parsed.iv) {
          alert(t.invalidBackupFile);
          return;
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        setEncryptedVault(parsed);
        setMasterPassword(null);
        alert(t.backupLoadedAlert);
      } catch {
        alert(t.jsonReadError);
      }
    };
    reader.readAsText(file);
  };

  if (!masterPassword) {
    return (
      <AuthScreen
        hasExistingVault={Boolean(encryptedVault)}
        onCreateVault={handleCreateVault}
        onUnlockVault={handleUnlockVault}
        onImportBackup={handleImportBackup}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        lang={lang}
        setLang={setLang}
        t={t}
      />
    );
  }

  const filteredEntries = entries.filter((item) => {
    const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesQuery =
      item.title.toLowerCase().includes(q) ||
      item.username.toLowerCase().includes(q) ||
      (item.notes && item.notes.toLowerCase().includes(q));
    return matchesCategory && matchesQuery;
  });

  return (
    <div
      className={`min-h-screen transition-colors duration-200 ${
        darkMode ? "bg-slate-950 text-slate-100" : "bg-slate-100 text-slate-900"
      }`}
    >
      {/* Header */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          darkMode ? "bg-slate-900/80 border-slate-800" : "bg-white/80 border-slate-200"
        }`}
      >
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/30">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-base leading-none">{t.appName}</h1>
              <span className="text-[11px] opacity-60">{t.encryptedCount(entries.length)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {clipboardTimer > 0 && (
              <div className="hidden sm:flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg bg-amber-500/15 text-amber-400 border border-amber-500/20">
                <Clock className="w-3.5 h-3.5" />
                <span>{t.clipboardTimer(clipboardTimer)}</span>
              </div>
            )}

            <button
              onClick={handleExportBackup}
              title={t.exportBackup}
              className={`p-2 rounded-xl border transition-all ${
                darkMode
                  ? "border-slate-800 hover:bg-slate-800 text-slate-300"
                  : "border-slate-200 hover:bg-slate-100 text-slate-700"
              }`}
            >
              <Download className="w-4 h-4" />
            </button>

            <label
              title={t.importBackup}
              className={`p-2 rounded-xl border transition-all cursor-pointer ${
                darkMode
                  ? "border-slate-800 hover:bg-slate-800 text-slate-300"
                  : "border-slate-200 hover:bg-slate-100 text-slate-700"
              }`}
            >
              <Upload className="w-4 h-4" />
              <input type="file" accept=".json" onChange={handleImportBackup} className="hidden" />
            </label>

            {/* Language Switcher */}
            <button
              onClick={() => setLang(lang === "en" ? "es" : "en")}
              title={t.toggleLang}
              className={`px-2.5 py-2 rounded-xl border text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                darkMode
                  ? "border-slate-800 hover:bg-slate-800 text-slate-300"
                  : "border-slate-200 hover:bg-slate-100 text-slate-700"
              }`}
            >
              {lang === "en" ? "ES" : "EN"}
            </button>

            {/* Theme Switcher */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              title={t.toggleTheme}
              className={`p-2 rounded-xl border transition-all ${
                darkMode
                  ? "border-slate-800 hover:bg-slate-800 text-amber-400"
                  : "border-slate-200 hover:bg-slate-100 text-slate-700"
              }`}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={handleLockVault}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/15 text-rose-500 hover:bg-rose-500/25 border border-rose-500/20 text-xs font-semibold transition-all"
            >
              <Lock className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.lock}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {/* Search & Action Bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              placeholder={t.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm outline-none transition-all ${
                darkMode
                  ? "bg-slate-900 border-slate-800 focus:border-indigo-500"
                  : "bg-white border-slate-200 focus:border-indigo-600"
              }`}
            />
          </div>
          <button
            onClick={() => {
              setEditingEntry(null);
              setIsModalOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.newPassword}</span>
          </button>
        </div>

        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {CATEGORY_KEYS.map((catKey) => (
            <button
              key={catKey}
              onClick={() => setSelectedCategory(catKey)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
                selectedCategory === catKey
                  ? "bg-indigo-600 text-white shadow-sm"
                  : darkMode
                  ? "bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800"
                  : "bg-white text-slate-600 hover:text-slate-900 border border-slate-200"
              }`}
            >
              {t.categories[catKey]}
            </button>
          ))}
        </div>

        {/* Entries List */}
        {filteredEntries.length === 0 ? (
          <div
            className={`rounded-2xl border p-12 text-center ${
              darkMode ? "bg-slate-900/50 border-slate-800" : "bg-white border-slate-200"
            }`}
          >
            <KeyRound className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <h3 className="font-semibold text-base">
              {entries.length === 0 ? t.emptyVaultTitle : t.noMatchesTitle}
            </h3>
            <p className="text-xs opacity-60 mt-1 max-w-sm mx-auto">
              {entries.length === 0 ? t.emptyVaultDesc : t.noMatchesDesc}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredEntries.map((item) => {
              const isVisible = Boolean(visiblePasswords[item.id]);
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-5 transition-all flex flex-col justify-between gap-4 ${
                    darkMode
                      ? "bg-slate-900/90 border-slate-800 hover:border-slate-700"
                      : "bg-white border-slate-200 hover:border-slate-300 shadow-xs"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-block text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-400 mb-1.5">
                          {t.categories[item.category] || item.category}
                        </span>
                        <h3 className="font-bold text-base flex items-center gap-1.5">
                          <span>{item.title}</span>
                          {item.url && (
                            <a
                              href={item.url.startsWith("http") ? item.url : `https://${item.url}`}
                              target="_blank"
                              rel="noreferrer"
                              className="opacity-50 hover:opacity-100 text-indigo-400"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditingEntry(item);
                            setIsModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:bg-slate-500/10"
                          title={t.edit}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteEntry(item.id)}
                          className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:text-rose-500 hover:bg-rose-500/10"
                          title={t.delete}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {item.username && (
                      <div className="mt-3 flex items-center justify-between text-xs py-1.5 px-3 rounded-xl bg-slate-500/10">
                        <span className="truncate opacity-80">{item.username}</span>
                        <button
                          onClick={() => handleCopy(item.username, `user-${item.id}`)}
                          className="ml-2 opacity-70 hover:opacity-100 flex items-center gap-1 shrink-0"
                        >
                          {copiedId === `user-${item.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    )}

                    <div className="mt-2 flex items-center justify-between text-xs py-1.5 px-3 rounded-xl bg-slate-500/10 font-mono">
                      <span className="truncate">
                        {isVisible ? item.password : "••••••••••••••••"}
                      </span>
                      <div className="flex items-center gap-2 ml-2 shrink-0">
                        <button
                          onClick={() =>
                            setVisiblePasswords({ ...visiblePasswords, [item.id]: !isVisible })
                          }
                          className="opacity-70 hover:opacity-100"
                        >
                          {isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          onClick={() => handleCopy(item.password, `pwd-${item.id}`)}
                          className="opacity-70 hover:opacity-100"
                        >
                          {copiedId === `pwd-${item.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {item.notes && (
                      <p className="mt-2.5 text-xs opacity-60 line-clamp-2">{item.notes}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <EntryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveEntry}
        initialData={editingEntry}
        darkMode={darkMode}
        t={t}
      />
    </div>
  );
}
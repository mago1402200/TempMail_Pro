import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Mail, 
  RefreshCw, 
  Copy, 
  Trash2, 
  Inbox, 
  ChevronRight, 
  Loader2, 
  Check, 
  ArrowLeft,
  ShieldCheck,
  Zap,
  Clock,
  Eye,
  EyeOff,
  MoreVertical,
  History as HistoryIcon,
  Trash,
  Settings,
  MoreHorizontal,
  X,
  Moon,
  Sun,
  Palette,
  Monitor,
  Timer,
  Pin,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { mailService } from './services/mailService';
import { type Account, type Message, type MessageDetail, type HistoryAccount } from './types/mail';
import { cn } from './lib/utils';

// UI Components
import { Spotlight } from './components/ui/Spotlight';
import { GlassIcon } from './components/ui/GlassIcon';
import { GlassBackground } from './components/ui/GlassBackground';

const TRASH_DURATIONS = [
  { label: '5 Minutes', value: 5 * 60 * 1000 },
  { label: '24 Hours', value: 24 * 60 * 60 * 1000 },
  { label: '3 Days', value: 3 * 24 * 60 * 60 * 1000 },
  { label: '5 Days', value: 5 * 24 * 60 * 60 * 1000 },
];

const ACCOUNT_DURATIONS = [
  { label: '5 Minutes', value: 5 * 60 * 1000 },
  { label: '24 Hours', value: 24 * 60 * 60 * 1000 },
  { label: '3 Days', value: 3 * 24 * 60 * 60 * 1000 },
  { label: '5 Days', value: 5 * 24 * 60 * 60 * 1000 },
];

const BACKGROUNDS = [
  { id: 'default', name: 'Default', class: 'bg-white', darkClass: 'bg-slate-950' },
  { id: 'ocean', name: 'Ocean', class: 'bg-sky-100 bg-[radial-gradient(at_top_left,_var(--tw-gradient-stops))] from-sky-400 via-sky-100 to-indigo-100', darkClass: 'bg-slate-950 bg-[radial-gradient(at_top_left,_var(--tw-gradient-stops))] from-blue-900/40 via-slate-950 to-slate-950' },
  { id: 'sunset', name: 'Sunset', class: 'bg-pink-100 bg-[radial-gradient(at_bottom_right,_var(--tw-gradient-stops))] from-pink-400 via-pink-100 to-indigo-100', darkClass: 'bg-slate-950 bg-[radial-gradient(at_bottom_right,_var(--tw-gradient-stops))] from-purple-900/40 via-slate-950 to-slate-950' },
  { id: 'slate', name: 'Slate', class: 'bg-slate-50', darkClass: 'bg-slate-900' },
  { id: 'glass', name: 'Glass', class: 'bg-white', darkClass: 'bg-slate-950' },
  { id: 'glass-v2', name: 'Glass v2', class: 'bg-transparent', darkClass: 'bg-transparent' },
];

const GLASS_PALETTES = [
  { id: 'ios', name: 'iOS 26', colors: ['#007AFF', '#5856D6', '#FF2D55'] },
  { id: 'aurora', name: 'Aurora', colors: ['#3b82f6', '#8b5cf6', '#ec4899'] },
  { id: 'sunset', name: 'Sunset', colors: ['#f43f5e', '#fb923c', '#facc15'] },
  { id: 'ocean', name: 'Ocean', colors: ['#0ea5e9', '#2dd4bf', '#10b981'] },
  { id: 'midnight', name: 'Midnight', colors: ['#1e1b4b', '#312e81', '#4338ca'] },
];

export default function App() {
  const [account, setAccount] = useState<Account | null>(() => {
    const saved = localStorage.getItem('tempmail_history');
    if (saved) {
      try {
        const hist = JSON.parse(saved);
        const lastAcc = hist.find((acc: any) => !acc.deletedAt);
        if (lastAcc) return { id: lastAcc.id, address: lastAcc.address, password: lastAcc.password };
      } catch (e) {}
    }
    return null;
  });
  const [token, setToken] = useState<string | null>(() => {
    const saved = localStorage.getItem('tempmail_history');
    if (saved) {
      try {
        const hist = JSON.parse(saved);
        const lastAcc = hist.find((acc: any) => !acc.deletedAt);
        if (lastAcc) return lastAcc.token;
      } catch (e) {}
    }
    return null;
  });
  const currentTokenRef = React.useRef<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedMessage, setSelectedMessage] = useState<MessageDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState(false);
  const [copied, setCopied] = useState<'email' | 'password' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Settings State
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('tempmail_theme');
    return (saved as 'light' | 'dark') || 'light';
  });
  const [background, setBackground] = useState(() => {
    const saved = localStorage.getItem('tempmail_background');
    if (saved) {
      const parsed = JSON.parse(saved);
      return BACKGROUNDS.find(bg => bg.id === parsed.id) || BACKGROUNDS[0];
    }
    return BACKGROUNDS[0];
  });
  const [glassColors, setGlassColors] = useState<string[]>(() => {
    const saved = localStorage.getItem('tempmail_glass_colors');
    if (saved) return JSON.parse(saved);
    return GLASS_PALETTES[0].colors;
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // History & Trash State
  const [history, setHistory] = useState<HistoryAccount[]>(() => {
    const saved = localStorage.getItem('tempmail_history');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse history', e);
        return [];
      }
    }
    return [];
  });

  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'history' | 'trash'>('history');
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, accountId: string } | null>(null);
  const [trashDialog, setTrashDialog] = useState<string | 'bulk' | null>(null);
  const [durationDialog, setDurationDialog] = useState(false);

  // Mouse tracking for spotlight effect
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      document.documentElement.style.setProperty('--mouse-x', `${e.clientX}px`);
      document.documentElement.style.setProperty('--mouse-y', `${e.clientY}px`);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Persist history, theme, and background
  useEffect(() => {
    localStorage.setItem('tempmail_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('tempmail_theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('tempmail_background', JSON.stringify(background));
  }, [background]);

  useEffect(() => {
    localStorage.setItem('tempmail_glass_colors', JSON.stringify(glassColors));
  }, [glassColors]);

  // Helper to format remaining time
  const getRemainingTime = (deletedAt: number, duration: number) => {
    const remaining = (deletedAt + duration) - Date.now();
    if (remaining <= 0) return "Deleting...";
    
    const minutes = Math.floor(remaining / (1000 * 60));
    const hours = Math.floor(remaining / (1000 * 60 * 60));
    const days = Math.floor(remaining / (1000 * 60 * 60 * 24));

    if (days > 0) return `${days}d ${hours % 24}h left`;
    if (hours > 0) return `${hours}h ${minutes % 60}m left`;
    return `${minutes}m left`;
  };

  const getExpiryTime = (expiresAt: number) => {
    const remaining = expiresAt - Date.now();
    if (remaining <= 0) return "Expired";
    
    const minutes = Math.floor(remaining / (1000 * 60));
    const hours = Math.floor(remaining / (1000 * 60 * 60));
    const days = Math.floor(remaining / (1000 * 60 * 60 * 24));

    if (days > 0) return `${days}d ${hours % 24}h`;
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    return `${minutes}m`;
  };

  // Auto-delete trash items and handle expiry
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setHistory(prev => {
        let changed = false;
        const next = prev.map(acc => {
          // If expired and not already in trash, move to trash (default 24h)
          if (acc.expiresAt && acc.expiresAt < now && !acc.deletedAt) {
            changed = true;
            return { ...acc, deletedAt: now, trashDuration: 24 * 60 * 60 * 1000 };
          }
          return acc;
        }).filter(acc => {
          // Standard trash deletion
          if (!acc.deletedAt || !acc.trashDuration) return true;
          return now - acc.deletedAt < acc.trashDuration;
        });

        return changed || next.length !== prev.length ? next : prev;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    currentTokenRef.current = token;
  }, [token]);

  const generateAccount = useCallback(async (duration?: number) => {
    setLoading(true);
    setError(null);
    try {
      const domains = await mailService.getDomains();
      if (domains.length === 0) throw new Error('No domains available');
      
      const randomString = Math.random().toString(36).substring(2, 10);
      const password = Math.random().toString(36).substring(2, 12);
      const address = `${randomString}@${domains[0].domain}`;
      
      const newAccount = await mailService.createAccount(address, password);
      const authToken = await mailService.getToken(address, password);
      
      const historyAcc: HistoryAccount = {
        ...newAccount,
        password,
        token: authToken,
        createdAt: Date.now(),
        expiresAt: duration ? Date.now() + duration : undefined,
        messages: []
      };

      setAccount(newAccount);
      setToken(authToken);
      setMessages([]);
      setSelectedMessage(null);
      setHistory(prev => [historyAcc, ...prev]);
      setDurationDialog(false);
    } catch (err) {
      setError('Failed to generate account. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const switchAccount = (acc: HistoryAccount) => {
    setAccount({ id: acc.id, address: acc.address, password: acc.password });
    setToken(acc.token);
    setMessages(acc.messages || []);
    setSelectedMessage(null);
    setIsHistoryOpen(false);
    // Fetch messages immediately after switching
    setTimeout(() => fetchMessages(true), 100);
  };

  const moveToTrash = (id: string | 'bulk', duration: number) => {
    if (id === 'bulk') {
      setHistory(prev => prev.map(acc => 
        (!acc.deletedAt && activeTab === 'history') 
          ? { ...acc, deletedAt: Date.now(), trashDuration: duration } 
          : acc
      ));
    } else {
      setHistory(prev => prev.map(acc => 
        acc.id === id ? { ...acc, deletedAt: Date.now(), trashDuration: duration } : acc
      ));
    }
    setTrashDialog(null);
    setContextMenu(null);
  };

  const bulkDeletePermanently = () => {
    const idsToDelete = history
      .filter(acc => activeTab === 'history' ? !acc.deletedAt : !!acc.deletedAt)
      .map(acc => acc.id);
    
    setHistory(prev => prev.filter(acc => !idsToDelete.includes(acc.id)));
    if (account && idsToDelete.includes(account.id)) {
      setAccount(null);
      setToken(null);
    }
    setContextMenu(null);
  };

  const restoreFromTrash = (id: string) => {
    setHistory(prev => prev.map(acc => 
      acc.id === id ? { ...acc, deletedAt: undefined, trashDuration: undefined } : acc
    ));
    setContextMenu(null);
  };

  const deletePermanently = (id: string) => {
    setHistory(prev => prev.filter(acc => acc.id !== id));
    if (account?.id === id) {
      setAccount(null);
      setToken(null);
    }
    setContextMenu(null);
  };

  const handleContextMenu = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, accountId: id });
  };

  const fetchMessages = useCallback(async (isManual = false) => {
    if (!token) return;
    const tokenUsed = token;
    if (isManual) setRefreshing(true);
    try {
      const newMessages = await mailService.getMessages(tokenUsed);
      if (tokenUsed === currentTokenRef.current) {
        setMessages(newMessages);
        setHistory(prev => prev.map(acc => 
          acc.token === tokenUsed ? { ...acc, messages: newMessages } : acc
        ));
      }
    } catch (err) {
      console.error('Failed to fetch messages', err);
    } finally {
      if (isManual) setTimeout(() => setRefreshing(false), 500);
    }
  }, [token]);

  useEffect(() => {
    if (!account) {
      generateAccount();
    }
  }, [account, generateAccount]);

  useEffect(() => {
    if (token) {
      const interval = setInterval(fetchMessages, 5000);
      return () => clearInterval(interval);
    }
  }, [token, fetchMessages]);

  const copyToClipboard = (text: string, type: 'email' | 'password') => {
    navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleSelectMessage = async (msg: Message) => {
    if (!token) return;
    setLoadingMessage(true);
    try {
      const detail = await mailService.getMessage(token, msg.id);
      setSelectedMessage(detail);
    } catch (err) {
      setError('Failed to load message content.');
    } finally {
      setLoadingMessage(false);
    }
  };

  const handleDeleteMessage = async (id: string) => {
    if (!token) return;
    try {
      await mailService.deleteMessage(token, id);
      setMessages(prev => prev.filter(m => m.id !== id));
      if (selectedMessage?.id === id) setSelectedMessage(null);
      // Also remove from history
      setHistory(prev => prev.map(acc => {
        if (acc.id === account?.id) {
          return { 
            ...acc, 
            messages: acc.messages?.filter(m => m.id !== id),
            pinnedIds: acc.pinnedIds?.filter(pid => pid !== id)
          };
        }
        return acc;
      }));
    } catch (err) {
      setError('Failed to delete message.');
    }
  };

  const togglePinMessage = (messageId: string) => {
    if (!account) return;
    setHistory(prev => prev.map(acc => {
      if (acc.id === account.id) {
        const pinnedIds = acc.pinnedIds || [];
        const newPinnedIds = pinnedIds.includes(messageId)
          ? pinnedIds.filter(id => id !== messageId)
          : [messageId, ...pinnedIds];
        return { ...acc, pinnedIds: newPinnedIds };
      }
      return acc;
    }));
  };

  const sortedMessages = [...messages].sort((a, b) => {
    const currentAcc = history.find(acc => acc.id === account?.id);
    const pinnedIds = currentAcc?.pinnedIds || [];
    const aPinned = pinnedIds.includes(a.id);
    const bPinned = pinnedIds.includes(b.id);
    if (aPinned && !bPinned) return -1;
    if (!aPinned && bPinned) return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <div className={cn(
      "min-h-screen font-sans transition-all duration-500 selection:bg-blue-100 relative",
      background.id === 'glass-v2' ? "" : (theme === 'dark' ? background.darkClass : background.class),
      theme === 'dark' && "dark"
    )} onClick={() => setContextMenu(null)}>
      
      {background.id === 'glass-v2' && <GlassBackground colors={glassColors} />}
      
      {/* Global Mouse Glow */}
      <div 
        className="pointer-events-none fixed inset-0 z-[100] opacity-30 transition-opacity duration-300"
        style={{
          background: `radial-gradient(800px circle at var(--mouse-x) var(--mouse-y), rgba(255,255,255,0.03), transparent 80%)`,
        }}
      />

      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Sidebar Toggle - Absolute Top Left */}
      <button 
        onClick={() => setIsHistoryOpen(true)}
        className={cn(
          "fixed top-4 left-4 z-[55] p-1 backdrop-blur-md shadow-sm border rounded-xl transition-all text-gray-500 dark:text-gray-400 hover:text-blue-600 hover:scale-110 active:scale-90",
          background.id === 'glass-v2' ? "bg-white/40 dark:bg-slate-800/40 border-white/30 dark:border-slate-700/30" : "bg-white/80 dark:bg-slate-800/80 border-gray-100 dark:border-slate-700"
        )}
        title="History & Trash"
      >
        <GlassIcon icon={MoreVertical} size={20} className="border-none bg-transparent shadow-none p-1" />
      </button>

      {/* Settings Toggle - Absolute Top Right */}
      <button 
        onClick={() => setIsSettingsOpen(true)}
        className={cn(
          "fixed top-4 right-4 z-[55] p-1 backdrop-blur-md shadow-sm border rounded-xl transition-all text-gray-500 dark:text-gray-400 hover:text-blue-600 hover:scale-110 active:scale-90",
          background.id === 'glass-v2' ? "bg-white/40 dark:bg-slate-800/40 border-white/30 dark:border-slate-700/30" : "bg-white/80 dark:bg-slate-800/80 border-gray-100 dark:border-slate-700"
        )}
        title="Settings"
      >
        <GlassIcon icon={Settings} size={20} className="border-none bg-transparent shadow-none p-1" />
      </button>

      {/* Header */}
      <header className={cn(
        "border-b sticky top-0 z-50 transition-all duration-300",
        background.id === 'glass-v2'
          ? "bg-white/20 dark:bg-slate-900/20 backdrop-blur-2xl border-white/30 dark:border-slate-700/30"
          : background.id === 'default' 
            ? "bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-800" 
            : "bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-white/20 dark:border-slate-700/20"
      )}>
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between pl-16 pr-16 lg:pl-4 lg:pr-4">
          <div className="flex items-center gap-2">
            <GlassIcon icon={Mail} size={18} color="blue" />
            <h1 className="text-xl font-semibold tracking-tight dark:text-white">TempMail Pro</h1>
          </div>
          <div className="flex items-center gap-2">
            <Spotlight className="rounded-full">
              <button 
                onClick={() => setDurationDialog(true)}
                className={cn(
                  "hidden sm:flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors",
                  background.id === 'glass-v2'
                    ? "bg-blue-600/20 text-blue-600 dark:text-blue-400 hover:bg-blue-600/30 backdrop-blur-md border border-blue-500/20"
                    : "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50"
                )}
              >
                <Clock size={14} />
                Timed Address
              </button>
            </Spotlight>
            <Spotlight className="rounded-full">
              <button 
                onClick={() => generateAccount()}
                disabled={loading}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors disabled:opacity-50 dark:text-white",
                  background.id === 'glass-v2'
                    ? "bg-white/20 dark:bg-slate-800/20 hover:bg-white/40 dark:hover:bg-slate-700/40 backdrop-blur-md border border-white/20 dark:border-slate-700/20"
                    : background.id === 'default' ? "bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700" : "bg-white/50 dark:bg-slate-800/50 hover:bg-white/80 dark:hover:bg-slate-700/80 backdrop-blur-sm"
                )}
              >
                <RefreshCw size={14} className={cn(loading && "animate-spin")} />
                New Address
              </button>
            </Spotlight>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Account Info */}
          <div className="lg:col-span-4 space-y-6">
            <Spotlight className="rounded-3xl">
              <section className={cn(
                "rounded-3xl p-6 shadow-sm border transition-all duration-300",
                background.id === 'glass-v2'
                  ? "bg-white/30 dark:bg-slate-900/30 backdrop-blur-3xl border-white/40 dark:border-slate-700/40 shadow-2xl"
                  : background.id === 'default' 
                    ? "bg-white dark:bg-slate-900 border-gray-100 dark:border-slate-800" 
                    : "bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border-white/20 dark:border-slate-700/20 shadow-xl"
              )}>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">Your Temporary Identity</h2>
                  {background.id === 'glass-v2' && <Sparkles size={16} className="text-blue-400 animate-pulse" />}
                </div>
              
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-gray-500 dark:text-gray-400">Email Address</label>
                  <div className="relative group">
                    <input 
                      type="text" 
                      readOnly 
                      value={account?.address || 'Generating...'} 
                      className={cn(
                        "w-full border rounded-xl px-4 py-3 pr-12 text-sm font-medium focus:outline-none dark:text-white transition-all",
                        background.id === 'glass-v2'
                          ? "bg-white/40 dark:bg-slate-800/40 border-white/30 dark:border-slate-700/30"
                          : background.id === 'default' ? "bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700" : "bg-white/60 dark:bg-slate-800/60 border-white/20 dark:border-slate-700/20"
                      )}
                    />
                    <button 
                      onClick={() => account && copyToClipboard(account.address, 'email')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-blue-600 transition-colors"
                    >
                      {copied === 'email' ? <Check size={18} className="text-green-500" /> : <Copy size={18} />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-gray-500 dark:text-gray-400">Password</label>
                  <div className="relative group">
                    <input 
                      type={showPassword ? "text" : "password"} 
                      readOnly 
                      value={account?.password || ''} 
                      className={cn(
                        "w-full border rounded-xl px-4 py-3 pr-20 text-sm font-medium focus:outline-none dark:text-white transition-all",
                        background.id === 'glass-v2'
                          ? "bg-white/40 dark:bg-slate-800/40 border-white/30 dark:border-slate-700/30"
                          : background.id === 'default' ? "bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700" : "bg-white/60 dark:bg-slate-800/60 border-white/20 dark:border-slate-700/20"
                      )}
                    />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      <button 
                        onClick={() => setShowPassword(!showPassword)}
                        className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
                        title={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                      <button 
                        onClick={() => account?.password && copyToClipboard(account.password, 'password')}
                        className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
                      >
                        {copied === 'password' ? <Check size={18} className="text-green-500" /> : <Copy size={18} />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-gray-100 dark:border-slate-800 grid grid-cols-3 gap-4">
                <div className="flex flex-col items-center text-center gap-2">
                  <GlassIcon icon={ShieldCheck} size={20} color="green" />
                  <span className="text-[10px] font-medium text-gray-500 dark:text-gray-400">Private</span>
                </div>
                <div className="flex flex-col items-center text-center gap-2">
                  <GlassIcon icon={Zap} size={20} color="orange" />
                  <span className="text-[10px] font-medium text-gray-500 dark:text-gray-400">Instant</span>
                </div>
                <div className="flex flex-col items-center text-center gap-2">
                  <GlassIcon icon={Clock} size={20} color="blue" />
                  <span className="text-[10px] font-medium text-gray-500 dark:text-gray-400">Disposable</span>
                </div>
              </div>
            </section>
          </Spotlight>

            <Spotlight className="rounded-3xl">
              <section className={cn(
                "rounded-3xl p-6 text-white overflow-hidden relative shadow-xl",
                background.id === 'glass-v2' ? "bg-blue-600/40 backdrop-blur-md border border-blue-400/30 shadow-blue-500/10" : "bg-blue-600 shadow-blue-500/20"
              )}>
                <div className="relative z-10">
                  <h3 className="text-lg font-semibold mb-2">Why use TempMail?</h3>
                  <p className="text-blue-100 text-sm leading-relaxed">
                    Protect your primary inbox from spam, trackers, and data breaches. Use our temporary service for one-time registrations.
                  </p>
                </div>
                <div className="absolute -right-4 -bottom-4 opacity-10">
                  <Mail size={120} />
                </div>
              </section>
            </Spotlight>
          </div>

          {/* Right Column: Inbox */}
          <div className="lg:col-span-8">
            <Spotlight className="rounded-3xl">
              <div className={cn(
                "rounded-3xl shadow-sm border min-h-[600px] flex flex-col overflow-hidden transition-all duration-300",
                background.id === 'glass-v2'
                  ? "bg-white/30 dark:bg-slate-900/30 backdrop-blur-3xl border-white/40 dark:border-slate-700/40 shadow-2xl"
                  : background.id === 'default' 
                    ? "bg-white dark:bg-slate-900 border-gray-100 dark:border-slate-800" 
                    : "bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border-white/20 dark:border-slate-700/20 shadow-xl"
              )}>
                <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <GlassIcon icon={Inbox} size={20} color="blue" className="bg-gray-100/50 dark:bg-slate-800/50" />
                    <div>
                      <h2 className="font-semibold dark:text-white">Inbox</h2>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Waiting for incoming emails...</p>
                    </div>
                  </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => fetchMessages(true)}
                    disabled={refreshing || !token}
                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-all disabled:opacity-50"
                    title="Refresh Inbox"
                  >
                    <RefreshCw size={18} className={cn(refreshing && "animate-spin")} />
                  </button>
                  {messages.length > 0 && (
                    <span className="bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 px-3 py-1 rounded-full text-xs font-bold">
                      {messages.length} Messages
                    </span>
                  )}
                </div>
              </div>

              <div className="flex-1 relative">
                <AnimatePresence mode="wait">
                  {selectedMessage ? (
                    <motion.div 
                      key="detail"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className={cn(
                        "absolute inset-0 z-20 flex flex-col",
                        background.id === 'glass-v2' ? "bg-white/40 dark:bg-slate-900/40 backdrop-blur-3xl" : "bg-white dark:bg-slate-900"
                      )}
                    >
                      <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between bg-gray-50/50 dark:bg-slate-800/50">
                        <button 
                          onClick={() => setSelectedMessage(null)}
                          className="flex items-center gap-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-blue-600 transition-colors"
                        >
                          <ArrowLeft size={16} /> Back to Inbox
                        </button>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => handleDeleteMessage(selectedMessage.id)}
                            className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                      <div className="flex-1 overflow-y-auto p-6">
                        {/* Message Header - Sender Info First */}
                        <div className="mb-8 flex flex-col bg-white dark:bg-slate-800 rounded-3xl shadow-xl shadow-blue-500/5 border border-gray-100 dark:border-slate-700 overflow-hidden">
                          <div className="flex items-center gap-6 p-6 border-b border-gray-50 dark:border-slate-700/50">
                            <div className="w-16 h-16 bg-blue-600 text-white rounded-2xl flex items-center justify-center font-black text-2xl shadow-xl shadow-blue-200 dark:shadow-none shrink-0">
                              {selectedMessage.from.name ? selectedMessage.from.name[0].toUpperCase() : selectedMessage.from.address[0].toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-1">
                                <h3 className="text-xl font-black dark:text-white truncate">
                                  {selectedMessage.from.name || 'Unknown Sender'}
                                </h3>
                                <span className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                                  {new Date(selectedMessage.createdAt).toLocaleString()}
                                </span>
                              </div>
                              <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                                {selectedMessage.from.address}
                              </p>
                            </div>
                          </div>
                          <div className="p-6 bg-gray-50/30 dark:bg-slate-900/30">
                            <p className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-1">Subject</p>
                            <h4 className="text-lg font-bold dark:text-white leading-tight mb-4">{selectedMessage.subject}</h4>
                            
                            <div className="pt-4 border-t border-gray-100 dark:border-slate-700">
                              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-3">Message</p>
                              <div className="prose prose-sm max-w-none dark:prose-invert dark:text-slate-200">
                                {selectedMessage.html && selectedMessage.html.length > 0 ? (
                                  <div dangerouslySetInnerHTML={{ __html: selectedMessage.html[0] }} />
                                ) : (
                                  <p className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">{selectedMessage.text}</p>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div 
                      key="list"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="h-full"
                    >
                      {messages.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center p-12 text-center">
                          <div className="w-20 h-20 bg-gray-50 dark:bg-slate-800 rounded-full flex items-center justify-center text-gray-300 dark:text-gray-600 mb-6">
                            <Mail size={40} />
                          </div>
                          <h3 className="text-lg font-semibold mb-2 dark:text-white">No messages yet</h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs">
                            Give your temporary email address to someone and wait for their email to appear here.
                          </p>
                          <div className="mt-8 flex items-center gap-2 text-xs text-blue-600 font-medium animate-pulse">
                            <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                            Checking for new mail...
                          </div>
                        </div>
                      ) : (
                        <div className="divide-y divide-gray-100 dark:divide-slate-800">
                          {sortedMessages.map((msg) => {
                            const currentAcc = history.find(acc => acc.id === account?.id);
                            const isPinned = currentAcc?.pinnedIds?.includes(msg.id);
                            
                            return (
                              <div 
                                key={msg.id}
                                className={cn(
                                  "group relative p-6 cursor-pointer transition-colors flex items-center gap-4",
                                  background.id === 'glass-v2' ? "hover:bg-white/10 dark:hover:bg-slate-800/20" : "hover:bg-gray-50 dark:hover:bg-slate-800/50"
                                )}
                                onClick={() => handleSelectMessage(msg)}
                              >
                                {isPinned && (
                                  <div className="absolute top-2 right-2 text-blue-500">
                                    <Pin size={12} fill="currentColor" />
                                  </div>
                                )}
                                <div className={cn(
                                  "w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-bold shrink-0 transition-transform group-hover:scale-105",
                                  msg.seen ? "bg-gray-100 dark:bg-slate-800 text-gray-400" : "bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400"
                                )}>
                                  {msg.from.name ? msg.from.name[0].toUpperCase() : msg.from.address[0].toUpperCase()}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between mb-1">
                                    <h4 className={cn("text-sm truncate", !msg.seen ? "font-bold dark:text-white" : "text-gray-600 dark:text-gray-400")}>
                                      {msg.from.name || msg.from.address}
                                    </h4>
                                    <span className="text-[10px] text-gray-400 dark:text-gray-500 whitespace-nowrap ml-2">
                                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  </div>
                                  <p className={cn("text-sm truncate mb-1", !msg.seen ? "text-gray-900 dark:text-gray-200 font-medium" : "text-gray-500 dark:text-gray-400")}>
                                    {msg.subject}
                                  </p>
                                  <p className="text-xs text-gray-400 dark:text-gray-500 truncate">
                                    {msg.intro}
                                  </p>
                                </div>
                                
                                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      togglePinMessage(msg.id);
                                    }}
                                    className={cn(
                                      "p-2 rounded-lg transition-colors",
                                      isPinned ? "text-blue-600 bg-blue-50 dark:bg-blue-900/20" : "text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                                    )}
                                    title={isPinned ? "Unpin" : "Pin"}
                                  >
                                    <Pin size={16} fill={isPinned ? "currentColor" : "none"} />
                                  </button>
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteMessage(msg.id);
                                    }}
                                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                    title="Delete"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                  <ChevronRight size={18} className="text-gray-300 shrink-0" />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {loadingMessage && (
                  <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm z-30 flex items-center justify-center">
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="animate-spin text-blue-600" size={32} />
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Opening message...</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Spotlight>
        </div>
      </div>
    </main>

      {/* Settings Sidebar */}
      <AnimatePresence>
        {isSettingsOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSettingsOpen(false)}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[60]"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className={cn(
                "fixed inset-y-0 right-0 w-80 shadow-2xl z-[70] flex flex-col transition-all duration-300",
                background.id === 'glass-v2'
                  ? "bg-white/40 dark:bg-slate-900/40 backdrop-blur-3xl border-l border-white/30 dark:border-slate-700/30"
                  : background.id === 'default' 
                    ? "bg-white dark:bg-slate-900" 
                    : "bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl border-l border-white/20 dark:border-slate-700/20"
              )}
            >
              <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-lg font-bold flex items-center gap-2 dark:text-white">
                  <GlassIcon icon={Settings} size={20} color="blue" className="bg-blue-500/10 border-none shadow-none p-1" /> Settings
                </h2>
                <button onClick={() => setIsSettingsOpen(false)} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors">
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-8">
                {/* Appearance */}
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="space-y-4"
                >
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">Appearance</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <Spotlight className="rounded-xl">
                      <button 
                        onClick={() => setTheme('light')}
                        className={cn(
                          "w-full flex items-center justify-center gap-2 py-3 rounded-xl border transition-all",
                          theme === 'light' 
                            ? "bg-blue-50 border-blue-200 text-blue-600" 
                            : (background.id === 'glass-v2' ? "bg-white/20 border-white/10 text-gray-600" : "bg-white border-gray-100 text-gray-600")
                        )}
                      >
                        <Sun size={16} /> Light
                      </button>
                    </Spotlight>
                    <Spotlight className="rounded-xl">
                      <button 
                        onClick={() => setTheme('dark')}
                        className={cn(
                          "w-full flex items-center justify-center gap-2 py-3 rounded-xl border transition-all",
                          theme === 'dark' 
                            ? "bg-slate-800 border-slate-700 text-white" 
                            : (background.id === 'glass-v2' ? "bg-slate-800/20 border-slate-700/10 text-gray-400" : "bg-white border-gray-100 text-gray-600")
                        )}
                      >
                        <Moon size={16} /> Dark
                      </button>
                    </Spotlight>
                  </div>
                </motion.div>

                {/* Backgrounds */}
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="space-y-4"
                >
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">Background</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {BACKGROUNDS.map(bg => (
                      <Spotlight key={bg.id} className="rounded-xl">
                        <button 
                          onClick={() => setBackground(bg)}
                          className={cn(
                            "w-full py-3 rounded-xl border transition-all text-sm font-medium",
                            background.id === bg.id 
                              ? "bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400" 
                              : (background.id === 'glass-v2' ? "bg-white/20 dark:bg-slate-800/20 border-white/10 dark:border-slate-700/10 text-gray-600 dark:text-gray-400" : "bg-white dark:bg-slate-800 border-gray-100 dark:border-slate-700 text-gray-600 dark:text-gray-400 hover:border-blue-200")
                          )}
                        >
                          {bg.name}
                        </button>
                      </Spotlight>
                    ))}
                  </div>
                </motion.div>

                {/* Glass Colors - Only show if Glass v2 is selected */}
                {background.id === 'glass-v2' && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-4 overflow-hidden"
                  >
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">Glass Colors</h3>
                    <div className="grid grid-cols-1 gap-2">
                      {GLASS_PALETTES.map(palette => (
                        <Spotlight key={palette.id} className="rounded-xl">
                          <button 
                            onClick={() => setGlassColors(palette.colors)}
                            className={cn(
                              "w-full p-3 rounded-xl border transition-all flex items-center justify-between group",
                              JSON.stringify(glassColors) === JSON.stringify(palette.colors)
                                ? "bg-blue-600/20 border-blue-400/40 shadow-sm" 
                                : "bg-white/10 dark:bg-slate-800/10 border-white/10 dark:border-slate-700/10 hover:border-white/30"
                            )}
                          >
                            <span className={cn(
                              "text-xs font-medium",
                              JSON.stringify(glassColors) === JSON.stringify(palette.colors) ? "text-blue-600 dark:text-blue-400" : "text-gray-600 dark:text-gray-400"
                            )}>
                              {palette.name}
                            </span>
                            <div className="flex -space-x-2">
                              {palette.colors.map((c, i) => (
                                <div 
                                  key={i} 
                                  className="w-6 h-6 rounded-full border-2 border-white dark:border-slate-800 shadow-sm"
                                  style={{ backgroundColor: c }}
                                />
                              ))}
                            </div>
                          </button>
                        </Spotlight>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* Info */}
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="pt-6 border-t border-gray-100 dark:border-slate-800"
                >
                  <p className="text-xs text-gray-400 dark:text-gray-500 leading-relaxed">
                    Personalize your workspace. These settings are saved locally in your browser.
                  </p>
                </motion.div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* History Sidebar */}
      <AnimatePresence>
        {isHistoryOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsHistoryOpen(false)}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[60]"
            />
            <motion.div 
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className={cn(
                "fixed inset-y-0 left-0 w-80 shadow-2xl z-[70] flex flex-col transition-all duration-300",
                background.id === 'glass-v2'
                  ? "bg-white/40 dark:bg-slate-900/40 backdrop-blur-3xl border-r border-white/30 dark:border-slate-700/30"
                  : background.id === 'default' 
                    ? "bg-white dark:bg-slate-900" 
                    : "bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl border-r border-white/20 dark:border-slate-700/20"
              )}
            >
              <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
                <div className={cn(
                  "flex p-1 rounded-xl w-full",
                  background.id === 'glass-v2' ? "bg-white/20 dark:bg-slate-800/20" : "bg-gray-100 dark:bg-slate-800"
                )}>
                  <Spotlight className="flex-1 rounded-lg">
                    <button 
                      onClick={() => setActiveTab('history')}
                      className={cn(
                        "w-full flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all",
                        activeTab === 'history' 
                          ? (background.id === 'glass-v2' ? "bg-white/40 dark:bg-slate-700/40 shadow-sm text-blue-600 dark:text-blue-400" : "bg-white dark:bg-slate-700 shadow-sm text-blue-600 dark:text-blue-400")
                          : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                      )}
                    >
                      <HistoryIcon size={16} /> History
                    </button>
                  </Spotlight>
                  <Spotlight className="flex-1 rounded-lg">
                    <button 
                      onClick={() => setActiveTab('trash')}
                      className={cn(
                        "w-full flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all",
                        activeTab === 'trash' 
                          ? (background.id === 'glass-v2' ? "bg-white/40 dark:bg-slate-700/40 shadow-sm text-red-600 dark:text-red-400" : "bg-white dark:bg-slate-700 shadow-sm text-red-600 dark:text-red-400")
                          : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                      )}
                    >
                      <Trash size={16} /> Trash
                    </button>
                  </Spotlight>
                </div>
                <button onClick={() => setIsHistoryOpen(false)} className="ml-4 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-white">
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {history
                  .filter(acc => activeTab === 'history' ? !acc.deletedAt : !!acc.deletedAt)
                  .map((acc, idx) => (
                    <Spotlight key={acc.id} className="rounded-2xl">
                      <motion.div 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        onContextMenu={(e) => handleContextMenu(e, acc.id)}
                        onClick={() => activeTab === 'history' && switchAccount(acc)}
                        className={cn(
                          "p-4 rounded-2xl border transition-all cursor-pointer group relative",
                          account?.id === acc.id && activeTab === 'history' 
                            ? (background.id === 'glass-v2' ? "bg-blue-600/20 border-blue-400/40" : "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800")
                            : (background.id === 'glass-v2' ? "bg-white/20 dark:bg-slate-800/20 border-white/10 dark:border-slate-700/10 hover:border-white/30" : "bg-white dark:bg-slate-800 border-gray-100 dark:border-slate-700 hover:border-blue-200")
                        )}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-gray-400 dark:text-gray-500">
                              {new Date(acc.createdAt).toLocaleDateString()}
                            </span>
                            {acc.expiresAt && !acc.deletedAt && (
                              <span className="text-[10px] bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                                <Timer size={10} />
                                {getExpiryTime(acc.expiresAt)}
                              </span>
                            )}
                          </div>
                          {acc.deletedAt && acc.trashDuration && (
                            <span className="text-[10px] bg-red-100 dark:bg-red-900 text-red-600 dark:text-red-300 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                              <Clock size={10} />
                              {getRemainingTime(acc.deletedAt, acc.trashDuration)}
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold truncate text-gray-800 dark:text-gray-200">{acc.address}</p>
                        <p className="text-xs text-gray-400 font-mono mt-1">••••••••</p>
                        
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleContextMenu(e as any, acc.id);
                          }}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-gray-300 hover:text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <MoreHorizontal size={16} />
                        </button>
                      </motion.div>
                    </Spotlight>
                  ))}
                
                {history.filter(acc => activeTab === 'history' ? !acc.deletedAt : !!acc.deletedAt).length === 0 && (
                  <div className="text-center py-12 text-gray-400 dark:text-gray-500">
                    <p className="text-sm">No items found</p>
                  </div>
                )}
              </div>

              {/* Bulk Actions Footer */}
              {history.filter(acc => activeTab === 'history' ? !acc.deletedAt : !!acc.deletedAt).length > 0 && (
                <div className={cn(
                  "p-4 border-t backdrop-blur-md space-y-2",
                  background.id === 'glass-v2' ? "bg-white/10 dark:bg-slate-900/10 border-white/10 dark:border-slate-800/10" : "border-gray-100 dark:border-slate-800 bg-gray-50/80 dark:bg-slate-900/50"
                )}>
                  {activeTab === 'history' ? (
                    <>
                      <Spotlight className="rounded-xl">
                        <button 
                          onClick={() => setTrashDialog('bulk')}
                          className={cn(
                            "w-full py-3 px-4 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2",
                            background.id === 'glass-v2' 
                              ? "bg-white/20 dark:bg-slate-800/20 border border-white/20 dark:border-slate-700/20 text-gray-700 dark:text-gray-300 hover:bg-white/30 dark:hover:bg-slate-700/30" 
                              : "bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700"
                          )}
                        >
                          <Trash size={16} /> Move All to Trash
                        </button>
                      </Spotlight>
                      <Spotlight className="rounded-xl">
                        <button 
                          onClick={bulkDeletePermanently}
                          className={cn(
                            "w-full py-3 px-4 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2",
                            background.id === 'glass-v2' 
                              ? "bg-red-600/20 border border-red-400/20 text-red-600 dark:text-red-400 hover:bg-red-600/30" 
                              : "bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30"
                          )}
                        >
                          <Trash2 size={16} /> Delete All Permanently
                        </button>
                      </Spotlight>
                    </>
                  ) : (
                    <Spotlight className="rounded-xl">
                      <button 
                        onClick={bulkDeletePermanently}
                        className={cn(
                          "w-full py-3 px-4 rounded-xl text-sm font-semibold text-white transition-colors flex items-center justify-center gap-2 shadow-lg",
                          background.id === 'glass-v2' ? "bg-red-600/60 hover:bg-red-700/60 backdrop-blur-md border border-red-400/30 shadow-red-500/10" : "bg-red-600 hover:bg-red-700 shadow-red-200 dark:shadow-none"
                        )}
                      >
                        <Trash2 size={16} /> Empty Trash Permanently
                      </button>
                    </Spotlight>
                  )}
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Context Menu */}
      <AnimatePresence>
        {contextMenu && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            style={{ top: contextMenu.y, left: contextMenu.x }}
            className={cn(
              "fixed z-[100] shadow-2xl border rounded-xl py-2 w-48 overflow-hidden transition-all duration-300",
              background.id === 'glass-v2'
                ? "bg-white/40 dark:bg-slate-900/40 backdrop-blur-3xl border-white/30 dark:border-slate-700/30"
                : background.id === 'default' 
                  ? "bg-white dark:bg-slate-900 border-gray-100 dark:border-slate-800" 
                  : "bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl border-white/20 dark:border-slate-700/20"
            )}
          >
            {activeTab === 'history' ? (
              <>
                <button 
                  onClick={() => setTrashDialog(contextMenu.accountId)}
                  className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-slate-800 flex items-center gap-2 text-gray-700 dark:text-gray-300"
                >
                  <Trash size={14} /> Move to Trash
                </button>
                <button 
                  onClick={() => deletePermanently(contextMenu.accountId)}
                  className="w-full px-4 py-2 text-left text-sm hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2 text-red-600 dark:text-red-400"
                >
                  <Trash2 size={14} /> Delete Permanently
                </button>
              </>
            ) : (
              <>
                <button 
                  onClick={() => restoreFromTrash(contextMenu.accountId)}
                  className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-slate-800 flex items-center gap-2 text-gray-700 dark:text-gray-300"
                >
                  <RefreshCw size={14} /> Restore
                </button>
                <button 
                  onClick={() => deletePermanently(contextMenu.accountId)}
                  className="w-full px-4 py-2 text-left text-sm hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2 text-red-600 dark:text-red-400"
                >
                  <Trash2 size={14} /> Delete Permanently
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {trashDialog && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setTrashDialog(null)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className={cn(
                "relative rounded-3xl p-8 max-w-sm w-full shadow-2xl transition-all duration-300",
                background.id === 'glass-v2'
                  ? "bg-white/40 dark:bg-slate-900/40 backdrop-blur-3xl border border-white/30 dark:border-slate-700/30"
                  : background.id === 'default' 
                    ? "bg-white dark:bg-slate-900" 
                    : "bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl border border-white/20 dark:border-slate-700/20"
              )}
            >
              <h3 className="text-xl font-bold mb-2 dark:text-white">Trash Duration</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">How long should this address stay in the trash before being permanently deleted?</p>
              
              <div className="grid grid-cols-2 gap-3">
                {TRASH_DURATIONS.map(d => (
                  <button 
                    key={d.value}
                    onClick={() => moveToTrash(trashDialog, d.value)}
                    className={cn(
                      "py-3 px-4 rounded-xl border text-sm font-medium transition-all dark:text-gray-300",
                      background.id === 'glass-v2' 
                        ? "bg-white/20 border-white/20 hover:border-blue-500 hover:bg-blue-600/20" 
                        : "border-gray-100 dark:border-slate-800 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                    )}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              
              <button 
                onClick={() => setTrashDialog(null)}
                className="w-full mt-6 py-3 text-sm font-bold text-gray-400 hover:text-gray-600 transition-colors"
              >
                Cancel
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Account Duration Dialog */}
      <AnimatePresence>
        {durationDialog && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDurationDialog(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className={cn(
                "relative rounded-3xl p-8 max-w-sm w-full shadow-2xl transition-all duration-300",
                background.id === 'glass-v2'
                  ? "bg-white/40 dark:bg-slate-900/40 backdrop-blur-3xl border border-white/30 dark:border-slate-700/30"
                  : background.id === 'default' 
                    ? "bg-white dark:bg-slate-900" 
                    : "bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl border border-white/20 dark:border-slate-700/20"
              )}
            >
              <h3 className="text-xl font-bold mb-2 dark:text-white">Timed Address</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">Choose how long this temporary email address will remain active before being moved to trash.</p>
              
              <div className="grid grid-cols-2 gap-3">
                {ACCOUNT_DURATIONS.map(d => (
                  <button 
                    key={d.value}
                    onClick={() => generateAccount(d.value)}
                    className={cn(
                      "py-3 px-4 rounded-xl border text-sm font-medium transition-all dark:text-gray-300",
                      background.id === 'glass-v2' 
                        ? "bg-white/20 border-white/20 hover:border-blue-500 hover:bg-blue-600/20" 
                        : "border-gray-100 dark:border-slate-800 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                    )}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              
              <button 
                onClick={() => setDurationDialog(false)}
                className="w-full mt-6 py-3 text-sm font-bold text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              >
                Cancel
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Error Toast */}
      <AnimatePresence>
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className={cn(
              "fixed bottom-8 left-1/2 -translate-x-1/2 text-white px-6 py-3 rounded-full shadow-lg flex items-center gap-3 z-[100]",
              background.id === 'glass-v2' ? "bg-red-600/60 backdrop-blur-md border border-red-400/30" : "bg-red-600"
            )}
          >
            <span className="text-sm font-medium">{error}</span>
            <button onClick={() => setError(null)} className="p-1 hover:bg-white/20 rounded-full transition-colors">
              <ArrowLeft size={16} className="rotate-90" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="max-w-5xl mx-auto px-4 py-12 text-center mt-auto">
        <p className="text-sm text-gray-400 dark:text-gray-500">
          Built with security and privacy in mind. No data is stored permanently.
        </p>
      </footer>
      </div>
    </div>
  );
}

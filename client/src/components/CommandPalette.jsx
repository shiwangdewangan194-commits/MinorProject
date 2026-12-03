import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Car,
  Receipt,
  LayoutDashboard,
  BarChart3,
  Users,
  Sliders,
  FileText,
  AlertTriangle,
  Sparkles,
  Bot,
  X,
} from 'lucide-react';
import { vehiclesApi } from '../api/vehicles';
import { challansApi } from '../api/challans';
import { useAuth } from '../auth/AuthContext';
import { openAiCopilot } from './ai/AiChatbotWidget';
import { modalVariants, backdropVariants } from '../utils/motion';

export function CommandPalette({ isOpen, onClose }) {
  const { isAdmin } = useAuth();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        onClose(false);
      } else if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const [vRes, cRes] = await Promise.allSettled([
          vehiclesApi.list({ q: query, pageSize: 4 }, { signal: controller.signal }),
          challansApi.list({ q: query, pageSize: 4 }, { signal: controller.signal }),
        ]);
        if (controller.signal.aborted) return;

        const combined = [];
        const vItems =
          vRes.status === 'fulfilled' ? vRes.value?.items || vRes.value?.data?.items || [] : [];
        for (const item of vItems) {
          combined.push({
            id: `veh-${item.id}`,
            type: 'vehicle',
            title: item.plate_no,
            subtitle: `${item.owner_name} • ${item.vehicle_type} ${item.vehicle_model || ''}`,
            to: `/vehicles/${item.id}`,
            icon: Car,
          });
        }

        const cItems =
          cRes.status === 'fulfilled' ? cRes.value?.items || cRes.value?.data?.items || [] : [];
        for (const item of cItems) {
          combined.push({
            id: `chl-${item.id}`,
            type: 'challan',
            title: item.challan_no,
            subtitle: `${item.plate_no} • ₹${item.total_amount} • ${item.status.toUpperCase()}`,
            to: `/challans/${item.id}`,
            icon: Receipt,
          });
        }

        setResults(combined);
      } catch (_err) {
        if (!controller.signal.aborted) {
          setResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const quickPages = [
    { title: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
    { title: 'Vehicles', to: '/vehicles', icon: Car },
    { title: 'Violations', to: '/violations', icon: AlertTriangle },
    { title: 'Challans', to: '/challans', icon: Receipt },
    ...(isAdmin
      ? [
          { title: 'Reports', to: '/reports', icon: BarChart3 },
          { title: 'Officers', to: '/officers', icon: Users },
          { title: 'Fines Schedule', to: '/fines', icon: Sliders },
          { title: 'Audit Trail', to: '/audit', icon: FileText },
          { title: 'AI Insights', to: '/ai-insights', icon: Sparkles },
        ]
      : []),
  ];

  const handleSelect = (to) => {
    navigate(to);
    onClose();
    setQuery('');
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick command search"
        className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 sm:p-6 overflow-y-auto"
      >
        <motion.div
          variants={backdropVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
        />

        <motion.div
          variants={modalVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="relative w-full max-w-xl bg-white dark:bg-surface-card rounded-2xl shadow-2xl border border-border overflow-hidden z-10"
        >
          <div className="flex items-center gap-3 px-4 py-3.5 border-b border-border bg-slate-50/50 dark:bg-slate-900/40">
            <Search className="w-5 h-5 text-slate-400 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Jump to plate (e.g. KA-01), challan #, or page..."
              aria-label="Search plates, challans, or pages"
              className="w-full bg-transparent text-sm text-content outline-none font-medium"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search query"
                onClick={() => setQuery('')}
                className="p-1 text-slate-400 hover:text-content"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-mono bg-slate-200 dark:bg-slate-800 text-content-muted rounded border border-border">
              ESC
            </kbd>
          </div>

          <div className="max-h-80 overflow-y-auto p-2">
            {loading && (
              <div className="p-4 text-center text-xs text-content-muted">Searching records...</div>
            )}

            {!loading && results.length > 0 && (
              <div className="space-y-1">
                <div className="px-3 py-1.5 text-[11px] font-bold text-content-muted uppercase tracking-wider">
                  Matching Records
                </div>
                {results.map((r) => {
                  const Icon = r.icon;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleSelect(r.to)}
                      className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 flex items-center gap-3 transition-colors group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-500 border border-amber-200 dark:border-amber-800/50 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 truncate">
                        <div className="text-sm font-semibold font-mono text-content">
                          {r.title}
                        </div>
                        <div className="text-xs text-content-muted truncate">{r.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {!loading && results.length === 0 && query.trim() && (
              <div className="p-6 text-center text-xs text-content-muted">
                No vehicles or challans matching &quot;{query}&quot;.
              </div>
            )}

            {!query.trim() && (
              <div className="space-y-1">
                <div className="px-3 py-1.5 text-[11px] font-bold text-content-muted uppercase tracking-wider">
                  Quick Navigation &amp; AI
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openAiCopilot();
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl bg-violet-50/70 dark:bg-violet-950/30 hover:bg-violet-100 dark:hover:bg-violet-900/40 flex items-center gap-2.5 text-xs font-bold text-violet-800 dark:text-violet-200 transition-colors mb-1"
                >
                  <Bot className="w-4 h-4 text-violet-600 dark:text-violet-300" />
                  <span>Ask TMS AI Copilot...</span>
                </button>
                <div className="grid grid-cols-2 gap-1.5">
                  {quickPages.map((page) => {
                    const Icon = page.icon;
                    return (
                      <button
                        key={page.to}
                        type="button"
                        onClick={() => handleSelect(page.to)}
                        className="text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 text-xs font-semibold text-content transition-colors"
                      >
                        <Icon className="w-4 h-4 text-slate-400 group-hover:text-amber-500" />
                        <span>{page.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

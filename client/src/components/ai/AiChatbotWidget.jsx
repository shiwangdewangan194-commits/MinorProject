import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { aiApi } from '../../api/ai';
import { getApiErrorMessage } from '../../api/http';
import { useAuth } from '../../auth/AuthContext';
import { Bot, Sparkles, Send, X, Camera, Loader2, ArrowRight, Trash2 } from 'lucide-react';

export function openAiCopilot(initialPrompt = '') {
  window.dispatchEvent(
    new CustomEvent('tms:open-ai-chat', {
      detail: { prompt: initialPrompt },
    })
  );
}

function renderInlineBold(text) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-content">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedReply({ text }) {
  const lines = String(text || '').split('\n');
  return (
    <div className="space-y-1 text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap break-words">
      {lines.map((line, i) => (
        <p key={i}>{renderInlineBold(line)}</p>
      ))}
    </div>
  );
}

const DEFAULT_PROMPTS_BY_ROLE = {
  admin: [
    'Summarize today’s traffic activity',
    'Show all unpaid challans',
    'Which traffic zone has the most unpaid challans?',
    'Show high-risk vehicles',
  ],
  officer: [
    'Check KA-01-AB-1234',
    'Explain the fine for Over Speeding',
    'Show all unpaid challans',
    'Show the top 5 traffic violations',
  ],
};

export function AiChatbotWidget() {
  const { user, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [aiStatus, setAiStatus] = useState({ enabled: true, provider: 'mock' });
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [scanningPlate, setScanningPlate] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am **TMS AI Copilot**. Ask me about any vehicle plate, unpaid challans, fine tariffs, violation classification, or live traffic insights — or upload a plate photo to scan!',
      quickFollowUps: isAdmin ? DEFAULT_PROMPTS_BY_ROLE.admin : DEFAULT_PROMPTS_BY_ROLE.officer,
      suggestedActions: [],
    },
  ]);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    aiApi
      .getStatus({ signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted && res) {
          setAiStatus(res);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const sendMessage = useCallback(
    async (rawText) => {
      const text = String(rawText ?? input).trim();
      if (!text || sending) return;

      const userMsg = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: text,
      };
      const historyPayload = messages
        .filter((m) => m.id !== 'welcome')
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content }));

      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setSending(true);

      try {
        const res = await aiApi.chat({
          message: text,
          history: historyPayload,
          context: { page: location.pathname },
        });
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            content: res.reply,
            suggestedActions: res.suggestedActions || [],
            quickFollowUps: res.quickFollowUps || [],
          },
        ]);
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            isError: true,
            content: getApiErrorMessage(err, 'AI Copilot is currently unavailable.'),
            suggestedActions: [],
            quickFollowUps: [],
          },
        ]);
      } finally {
        setSending(false);
      }
    },
    [input, sending, messages, location.pathname]
  );

  useEffect(() => {
    const onOpenEvent = (e) => {
      setIsOpen(true);
      const prompt = e?.detail?.prompt;
      if (prompt && typeof prompt === 'string') {
        sendMessage(prompt);
      }
    };
    window.addEventListener('tms:open-ai-chat', onOpenEvent);
    return () => window.removeEventListener('tms:open-ai-chat', onOpenEvent);
  }, [sendMessage]);

  const handlePlateUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || scanningPlate || sending) return;

    setScanningPlate(true);
    setMessages((prev) => [
      ...prev,
      {
        id: `u-scan-${Date.now()}`,
        role: 'user',
        content: `Scanning uploaded plate photo: ${file.name}`,
      },
    ]);

    try {
      const scanRes = await aiApi.readPlate(file);
      if (scanRes?.plate) {
        const chatRes = await aiApi.chat({
          message: `Check vehicle ${scanRes.plate}`,
          history: [],
          context: { page: location.pathname },
        });
        setMessages((prev) => [
          ...prev,
          {
            id: `a-scan-${Date.now()}`,
            role: 'assistant',
            content: `Plate OCR detected **${scanRes.plate}** (${Math.round((scanRes.confidence || 0) * 100)}% confidence).\n\n${chatRes.reply}`,
            suggestedActions: chatRes.suggestedActions || [],
            quickFollowUps: chatRes.quickFollowUps || [],
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-scan-miss-${Date.now()}`,
            role: 'assistant',
            content:
              scanRes?.reason ||
              'Could not read a valid Indian license plate from that photo. Please try a clearer image or type the plate number.',
            suggestedActions: [{ label: 'Open Violations Form', route: '/violations' }],
            quickFollowUps: ['Check KA-01-AB-1234'],
          },
        ]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-scan-err-${Date.now()}`,
          role: 'assistant',
          isError: true,
          content: getApiErrorMessage(err, 'Failed to scan plate photo.'),
          suggestedActions: [],
          quickFollowUps: [],
        },
      ]);
    } finally {
      setScanningPlate(false);
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content:
          'Chat cleared. Ask me about vehicles, challans, fines, or AI traffic risk signals anytime.',
        quickFollowUps: isAdmin ? DEFAULT_PROMPTS_BY_ROLE.admin : DEFAULT_PROMPTS_BY_ROLE.officer,
        suggestedActions: [],
      },
    ]);
  };

  if (!user) return null;

  return (
    <div className="print:hidden">
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open TMS AI Copilot Chatbot"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-navy-900 hover:bg-navy-800 dark:bg-amber-400 dark:hover:bg-amber-500 text-white dark:text-navy-900 font-bold text-xs sm:text-sm shadow-xl border border-amber-400/40 transition-transform active:scale-95"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
          </span>
          <Sparkles className="w-4 h-4 text-amber-400 dark:text-navy-900" />
          <span>AI Copilot</span>
        </button>
      )}

      {isOpen && (
        <section
          role="dialog"
          aria-label="TMS AI Copilot Chatbot"
          className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] sm:w-[400px] max-h-[80vh] flex flex-col rounded-3xl bg-white dark:bg-surface-card border border-border shadow-2xl overflow-hidden"
        >
          <div className="px-4 py-3.5 bg-navy-900 text-white flex items-center justify-between gap-2 border-b border-navy-800">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-amber-400 text-navy-900 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold leading-tight truncate">TMS AI Copilot</h2>
                <p className="text-[11px] text-slate-300 truncate">
                  {aiStatus.enabled
                    ? aiStatus.geminiEnabled
                      ? `Gemini (${aiStatus.model || '2.5-flash'}) • Live DB`
                      : aiStatus.provider === 'local'
                        ? 'Local OCR Active • Gemini Off'
                        : 'Demo Mode (Set AI_PROVIDER=gemini for live)'
                    : 'AI Offline'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleClearChat}
                aria-label="Clear AI chat history"
                title="Clear conversation"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-navy-800 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close AI Copilot"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-navy-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/70 dark:bg-slate-950/40 min-h-[260px]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 shadow-2xs ${
                    msg.role === 'user'
                      ? 'bg-navy-900 text-white dark:bg-amber-400 dark:text-navy-900 rounded-br-sm'
                      : msg.isError
                        ? 'bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 rounded-bl-sm'
                        : 'bg-white dark:bg-surface-card border border-border text-content rounded-bl-sm'
                  }`}
                >
                  <FormattedReply text={msg.content} />
                </div>

                {msg.suggestedActions?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2 max-w-[92%]">
                    {msg.suggestedActions.map((act) => (
                      <button
                        key={`${msg.id}-${act.route}-${act.label}`}
                        type="button"
                        onClick={() => {
                          navigate(act.route);
                          setIsOpen(false);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 transition"
                      >
                        <span>{act.label}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                )}

                {msg.quickFollowUps?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2 max-w-[95%]">
                    {msg.quickFollowUps.map((q) => (
                      <button
                        key={`${msg.id}-${q}`}
                        type="button"
                        disabled={sending || scanningPlate}
                        onClick={() => sendMessage(q)}
                        className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-content-muted hover:text-content border border-border transition disabled:opacity-50"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {(sending || scanningPlate) && (
              <div className="flex items-center gap-2 text-xs text-content-muted px-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />
                <span>
                  {scanningPlate ? 'Scanning plate image...' : 'AI Copilot is thinking...'}
                </span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 border-t border-border bg-white dark:bg-surface-card flex items-center gap-2"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              aria-label="Scan plate photo in AI Copilot"
              onChange={handlePlateUpload}
              disabled={!aiStatus.enabled || scanningPlate || sending}
              className="sr-only"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={!aiStatus.enabled || scanningPlate || sending}
              aria-label="Upload plate photo to scan"
              title="Scan plate photo via AI OCR"
              className="p-2 rounded-xl border border-border bg-surface dark:bg-slate-800 text-content-muted hover:text-amber-500 transition disabled:opacity-50 shrink-0"
            >
              <Camera className="w-4 h-4" />
            </button>

            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value.slice(0, 500))}
              placeholder="Ask AI about plates, fines, challans..."
              aria-label="Message TMS AI Copilot"
              disabled={!aiStatus.enabled || sending || scanningPlate}
              className="flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none focus:ring-2 focus:ring-amber-400"
            />

            <button
              type="submit"
              disabled={!aiStatus.enabled || !input.trim() || sending || scanningPlate}
              aria-label="Send message to AI Copilot"
              className="p-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 dark:bg-amber-400 dark:hover:bg-amber-500 text-white dark:text-navy-900 transition disabled:opacity-50 shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}

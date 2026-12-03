import { Bot, Camera, Sparkles } from 'lucide-react';

export function BrandPanel() {
  return (
    <div className="hidden lg:flex flex-col justify-between p-10 bg-gradient-to-br from-navy-900 via-navy-800 to-slate-900 text-white relative overflow-hidden">
      <div className="absolute -top-24 -left-24 w-72 h-72 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-amber-400 text-navy-900 rounded-2xl flex items-center justify-center font-bold text-xl shadow-lg">
            AI
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-white leading-tight">
              TMS AI Console
            </h2>
            <p className="text-xs text-amber-400 font-semibold tracking-wide uppercase">
              Intelligent Traffic Management
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed pt-2">
          An AI-powered municipal traffic enforcement platform combining Vision OCR plate scanning,
          conversational AI Copilot assistance, automated risk scoring, and atomic challan
          settlement.
        </p>

        <div className="space-y-4 pt-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-navy-800 border border-navy-700 flex items-center justify-center text-amber-400 shrink-0 mt-0.5">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">AI Vision Plate OCR</h4>
              <p className="text-xs text-slate-400">
                Scan vehicle photos with EXIF stripping and automatic Indian plate normalization.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-navy-800 border border-navy-700 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">TMS AI Copilot Chatbot</h4>
              <p className="text-xs text-slate-400">
                Query vehicles, pending dues, statutory tariffs, and traffic insights in natural
                language.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-navy-800 border border-navy-700 flex items-center justify-center text-sky-400 shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">AI Risk &amp; Anomaly Engine</h4>
              <p className="text-xs text-slate-400">
                Real-time vehicle risk scoring, infraction classification, and supervisory alerts.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 pt-8 border-t border-navy-800 text-xs text-slate-400 flex items-center justify-between">
        <span>AI Traffic Enforcement Portal</span>
        <span>Version 3.0 AI</span>
      </div>
    </div>
  );
}

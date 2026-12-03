import { Zap, FileCheck, Lock } from 'lucide-react';

export function BrandPanel() {
  return (
    <div className="hidden lg:flex flex-col justify-between p-10 bg-gradient-to-br from-navy-900 via-navy-800 to-slate-900 text-white relative overflow-hidden">
      <div className="absolute -top-24 -left-24 w-72 h-72 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-amber-400 text-navy-900 rounded-2xl flex items-center justify-center font-bold text-2xl shadow-lg">
            TMS
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-white leading-tight">
              Traffic Management
            </h2>
            <p className="text-xs text-amber-400 font-semibold tracking-wide uppercase">
              Municipal Console
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed pt-2">
          A high-reliability, government-grade digital enforcement system engineered for seamless
          vehicle registry, automated challan issuance, and real-time revenue intelligence.
        </p>

        <div className="space-y-4 pt-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-navy-800 border border-navy-700 flex items-center justify-center text-amber-400 shrink-0 mt-0.5">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">Atomic Transaction Engine</h4>
              <p className="text-xs text-slate-400">
                Guaranteed atomicity for violation fines and challan issuance.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-navy-800 border border-navy-700 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
              <FileCheck className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">Race-Safe Collections</h4>
              <p className="text-xs text-slate-400">
                Conditional SQL updates protect against double payment races.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-navy-800 border border-navy-700 flex items-center justify-center text-sky-400 shrink-0 mt-0.5">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">Full Auditability</h4>
              <p className="text-xs text-slate-400">
                Every penalty update and admin action is recorded in the audit trail.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 pt-8 border-t border-navy-800 text-xs text-slate-400 flex items-center justify-between">
        <span>Govt. Enforcement Portal</span>
        <span>Version 2.0</span>
      </div>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Home } from 'lucide-react';

export function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center space-y-6 bg-surface p-8 rounded-3xl border border-border-subtle shadow-sm">
        {/* SVG Traffic Warning Art */}
        <div className="relative mx-auto w-24 h-24 flex items-center justify-center">
          <div className="absolute inset-0 bg-amber-400/20 rounded-full animate-ping opacity-30" />
          <div className="w-20 h-20 bg-amber-400/20 text-amber-500 rounded-2xl flex items-center justify-center shadow-inner">
            <ShieldAlert className="w-10 h-10" />
          </div>
        </div>

        <div className="space-y-2">
          <span className="font-mono font-bold text-xs uppercase tracking-widest text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-3 py-1 rounded-full">
            Error 404 • Destination Not Found
          </span>
          <h1 className="text-2xl font-bold text-content-primary tracking-tight">
            Off-Route Navigation
          </h1>
          <p className="text-xs sm:text-sm text-content-muted leading-relaxed">
            The regulatory resource or page you requested does not exist, has been reassigned, or is restricted under your active authority level.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/dashboard"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-navy-900 dark:bg-amber-400 text-white dark:text-navy-950 text-xs sm:text-sm font-semibold rounded-xl hover:bg-navy-800 transition shadow-xs"
          >
            <Home className="w-4 h-4" />
            Return to Dashboard
          </Link>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-surface-subtle hover:bg-surface border border-border-subtle text-content-primary text-xs sm:text-sm font-semibold rounded-xl transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Go Back
          </button>
        </div>
      </div>
    </div>
  );
}

export default NotFound;

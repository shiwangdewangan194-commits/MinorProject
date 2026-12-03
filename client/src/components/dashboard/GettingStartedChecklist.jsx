import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export function GettingStartedChecklist() {
  return (
    <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-3xl p-6 sm:p-8 space-y-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-400 text-navy-900 flex items-center justify-center font-bold">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-base font-bold text-amber-950 dark:text-amber-200">
            Welcome to Traffic Management System
          </h3>
          <p className="text-xs text-amber-800 dark:text-amber-400">
            Your database is ready. Complete these three essential steps to initiate active
            enforcement:
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
        <Link
          to="/vehicles"
          className="bg-white dark:bg-surface-card p-4 rounded-2xl border border-amber-200 dark:border-amber-900/50 hover:border-amber-400 transition group shadow-xs"
        >
          <div className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-950/40 text-sky-600 flex items-center justify-center mb-2 font-bold text-sm">
            1
          </div>
          <h4 className="text-sm font-bold text-content group-hover:text-amber-600 dark:group-hover:text-amber-400 transition">
            Register a Vehicle
          </h4>
          <p className="text-xs text-content-muted mt-1">
            Add plate number, owner contact and vehicle specifications.
          </p>
        </Link>

        <Link
          to="/violations"
          className="bg-white dark:bg-surface-card p-4 rounded-2xl border border-amber-200 dark:border-amber-900/50 hover:border-amber-400 transition group shadow-xs"
        >
          <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center mb-2 font-bold text-sm">
            2
          </div>
          <h4 className="text-sm font-bold text-content group-hover:text-amber-600 dark:group-hover:text-amber-400 transition">
            Record a Violation
          </h4>
          <p className="text-xs text-content-muted mt-1">
            Select violation type; the system generates an atomic challan.
          </p>
        </Link>

        <Link
          to="/challans"
          className="bg-white dark:bg-surface-card p-4 rounded-2xl border border-amber-200 dark:border-amber-900/50 hover:border-amber-400 transition group shadow-xs"
        >
          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center mb-2 font-bold text-sm">
            3
          </div>
          <h4 className="text-sm font-bold text-content group-hover:text-amber-600 dark:group-hover:text-amber-400 transition">
            Collect Payment
          </h4>
          <p className="text-xs text-content-muted mt-1">
            Process fine payment and print an official municipal receipt.
          </p>
        </Link>
      </div>
    </div>
  );
}

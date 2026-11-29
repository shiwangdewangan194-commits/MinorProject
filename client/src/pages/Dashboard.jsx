import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { dashboardApi } from '../api/dashboard';
import { challansApi } from '../api/challans';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import { Skeleton } from '../components/Skeleton';
import { formatINR, formatRelativeTime } from '../utils/format';
import toast from 'react-hot-toast';
import {
  Car,
  AlertTriangle,
  IndianRupee,
  Clock,
  Plus,
  ArrowRight,
  Activity,
  FileCheck,
  ShieldCheck,
} from 'lucide-react';

function getGreeting(userName = 'Officer') {
  const hour = new Date().getHours();
  let timeOfDay = 'morning';
  if (hour >= 12 && hour < 17) timeOfDay = 'afternoon';
  else if (hour >= 17) timeOfDay = 'evening';
  const firstName = userName ? userName.split(' ')[0] : 'Officer';
  return `Good ${timeOfDay}, ${firstName}`;
}

export function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = () => {
    dashboardApi
      .getStats()
      .then((data) => {
        setStats(data);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleQuickPay = async (challanId, challanNo) => {
    try {
      await challansApi.pay(challanId);
      toast.success(`Challan #${challanNo} marked as paid!`);
      fetchStats();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment processing failed');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-72 lg:col-span-2" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  const isBrandNewSystem =
    stats && stats.totalVehicles === 0 && stats.totalViolations === 0;

  // Calculate trends
  const revThisWeek = stats?.trend?.revenueThisWeek || 0;
  const revLastWeek = stats?.trend?.revenueLastWeek || 0;
  const revDiff = revLastWeek === 0 ? (revThisWeek > 0 ? 100 : 0) : Math.round(((revThisWeek - revLastWeek) / revLastWeek) * 100);

  const violThisWeek = stats?.trend?.violationsThisWeek || 0;
  const violLastWeek = stats?.trend?.violationsLastWeek || 0;
  const violDiff = violLastWeek === 0 ? (violThisWeek > 0 ? 100 : 0) : Math.round(((violThisWeek - violLastWeek) / violLastWeek) * 100);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header & Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-content tracking-tight">
            {getGreeting(user?.name)}
          </h1>
          <p className="text-xs sm:text-sm text-content-muted mt-0.5">
            Real-time municipal traffic enforcement and revenue oversight
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/violations"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-400 hover:bg-amber-500 text-navy-900 rounded-xl text-xs sm:text-sm font-bold shadow-sm transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Record Violation</span>
          </Link>
          <Link
            to="/vehicles"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-white dark:bg-surface-card hover:bg-slate-100 dark:hover:bg-slate-800 text-content border border-border rounded-xl text-xs sm:text-sm font-semibold shadow-xs transition"
          >
            <Car className="w-4 h-4 text-slate-400" />
            <span>Register Vehicle</span>
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Active Vehicles"
          value={stats?.totalVehicles || 0}
          icon={Car}
          accentColor="sky"
          subtitle="Registered in registry"
        />
        <StatCard
          title="Violations Issued"
          value={stats?.totalViolations || 0}
          icon={AlertTriangle}
          accentColor="amber"
          trend={{
            percent: Math.abs(violDiff),
            positive: violDiff <= 0, // fewer violations is positive
            label: 'vs previous 7 days',
          }}
        />
        <StatCard
          title="Revenue Collected"
          value={stats?.revenueCollected || 0}
          isCurrency={true}
          icon={IndianRupee}
          accentColor="emerald"
          trend={{
            percent: Math.abs(revDiff),
            positive: revDiff >= 0,
            label: 'vs previous 7 days',
          }}
        />
        <StatCard
          title="Pending Dues"
          value={stats?.pendingDues || 0}
          isCurrency={true}
          icon={Clock}
          accentColor="rose"
          subtitle={`${stats?.unpaidCount || 0} unpaid challans`}
        />
      </div>

      {/* Getting-Started Checklist for Clean / Fresh Database */}
      {isBrandNewSystem && (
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
                Your database is ready. Complete these three essential steps to initiate active enforcement:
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
      )}

      {/* Main Grid: Recent Violations & Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Violations Table (2 Cols) */}
        <div className="lg:col-span-2 bg-white dark:bg-surface-card rounded-3xl border border-border p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between pb-4 border-b border-border">
            <div>
              <h3 className="text-base font-bold text-content">Recent Enforcement Violations</h3>
              <p className="text-xs text-content-muted mt-0.5">Latest recorded infractions across municipal zones</p>
            </div>
            <Link
              to="/violations"
              className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-border overflow-x-auto">
            {stats?.recentViolations && stats.recentViolations.length > 0 ? (
              stats.recentViolations.map((v) => (
                <div key={v.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-content bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-border">
                        {v.plate_no}
                      </span>
                      <span className="font-semibold text-content truncate">{v.violation_type}</span>
                    </div>
                    <p className="text-content-muted text-[11px] truncate">
                      {v.location} • By {v.officer_name}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-semibold text-content font-mono text-sm">
                      {formatINR(v.fine_amount)}
                    </span>
                    <StatusBadge status={v.challan_status} />
                    {v.challan_status === 'unpaid' && (
                      <button
                        type="button"
                        onClick={() => handleQuickPay(v.challan_id, v.challan_no)}
                        className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-bold text-[11px] transition shadow-xs"
                      >
                        Pay Now
                      </button>
                    )}
                    <Link
                      to={`/challans/${v.challan_id}`}
                      className="p-1.5 text-content-muted hover:text-content hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                      title="View Receipt"
                    >
                      <FileCheck className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-content-muted">
                No recent violations recorded.
              </div>
            )}
          </div>
        </div>

        {/* Live Activity Timeline (1 Col) */}
        <div className="bg-white dark:bg-surface-card rounded-3xl border border-border p-5 sm:p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between pb-4 border-b border-border">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-amber-500" />
              <h3 className="text-base font-bold text-content">Activity Stream</h3>
            </div>
            <span className="text-[11px] text-content-muted font-medium">Live Feed</span>
          </div>

          <div className="space-y-4 pt-4 flex-1">
            {stats?.activity && stats.activity.length > 0 ? (
              stats.activity.map((item, idx) => (
                <div key={idx} className="flex items-start gap-3 text-xs">
                  <div
                    className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                      item.event_type === 'challan_paid' ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-content leading-tight">
                      {item.description}
                    </p>
                    <div className="flex items-center gap-2 text-[11px] text-content-muted mt-0.5">
                      <span>{formatINR(item.amount)}</span>
                      <span>•</span>
                      <span>{formatRelativeTime(item.timestamp)}</span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-content-muted">
                No recent system activity recorded yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

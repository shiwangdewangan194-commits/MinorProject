import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useFetch } from '../hooks/useFetch';
import { dashboardApi } from '../api/dashboard';
import { challansApi } from '../api/challans';
import { aiApi } from '../api/ai';
import { getApiErrorMessage } from '../api/http';
import { StatCard } from '../components/StatCard';
import { Skeleton } from '../components/Skeleton';
import { ErrorState } from '../components/ErrorState';
import { GettingStartedChecklist } from '../components/dashboard/GettingStartedChecklist';
import { DashboardActivityPanels } from '../components/dashboard/DashboardActivityPanels';
import { openAiCopilot } from '../components/ai/AiChatbotWidget';
import toast from 'react-hot-toast';
import {
  Car,
  AlertTriangle,
  IndianRupee,
  Clock,
  Plus,
  ArrowRight,
  Sparkles,
  Bot,
  Camera,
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
  const { user, isAdmin } = useAuth();
  const [aiSummary, setAiSummary] = useState(null);
  const [aiSummaryUnavailable, setAiSummaryUnavailable] = useState('');

  const loadStats = useCallback(({ signal }) => dashboardApi.getStats({ signal }), []);
  const { data: stats, loading, error, refetch } = useFetch(loadStats);

  useEffect(() => {
    if (!isAdmin) {
      setAiSummary(null);
      setAiSummaryUnavailable('');
      return undefined;
    }
    const controller = new AbortController();
    aiApi
      .getSummary({ signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) {
          setAiSummary(res);
          setAiSummaryUnavailable('');
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted && !err?.isCancelled) {
          setAiSummary(null);
          setAiSummaryUnavailable(
            getApiErrorMessage(err, 'AI Executive Briefing is temporarily unavailable.')
          );
        }
      });

    return () => controller.abort();
  }, [isAdmin]);

  const handleQuickPay = async (challanId, challanNo) => {
    try {
      await challansApi.pay(challanId);
      toast.success(`Challan #${challanNo} marked as paid!`);
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Payment processing failed'));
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

  if (error) {
    return <ErrorState title="Unable to load dashboard" error={error} onRetry={refetch} />;
  }

  const isBrandNewSystem = stats && stats.totalVehicles === 0 && stats.totalViolations === 0;
  const revThisWeek = stats?.trend?.revenueThisWeek || 0;
  const revLastWeek = stats?.trend?.revenueLastWeek || 0;
  const revDiff =
    revLastWeek === 0
      ? revThisWeek > 0
        ? 100
        : 0
      : Math.round(((revThisWeek - revLastWeek) / revLastWeek) * 100);

  const violThisWeek = stats?.trend?.violationsThisWeek || 0;
  const violLastWeek = stats?.trend?.violationsLastWeek || 0;
  const violDiff =
    violLastWeek === 0
      ? violThisWeek > 0
        ? 100
        : 0
      : Math.round(((violThisWeek - violLastWeek) / violLastWeek) * 100);

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-content tracking-tight">
            {getGreeting(user?.name)}
          </h1>
          <p className="text-xs sm:text-sm text-content-muted mt-0.5">
            AI-powered municipal traffic enforcement, plate OCR, and revenue oversight
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openAiCopilot('Summarize traffic status')}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-sm transition active:scale-95"
          >
            <Bot className="w-4 h-4" />
            <span>Ask AI Copilot</span>
          </button>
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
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
            positive: violDiff <= 0,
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

      {isAdmin && aiSummary?.summary ? (
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-50/70 via-white to-sky-50/60 dark:from-navy-900 dark:via-surface-card dark:to-slate-900 border border-amber-200/70 dark:border-amber-800/40 shadow-sm space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>AI Executive Briefing</span>
              {aiSummary.source && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200 normal-case">
                  {aiSummary.source === 'gemini' ? 'Gemini AI' : 'Demo Mode'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => openAiCopilot('Any AI anomalies or risks?')}
                className="text-xs font-semibold text-violet-700 dark:text-violet-300 hover:underline inline-flex items-center gap-1"
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Ask AI Copilot</span>
              </button>
              <Link
                to="/ai-insights"
                className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
              >
                <span>View Anomaly Insights</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-content leading-relaxed">{aiSummary.summary}</p>
        </div>
      ) : isAdmin && aiSummaryUnavailable ? (
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-border flex flex-wrap items-center justify-between gap-2 text-xs text-content-muted">
          <span>
            <strong>AI Executive Briefing unavailable:</strong> {aiSummaryUnavailable} Live database
            statistics remain active above.
          </span>
          <Link
            to="/ai-insights"
            className="font-semibold text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
          >
            <span>Open AI Insights</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      ) : (
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-violet-50/70 via-white to-amber-50/60 dark:from-navy-900 dark:via-surface-card dark:to-slate-900 border border-violet-200/70 dark:border-violet-800/40 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-800 dark:text-violet-300">
              <Sparkles className="w-4 h-4 text-violet-500" />
              <span>AI Traffic Assistant Suite</span>
            </div>
            <p className="text-xs sm:text-sm text-content-muted">
              Scan license plates via AI Vision OCR, classify infractions from field notes, or ask
              the AI Copilot about vehicles and pending dues.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/violations"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-navy-900 text-xs font-bold transition"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>AI Plate Scanner</span>
            </Link>
            <button
              type="button"
              onClick={() => openAiCopilot()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-navy-900 dark:bg-violet-600 hover:opacity-90 text-white text-xs font-bold transition"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Open AI Copilot</span>
            </button>
          </div>
        </div>
      )}

      {isBrandNewSystem && <GettingStartedChecklist />}

      <DashboardActivityPanels
        recentViolations={stats?.recentViolations || []}
        activity={stats?.activity || []}
        onQuickPay={handleQuickPay}
      />
    </div>
  );
}

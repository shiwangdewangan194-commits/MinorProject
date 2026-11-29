import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../auth/AuthContext';
import { healthApi } from '../api/health';
import { authApi } from '../api/auth';
import { setHttpCsrfToken } from '../api/http';
import { Eye, EyeOff, Loader2, AlertCircle, Zap, FileCheck, Lock } from 'lucide-react';
import { buttonTap } from '../utils/motion';

export function Login() {
  const [role, setRole] = useState('officer'); // 'officer' or 'admin'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [shake, setShake] = useState(false);
  const [demoAvailable, setDemoAvailable] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    healthApi
      .check()
      .then((res) => {
        if (res?.demoLoginsAvailable) {
          setDemoAvailable(true);
        }
      })
      .catch(() => {
        setDemoAvailable(false);
      });

    // Ensure session and CSRF cookie are initialized
    authApi.getMe().then((res) => {
      if (res?.csrfToken) {
        setHttpCsrfToken(res.csrfToken);
      }
    }).catch(() => {
      // Unauthenticated initial visit
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setErrorMessage('Please enter both username and password.');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      await login({ username, password, role });
      const next = searchParams.get('next') || '/dashboard';
      navigate(next);
    } catch (err) {
      if (err.response?.data?.error === 'CSRF_INVALID') {
        try {
          const fresh = await authApi.getMe();
          if (fresh?.csrfToken) setHttpCsrfToken(fresh.csrfToken);
        } catch {
          // Token refresh attempt ignored
        }
      }

      const msg =
        err.response?.data?.message ||
        (err.response?.status === 503
          ? 'Database is unavailable. Please verify server setup.'
          : 'Invalid credentials or connection error.');

      setErrorMessage(msg);
      // Shake on error only if motion is allowed
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setShake(true);
        setTimeout(() => setShake(false), 500);
      }
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoRole) => {
    setRole(demoRole);
    if (demoRole === 'admin') {
      setUsername('admin');
      setPassword('admin123');
    } else {
      setUsername('officer_rajesh');
      setPassword('officer123');
    }
    setErrorMessage('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-gradient-to-br from-slate-100 via-sky-50/40 to-slate-200 dark:from-slate-950 dark:via-navy-900 dark:to-slate-900 transition-colors">
      <div className="w-full max-w-4xl bg-white dark:bg-surface-card rounded-3xl shadow-2xl border border-border overflow-hidden grid grid-cols-1 lg:grid-cols-2">
        {/* Left Brand Panel (Desktop only) */}
        <div className="hidden lg:flex flex-col justify-between p-10 bg-gradient-to-br from-navy-900 via-navy-800 to-slate-900 text-white relative overflow-hidden">
          {/* Subtle background glow */}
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
              A high-reliability, government-grade digital enforcement system engineered for seamless vehicle registry, automated challan issuance, and real-time revenue intelligence.
            </p>

            <div className="space-y-4 pt-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-navy-800 border border-navy-700 flex items-center justify-center text-amber-400 shrink-0 mt-0.5">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">Atomic Transaction Engine</h4>
                  <p className="text-xs text-slate-400">Guaranteed atomicity for violation fines and challan issuance.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-navy-800 border border-navy-700 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
                  <FileCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">Race-Safe Collections</h4>
                  <p className="text-xs text-slate-400">Conditional SQL updates protect against double payment races.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-navy-800 border border-navy-700 flex items-center justify-center text-sky-400 shrink-0 mt-0.5">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">Full Auditability</h4>
                  <p className="text-xs text-slate-400">Every penalty update and admin action is recorded in the audit trail.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 pt-8 border-t border-navy-800 text-xs text-slate-400 flex items-center justify-between">
            <span>Govt. Enforcement Portal</span>
            <span>Version 2.0</span>
          </div>
        </div>

        {/* Right Form Card */}
        <motion.div
          animate={shake ? { x: [-8, 8, -6, 6, -3, 3, 0] } : {}}
          transition={{ duration: 0.4 }}
          className="p-6 sm:p-10 flex flex-col justify-center space-y-6"
        >
          {/* Header on Mobile */}
          <div className="text-center lg:text-left space-y-2">
            <div className="w-12 h-12 bg-navy-900 text-amber-400 rounded-2xl flex items-center justify-center font-bold text-xl mx-auto lg:hidden shadow-md">
              TMS
            </div>
            <h1 className="text-2xl font-bold text-content tracking-tight">
              Sign in to Enforcement Console
            </h1>
            <p className="text-xs sm:text-sm text-content-muted">
              Select your role and provide your authorized credentials
            </p>
          </div>

          {/* Error Alert Box */}
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-700 dark:text-rose-300 text-xs sm:text-sm font-medium"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
              <div className="flex-1">{errorMessage}</div>
            </div>
          )}

          {/* Segmented Control Role Tab with Animated Pill */}
          <div className="relative flex p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl text-xs font-semibold text-content-muted">
            <button
              type="button"
              onClick={() => {
                setRole('officer');
                setErrorMessage('');
              }}
              className={`relative z-10 flex-1 py-2.5 text-center rounded-lg transition-colors duration-200 ${
                role === 'officer' ? 'text-navy-900 font-bold' : 'hover:text-content'
              }`}
            >
              {role === 'officer' && (
                <motion.div
                  layoutId="role-pill"
                  className="absolute inset-0 bg-white dark:bg-amber-400 rounded-lg shadow-sm"
                  transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                />
              )}
              <span className="relative z-10">Field Officer</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRole('admin');
                setErrorMessage('');
              }}
              className={`relative z-10 flex-1 py-2.5 text-center rounded-lg transition-colors duration-200 ${
                role === 'admin' ? 'text-navy-900 font-bold' : 'hover:text-content'
              }`}
            >
              {role === 'admin' && (
                <motion.div
                  layoutId="role-pill"
                  className="absolute inset-0 bg-white dark:bg-amber-400 rounded-lg shadow-sm"
                  transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                />
              )}
              <span className="relative z-10">Supervisor Admin</span>
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-content uppercase tracking-wider">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={role === 'admin' ? 'admin' : 'officer_rajesh'}
                required
                className="w-full px-3.5 py-2.5 border border-border bg-surface dark:bg-slate-800 text-content rounded-xl text-sm outline-none focus:ring-2 focus:ring-amber-400 font-medium"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-content uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full px-3.5 py-2.5 pr-10 border border-border bg-surface dark:bg-slate-800 text-content rounded-xl text-sm outline-none focus:ring-2 focus:ring-amber-400 font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-3 text-slate-400 hover:text-content"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <motion.button
              whileTap={buttonTap}
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-navy-900 hover:bg-navy-800 text-white dark:bg-amber-400 dark:hover:bg-amber-500 dark:text-navy-900 rounded-xl font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Sign In as {role === 'admin' ? 'Administrator' : 'Officer'}</span>
            </motion.button>
          </form>

          {/* Quick Demo Fill Buttons (Visible only in development mode from /api/health) */}
          {demoAvailable && (
            <div className="pt-4 border-t border-border space-y-2">
              <div className="text-[11px] font-semibold text-content-muted text-center uppercase tracking-wider">
                Demo Quick Logins (Dev Mode)
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('admin')}
                  className="px-3 py-2 text-xs font-medium rounded-xl border border-violet-200 dark:border-violet-900 bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 hover:bg-violet-100 transition"
                >
                  Admin (Sharma)
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('officer')}
                  className="px-3 py-2 text-xs font-medium rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 hover:bg-sky-100 transition"
                >
                  Officer (Rajesh)
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}

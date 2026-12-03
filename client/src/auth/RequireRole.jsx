import { Link } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

export function RequireRole({ role = 'admin', children }) {
  const { user, loading } = useAuth();

  if (loading) return null;

  if (user?.role !== role) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <div className="w-16 h-16 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-600 mb-4 border border-rose-100 shadow-sm">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-semibold text-navy-900 mb-2">Access Restricted</h2>
        <p className="text-slate-500 max-w-md mb-6 text-sm">
          This section requires supervisor /{' '}
          <span className="font-semibold text-navy-900 uppercase">{role}</span> privileges. Your
          current account is signed in as an Officer.
        </p>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-navy-900 text-white rounded-xl text-sm font-medium hover:bg-navy-800 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return children;
}

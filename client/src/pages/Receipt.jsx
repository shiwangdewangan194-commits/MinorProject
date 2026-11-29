import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { challansApi } from '../api/challans';
import { formatINR, formatDateTime } from '../utils/format';
import { Skeleton } from '../components/Skeleton';
import toast from 'react-hot-toast';
import {
  Printer,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export function Receipt() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [challan, setChallan] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    challansApi
      .getById(id)
      .then((data) => {
        if (mounted) {
          setChallan(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (mounted) {
          toast.error(err.response?.data?.message || 'Challan not found');
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto py-8 space-y-4">
        <Skeleton className="h-8 w-48 mx-auto" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  if (!challan) {
    return (
      <div className="text-center py-16 space-y-4">
        <p className="text-sm text-content-muted">Challan not found or could not be loaded.</p>
        <button
          type="button"
          onClick={() => navigate('/challans')}
          className="inline-flex items-center gap-2 px-4 py-2 bg-navy-900 text-white rounded-xl text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Challans
        </button>
      </div>
    );
  }

  const isPaid = challan.status === 'paid';

  return (
    <div className="py-4 sm:py-8 space-y-6">
      {/* Action Bar (hidden when printing) */}
      <div className="max-w-2xl mx-auto flex items-center justify-between no-print">
        <button
          type="button"
          onClick={() => navigate('/challans')}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-content-muted hover:text-content transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Challans</span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 bg-navy-900 hover:bg-navy-800 text-white dark:bg-amber-400 dark:hover:bg-amber-500 dark:text-navy-900 rounded-xl text-xs sm:text-sm font-bold shadow-md transition active:scale-95"
        >
          <Printer className="w-4 h-4" />
          <span>Print Official Receipt</span>
        </button>
      </div>

      {/* Official Challan Receipt Card */}
      <div className="max-w-2xl mx-auto bg-white text-slate-900 rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-10 space-y-8 relative overflow-hidden print-card">
        {/* Header Block with TMS Watermark / Logo */}
        <div className="flex items-start justify-between border-b border-slate-200 pb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 bg-navy-900 text-amber-400 font-bold rounded-xl flex items-center justify-center text-sm shadow">
                TMS
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-navy-900">
                  TRAFFIC ENFORCEMENT CITATION
                </h1>
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Municipal Corporation Traffic Police Department
                </p>
              </div>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
              CITATION NUMBER
            </span>
            <span className="font-mono font-extrabold text-sm text-navy-900">
              {challan.challan_no}
            </span>
          </div>
        </div>

        {/* Status Stamp */}
        <div className="flex items-center justify-between bg-slate-50 p-4 rounded-2xl border border-slate-200">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              PAYMENT STATUS
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              {isPaid ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="font-bold text-emerald-700 text-sm tracking-wide">
                    PAID / MUNICIPALLY CLEARED
                  </span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                  <span className="font-bold text-rose-700 text-sm tracking-wide">
                    OUTSTANDING CITATION (UNPAID)
                  </span>
                </>
              )}
            </div>
          </div>

          {isPaid && challan.paid_at && (
            <div className="text-right">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                PAID AT
              </span>
              <span className="font-mono text-xs font-semibold text-slate-700">
                {formatDateTime(challan.paid_at)}
              </span>
            </div>
          )}
        </div>

        {/* Vehicle & Owner Details */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 text-xs border-b border-slate-100 pb-6">
          <div>
            <span className="text-slate-400 font-medium block">Vehicle Registration</span>
            <span className="font-mono font-bold text-sm text-navy-900 block mt-0.5">
              {challan.plate_no}
            </span>
          </div>
          <div>
            <span className="text-slate-400 font-medium block">Owner Full Name</span>
            <span className="font-bold text-sm text-slate-900 block mt-0.5">
              {challan.owner_name}
            </span>
          </div>
          <div>
            <span className="text-slate-400 font-medium block">Contact Number</span>
            <span className="font-mono font-bold text-sm text-slate-900 block mt-0.5">
              {challan.owner_phone}
            </span>
          </div>
          <div>
            <span className="text-slate-400 font-medium block">Vehicle Classification</span>
            <span className="font-semibold text-slate-800 block mt-0.5">
              {challan.vehicle_type} {challan.vehicle_model ? `(${challan.vehicle_model})` : ''}
            </span>
          </div>
          <div>
            <span className="text-slate-400 font-medium block">Issuance Date & Time</span>
            <span className="font-semibold text-slate-800 block mt-0.5">
              {formatDateTime(challan.issued_at)}
            </span>
          </div>
          <div>
            <span className="text-slate-400 font-medium block">Issuing Officer</span>
            <span className="font-semibold text-slate-800 block mt-0.5">
              {challan.officer_name} ({challan.officer_badge || 'Enforcement'})
            </span>
          </div>
        </div>

        {/* Infraction & Fine Breakdown Table */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Recorded Traffic Infraction
          </h3>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                <th className="py-2">Description</th>
                <th className="py-2">Location</th>
                <th className="py-2 text-right">Fine Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3 font-bold text-slate-900">{challan.violation_type}</td>
                <td className="py-3 text-slate-600">{challan.location}</td>
                <td className="py-3 text-right font-mono font-bold text-sm text-slate-900">
                  {formatINR(challan.total_amount)}
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-900 font-bold">
                <td colSpan={2} className="py-3 text-right uppercase tracking-wider text-slate-700">
                  Total Assessment:
                </td>
                <td className="py-3 text-right font-mono text-base text-navy-900">
                  {formatINR(challan.total_amount)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* QR Verification Block & Legal Footer */}
        <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-6 text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            {/* CSS / SVG QR-like Pattern Block with Verification Code */}
            <div className="w-16 h-16 bg-slate-900 p-1.5 rounded-lg flex flex-col justify-between shrink-0 shadow-xs">
              <div className="grid grid-cols-4 gap-0.5 h-full w-full">
                {Array.from({ length: 16 }).map((_, i) => (
                  <div
                    key={i}
                    className={`rounded-[1px] ${
                      i % 3 === 0 || i === 0 || i === 15 ? 'bg-amber-400' : 'bg-white'
                    }`}
                  />
                ))}
              </div>
            </div>
            <div>
              <span className="font-bold text-slate-700 block">DIGITAL AUDIT VERIFICATION</span>
              <span className="font-mono text-[10px] text-slate-400 block truncate max-w-xs">
                {challan.challan_no}
              </span>
              <span className="text-[10px] text-slate-400">Scan code / verify at official portal</span>
            </div>
          </div>

          <div className="text-right space-y-0.5">
            <p className="font-semibold text-slate-700">MUNICIPAL TRAFFIC POLICE</p>
            <p className="text-[10px] text-slate-400">Computer generated official record.</p>
            <p className="text-[10px] text-slate-400">No physical signature required.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

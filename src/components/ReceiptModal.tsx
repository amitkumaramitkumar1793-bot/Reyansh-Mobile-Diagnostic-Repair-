import { Printer, X } from 'lucide-react';
import {
  SHOP_ADDRESS,
  SHOP_HOURS,
  SHOP_LOGO,
  SHOP_NAME,
  SHOP_OWNER,
  SHOP_PHONE,
  STATUS_META,
  type RepairTicket,
} from '../lib/types';
import { formatCurrency, formatDateTime } from '../lib/validation';

interface ReceiptModalProps {
  ticket: RepairTicket | null;
  onClose: () => void;
}

export function ReceiptModal({ ticket, onClose }: ReceiptModalProps) {
  if (!ticket) return null;

  const amount = ticket.finalCost > 0 ? ticket.finalCost : ticket.estimatedCost;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg shadow-lg overflow-hidden">
        <div className="no-print flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">Repair Job Slip</h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-md flex items-center justify-center text-slate-500 hover:bg-slate-100"
              aria-label="Close receipt"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5 text-sm">
          <div className="flex items-start justify-between border-b border-slate-200 pb-4">
            <div className="flex items-start gap-3">
              <img
                src={SHOP_LOGO}
                alt={`${SHOP_NAME} logo`}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-lg object-cover shrink-0 mt-0.5"
              />
              <div>
                <h2 className="text-lg font-bold text-slate-900 leading-snug max-w-[230px]">{SHOP_NAME}</h2>
                <p className="text-xs text-slate-600 mt-1">Owner: {SHOP_OWNER}</p>
                {SHOP_ADDRESS ? (
                  <p className="text-xs text-slate-500 mt-0.5 max-w-[230px]">{SHOP_ADDRESS}</p>
                ) : null}
                <p className="text-xs text-slate-500 font-mono mt-0.5 tabular-nums">{SHOP_PHONE}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Job ID</p>
              <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">{ticket.jobId}</p>
              <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                {formatDateTime(ticket.createdAt)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-slate-500">Customer</p>
              <p className="font-semibold text-slate-900 mt-0.5">{ticket.customerName}</p>
              <p className="text-xs font-mono text-slate-600 tabular-nums">{ticket.phone}</p>
              {ticket.serviceType === 'home' && ticket.address && (
                <p className="text-xs text-slate-500 mt-1">
                  {ticket.address} {ticket.pincode}
                </p>
              )}
            </div>
            <div>
              <p className="text-xs text-slate-500">Device</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {ticket.deviceBrand} {ticket.deviceModel}
              </p>
              {ticket.imeiLast4 && (
                <p className="text-xs font-mono text-slate-600">IMEI: •••• {ticket.imeiLast4}</p>
              )}
              <p className="text-xs text-slate-500 mt-0.5">
                {ticket.serviceType === 'home' ? 'Home Service' : 'Shop Walk-in'}
              </p>
            </div>
          </div>

          <div className="border-t border-b border-slate-200 py-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-600">Service Category</span>
              <span className="font-medium text-slate-900">{ticket.issueCategory}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Status</span>
              <span className="font-medium text-slate-900">{STATUS_META[ticket.status].label}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Technician</span>
              <span className="text-slate-900">{ticket.technicianName || 'Pending'}</span>
            </div>
            <div>
              <span className="text-slate-600 block">Issue Description</span>
              <p className="text-slate-800 text-xs mt-1">{ticket.issueDetails}</p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <div>
              <p className="text-xs text-slate-500">
                Payment: {ticket.paymentStatus === 'paid' ? 'Paid' : 'Pending'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Service Warranty: {ticket.warrantyDays} days
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">
                {ticket.finalCost > 0 ? 'Total Bill' : 'Estimated Cost'}
              </p>
              <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {amount > 0 ? formatCurrency(amount) : 'TBD'}
              </p>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 pt-3 border-t border-slate-100 text-center">
            Track live status anytime using Job ID {ticket.jobId} · {SHOP_HOURS}
          </p>
        </div>
      </div>
    </div>
  );
}

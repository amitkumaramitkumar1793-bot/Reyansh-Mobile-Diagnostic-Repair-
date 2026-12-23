import { Check, XCircle } from 'lucide-react';
import { REPAIR_STATUS_ORDER, STATUS_META, type RepairStatus, type ServiceType } from '../lib/types';

interface StatusTimelineProps {
  status: RepairStatus;
  serviceType: ServiceType;
}

export function StatusTimeline({ status, serviceType }: StatusTimelineProps) {
  if (status === 'cancelled') {
    return (
      <div className="flex items-center gap-3 p-4 rounded-lg bg-red-50 border border-red-200">
        <XCircle className="w-5 h-5 text-red-600 shrink-0" />
        <div>
          <p className="text-sm font-semibold text-red-800">Repair Cancelled</p>
          <p className="text-xs text-red-700 mt-0.5">
            This job is no longer active. You can book a fresh request anytime.
          </p>
        </div>
      </div>
    );
  }

  const currentIndex = REPAIR_STATUS_ORDER.indexOf(status);

  return (
    <div>
      {/* Desktop horizontal stepper */}
      <div className="hidden md:grid grid-cols-6 gap-2">
        {REPAIR_STATUS_ORDER.map((step, index) => {
          const isCompleted = index < currentIndex;
          const isCurrent = index === currentIndex;
          const meta = STATUS_META[step];
          const label =
            step === 'picked_up'
              ? serviceType === 'home'
                ? 'Tech Assigned'
                : 'Received'
              : meta.label;

          return (
            <div key={step} className="relative flex flex-col">
              <div className="flex items-center mb-2">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 transition-colors ${
                    isCompleted
                      ? 'bg-emerald-600 text-white'
                      : isCurrent
                      ? 'bg-blue-700 text-white ring-4 ring-blue-100'
                      : 'bg-slate-100 text-slate-500 border border-slate-200'
                  }`}
                >
                  {isCompleted ? <Check className="w-3.5 h-3.5" /> : index + 1}
                </div>
                {index < REPAIR_STATUS_ORDER.length - 1 && (
                  <div
                    className={`h-0.5 flex-1 ml-2 ${
                      isCompleted ? 'bg-emerald-500' : 'bg-slate-200'
                    }`}
                  />
                )}
              </div>
              <p
                className={`text-xs font-semibold leading-snug ${
                  isCurrent
                    ? 'text-blue-800'
                    : isCompleted
                    ? 'text-emerald-800'
                    : 'text-slate-500'
                }`}
              >
                {label}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug pr-2">
                {meta.hint}
              </p>
            </div>
          );
        })}
      </div>

      {/* Mobile vertical stepper */}
      <div className="md:hidden space-y-3">
        {REPAIR_STATUS_ORDER.map((step, index) => {
          const isCompleted = index < currentIndex;
          const isCurrent = index === currentIndex;
          const meta = STATUS_META[step];
          const label =
            step === 'picked_up'
              ? serviceType === 'home'
                ? 'Tech Assigned'
                : 'Received'
              : meta.label;

          return (
            <div key={step} className="flex items-start gap-3">
              <div className="flex flex-col items-center">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                    isCompleted
                      ? 'bg-emerald-600 text-white'
                      : isCurrent
                      ? 'bg-blue-700 text-white ring-4 ring-blue-100'
                      : 'bg-slate-100 text-slate-500 border border-slate-200'
                  }`}
                >
                  {isCompleted ? <Check className="w-3.5 h-3.5" /> : index + 1}
                </div>
                {index < REPAIR_STATUS_ORDER.length - 1 && (
                  <div
                    className={`w-0.5 h-5 mt-1 ${
                      isCompleted ? 'bg-emerald-500' : 'bg-slate-200'
                    }`}
                  />
                )}
              </div>
              <div className="pb-1">
                <p
                  className={`text-sm font-semibold leading-tight ${
                    isCurrent
                      ? 'text-blue-800'
                      : isCompleted
                      ? 'text-emerald-800'
                      : 'text-slate-500'
                  }`}
                >
                  {label}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">{meta.hint}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

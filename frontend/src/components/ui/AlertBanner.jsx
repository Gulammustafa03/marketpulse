import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export function AlertBanner({ type = 'error', message, onClose }) {
  if (!message) return null;

  const isSuccess = type === 'success';
  return (
    <div
      role="alert"
      className={`flex items-start justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs ${
        isSuccess
          ? 'border-[#BBE2DA] bg-[#E6F4F1] text-[#0F766E]'
          : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
      }`}
    >
      <div className="flex items-start gap-2">
        {isSuccess ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        ) : (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        )}
        <span className="leading-relaxed">{message}</span>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="rounded p-0.5 opacity-70 hover:opacity-100"
          aria-label="Dismiss alert"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

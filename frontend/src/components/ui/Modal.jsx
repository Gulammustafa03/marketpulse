import { X } from 'lucide-react';

export function Modal({ open, title, subtitle, onClose, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
      <div
        className={`w-full ${maxWidth} rounded-2xl border border-[#E4E1D8] bg-white shadow-xl`}
        role="dialog"
        aria-modal="true"
      >
        <header className="flex items-start justify-between border-b border-[#EFECE4] px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-[#111318]">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-[#5B616E]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#5B616E] hover:bg-[#F0EEE8] hover:text-[#111318]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

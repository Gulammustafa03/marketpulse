export function FormField({ label, error, hint, required = false, children }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-xs font-medium text-[#111318]">
          {label}
          {required && <span className="ml-0.5 text-[#B47B2B]">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-[11px] text-[#5B616E]">{hint}</p>}
      {error && <p className="text-[11px] font-medium text-[#B91C1C]">{error}</p>}
    </div>
  );
}

export const inputBaseClass =
  'w-full rounded-lg border border-[#E4E1D8] bg-white px-3 py-2 text-sm text-[#111318] placeholder-[#8E94A0] transition-colors focus:border-[#B47B2B] focus:outline-none focus:ring-2 focus:ring-[#B47B2B]/15 disabled:bg-[#F7F6F2] disabled:text-[#5B616E]';

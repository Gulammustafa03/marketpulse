const TONE_CLASSES = {
  neutral: 'bg-[#F0EEE8] text-[#3F4450] border-[#E4E1D8]',
  gold: 'bg-[#F7EFE2] text-[#8E5D1A] border-[#E8D5B5]',
  emerald: 'bg-[#E6F4F1] text-[#0F766E] border-[#BBE2DA]',
  amber: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
  crimson: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
  ink: 'bg-[#111318] text-white border-[#111318]',
};

export function Badge({ children, tone = 'neutral', mono = false, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
        mono ? 'font-mono tabular-nums' : ''
      } ${TONE_CLASSES[tone] || TONE_CLASSES.neutral} ${className}`}
    >
      {children}
    </span>
  );
}

export function LoadingSpinner({ label = 'Loading intelligence...' }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-8 text-xs font-medium text-[#5B616E]">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#D8D3C5] border-t-[#B47B2B]" />
      <span>{label}</span>
    </div>
  );
}

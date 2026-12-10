export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D8D3C5] bg-[#FAF9F6] px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E1D8] bg-white text-[#B47B2B]">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-[#111318]">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-xs text-[#5B616E]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

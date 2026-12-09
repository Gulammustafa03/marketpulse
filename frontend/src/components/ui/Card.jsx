export function Card({ title, subtitle, action, children, className = '', noPadding = false }) {
  return (
    <section
      className={`rounded-xl border border-[#E4E1D8] bg-white shadow-[0_1px_2px_rgba(17,19,24,0.04)] ${className}`}
    >
      {(title || action) && (
        <header className="flex items-start justify-between gap-4 border-b border-[#EFECE4] px-5 py-4">
          <div>
            {title && <h2 className="text-sm font-semibold tracking-tight text-[#111318]">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-[#5B616E]">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className={noPadding ? '' : 'p-5'}>{children}</div>
    </section>
  );
}

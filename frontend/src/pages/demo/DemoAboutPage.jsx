export function DemoAboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6">
      <div className="space-y-3">
        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B47B2B]">
          About AureliaERP
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-[#111318]">
          Vertical Software Engineered Exclusively for the Jewellery Trade
        </h1>
        <p className="text-sm leading-relaxed text-[#5B616E]">
          Generic ERPs fail jewellery enterprises because they cannot model fractional purity
          conversions, karigar wastage allowances, or piece-level diamond certification. AureliaERP
          was founded in Mumbai to serve manufacturers in SEEPZ, wholesalers in Zaveri Bazaar, and
          multi-city retail brands across India.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ['180+', 'Jewellery Enterprises'],
          ['₹12,000 Cr+', 'Annual GMV Tracked'],
          ['99.95%', 'Inventory Audit Accuracy'],
        ].map(([stat, label]) => (
          <div key={label} className="rounded-xl border border-[#E7E2D6] bg-white p-5">
            <div className="font-mono text-2xl font-bold text-[#111318]">{stat}</div>
            <div className="mt-1 text-xs text-[#5B616E]">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

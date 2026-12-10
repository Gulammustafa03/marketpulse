import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { useAurelia } from './AureliaContext';

export function DemoHomePage() {
  const { selectedCompanyId, sessionId, trackEvent } = useAurelia();

  useEffect(() => {
    if (selectedCompanyId) {
      trackEvent('HOMEPAGE_VISIT', '/erp-demo', { section: 'Hero' });
    }
  }, [selectedCompanyId, sessionId, trackEvent]);

  return (
    <div>
      <section className="atelier-grid-bg border-b border-[#E7E2D6] py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E8D5B5] bg-[#F7EFE2] px-3 py-1 font-mono text-[11px] font-medium text-[#8E5D1A]">
              <Sparkles className="h-3.5 w-3.5" />
              BUILT FOR JEWELLERY MANUFACTURERS, WHOLESALERS &amp; RETAILERS
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-[#111318] sm:text-5xl">
              Precision ERP from Karigar Bench to Flagship Showroom.
            </h1>
            <p className="text-base leading-relaxed text-[#5B616E]">
              Eliminate bullion reconciliation leakage, automate BIS HUID hallmarking compliance,
              and unify multi-store RFID inventory with AureliaERP.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/erp-demo/product"
                className="inline-flex items-center gap-2 rounded-lg bg-[#111318] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#232732]"
              >
                Explore ERP Modules
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/erp-demo/pricing"
                className="inline-flex items-center gap-2 rounded-lg border border-[#D8D3C5] bg-white px-5 py-2.5 text-sm font-medium text-[#111318] hover:bg-[#FAF9F6]"
              >
                View Enterprise Pricing
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Layers,
              title: 'Karigar & Wastage Ledger',
              desc: 'Track gross/net weight, diamond parcel issue/return, and melting loss across workshops.',
            },
            {
              icon: ShieldCheck,
              title: 'BIS HUID & GST Ready',
              desc: 'Generate assay-linked invoices, old-gold exchange notes, and scheme ledgers effortlessly.',
            },
            {
              icon: CheckCircle2,
              title: 'RFID Vault Sync',
              desc: 'Audit 10,000+ tagged ornaments in minutes across showrooms and exhibition safes.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-[#E7E2D6] bg-white p-6 shadow-xs"
              >
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-[#F7EFE2] text-[#B47B2B]">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-semibold text-[#111318]">{item.title}</h2>
                <p className="mt-2 text-xs leading-relaxed text-[#5B616E]">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

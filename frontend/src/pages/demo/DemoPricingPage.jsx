import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useAurelia } from './AureliaContext';

const PLANS = [
  {
    name: 'Atelier',
    price: '₹35,000',
    period: '/month',
    target: 'Single showroom or boutique workshop (up to 50 users)',
    features: ['Inventory & Barcode Billing', 'BIS HUID Compliance', 'Karigar Job-Work Ledger'],
    featured: false,
  },
  {
    name: 'Enterprise',
    price: '₹85,000',
    period: '/month',
    target: 'Multi-branch retailers & mid-sized manufacturers (up to 300 users)',
    features: [
      'Everything in Atelier',
      'RFID Vault Synchronization',
      'Multi-Branch Accounting & GST',
      'Live Bullion Rate Hedging',
    ],
    featured: true,
  },
  {
    name: 'Bullion Group',
    price: 'Custom',
    period: '',
    target: 'Large jewellery conglomerates & diamond exporters',
    features: [
      'Unlimited Entities & Factories',
      'Dedicated Cloud & ERP APIs',
      'Custom BI & Tally / SAP Connectors',
    ],
    featured: false,
  },
];

export function DemoPricingPage() {
  const { selectedCompanyId, sessionId, trackEvent } = useAurelia();

  useEffect(() => {
    if (selectedCompanyId) {
      trackEvent('PRICING_VISIT', '/erp-demo/pricing', { currency: 'INR' });
    }
  }, [selectedCompanyId, sessionId, trackEvent]);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6">
      <div className="text-center">
        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B47B2B]">
          Transparent Licensing
        </span>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#111318]">
          Plans Built to Scale With Your Carat Volume
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={`flex flex-col justify-between rounded-2xl border p-6 ${
              plan.featured
                ? 'border-[#B47B2B] bg-[#111318] text-white shadow-lg'
                : 'border-[#E7E2D6] bg-white text-[#111318]'
            }`}
          >
            <div>
              <div className="text-sm font-semibold">{plan.name}</div>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="font-mono text-3xl font-bold tabular-nums">{plan.price}</span>
                <span className={`text-xs ${plan.featured ? 'text-gray-400' : 'text-[#5B616E]'}`}>
                  {plan.period}
                </span>
              </div>
              <p className={`mt-2 text-xs ${plan.featured ? 'text-gray-300' : 'text-[#5B616E]'}`}>
                {plan.target}
              </p>

              <ul className="mt-6 space-y-2.5 text-xs">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check
                      className={`h-4 w-4 shrink-0 ${
                        plan.featured ? 'text-[#E3BA78]' : 'text-[#0F766E]'
                      }`}
                    />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              to="/erp-demo/contact"
              className={`mt-8 block rounded-lg px-4 py-2.5 text-center text-xs font-semibold ${
                plan.featured
                  ? 'bg-[#B47B2B] text-white hover:bg-[#9D6A23]'
                  : 'bg-[#111318] text-white hover:bg-[#232732]'
              }`}
            >
              Talk to Solutions Team
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Download, FileText } from 'lucide-react';
import { useAurelia } from './AureliaContext';
import { Button } from '../../components/ui/Button';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export function DemoProductPage() {
  const { selectedCompanyId, sessionId, trackEvent } = useAurelia();
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    if (selectedCompanyId) {
      trackEvent('PRODUCT_VISIT', '/erp-demo/product', { product: 'AureliaERP Jewellery Suite' });
    }
  }, [selectedCompanyId, sessionId, trackEvent]);

  const handleBrochureDownload = async () => {
    await trackEvent('BROCHURE_DOWNLOAD', '/erp-demo/product', {
      asset: 'AureliaERP-Jewellery-Suite-Brochure.txt',
    });
    setDownloaded(true);
    window.open(`${API_BASE}/activities/brochure`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6">
      <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[#E7E2D6] bg-white p-8 lg:flex-row lg:items-center">
        <div className="max-w-2xl space-y-3">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#B47B2B]">
            Product Architecture
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-[#111318]">
            AureliaERP Jewellery Operations Suite
          </h1>
          <p className="text-sm leading-relaxed text-[#5B616E]">
            Built specifically for gold, diamond, and studded jewellery workflows—connecting CAD
            design costing, casting trees, karigar job work, and retail omnichannel POS.
          </p>
        </div>

        <div className="shrink-0 space-y-2 rounded-xl border border-[#E8D5B5] bg-[#F7EFE2] p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#8E5D1A]">
            <FileText className="h-4 w-4" />
            2026 Enterprise Product Brochure
          </div>
          <Button variant="gold" onClick={handleBrochureDownload}>
            <Download className="h-4 w-4" />
            Download Brochure
          </Button>
          {downloaded && (
            <div className="flex items-center gap-1 font-mono text-[11px] text-[#0F766E]">
              <Check className="h-3.5 w-3.5" />
              BROCHURE_DOWNLOAD recorded
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {[
          {
            title: 'Manufacturing & Karigar Control',
            points: [
              'Purity-wise metal balance (24K, 22K, 18K, 14K)',
              'Automated making-charge & wastage matrices',
              'Diamond & colour-stone packet lot tracking',
            ],
          },
          {
            title: 'Wholesale & Retail Multi-Branch Sync',
            points: [
              'Live MCX / bullion rate hedge lock-in',
              'RFID tray scanning & showroom transfer approvals',
              'Customer gold savings scheme & advance order tracking',
            ],
          },
        ].map((block) => (
          <div key={block.title} className="rounded-2xl border border-[#E7E2D6] bg-white p-6">
            <h2 className="text-base font-semibold text-[#111318]">{block.title}</h2>
            <ul className="mt-4 space-y-2.5 text-xs text-[#3F4450]">
              {block.points.map((pt) => (
                <li key={pt} className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-[#0F766E]" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        <Link
          to="/erp-demo/contact"
          className="rounded-lg bg-[#111318] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#232732]"
        >
          Request Custom ERP Demo →
        </Link>
      </div>
    </div>
  );
}

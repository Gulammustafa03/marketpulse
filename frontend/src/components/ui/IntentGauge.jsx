import { Badge } from './Badge';

export function getIntentTier(score = 0) {
  if (score >= 70) return { label: 'High Intent', tone: 'emerald', bar: 'bg-[#0F766E]' };
  if (score >= 40) return { label: 'Medium Intent', tone: 'gold', bar: 'bg-[#B47B2B]' };
  return { label: 'Low Intent', tone: 'neutral', bar: 'bg-[#8E94A0]' };
}

/**
 * Segmented 10-block buying intent gauge (0-100) tailored for B2B account telemetry.
 */
export function IntentGauge({ score = 0, showLabel = true, compact = false }) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const filledSegments = Math.round(clamped / 10);
  const tier = getIntentTier(clamped);

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-0.5" aria-label={`Intent score ${clamped} out of 100`}>
        {Array.from({ length: 10 }).map((_, idx) => (
          <span
            key={idx}
            className={`rounded-[2px] transition-colors ${compact ? 'h-3 w-1.5' : 'h-3.5 w-2'} ${
              idx < filledSegments ? tier.bar : 'bg-[#EAE7DE]'
            }`}
          />
        ))}
      </div>
      <span className="font-mono text-xs font-semibold tabular-nums text-[#111318]">{clamped}</span>
      {showLabel && (
        <Badge tone={tier.tone} className="hidden sm:inline-flex">
          {tier.label}
        </Badge>
      )}
    </div>
  );
}

import { useState } from 'react';
import { Copy, Check, Download } from 'lucide-react';
import type { LunarSnapshot, VenusianRecommendation } from '../types';
import { formatUtcTimeToZones } from '../lib/celestial';
import { TikTokPreview } from './TikTokPreview';

interface RecommendationOutputProps {
  recommendation: VenusianRecommendation;
  videoAudio: string;
  lunar: LunarSnapshot | null;
  imageKey: 'smoke' | 'sunrise' | 'moon';
  onChangeImageKey: (key: 'smoke' | 'sunrise' | 'moon') => void;
  isExampleReference?: boolean;
}

const HASHTAG_ROLES = ['Broad', 'Niche', 'Niche', 'Sound / Trend', 'Brand'];

export function RecommendationOutput({
  recommendation,
  videoAudio,
  lunar,
  imageKey,
  onChangeImageKey,
  isExampleReference = false,
}: RecommendationOutputProps) {
  const [activeTab, setActiveTab] = useState<'strategy' | 'preview' | 'json'>('strategy');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const timeZones = formatUtcTimeToZones(recommendation.optimal_post_time_utc);
  const captionLength = recommendation.recommended_caption.length;
  const underLimit = captionLength <= 150;

  const formattedJson = JSON.stringify(
    {
      recommended_caption: recommendation.recommended_caption,
      hashtags: recommendation.hashtags,
      visual_hook_suggestion: recommendation.visual_hook_suggestion,
      optimal_post_time_utc: recommendation.optimal_post_time_utc,
      engagement_tactic: recommendation.engagement_tactic,
    },
    null,
    2,
  );

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  }

  function handleDownloadJson() {
    const blob = new Blob([formattedJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `venusian-plan-${lunar?.date ?? 'output'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="animate-reveal flex flex-col">
      {/* Top Output Segmented Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 pb-5">
        <div
          role="tablist"
          aria-label="Output view"
          className="inline-flex items-center gap-1 rounded-lg border border-white/8 bg-[#0E111A] p-1"
        >
          {(['strategy', 'preview', 'json'] as const).map((tab) => (
            <button
              key={tab}
              role="tab"
              aria-selected={activeTab === tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-medium capitalize transition-colors ${
                activeTab === tab
                  ? 'bg-[#D9B77A] text-[#0B0D14]'
                  : 'text-[#98A1B3] hover:text-[#F2EFE9]'
              }`}
            >
              {tab === 'json' ? 'Raw JSON' : tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {isExampleReference && (
            <span className="text-xs text-[#98A1B3]">Reference Example</span>
          )}
          <button
            type="button"
            onClick={() => copyText('full', formattedJson)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/12 px-3 py-1.5 text-xs font-medium text-[#F2EFE9] transition-colors hover:border-[#D9B77A]/50 hover:text-[#D9B77A]"
          >
            {copiedKey === 'full' ? <Check className="h-3.5 w-3.5 text-[#D9B77A]" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedKey === 'full' ? 'Copied JSON' : 'Copy JSON'}
          </button>
        </div>
      </div>

      {/* Strategy Tab */}
      {activeTab === 'strategy' && (
        <div className="divide-y divide-white/8">
          {/* 01. Optimal Posting Window */}
          <div className="py-6">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <p className="text-xs font-medium tracking-wide text-[#98A1B3]">
                  01. Optimal Post Time (UTC)
                </p>
                <div className="mt-2 flex items-baseline gap-3">
                  <span className="font-mono text-4xl font-medium tracking-tight text-[#F2EFE9] tabular-nums">
                    {timeZones.utc}
                  </span>
                  <span className="font-mono text-xs text-[#98A1B3]">UTC</span>
                </div>
              </div>
              <div className="text-left sm:text-right">
                <p className="font-mono text-sm text-[#E2DDD4] tabular-nums">
                  {timeZones.est}
                </p>
                <p className="mt-0.5 font-mono text-xs text-[#98A1B3] tabular-nums">
                  {timeZones.local} {timeZones.localZoneName} · {timeZones.windowNote}
                </p>
              </div>
            </div>
          </div>

          {/* 02. Recommended Caption */}
          <div className="py-6">
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs font-medium tracking-wide text-[#98A1B3]">
                02. Recommended Caption
              </p>
              <div className="flex items-center gap-3">
                <span
                  className={`font-mono text-xs tabular-nums ${
                    underLimit ? 'text-[#98A1B3]' : 'text-[#C89B8F]'
                  }`}
                >
                  {captionLength} / 150 chars
                </span>
                <button
                  type="button"
                  onClick={() => copyText('caption', recommendation.recommended_caption)}
                  className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-medium text-[#D9B77A] transition-colors hover:text-[#F0D9AD]"
                >
                  {copiedKey === 'caption' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === 'caption' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
            <p className="mt-3 font-display text-2xl leading-snug text-[#F2EFE9]">
              {recommendation.recommended_caption}
            </p>
          </div>

          {/* 03. Visual Hook Suggestion */}
          <div className="py-6">
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs font-medium tracking-wide text-[#98A1B3]">
                03. Visual Hook (First 3 Seconds)
              </p>
              <button
                type="button"
                onClick={() => copyText('hook', recommendation.visual_hook_suggestion)}
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-medium text-[#D9B77A] transition-colors hover:text-[#F0D9AD]"
              >
                {copiedKey === 'hook' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === 'hook' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="mt-3 text-[15px] leading-relaxed text-[#E2DDD4]">
              {recommendation.visual_hook_suggestion}
            </p>
          </div>

          {/* 04. Hashtag Selection (Exact 5, unboxed inline structure) */}
          <div className="py-6">
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs font-medium tracking-wide text-[#98A1B3]">
                04. Hashtag Selection (5 Required)
              </p>
              <button
                type="button"
                onClick={() => copyText('hashtags', recommendation.hashtags.join(' '))}
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-medium text-[#D9B77A] transition-colors hover:text-[#F0D9AD]"
              >
                {copiedKey === 'hashtags' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === 'hashtags' ? 'Copied all' : 'Copy all'}
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
              {recommendation.hashtags.map((tag, idx) => (
                <div
                  key={`${tag}-${idx}`}
                  className="flex items-baseline justify-between gap-3 border-b border-white/6 pb-2"
                >
                  <span
                    className={`font-mono text-sm ${
                      idx === 4 ? 'text-[#D9B77A]' : 'text-[#F2EFE9]'
                    }`}
                  >
                    {tag}
                  </span>
                  <span className="shrink-0 text-xs text-[#98A1B3]">
                    {HASHTAG_ROLES[idx] ?? 'Niche'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 05. Engagement Tactic */}
          <div className="py-6 pb-2">
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs font-medium tracking-wide text-[#98A1B3]">
                05. Pinned Comment & Engagement Tactic
              </p>
              <button
                type="button"
                onClick={() => copyText('tactic', recommendation.engagement_tactic)}
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-medium text-[#D9B77A] transition-colors hover:text-[#F0D9AD]"
              >
                {copiedKey === 'tactic' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === 'tactic' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="mt-3 text-[15px] leading-relaxed text-[#E2DDD4]">
              {recommendation.engagement_tactic}
            </p>
          </div>
        </div>
      )}

      {/* TikTok Preview Tab */}
      {activeTab === 'preview' && (
        <div className="pt-6">
          <TikTokPreview
            recommendation={recommendation}
            videoAudio={videoAudio}
            imageKey={imageKey}
            onChangeImageKey={onChangeImageKey}
          />
        </div>
      )}

      {/* Raw JSON Tab */}
      {activeTab === 'json' && (
        <div className="pt-6">
          <div className="flex items-center justify-between gap-4 pb-3">
            <p className="text-xs text-[#98A1B3]">Strict Venusian Algorithm JSON schema</p>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 text-xs font-medium text-[#D9B77A] transition-colors hover:text-[#F0D9AD]"
            >
              <Download className="h-3.5 w-3.5" />
              Download JSON
            </button>
          </div>
          <pre className="overflow-x-auto rounded-xl border border-white/8 bg-[#090B11] p-5 font-mono text-[13px] leading-relaxed text-[#E6DFD2]">
            {formattedJson}
          </pre>
        </div>
      )}
    </div>
  );
}

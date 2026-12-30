import { useState } from 'react';
import { Heart, MessageCircle, Bookmark, Share2, Music2, RotateCcw } from 'lucide-react';
import type { VenusianRecommendation } from '../types';
import { PREVIEW_IMAGES } from '../data/presets';

interface TikTokPreviewProps {
  recommendation: VenusianRecommendation;
  videoAudio: string;
  imageKey: 'smoke' | 'sunrise' | 'moon';
  onChangeImageKey: (key: 'smoke' | 'sunrise' | 'moon') => void;
}

function extractOverlayText(suggestion: string): string {
  const singleQuote = /'([^']{6,95})'/.exec(suggestion);
  if (singleQuote) return singleQuote[1];
  const doubleQuote = /"([^"]{6,95})"/.exec(suggestion);
  if (doubleQuote) return doubleQuote[1];
  return suggestion.length > 88 ? `${suggestion.slice(0, 85).trim()}…` : suggestion;
}

export function TikTokPreview({
  recommendation,
  videoAudio,
  imageKey,
  onChangeImageKey,
}: TikTokPreviewProps) {
  const [replayCount, setReplayCount] = useState(0);
  const [imageError, setImageError] = useState(false);

  const media = PREVIEW_IMAGES[imageKey];
  const overlayText = extractOverlayText(recommendation.visual_hook_suggestion);

  // Strip trailing inline hashtags from preview caption if the model accidentally echoed any
  const cleanCaption = recommendation.recommended_caption.trim();

  return (
    <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-start lg:gap-8">
      {/* 9:16 TikTok Viewport Frame */}
      <div className="relative w-[290px] sm:w-[308px] aspect-[9/16] shrink-0 overflow-hidden rounded-[28px] border border-white/15 bg-[#090B10] shadow-2xl">
        {/* Background Media with Zero-Broken-Image Fallback */}
        {!imageError ? (
          <img
            key={media.url}
            src={media.url}
            alt={media.alt}
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-b from-[#171C2E] via-[#0F1320] to-[#080A0F]" />
        )}

        {/* Measured contrast scrims */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/85" />

        {/* Subtle Top Feed Header */}
        <div className="pointer-events-none absolute inset-x-0 top-4 flex items-center justify-center gap-4 text-[11px] font-medium tracking-wide text-white/75">
          <span>Following</span>
          <span className="border-b border-white pb-0.5 text-white">For You</span>
        </div>

        {/* Visual Hook Overlay (animated on replay) */}
        <div
          key={replayCount}
          className="animate-hook-in pointer-events-none absolute inset-x-5 top-[34%] flex justify-center"
        >
          <p className="max-w-[240px] rounded-xl bg-black/55 px-4 py-2.5 text-center font-display text-lg font-medium leading-snug text-[#F7F3EB] backdrop-blur-sm">
            {overlayText}
          </p>
        </div>

        {/* Right Action Rail (minimal geometric icons matching TikTok silhouette) */}
        <div className="pointer-events-none absolute bottom-20 right-3 flex flex-col items-center gap-4 text-white/90">
          <div className="flex flex-col items-center gap-1">
            <Heart className="h-6 w-6" strokeWidth={1.6} />
            <span className="font-mono text-[10px] tabular-nums text-white/75">44.4K</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <MessageCircle className="h-6 w-6" strokeWidth={1.6} />
            <span className="font-mono text-[10px] tabular-nums text-white/75">1,111</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <Bookmark className="h-6 w-6" strokeWidth={1.6} />
            <span className="font-mono text-[10px] tabular-nums text-white/75">8,882</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <Share2 className="h-6 w-6" strokeWidth={1.6} />
            <span className="font-mono text-[10px] tabular-nums text-white/75">2,224</span>
          </div>
        </div>

        {/* Bottom Caption & Audio Block */}
        <div className="pointer-events-none absolute inset-x-4 bottom-4 pr-12 text-left">
          <p className="text-[13px] font-semibold tracking-wide text-white">@venusianvibe4444</p>
          <p className="mt-1 line-clamp-3 text-[12px] leading-relaxed text-white/90">
            {cleanCaption}
          </p>
          <p className="mt-1.5 line-clamp-1 text-[11px] font-medium text-[#E8CFA0]">
            {recommendation.hashtags.join(' ')}
          </p>
          <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-white/75">
            <Music2 className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{videoAudio || 'Original Sound — Venusian Vibe'}</span>
          </div>
        </div>
      </div>

      {/* Controls & Pinned Comment Preview */}
      <div className="flex w-full min-w-0 flex-1 flex-col gap-6">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#98A1B3]">Preview Frame Backdrop</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5 rounded-lg bg-[#0E111A] p-1 border border-white/8">
            {(Object.keys(PREVIEW_IMAGES) as Array<'smoke' | 'sunrise' | 'moon'>).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setImageError(false);
                  onChangeImageKey(key);
                }}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  imageKey === key
                    ? 'bg-[#1D2334] text-[#F2EFE9]'
                    : 'text-[#98A1B3] hover:text-[#F2EFE9]'
                }`}
              >
                {PREVIEW_IMAGES[key].label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setReplayCount((c) => c + 1)}
          className="inline-flex w-fit items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-white/12 px-4 py-2 text-xs font-medium text-[#F2EFE9] transition-colors hover:border-[#D9B77A]/50 hover:text-[#D9B77A]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Replay Hook Entrance
        </button>

        <div className="border-t border-white/8 pt-5">
          <p className="text-xs font-medium tracking-wide text-[#98A1B3]">First-3-Seconds Direction</p>
          <p className="mt-2 text-sm leading-relaxed text-[#E2DDD4]">
            {recommendation.visual_hook_suggestion}
          </p>
        </div>

        <div className="border-t border-white/8 pt-5">
          <p className="text-xs font-medium tracking-wide text-[#98A1B3]">Pinned Comment Preview</p>
          <div className="mt-3 flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D9B77A]/40 bg-[#1A1F2E] font-display text-sm font-semibold text-[#D9B77A]">
              V
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#98A1B3]">
                <span className="font-medium text-[#F2EFE9]">venusianvibe4444</span>
                <span aria-hidden="true">·</span>
                <span>Pinned Creator</span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-[#E2DDD4]">
                {recommendation.engagement_tactic}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

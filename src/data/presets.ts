import type { StarterPreset } from '../types';

export const HERO_IMAGE_URL = '/src/assets/images/hero_venusian_sky_1798565793038.jpg';

export const PREVIEW_IMAGES: Record<'smoke' | 'sunrise' | 'moon', { url: string; label: string; alt: string }> = {
  smoke: {
    url: '/src/assets/images/preview_nebula_smoke_1798565793113.jpg',
    label: 'Incense Smoke',
    alt: 'Slow-motion pale incense smoke drifting against a deep indigo-obsidian backdrop',
  },
  sunrise: {
    url: '/src/assets/images/preview_sunrise_peak_1798565793276.jpg',
    label: 'Mountain Sunrise',
    alt: 'Golden champagne sunrise breaking over misty dark mountain ridges',
  },
  moon: {
    url: '/src/assets/images/preview_moon_water_1798565793291.jpg',
    label: 'Full Moon Water',
    alt: 'Silver full moon reflecting across dark still ocean water',
  },
};

export const STARTER_PRESETS: StarterPreset[] = [
  {
    id: 'sunrise-528',
    label: '528Hz Sunrise',
    frequencyLabel: '528Hz Heart Frequency',
    previewImageKey: 'sunrise',
    input: {
      video_audio: '528Hz love frequency with bird chirps',
      visuals: 'Sunrise over a mountain range',
      current_date: '2026-05-20',
      previous_performance: 'High share rate',
    },
    exampleOutput: {
      recommended_caption:
        'The universe is whispering love to you today. 🌅✨ Listen closely. #LoveFrequency #MorningVibes #VenusianVibe #528Hz #SoulAlignment',
      hashtags: ['#SpiritualAwakening', '#528Hz', '#MorningMantra', '#VenusianVibe', '#CosmicLove'],
      visual_hook_suggestion: "Add text overlay at 0:02: 'This frequency heals your heart chakra.'",
      optimal_post_time_utc: '07:30',
      engagement_tactic:
        "Pin a comment asking: 'What color do you see when you close your eyes? 👁️✨'",
    },
  },
  {
    id: 'incense-432',
    label: '432Hz Incense',
    frequencyLabel: '432Hz Ambient Drift',
    previewImageKey: 'smoke',
    input: {
      video_audio: '432Hz ambient pad with reverse whispers',
      visuals: 'Deep indigo twilight with slow-motion incense smoke rising from ceramic burner',
      current_date: '2026-11-11',
      previous_performance: 'Avg watch time: 60%, high saves on angel number overlays',
    },
  },
  {
    id: 'fullmoon-444',
    label: '444Hz Full Moon',
    frequencyLabel: '444Hz Singing Bowl',
    previewImageKey: 'moon',
    input: {
      video_audio: '444Hz crystal singing bowl resonance with soft ocean tide',
      visuals: 'Still midnight ocean with full moon reflection shimmering in center frame',
      current_date: '2026-12-24',
      previous_performance: 'Strong comment threads when viewers claim 444 or 222',
    },
  },
];

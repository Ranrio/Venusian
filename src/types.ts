export interface VenusianInput {
  video_audio: string;
  visuals: string;
  current_date: string;
  previous_performance: string;
}

export interface VenusianRecommendation {
  recommended_caption: string;
  hashtags: [string, string, string, string, string];
  visual_hook_suggestion: string;
  optimal_post_time_utc: string;
  engagement_tactic: string;
}

export interface CelestialEvent {
  date: string;
  title: string;
  type: 'lunar' | 'retrograde' | 'solar' | 'portal' | 'eclipse';
  note: string;
}

export interface LunarSnapshot {
  date: string;
  phaseName: string;
  illumination: number; // 0 to 100
  ageDays: number; // 0 to 29.53
  waxing: boolean;
  angle: number; // 0 to 360 degrees
  nearbyEvents: CelestialEvent[];
  exactEvent: CelestialEvent | null;
}

export interface ArchiveEntry {
  id: string;
  createdAt: string;
  input: VenusianInput;
  recommendation: VenusianRecommendation;
  lunar: LunarSnapshot;
  previewImageKey?: 'smoke' | 'sunrise' | 'moon';
}

export interface StarterPreset {
  id: string;
  label: string;
  frequencyLabel: string;
  previewImageKey: 'smoke' | 'sunrise' | 'moon';
  input: VenusianInput;
  exampleOutput?: VenusianRecommendation;
}

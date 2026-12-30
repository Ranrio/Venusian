import { useEffect, useMemo, useState } from 'react';
import { Loader2, ArrowRight, RotateCcw } from 'lucide-react';
import type { ArchiveEntry, LunarSnapshot, VenusianInput, VenusianRecommendation } from './types';
import { HERO_IMAGE_URL, STARTER_PRESETS } from './data/presets';
import { computeLunarSnapshot, formatDisplayDate } from './lib/celestial';
import { MoonGlyph } from './components/MoonGlyph';
import { RecommendationOutput } from './components/RecommendationOutput';
import { CelestialStrip } from './components/CelestialStrip';
import { ArchiveSection } from './components/ArchiveSection';
import { RulesSection } from './components/RulesSection';
import { TikTokConnectPanel } from './components/TikTokConnectPanel';

const STORAGE_KEY = 'venusian_algorithm_archive_v1';

function loadArchiveFromStorage(): ArchiveEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const initialPreset = STARTER_PRESETS[0];

  const [inputMode, setInputMode] = useState<'form' | 'json'>('form');
  const [formInput, setFormInput] = useState<VenusianInput>(initialPreset.input);
  const [rawJsonInput, setRawJsonInput] = useState<string>(() =>
    JSON.stringify(initialPreset.input, null, 2),
  );
  const [jsonInputError, setJsonInputError] = useState<string | null>(null);
  const [previewImageKey, setPreviewImageKey] = useState<'smoke' | 'sunrise' | 'moon'>(
    initialPreset.previewImageKey,
  );

  const [recommendation, setRecommendation] = useState<VenusianRecommendation | null>(
    initialPreset.exampleOutput ?? null,
  );
  const [resultLunar, setResultLunar] = useState<LunarSnapshot | null>(() =>
    computeLunarSnapshot(initialPreset.input.current_date),
  );
  const [isExampleReference, setIsExampleReference] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [heroImageError, setHeroImageError] = useState(false);

  const [archive, setArchive] = useState<ArchiveEntry[]>(loadArchiveFromStorage);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(archive));
    } catch {
      // ignore storage quota errors
    }
  }, [archive]);

  const liveLunar = useMemo(
    () => computeLunarSnapshot(formInput.current_date),
    [formInput.current_date],
  );

  function updateField<K extends keyof VenusianInput>(key: K, value: VenusianInput[K]) {
    setFormInput((prev) => {
      const next = { ...prev, [key]: value };
      setRawJsonInput(JSON.stringify(next, null, 2));
      return next;
    });
    setJsonInputError(null);
  }

  function handlePresetSelect(presetId: string) {
    const preset = STARTER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setFormInput(preset.input);
    setRawJsonInput(JSON.stringify(preset.input, null, 2));
    setPreviewImageKey(preset.previewImageKey);
    setJsonInputError(null);
    setErrorMsg(null);
    if (preset.exampleOutput) {
      setRecommendation(preset.exampleOutput);
      setResultLunar(computeLunarSnapshot(preset.input.current_date));
      setIsExampleReference(true);
    }
  }

  function handleRawJsonChange(value: string) {
    setRawJsonInput(value);
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed === 'object') {
        setFormInput({
          video_audio: typeof parsed.video_audio === 'string' ? parsed.video_audio : '',
          visuals: typeof parsed.visuals === 'string' ? parsed.visuals : '',
          current_date: typeof parsed.current_date === 'string' ? parsed.current_date : formInput.current_date,
          previous_performance:
            typeof parsed.previous_performance === 'string' ? parsed.previous_performance : '',
        });
        setJsonInputError(null);
      }
    } catch {
      setJsonInputError('Enter valid JSON with video_audio, visuals, current_date, and previous_performance.');
    }
  }

  function handleModeSwitch(mode: 'form' | 'json') {
    if (mode === 'json') {
      setRawJsonInput(JSON.stringify(formInput, null, 2));
      setJsonInputError(null);
    }
    setInputMode(mode);
  }

  function scrollToStudio() {
    document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleGenerate(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (inputMode === 'json' && jsonInputError) {
      setErrorMsg('Please fix the JSON formatting before generating.');
      return;
    }

    if (!formInput.video_audio.trim() || !formInput.visuals.trim() || !formInput.current_date.trim()) {
      setErrorMsg('Please complete the video audio, visuals, and date fields.');
      return;
    }

    setErrorMsg(null);
    setIsLoading(true);

    // Choose a matching preview frame automatically based on keywords
    const lowerText = `${formInput.visuals} ${formInput.video_audio}`.toLowerCase();
    if (lowerText.includes('moon') || lowerText.includes('ocean') || lowerText.includes('eclipse')) {
      setPreviewImageKey('moon');
    } else if (lowerText.includes('sunrise') || lowerText.includes('mountain') || lowerText.includes('dawn')) {
      setPreviewImageKey('sunrise');
    } else if (lowerText.includes('smoke') || lowerText.includes('incense') || lowerText.includes('nebula')) {
      setPreviewImageKey('smoke');
    }

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formInput),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMsg(data?.error || 'Could not generate recommendation. Please try again.');
        return;
      }

      const rec: VenusianRecommendation = data.recommendation;
      const lunarSnap: LunarSnapshot = data.lunar ?? computeLunarSnapshot(formInput.current_date);

      setRecommendation(rec);
      setResultLunar(lunarSnap);
      setIsExampleReference(false);

      const matchedKey: 'smoke' | 'sunrise' | 'moon' = lowerText.includes('moon')
        ? 'moon'
        : lowerText.includes('sunrise') || lowerText.includes('mountain')
          ? 'sunrise'
          : 'smoke';

      const newEntry: ArchiveEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        input: { ...formInput },
        recommendation: rec,
        lunar: lunarSnap,
        previewImageKey: matchedKey,
      };
      setArchive((prev) => [newEntry, ...prev].slice(0, 40));
    } catch {
      setErrorMsg('Network error reaching the server. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  function handleSelectCelestialDate(date: string) {
    updateField('current_date', date);
    scrollToStudio();
  }

  function handleLoadArchiveEntry(entry: ArchiveEntry) {
    setFormInput(entry.input);
    setRawJsonInput(JSON.stringify(entry.input, null, 2));
    setRecommendation(entry.recommendation);
    setResultLunar(entry.lunar);
    setIsExampleReference(false);
    if (entry.previewImageKey) {
      setPreviewImageKey(entry.previewImageKey);
    }
    setErrorMsg(null);
    scrollToStudio();
  }

  function handleDeleteArchiveEntry(id: string) {
    setArchive((prev) => prev.filter((item) => item.id !== id));
  }

  function handleResetForm() {
    const todayIso = new Date().toISOString().slice(0, 10);
    const cleared: VenusianInput = {
      video_audio: '',
      visuals: '',
      current_date: todayIso,
      previous_performance: '',
    };
    setFormInput(cleared);
    setRawJsonInput(JSON.stringify(cleared, null, 2));
    setJsonInputError(null);
    setErrorMsg(null);
  }

  return (
    <div className="min-h-screen bg-[#0B0D14] text-[#F2EFE9]">
      {/* Exact 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-white/8 bg-[#0B0D14]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-8 px-6 md:px-10">
          {/* Zone 1: Single-line Wordmark */}
          <a
            href="#top"
            className="whitespace-nowrap shrink-0 font-display text-2xl font-medium tracking-tight text-[#F2EFE9]"
          >
            Venusian Algorithm
          </a>

          {/* Zone 2: 4 Clean Text Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm text-[#98A1B3] md:flex"
          >
            <a
              href="#studio"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#F2EFE9]"
            >
              Studio
            </a>
            <a
              href="#celestial"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#F2EFE9]"
            >
              Celestial
            </a>
            <a
              href="#archive"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#F2EFE9]"
            >
              Archive
            </a>
            <a
              href="#rules"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#F2EFE9]"
            >
              Rules
            </a>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <button
            type="button"
            onClick={scrollToStudio}
            className="whitespace-nowrap shrink-0 rounded-lg bg-[#D9B77A] px-4 py-2 text-xs font-medium text-[#0B0D14] transition-colors hover:bg-[#E5C994]"
          >
            Open Studio
          </button>
        </div>
      </header>

      <main id="top">
        {/* Atmospheric Editorial Hero */}
        <section className="relative flex min-h-[420px] items-center overflow-hidden border-b border-white/8 md:min-h-[470px]">
          {!heroImageError ? (
            <img
              src={HERO_IMAGE_URL}
              alt="Venus shining above a calm twilight ocean horizon"
              referrerPolicy="no-referrer"
              onError={() => setHeroImageError(true)}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#14192A] via-[#0B0D14] to-[#1A1610]" />
          )}

          {/* Measured left-to-right scrim for crisp WCAG AA contrast */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0D14]/92 via-[#0B0D14]/65 to-[#0B0D14]/25" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0D14] via-transparent to-[#0B0D14]/35" />

          <div className="relative mx-auto w-full max-w-[1240px] px-6 py-16 md:px-10 md:py-20">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-wide text-[#D9B77A]">
                For Venusian Vibe 4444 · TikTok Reach Studio
              </p>
              <h1 className="mt-4 font-display text-4xl font-medium leading-[1.08] tracking-tight text-[#F2EFE9] sm:text-5xl md:text-6xl">
                Align every post with the sky and the scroll.
              </h1>
              <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-[#CBD1DE]">
                Transform your audio frequency, visuals, post date, and prior metrics into a ready-to-publish caption, five ordered hashtags, a first-3-seconds hook, UTC timing, and a pinned comment tactic.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={scrollToStudio}
                  className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#D9B77A] px-5 py-2.5 text-sm font-medium text-[#0B0D14] transition-colors hover:bg-[#E5C994]"
                >
                  Create Recommendation
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#celestial"
                  className="whitespace-nowrap shrink-0 text-sm text-[#E2DDD4] underline-offset-4 transition-colors hover:text-[#D9B77A] hover:underline"
                >
                  View celestial calendar
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Main Studio Console — Asymmetric 2-Column Workspace */}
        <section id="studio" className="py-16 md:py-20">
          <div className="mx-auto max-w-[1240px] px-6 md:px-10">
            <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-14">
              {/* Left Column: Input Composer */}
              <div className="lg:col-span-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium tracking-wide text-[#98A1B3]">
                      Input Parameters
                    </p>
                    <h2 className="mt-1 font-display text-3xl font-medium text-[#F2EFE9]">
                      Post Brief
                    </h2>
                  </div>

                  {/* Form vs Raw JSON Toggle */}
                  <div
                    role="tablist"
                    aria-label="Input mode"
                    className="inline-flex items-center gap-1 rounded-lg border border-white/8 bg-[#10141F] p-1"
                  >
                    {(['form', 'json'] as const).map((mode) => (
                      <button
                        key={mode}
                        role="tab"
                        aria-selected={inputMode === mode}
                        type="button"
                        onClick={() => handleModeSwitch(mode)}
                        className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                          inputMode === mode
                            ? 'bg-[#1F2536] text-[#F2EFE9]'
                            : 'text-[#98A1B3] hover:text-[#F2EFE9]'
                        }`}
                      >
                        {mode === 'form' ? 'Form' : 'JSON'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Starter Presets */}
                <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-white/8 py-3 text-xs">
                  <span className="text-[#98A1B3]">Presets:</span>
                  {STARTER_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handlePresetSelect(preset.id)}
                      className="whitespace-nowrap shrink-0 text-[#E2DDD4] underline-offset-4 transition-colors hover:text-[#D9B77A] hover:underline"
                    >
                      {preset.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleResetForm}
                    title="Clear fields"
                    className="ml-auto inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-[#98A1B3] transition-colors hover:text-[#F2EFE9]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                </div>

                <form onSubmit={handleGenerate} className="mt-6 space-y-5">
                  {inputMode === 'form' ? (
                    <>
                      <div>
                        <label
                          htmlFor="video_audio"
                          className="block text-xs font-medium tracking-wide text-[#CBD1DE]"
                        >
                          Video Audio
                        </label>
                        <input
                          id="video_audio"
                          type="text"
                          value={formInput.video_audio}
                          onChange={(e) => updateField('video_audio', e.target.value)}
                          placeholder="e.g., 432Hz ambient pad with reverse whispers"
                          className="mt-2 h-11 w-full rounded-lg border border-white/10 bg-[#10141F] px-3.5 text-sm text-[#F2EFE9] placeholder:text-[#667085] focus:border-[#D9B77A]/70 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="visuals"
                          className="block text-xs font-medium tracking-wide text-[#CBD1DE]"
                        >
                          Visuals Description
                        </label>
                        <textarea
                          id="visuals"
                          rows={3}
                          value={formInput.visuals}
                          onChange={(e) => updateField('visuals', e.target.value)}
                          placeholder="e.g., Purple nebula, slow-motion incense smoke drifting upward"
                          className="mt-2 w-full rounded-lg border border-white/10 bg-[#10141F] px-3.5 py-2.5 text-sm leading-relaxed text-[#F2EFE9] placeholder:text-[#667085] focus:border-[#D9B77A]/70 focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="current_date"
                            className="block text-xs font-medium tracking-wide text-[#CBD1DE]"
                          >
                            Post Date
                          </label>
                          <input
                            id="current_date"
                            type="date"
                            value={formInput.current_date}
                            onChange={(e) => updateField('current_date', e.target.value)}
                            className="mt-2 h-11 w-full rounded-lg border border-white/10 bg-[#10141F] px-3.5 font-mono text-sm text-[#F2EFE9] [color-scheme:dark] focus:border-[#D9B77A]/70 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="previous_performance"
                            className="block text-xs font-medium tracking-wide text-[#CBD1DE]"
                          >
                            Previous Performance
                          </label>
                          <input
                            id="previous_performance"
                            type="text"
                            value={formInput.previous_performance}
                            onChange={(e) => updateField('previous_performance', e.target.value)}
                            placeholder="e.g., Avg watch time: 60%"
                            className="mt-2 h-11 w-full rounded-lg border border-white/10 bg-[#10141F] px-3.5 text-sm text-[#F2EFE9] placeholder:text-[#667085] focus:border-[#D9B77A]/70 focus:outline-none"
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <div>
                      <label
                        htmlFor="raw_json_input"
                        className="block text-xs font-medium tracking-wide text-[#CBD1DE]"
                      >
                        Raw JSON Input
                      </label>
                      <textarea
                        id="raw_json_input"
                        rows={10}
                        spellCheck={false}
                        value={rawJsonInput}
                        onChange={(e) => handleRawJsonChange(e.target.value)}
                        className="mt-2 w-full rounded-lg border border-white/10 bg-[#0D1018] p-4 font-mono text-[13px] leading-relaxed text-[#E6DFD2] focus:border-[#D9B77A]/70 focus:outline-none"
                      />
                      {jsonInputError && (
                        <p className="mt-2 text-xs text-[#C89B8F]">{jsonInputError}</p>
                      )}
                    </div>
                  )}

                  {/* Computed Live Lunar Phase & Celestial Context */}
                  <div className="flex items-center gap-4 border-y border-white/8 py-4">
                    <MoonGlyph
                      illumination={liveLunar.illumination}
                      waxing={liveLunar.waxing}
                      size={42}
                      className="shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F2EFE9]">
                        {liveLunar.phaseName}{' '}
                        <span className="font-mono text-xs font-normal text-[#98A1B3] tabular-nums">
                          · {liveLunar.illumination}% lit
                        </span>
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#98A1B3]">
                        {liveLunar.exactEvent ? (
                          <span className="text-[#D9B77A]">
                            {liveLunar.exactEvent.title} — {liveLunar.exactEvent.note}
                          </span>
                        ) : liveLunar.nearbyEvents.length > 0 ? (
                          <>
                            Near {liveLunar.nearbyEvents[0].title} (
                            {formatDisplayDate(liveLunar.nearbyEvents[0].date)})
                          </>
                        ) : (
                          <>Day {liveLunar.ageDays} of lunar cycle · {formatDisplayDate(liveLunar.date)}</>
                        )}
                      </p>
                    </div>
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-lg border border-[#C89B8F]/35 bg-[#2A191A]/60 px-4 py-3 text-xs leading-relaxed text-[#F2D9D3]"
                    >
                      {errorMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#D9B77A] px-5 text-sm font-medium text-[#0B0D14] transition-colors hover:bg-[#E5C994] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Generating Recommendation…
                      </>
                    ) : (
                      <>
                        Generate Recommendation
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>

                <TikTokConnectPanel
                  onApplyMetrics={(metricsSummary, videoTitle) => {
                    updateField('previous_performance', metricsSummary);
                    if (videoTitle && !formInput.visuals.trim()) {
                      updateField('visuals', videoTitle);
                    }
                  }}
                />
              </div>

              {/* Right Column: Recommendation Output Stage */}
              <div className="rounded-2xl border border-white/8 bg-[#10141F] p-6 sm:p-8 lg:col-span-7">
                {isLoading ? (
                  <div className="animate-pulse space-y-8 py-4">
                    <div className="flex gap-2">
                      <div className="h-8 w-24 rounded-md bg-white/8" />
                      <div className="h-8 w-24 rounded-md bg-white/5" />
                      <div className="h-8 w-24 rounded-md bg-white/5" />
                    </div>
                    <div className="space-y-3 border-t border-white/8 pt-6">
                      <div className="h-3 w-36 rounded bg-white/8" />
                      <div className="h-10 w-40 rounded bg-white/10" />
                    </div>
                    <div className="space-y-3 border-t border-white/8 pt-6">
                      <div className="h-3 w-44 rounded bg-white/8" />
                      <div className="h-6 w-full rounded bg-white/8" />
                      <div className="h-6 w-3/4 rounded bg-white/8" />
                    </div>
                    <div className="space-y-3 border-t border-white/8 pt-6">
                      <div className="h-3 w-40 rounded bg-white/8" />
                      <div className="h-5 w-5/6 rounded bg-white/8" />
                    </div>
                  </div>
                ) : recommendation ? (
                  <RecommendationOutput
                    recommendation={recommendation}
                    videoAudio={formInput.video_audio}
                    lunar={resultLunar}
                    imageKey={previewImageKey}
                    onChangeImageKey={setPreviewImageKey}
                    isExampleReference={isExampleReference}
                  />
                ) : (
                  <div className="flex min-h-[420px] flex-col items-center justify-center py-12 text-center">
                    <MoonGlyph illumination={50} waxing size={48} />
                    <h3 className="mt-5 font-display text-2xl text-[#F2EFE9]">
                      Ready for your next post brief
                    </h3>
                    <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#98A1B3]">
                      Enter your video audio, visuals, date, and metrics on the left, then select Generate Recommendation.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Celestial Almanac Strip */}
        <CelestialStrip
          selectedDate={formInput.current_date}
          onSelectDate={handleSelectCelestialDate}
        />

        {/* Local Archive */}
        <ArchiveSection
          entries={archive}
          onLoadEntry={handleLoadArchiveEntry}
          onDeleteEntry={handleDeleteArchiveEntry}
          onClearAll={() => setArchive([])}
        />

        {/* Algorithm Rules Reference */}
        <RulesSection />
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-white/8 py-10">
        <div className="mx-auto flex max-w-[1240px] flex-col items-start justify-between gap-4 px-6 text-xs text-[#98A1B3] sm:flex-row sm:items-center md:px-10">
          <div className="flex items-center gap-3">
            <span className="font-display text-base text-[#F2EFE9]">
              Venusian Algorithm
            </span>
            <span aria-hidden="true">·</span>
            <span>@venusianvibe4444</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#studio" className="transition-colors hover:text-[#F2EFE9]">
              Studio
            </a>
            <a href="#celestial" className="transition-colors hover:text-[#F2EFE9]">
              Celestial
            </a>
            <a href="#archive" className="transition-colors hover:text-[#F2EFE9]">
              Archive
            </a>
            <a href="#rules" className="transition-colors hover:text-[#F2EFE9]">
              Rules
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

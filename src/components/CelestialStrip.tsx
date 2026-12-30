import { CELESTIAL_EVENTS, formatDisplayDate } from '../lib/celestial';
import type { CelestialEvent } from '../types';

interface CelestialStripProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

const TYPE_LABEL: Record<CelestialEvent['type'], string> = {
  lunar: 'Lunar',
  eclipse: 'Eclipse',
  retrograde: 'Retrograde',
  solar: 'Solar',
  portal: 'Angel Portal',
};

export function CelestialStrip({ selectedDate, onSelectDate }: CelestialStripProps) {
  // Show a curated chronological slice around late 2026 into early 2027 (plus key 2026 portals)
  const featured = [
    ...CELESTIAL_EVENTS.filter((e) => e.date >= '2026-04-04' && e.date <= '2027-04-04'),
  ].slice(0, 12);

  return (
    <section id="celestial" className="border-t border-white/8 py-20">
      <div className="mx-auto max-w-[1240px] px-6 md:px-10">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#98A1B3]">
              Celestial Almanac · 2026–2027
            </p>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#F2EFE9] md:text-4xl">
              Upcoming Alignment Dates
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#98A1B3]">
            Select any lunar phase, eclipse, retrograde, or angel portal to load its date directly into the Studio composer.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((event) => {
            const isActive = selectedDate === event.date;
            return (
              <button
                key={`${event.date}-${event.title}`}
                type="button"
                onClick={() => onSelectDate(event.date)}
                className={`group flex flex-col items-start border-t py-5 text-left transition-colors ${
                  isActive ? 'border-[#D9B77A]' : 'border-white/10 hover:border-white/30'
                }`}
              >
                <div className="flex w-full items-baseline justify-between gap-3 text-xs">
                  <span
                    className={`font-mono tabular-nums ${
                      isActive ? 'text-[#D9B77A]' : 'text-[#98A1B3] group-hover:text-[#E2DDD4]'
                    }`}
                  >
                    {formatDisplayDate(event.date)}
                  </span>
                  <span className="text-[#98A1B3]">{TYPE_LABEL[event.type]}</span>
                </div>
                <p
                  className={`mt-2 font-display text-xl leading-snug transition-colors ${
                    isActive ? 'text-[#F7E8C9]' : 'text-[#F2EFE9] group-hover:text-[#D9B77A]'
                  }`}
                >
                  {event.title}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#98A1B3]">{event.note}</p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

import type { CelestialEvent, LunarSnapshot } from '../types';

const SYNODIC_MONTH = 29.53058867;
// Known New Moon reference: 2026-01-18T19:52:00Z
const REFERENCE_NEW_MOON_MS = Date.UTC(2026, 0, 18, 19, 52, 0);

// Verified astronomical & metaphysical calendar milestones for 2026–2027
export const CELESTIAL_EVENTS: CelestialEvent[] = [
  // 2026 Key Celestial Events
  { date: '2026-01-03', title: 'Full Moon in Cancer', type: 'lunar', note: 'Deep emotional release and intuitive alignment.' },
  { date: '2026-02-01', title: 'Full Snow Moon in Leo', type: 'lunar', note: 'Heart-centered visibility and creative courage.' },
  { date: '2026-02-17', title: 'Annular Solar Eclipse', type: 'eclipse', note: 'New Moon eclipse in Aquarius — quantum resets.' },
  { date: '2026-02-22', title: '2/22 Angel Portal', type: 'portal', note: 'Balance, divine partnerships, and trust in timing.' },
  { date: '2026-02-26', title: 'Mercury Retrograde Begins', type: 'retrograde', note: 'Pisces retrograde (Feb 26 – Mar 20): reflection & revision.' },
  { date: '2026-03-03', title: 'Total Lunar Eclipse', type: 'eclipse', note: 'Full Worm Moon eclipse in Virgo — release perfectionism.' },
  { date: '2026-03-20', title: 'Vernal Equinox & Mercury Direct', type: 'solar', note: 'Astrological New Year — fresh manifestation momentum.' },
  { date: '2026-04-04', title: '4/4 Angel Portal', type: 'portal', note: 'Signature Venusian Vibe 4444 stability & protection day.' },
  { date: '2026-05-01', title: 'Full Flower Moon', type: 'lunar', note: 'Bloom, abundance frequency, and grounded gratitude.' },
  { date: '2026-05-16', title: 'New Moon in Taurus', type: 'lunar', note: 'Venus-ruled new moon ideal for wealth & self-worth rituals.' },
  { date: '2026-05-31', title: 'Blue Full Moon', type: 'lunar', note: 'Second full moon of May — rare amplification window.' },
  { date: '2026-06-21', title: 'Summer Solstice', type: 'solar', note: 'Peak solar vitality and high-frequency radiance.' },
  { date: '2026-06-29', title: 'Mercury Retrograde Begins', type: 'retrograde', note: 'Cancer retrograde (Jun 29 – Jul 23): honor emotional roots.' },
  { date: '2026-07-07', title: '7/7 Angel Portal', type: 'portal', note: 'Spiritual awakening and inner stillness resonance.' },
  { date: '2026-08-08', title: "Lion's Gate Portal (8/8)", type: 'portal', note: 'Peak manifestation frequency and abundance alignment.' },
  { date: '2026-08-12', title: 'Total Solar Eclipse', type: 'eclipse', note: 'Bold soul path realignment and fresh identity.' },
  { date: '2026-08-28', title: 'Partial Lunar Eclipse', type: 'eclipse', note: 'Culmination and karmic clearing in Pisces.' },
  { date: '2026-09-22', title: 'Autumn Equinox', type: 'solar', note: 'Harmonic equilibrium of light and shadow.' },
  { date: '2026-10-10', title: '10/10 Angel Portal', type: 'portal', note: 'Completion of cycles and upgraded self-concept.' },
  { date: '2026-10-24', title: 'Mercury Retrograde Begins', type: 'retrograde', note: 'Scorpio retrograde (Oct 24 – Nov 13): uncover truth.' },
  { date: '2026-11-11', title: '11/11 Angel Portal', type: 'portal', note: 'Highest alignment gateway for intentions and synchronicity.' },
  { date: '2026-12-12', title: '12/12 Angel Portal', type: 'portal', note: 'Integration, gratitude, and year-end elevation.' },
  { date: '2026-12-21', title: 'Winter Solstice', type: 'solar', note: 'Stillest night — plant quiet intentions for the returning light.' },
  { date: '2026-12-24', title: 'Full Cold Moon', type: 'lunar', note: 'Closing full moon of 2026 — serene release and reflection.' },
  // 2027 Early Highlights
  { date: '2027-01-01', title: '1/1 New Year Intention Day', type: 'portal', note: 'Clean energetic slate and annual vision calibration.' },
  { date: '2027-01-07', title: 'New Moon in Capricorn', type: 'lunar', note: 'Grounded blueprints and long-horizon manifestations.' },
  { date: '2027-01-22', title: 'Full Wolf Moon in Leo', type: 'lunar', note: 'Luminous confidence and sovereign expression.' },
  { date: '2027-02-06', title: 'Annular Solar Eclipse', type: 'eclipse', note: 'Ring of fire eclipse — radical innovation and liberation.' },
  { date: '2027-02-09', title: 'Mercury Retrograde Begins', type: 'retrograde', note: 'Pisces/Aquarius retrograde — pause and recalibrate voice.' },
  { date: '2027-03-20', title: 'Vernal Equinox', type: 'solar', note: 'Equilibrium and rebirth across hemispheres.' },
  { date: '2027-04-04', title: '4/4 Angel Portal', type: 'portal', note: 'Venusian Vibe 4444 signature alignment portal.' },
];

export function parseDateUTC(dateStr: string): Date {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 12, 0, 0));
  }
  return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12, 0, 0));
}

export function formatDateISO(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeLunarSnapshot(dateStr: string): LunarSnapshot {
  const target = parseDateUTC(dateStr);
  const diffDays = (target.getTime() - REFERENCE_NEW_MOON_MS) / (1000 * 60 * 60 * 24);
  const rawAge = ((diffDays % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
  const cycleFraction = rawAge / SYNODIC_MONTH;
  const angle = cycleFraction * 360;
  const illumination = Math.round(((1 - Math.cos(cycleFraction * 2 * Math.PI)) / 2) * 100);
  const waxing = cycleFraction < 0.5;

  let phaseName = 'New Moon';
  if (rawAge < 1.85 || rawAge >= SYNODIC_MONTH - 1.85) phaseName = 'New Moon';
  else if (rawAge < 6.38) phaseName = 'Waxing Crescent';
  else if (rawAge < 8.38) phaseName = 'First Quarter';
  else if (rawAge < 12.91) phaseName = 'Waxing Gibbous';
  else if (rawAge < 16.61) phaseName = 'Full Moon';
  else if (rawAge < 21.14) phaseName = 'Waning Gibbous';
  else if (rawAge < 23.14) phaseName = 'Last Quarter';
  else phaseName = 'Waning Crescent';

  const normalizedDate = formatDateISO(target);
  const exactEvent = CELESTIAL_EVENTS.find((ev) => ev.date === normalizedDate) ?? null;

  // Check events within 4 days
  const nearbyEvents = CELESTIAL_EVENTS.filter((ev) => {
    const evTime = parseDateUTC(ev.date).getTime();
    const deltaDays = Math.abs(evTime - target.getTime()) / (1000 * 60 * 60 * 24);
    return deltaDays > 0 && deltaDays <= 4;
  }).sort((a, b) => {
    const da = Math.abs(parseDateUTC(a.date).getTime() - target.getTime());
    const db = Math.abs(parseDateUTC(b.date).getTime() - target.getTime());
    return da - db;
  });

  // Also detect Angel Date pattern (e.g., 3/3, 4/4, 5/5, 11/11, etc.)
  const month = target.getUTCMonth() + 1;
  const day = target.getUTCDate();
  const isPortalFallback = month === day && !exactEvent;
  const finalExact = isPortalFallback
    ? {
        date: normalizedDate,
        title: `${month}/${day} Mirror Portal`,
        type: 'portal' as const,
        note: 'Numerical alignment day supporting intentional manifestation.',
      }
    : exactEvent;

  return {
    date: normalizedDate,
    phaseName,
    illumination,
    ageDays: Math.round(rawAge * 10) / 10,
    waxing,
    angle: Math.round(angle),
    nearbyEvents,
    exactEvent: finalExact,
  };
}

export function getUpcomingCelestialEvents(fromDateStr: string, count = 6): CelestialEvent[] {
  const fromTime = parseDateUTC(fromDateStr).getTime();
  const upcoming = CELESTIAL_EVENTS.filter((ev) => parseDateUTC(ev.date).getTime() >= fromTime - 86400000 * 3);
  if (upcoming.length >= count) {
    return upcoming.slice(0, count);
  }
  return CELESTIAL_EVENTS.slice(-count);
}

export function formatDisplayDate(dateStr: string): string {
  const d = parseDateUTC(dateStr);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatUtcTimeToZones(utcHHMM: string): {
  utc: string;
  est: string;
  local: string;
  localZoneName: string;
  isPeakWindow: boolean;
  windowNote: string;
} {
  const match = /^(\d{1,2}):(\d{2})$/.exec(utcHHMM.trim());
  if (!match) {
    return {
      utc: utcHHMM || '12:30',
      est: '--:--',
      local: '--:--',
      localZoneName: 'Local',
      isPeakWindow: false,
      windowNote: 'Awaiting valid UTC time',
    };
  }
  const h = Math.min(23, Math.max(0, parseInt(match[1], 10)));
  const m = Math.min(59, Math.max(0, parseInt(match[2], 10)));
  const utcDate = new Date(Date.UTC(2026, 4, 20, h, m, 0));
  const utc = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

  // Convert to EST (UTC-5 standard reference used in rules: 7–9 AM EST or 7–9 PM EST)
  const estTotalMin = ((h * 60 + m - 5 * 60) % 1440 + 1440) % 1440;
  const estH24 = Math.floor(estTotalMin / 60);
  const estMin = estTotalMin % 60;
  const estPeriod = estH24 >= 12 ? 'PM' : 'AM';
  const estH12 = estH24 % 12 === 0 ? 12 : estH24 % 12;
  const est = `${estH12}:${String(estMin).padStart(2, '0')} ${estPeriod} EST`;

  // Also check EDT (UTC-4) since summer falls under EDT
  const edtTotalMin = ((h * 60 + m - 4 * 60) % 1440 + 1440) % 1440;
  const edtH24 = Math.floor(edtTotalMin / 60);

  const isMorningPeak = (estH24 >= 7 && estH24 <= 9) || (edtH24 >= 7 && edtH24 <= 9);
  const isEveningPeak = (estH24 >= 19 && estH24 <= 21) || (edtH24 >= 19 && edtH24 <= 21);
  const isPeakWindow = isMorningPeak || isEveningPeak;

  const localFormatter = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  const local = localFormatter.format(utcDate);
  const tzParts = new Intl.DateTimeFormat('en-US', { timeZoneName: 'short' }).formatToParts(new Date());
  const localZoneName = tzParts.find((p) => p.type === 'timeZoneName')?.value ?? 'Local';

  let windowNote = 'Outside core 7–9 AM / PM EST peak';
  if (isMorningPeak) windowNote = 'Morning peak window (7–9 AM EST)';
  else if (isEveningPeak) windowNote = 'Evening peak window (7–9 PM EST)';

  return { utc, est, local, localZoneName, isPeakWindow, windowNote };
}

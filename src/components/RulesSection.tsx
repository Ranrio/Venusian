const RULES = [
  {
    number: '01',
    title: 'Hook Optimization',
    body: 'Evaluates the opening 3 seconds of your visual sequence. Static shots receive gentle movement or text pop-in guidance paired with an immediate curiosity overlay.',
  },
  {
    number: '02',
    title: 'Caption Strategy',
    body: 'Keeps captions strictly under 150 characters with comment-driving calls to action and resonant language around awakening, frequency, and alignment.',
  },
  {
    number: '03',
    title: 'Hashtag Structure',
    body: 'Selects exactly 5 hashtags in disciplined order: 1 broad spiritual tag, 2 niche cosmic tags, 1 sound-specific trend tag, and 1 Venusian Vibe brand tag.',
  },
  {
    number: '04',
    title: 'Timing & Celestial Angle',
    body: 'Checks your post date against lunar phases, retrogrades, eclipses, and angel portals, scheduling within peak 7–9 AM EST or 7–9 PM EST engagement windows.',
  },
];

const AUDIENCE_PILLARS = [
  'Angel Numbers (444, 11:11, 222)',
  'Lunar Cycles (Full & New Moons, Eclipses)',
  'Frequency Healing (432Hz, 528Hz, Binaural Beats)',
  'Astrology & Cosmic Energy',
  'Manifestation & Law of Attraction',
];

export function RulesSection() {
  return (
    <section id="rules" className="border-t border-white/8 py-20">
      <div className="mx-auto max-w-[1240px] px-6 md:px-10">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-xs font-medium tracking-wide text-[#98A1B3]">
              Recommendation Framework
            </p>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#F2EFE9] md:text-4xl">
              Venusian Vibe 4444 Playbook
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#98A1B3]">
              Every output balances ethereal, resonant voice with disciplined FYP structure for the Awakened Souls audience.
            </p>

            <div className="mt-8 border-t border-white/8 pt-6">
              <p className="text-xs font-medium tracking-wide text-[#98A1B3]">
                Core Audience Pillars
              </p>
              <ul className="mt-3 space-y-2 text-sm text-[#E2DDD4]">
                {AUDIENCE_PILLARS.map((pillar) => (
                  <li key={pillar} className="leading-relaxed">
                    {pillar}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2 lg:col-span-8">
            {RULES.map((rule) => (
              <div key={rule.number} className="border-t border-white/10 pt-5">
                <span className="font-mono text-xs text-[#D9B77A] tabular-nums">
                  {rule.number}.
                </span>
                <h3 className="mt-2 font-display text-2xl font-medium text-[#F2EFE9]">
                  {rule.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#98A1B3]">{rule.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

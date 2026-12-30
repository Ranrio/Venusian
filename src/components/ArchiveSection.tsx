import { useMemo, useState } from 'react';
import { Copy, Check, Trash2, Download, ArrowUpRight, Search } from 'lucide-react';
import type { ArchiveEntry } from '../types';
import { formatDisplayDate } from '../lib/celestial';

interface ArchiveSectionProps {
  entries: ArchiveEntry[];
  onLoadEntry: (entry: ArchiveEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
}

export function ArchiveSection({
  entries,
  onLoadEntry,
  onDeleteEntry,
  onClearAll,
}: ArchiveSectionProps) {
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((item) => {
      return (
        item.recommendation.recommended_caption.toLowerCase().includes(q) ||
        item.input.video_audio.toLowerCase().includes(q) ||
        item.input.visuals.toLowerCase().includes(q) ||
        item.input.current_date.includes(q) ||
        item.recommendation.hashtags.some((h) => h.toLowerCase().includes(q))
      );
    });
  }, [entries, query]);

  async function copyCaption(id: string, caption: string) {
    try {
      await navigator.clipboard.writeText(caption);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    } catch {
      // ignore clipboard errors
    }
  }

  function exportArchive() {
    const payload = JSON.stringify(entries, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'venusian-algorithm-archive.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section id="archive" className="border-t border-white/8 py-20">
      <div className="mx-auto max-w-[1240px] px-6 md:px-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#98A1B3]">
              Saved Locally · {entries.length} {entries.length === 1 ? 'Entry' : 'Entries'}
            </p>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#F2EFE9] md:text-4xl">
              Transmission Archive
            </h2>
          </div>

          {entries.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#98A1B3]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search captions or audio..."
                  className="h-9 w-56 rounded-lg border border-white/10 bg-[#10141F] pl-9 pr-3 text-xs text-[#F2EFE9] placeholder:text-[#6D7689] focus:border-[#D9B77A]/60 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={exportArchive}
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/12 px-3.5 text-xs font-medium text-[#F2EFE9] transition-colors hover:border-[#D9B77A]/50 hover:text-[#D9B77A]"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex h-9 items-center whitespace-nowrap shrink-0 px-2 text-xs font-medium text-[#98A1B3] transition-colors hover:text-[#C89B8F]"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {entries.length === 0 ? (
          <div className="mt-10 border-t border-white/10 py-14 text-center">
            <p className="font-display text-2xl text-[#E2DDD4]">
              No saved recommendations yet
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#98A1B3]">
              Every plan you generate in the Studio is stored here automatically so you can revisit hooks, captions, and posting times.
            </p>
            <a
              href="#studio"
              className="mt-6 inline-flex items-center whitespace-nowrap shrink-0 rounded-lg bg-[#D9B77A] px-5 py-2.5 text-xs font-medium text-[#0B0D14] transition-colors hover:bg-[#E5C994]"
            >
              Open Studio
            </a>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-10 border-t border-white/10 py-12 text-center">
            <p className="text-sm text-[#98A1B3]">
              No entries match &ldquo;{query}&rdquo;.
            </p>
          </div>
        ) : (
          <div className="mt-10 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/10 text-xs font-medium text-[#98A1B3]">
                  <th className="py-3 pr-4 font-medium">Date</th>
                  <th className="py-3 pr-4 font-medium">Audio &amp; Visual</th>
                  <th className="py-3 pr-4 font-medium">Recommended Caption</th>
                  <th className="py-3 pr-4 font-medium text-right">UTC</th>
                  <th className="py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8 text-sm">
                {filtered.map((entry) => (
                  <tr
                    key={entry.id}
                    className="group transition-colors hover:bg-white/[0.02]"
                  >
                    <td className="whitespace-nowrap py-4 pr-4 align-top font-mono text-xs text-[#98A1B3] tabular-nums">
                      <div>{formatDisplayDate(entry.input.current_date)}</div>
                      <div className="mt-1 font-sans text-[11px] text-[#7D8699]">
                        {entry.lunar.phaseName}
                      </div>
                    </td>
                    <td className="max-w-[230px] py-4 pr-4 align-top">
                      <p className="truncate font-medium text-[#E2DDD4]">
                        {entry.input.video_audio}
                      </p>
                      <p className="mt-1 line-clamp-1 text-xs text-[#98A1B3]">
                        {entry.input.visuals}
                      </p>
                    </td>
                    <td className="max-w-[320px] py-4 pr-4 align-top">
                      <p className="line-clamp-2 leading-relaxed text-[#F2EFE9]">
                        {entry.recommendation.recommended_caption}
                      </p>
                      <p className="mt-1.5 truncate font-mono text-[11px] text-[#98A1B3]">
                        {entry.recommendation.hashtags.join(' ')}
                      </p>
                    </td>
                    <td className="whitespace-nowrap py-4 pr-4 align-top text-right font-mono text-xs text-[#D9B77A] tabular-nums">
                      {entry.recommendation.optimal_post_time_utc}
                    </td>
                    <td className="whitespace-nowrap py-4 align-top text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onLoadEntry(entry)}
                          title="Load into Studio"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#98A1B3] transition-colors hover:bg-white/6 hover:text-[#F2EFE9]"
                        >
                          <ArrowUpRight className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => copyCaption(entry.id, entry.recommendation.recommended_caption)}
                          title="Copy caption"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#98A1B3] transition-colors hover:bg-white/6 hover:text-[#D9B77A]"
                        >
                          {copiedId === entry.id ? (
                            <Check className="h-4 w-4 text-[#D9B77A]" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry.id)}
                          title="Delete entry"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#98A1B3] transition-colors hover:bg-white/6 hover:text-[#C89B8F]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

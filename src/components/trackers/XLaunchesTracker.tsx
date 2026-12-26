import { useDeferredValue, useMemo, useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import type { XLaunch } from '../../types/radar';
import {
  downloadCsv,
  formatCompact,
  formatDuration,
  safeUrl,
  uniqueSorted,
} from '../../utils/format';
import { Badge } from '../ui/Badge';
import { DossierDrawer, DrawerField } from '../ui/DossierDrawer';
import {
  FilterBar,
  StatsBar,
} from '../ui/TrackerPrimitives';
import { DataTable, type TableColumn } from '../ui/DataTable';
import { Dropdown } from '../ui/Dropdown';
import { XLaunchesCharts } from '../charts/RadarCharts';

interface XLaunchesTrackerProps {
  data: XLaunch[];
}

type SortKey = 'vsUsual' | 'likes' | 'views' | 'newest';

const PAGE_SIZE = 40;

export function XLaunchesTracker({ data }: XLaunchesTrackerProps) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [videoOnly, setVideoOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('vsUsual');
  const [, setLimit] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<XLaunch | null>(null);

  const categories = useMemo(() => uniqueSorted(data.map((d) => d.category)), [data]);
  const launchTypes = useMemo(() => uniqueSorted(data.map((d) => d.launchType)), [data]);

  const stats = useMemo(() => {
    const total = data.length;
    const videoCount = data.filter((d) => d.hasVideo).length;
    const peak = data.reduce((m, d) => Math.max(m, d.vsUsual ?? 0), 0);
    const totalViews = data.reduce((s, d) => s + (d.views ?? 0), 0);
    return [
      { label: 'Launches in 2026', value: total.toLocaleString(), detail: 'Organic reach filtered' },
      { label: 'Peak breakout', value: `${peak.toFixed(1)}×`, detail: 'Above usual reach', tone: 'amber' as const },
      {
        label: 'Video launches',
        value: total ? `${Math.round((videoCount / total) * 100)}%` : '0%',
        detail: `${videoCount.toLocaleString()} with video`,
        tone: 'blue' as const,
      },
      { label: 'Combined views', value: formatCompact(totalViews), detail: 'Across tracked posts', tone: 'green' as const },
    ];
  }, [data]);

  const timelineData = useMemo(() => {
    const map = new Map<string, { month: string; launches: number; withVideo: number }>();
    for (const row of data) {
      const m = row.postedOn?.slice(0, 7);
      if (!m) continue;
      const entry = map.get(m) ?? { month: m, launches: 0, withVideo: 0 };
      entry.launches += 1;
      if (row.hasVideo) entry.withVideo += 1;
      map.set(m, entry);
    }
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
  }, [data]);

  const categoryBreakoutData = useMemo(() => {
    const map = new Map<string, number[]>();
    for (const row of data) {
      if (!row.category || row.vsUsual === null) continue;
      const list = map.get(row.category) ?? [];
      list.push(row.vsUsual);
      map.set(row.category, list);
    }
    return Array.from(map.entries())
      .map(([category, vals]) => {
        vals.sort((a, b) => a - b);
        const mid = vals[Math.floor(vals.length / 2)] ?? 0;
        return {
          category,
          medianVsUsual: Number(mid.toFixed(1)),
          count: vals.length,
        };
      })
      .sort((a, b) => b.medianVsUsual - a.medianVsUsual)
      .slice(0, 8);
  }, [data]);

  const videoStyleData = useMemo(() => {
    const map = new Map<string, number[]>();
    for (const row of data) {
      if (!row.hasVideo || !row.videoStyle || row.vsUsual === null) continue;
      const list = map.get(row.videoStyle) ?? [];
      list.push(row.vsUsual);
      map.set(row.videoStyle, list);
    }
    return Array.from(map.entries())
      .map(([rawStyle, vals]) => {
        vals.sort((a, b) => a - b);
        const mid = vals[Math.floor(vals.length / 2)] ?? 0;
        return {
          format: rawStyle.replace(/_/g, ' '),
          medianVsUsual: Number(mid.toFixed(1)),
          count: vals.length,
        };
      })
      .sort((a, b) => b.medianVsUsual - a.medianVsUsual)
      .slice(0, 6);
  }, [data]);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const words = q ? q.split(/\s+/) : [];
    const list = data.filter((row) => {
      if (categoryFilter !== 'all' && row.category !== categoryFilter) return false;
      if (typeFilter !== 'all' && row.launchType !== typeFilter) return false;
      if (videoOnly && !row.hasVideo) return false;
      if (words.length > 0) {
        const haystack = [
          row.product ?? '',
          row.company ?? '',
          row.handle ?? '',
          row.text ?? '',
          row.transcript ?? '',
          row.onScreenText ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!words.every((w) => haystack.includes(w))) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'likes') return (b.likes ?? 0) - (a.likes ?? 0);
      if (sortBy === 'views') return (b.views ?? 0) - (a.views ?? 0);
      if (sortBy === 'newest') return (b.postedOn ?? '').localeCompare(a.postedOn ?? '');
      return (b.vsUsual ?? 0) - (a.vsUsual ?? 0);
    });
    return list;
  }, [data, deferredQuery, categoryFilter, typeFilter, videoOnly, sortBy]);

  const visibleRows = filtered;
  const columns = useMemo<TableColumn<XLaunch>[]>(
    () => [
      {
        key: 'product',
        header: 'Launch',
        sortValue: (r) => r.product ?? r.company ?? '',
        render: (r) => (
          <div className="max-w-[260px]">
            <div className="truncate font-semibold text-[#0f172a]">
              {r.product ?? r.company ?? 'Untitled launch'}
            </div>
            <div className="text-[11px] text-[#64748b]">@{r.handle ?? 'unknown'}</div>
          </div>
        ),
      },
      {
        key: 'category',
        header: 'Category',
        sortValue: (r) => r.category ?? '',
        render: (r) => <Badge tone="neutral">{r.category ?? '—'}</Badge>,
      },
      {
        key: 'vsUsual',
        header: 'vs Usual',
        align: 'right',
        sortValue: (r) => r.vsUsual ?? -1,
        render: (r) =>
          r.vsUsual !== null ? (
            <Badge tone="amber">{r.vsUsual.toFixed(1)}×</Badge>
          ) : (
            <span className="text-xs text-[#64748b]">—</span>
          ),
      },
      {
        key: 'views',
        header: 'Views',
        align: 'right',
        sortValue: (r) => r.views ?? -1,
        render: (r) => (
          <span className="tabular-nums font-semibold text-[#0f172a]">
            {formatCompact(r.views)}
          </span>
        ),
      },
      {
        key: 'likes',
        header: 'Likes',
        align: 'right',
        sortValue: (r) => r.likes ?? -1,
        render: (r) => (
          <span className="tabular-nums text-xs text-[#475569]">
            {formatCompact(r.likes)}
          </span>
        ),
      },
      {
        key: 'bookmarks',
        header: 'Saves',
        align: 'right',
        sortValue: (r) => r.bookmarks ?? -1,
        render: (r) => (
          <span className="tabular-nums text-xs text-[#475569]">
            {formatCompact(r.bookmarks)}
          </span>
        ),
      },
      {
        key: 'video',
        header: 'Video',
        sortValue: (r) => r.videoSeconds ?? -1,
        render: (r) =>
          r.hasVideo ? (
            <Badge tone="sky">
              <Play className="h-2.5 w-2.5" />
              {formatDuration(r.videoSeconds)}
            </Badge>
          ) : (
            <span className="text-xs text-[#64748b]">—</span>
          ),
      },
      {
        key: 'date',
        header: 'Date',
        sortValue: (r) => r.postedOn ?? '',
        render: (r) => (
          <span className="tabular-nums whitespace-nowrap text-xs text-[#64748b]">
            {r.postedOn ?? '—'}
          </span>
        ),
      },
    ],
    []
  );
  const hasActiveFilters =
    query !== '' || categoryFilter !== 'all' || typeFilter !== 'all' || videoOnly;

  const resetFilters = () => {
    setQuery('');
    setCategoryFilter('all');
    setTypeFilter('all');
    setVideoOnly(false);
    setLimit(PAGE_SIZE);
  };

  const handleExport = () => {
    downloadCsv(
      'x-launches-filtered.csv',
      ['Product', 'Company', 'Handle', 'Category', 'Launch Type', 'Posted On', 'Views', 'Likes', 'Bookmarks', 'Vs Usual', 'Has Video', 'Video Style', 'Video Seconds', 'Post URL'],
      filtered.map((r) => [
        r.product, r.company, r.handle, r.category, r.launchType, r.postedOn,
        r.views, r.likes, r.bookmarks, r.vsUsual, r.hasVideo, r.videoStyle, r.videoSeconds, r.postUrl,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <StatsBar items={stats} />

      <XLaunchesCharts
        timelineData={timelineData}
        categoryData={categoryBreakoutData}
        videoStyleData={videoStyleData}
        onSelectCategory={(cat) => {
          setCategoryFilter((prev) => (prev === cat ? 'all' : cat));
          setLimit(PAGE_SIZE);
        }}
      />

      <FilterBar
        query={query}
        onQueryChange={(val) => {
          setQuery(val);
          setLimit(PAGE_SIZE);
        }}
        placeholder="Search product, @handle, tweet copy, or transcript…"
        controls={
          <>
            <Dropdown
              ariaLabel="Filter by category"
              value={categoryFilter}
              onChange={(val) => {
                setCategoryFilter(val);
                setLimit(PAGE_SIZE);
              }}
              options={[
                { value: 'all', label: 'All categories' },
                ...categories.map((c) => ({ value: c, label: c })),
              ]}
            />

            <Dropdown
              ariaLabel="Filter by launch type"
              value={typeFilter}
              onChange={(val) => {
                setTypeFilter(val);
                setLimit(PAGE_SIZE);
              }}
              options={[
                { value: 'all', label: 'All launch types' },
                ...launchTypes.map((t) => ({ value: t, label: t.replace(/_/g, ' ') })),
              ]}
            />
          </>
        }
        toggles={
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#475569]">
            <input
              type="checkbox"
              checked={videoOnly}
              onChange={(e) => {
                setVideoOnly(e.target.checked);
                setLimit(PAGE_SIZE);
              }}
              className="h-3.5 w-3.5 accent-[#1d4ed8]"
            />
            Video launches only
          </label>
        }
        sortControl={
          <Dropdown
            ariaLabel="Sort launches"
            value={sortBy}
            onChange={(val) => setSortBy(val as SortKey)}
            options={[
              { value: 'vsUsual', label: 'Beat usual reach' },
              { value: 'likes', label: 'Most likes' },
              { value: 'views', label: 'Most views' },
              { value: 'newest', label: 'Newest first' },
            ]}
          />
        }
        showing={visibleRows.length}
        total={filtered.length}
        hasActiveFilters={hasActiveFilters}
        onReset={resetFilters}
        onExport={handleExport}
      />

      <DataTable
        rows={filtered}
        columns={columns}
        getRowKey={(row) => row.launchId}
        onRowClick={(row) => setSelected(row)}
        emptyMessage="No launches match these filters."
        onResetFilters={resetFilters}
      />

      <DossierDrawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        eyebrow={selected ? `@${selected.handle ?? 'unknown'} — ${selected.postedOn ?? ''}` : undefined}
        title={selected?.product ?? selected?.company ?? ''}
        subtitle={selected?.company ?? undefined}
        footer={
          safeUrl(selected?.postUrl) ? (
            <a
              href={safeUrl(selected?.postUrl)!}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary"
            >
              Open post on X
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              {selected.vsUsual !== null ? (
                <Badge tone="amber">{selected.vsUsual.toFixed(2)}× usual reach</Badge>
              ) : null}
              {selected.category ? <Badge tone="neutral">{selected.category}</Badge> : null}
              {selected.videoStyle ? (
                <Badge tone="sky">
                  {selected.videoStyle.replace(/_/g, ' ')} ({formatDuration(selected.videoSeconds)})
                </Badge>
              ) : null}
            </div>

            <div className="grid grid-cols-4 gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8f9fb] p-3.5 text-center">
              <div>
                <div className="text-[11px] text-[#64748b]">Views</div>
                <div className="tabular-nums mt-0.5 text-sm font-bold text-[#0f172a]">
                  {formatCompact(selected.views)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748b]">Likes</div>
                <div className="tabular-nums mt-0.5 text-sm font-bold text-[#0f172a]">
                  {formatCompact(selected.likes)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748b]">Saves</div>
                <div className="tabular-nums mt-0.5 text-sm font-bold text-[#0f172a]">
                  {formatCompact(selected.bookmarks)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748b]">Quotes</div>
                <div className="tabular-nums mt-0.5 text-sm font-bold text-[#0f172a]">
                  {formatCompact(selected.quotes)}
                </div>
              </div>
            </div>

            {selected.text ? (
              <DrawerField label="Launch post">
                <p className="whitespace-pre-line text-sm font-normal leading-relaxed text-[#0f172a]">
                  {selected.text}
                </p>
              </DrawerField>
            ) : null}
            {selected.videoShows ? (
              <DrawerField label="What the video shows">
                <p className="text-sm font-normal leading-relaxed text-[#475569]">
                  {selected.videoShows}
                </p>
              </DrawerField>
            ) : null}
            {selected.onScreenText ? (
              <DrawerField label="On-screen text">
                <p className="text-xs font-normal leading-relaxed text-[#475569]">
                  {selected.onScreenText}
                </p>
              </DrawerField>
            ) : null}
            {selected.transcript ? (
              <DrawerField label="Transcript">
                <p className="text-sm font-normal leading-relaxed text-[#475569]">
                  {selected.transcript}
                </p>
              </DrawerField>
            ) : null}
          </div>
        ) : null}
      </DossierDrawer>
    </div>
  );
}

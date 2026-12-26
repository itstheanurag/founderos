import { useDeferredValue, useMemo, useState } from 'react';
import { ExternalLink, Linkedin } from 'lucide-react';
import type { SharkTankStartup } from '../../types/radar';
import {
  downloadCsv,
  formatCrore,
  safeUrl,
  uniqueSorted,
} from '../../utils/format';
import { Badge, type BadgeTone } from '../ui/Badge';
import { DossierDrawer, DrawerField } from '../ui/DossierDrawer';
import {
  FilterBar,
  StatsBar,
} from '../ui/TrackerPrimitives';
import { DataTable, type TableColumn } from '../ui/DataTable';
import { Dropdown } from '../ui/Dropdown';
import { SharkTankCharts, CHART_COLORS } from '../charts/RadarCharts';

interface SharkTankTrackerProps {
  data: SharkTankStartup[];
}

type SortKey = 'season' | 'valuation' | 'newest';

const PAGE_SIZE = 40;

const STATUS_TONE: Record<string, BadgeTone> = {
  active: 'emerald',
  acquired: 'sky',
  pivoted: 'amber',
  'shut down': 'rose',
  'founders left': 'rose',
  unclear: 'neutral',
};

const DEAL_CLOSED_TONE: Record<string, BadgeTone> = {
  confirmed: 'emerald',
  'terms changed': 'amber',
  'fell through': 'rose',
  'not reported': 'neutral',
};

export function SharkTankTracker({ data }: SharkTankTrackerProps) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [seasonFilter, setSeasonFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dealFilter, setDealFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sharkFilter, setSharkFilter] = useState('all');
  const [linkedinOnly, setLinkedinOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('season');
  const [, setLimit] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<SharkTankStartup | null>(null);

  const seasons = useMemo(
    () =>
      Array.from(
        new Set(data.map((d) => d.season).filter((s): s is number => s !== null))
      ).sort((a, b) => a - b),
    [data]
  );
  const categories = useMemo(() => uniqueSorted(data.map((d) => d.category)), [data]);
  const statuses = useMemo(() => uniqueSorted(data.map((d) => d.status)), [data]);

  const stats = useMemo(() => {
    const total = data.length;
    const deals = data.filter((d) => d.gotDealOnAir).length;
    const confirmed = data.filter((d) => d.dealClosed === 'confirmed').length;
    const fellThrough = data.filter((d) => d.dealClosed === 'fell through').length;
    const shutDown = data.filter((d) => d.status === 'shut down').length;
    const acquired = data.filter((d) => d.status === 'acquired').length;
    return [
      {
        label: 'Pitches tracked',
        value: total.toLocaleString(),
        detail: 'Seasons 1 to 5',
      },
      {
        label: 'Deals on air',
        value: deals.toLocaleString(),
        detail: total ? `${Math.round((deals / total) * 100)}% got an offer` : '—',
        tone: 'blue' as const,
      },
      {
        label: 'Confirmed closed',
        value: confirmed.toLocaleString(),
        detail: `${fellThrough} fell through`,
        tone: 'green' as const,
      },
      {
        label: 'Shut down / acquired',
        value: `${shutDown} / ${acquired}`,
        detail: 'Current company status',
        tone: 'red' as const,
      },
    ];
  }, [data]);

  const seasonChartData = useMemo(() => {
    const map = new Map<number, { season: string; confirmed: number; otherDeal: number; noDeal: number }>();
    for (const row of data) {
      if (row.season === null) continue;
      const entry = map.get(row.season) ?? {
        season: `S${row.season}`,
        confirmed: 0,
        otherDeal: 0,
        noDeal: 0,
      };
      if (!row.gotDealOnAir) {
        entry.noDeal += 1;
      } else if (row.dealClosed === 'confirmed') {
        entry.confirmed += 1;
      } else {
        entry.otherDeal += 1;
      }
      map.set(row.season, entry);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([, v]) => v);
  }, [data]);

  const sharkChartData = useMemo(() => {
    const map = new Map<
      string,
      { name: string; confirmed: number; acquired: number; shutDown: number; other: number; total: number }
    >();
    for (const row of data) {
      if (!row.gotDealOnAir) continue;
      for (const s of row.sharks) {
        const entry = map.get(s) ?? {
          name: s,
          confirmed: 0,
          acquired: 0,
          shutDown: 0,
          other: 0,
          total: 0,
        };
        entry.total += 1;
        if (row.status === 'acquired') entry.acquired += 1;
        else if (row.status === 'shut down') entry.shutDown += 1;
        else if (row.dealClosed === 'confirmed') entry.confirmed += 1;
        else entry.other += 1;
        map.set(s, entry);
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 7)
      .map(({ total: _t, ...rest }) => rest);
  }, [data]);

  const statusPieData = useMemo(() => {
    const colorMap: Record<string, string> = {
      active: CHART_COLORS.emerald,
      acquired: CHART_COLORS.sky,
      pivoted: CHART_COLORS.amber,
      'shut down': CHART_COLORS.rose,
      'founders left': '#f43f5e',
      unclear: CHART_COLORS.slate,
    };
    const map = new Map<string, number>();
    for (const row of data) {
      const st = row.status ?? 'unclear';
      map.set(st, (map.get(st) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({
        name,
        value,
        color: colorMap[name] ?? CHART_COLORS.slate,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [data]);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const words = q ? q.split(/\s+/) : [];
    const list = data.filter((row) => {
      if (seasonFilter !== 'all' && String(row.season) !== seasonFilter) return false;
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && row.category !== categoryFilter) return false;
      if (sharkFilter !== 'all' && !row.sharks.includes(sharkFilter)) return false;
      if (dealFilter === 'deal' && !row.gotDealOnAir) return false;
      if (dealFilter === 'no-deal' && row.gotDealOnAir) return false;
      if (dealFilter === 'confirmed' && row.dealClosed !== 'confirmed') return false;
      if (dealFilter === 'fell-through' && row.dealClosed !== 'fell through') return false;
      if (linkedinOnly && !row.founders.some((f) => Boolean(f.linkedinUrl))) return false;
      if (words.length > 0) {
        const haystack = [
          row.company,
          row.description ?? '',
          row.city ?? '',
          row.latestUpdate ?? '',
          row.category ?? '',
          ...row.founders.map((f) => f.name),
          ...row.sharks,
        ]
          .join(' ')
          .toLowerCase();
        if (!words.every((w) => haystack.includes(w))) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'valuation') return (b.valuationOnShowCr ?? -1) - (a.valuationOnShowCr ?? -1);
      if (sortBy === 'newest') return (b.latestUpdateDate ?? '').localeCompare(a.latestUpdateDate ?? '');
      const sDiff = (a.season ?? 99) - (b.season ?? 99);
      return sDiff !== 0 ? sDiff : (a.episode ?? 999) - (b.episode ?? 999);
    });
    return list;
  }, [
    data,
    deferredQuery,
    seasonFilter,
    statusFilter,
    dealFilter,
    categoryFilter,
    sharkFilter,
    linkedinOnly,
    sortBy,
  ]);

  const visibleRows = filtered;
  const columns = useMemo<TableColumn<SharkTankStartup>[]>(
    () => [
      {
        key: 'company',
        header: 'Company',
        sortValue: (r) => r.company,
        render: (r) => (
          <div>
            <div className="font-semibold text-[#0f172a]">{r.company}</div>
            <div className="text-[11px] text-[#64748b]">{r.city ?? '—'}</div>
          </div>
        ),
      },
      {
        key: 'category',
        header: 'Category',
        sortValue: (r) => r.category ?? '',
        render: (r) => <span className="text-xs text-[#475569]">{r.category ?? '—'}</span>,
      },
      {
        key: 'episode',
        header: 'S/E',
        sortValue: (r) => (r.season ?? 99) * 1000 + (r.episode ?? 999),
        render: (r) => (
          <span className="tabular-nums whitespace-nowrap text-xs font-medium text-[#475569]">
            S{r.season ?? '?'} E{r.episode ?? '?'}
          </span>
        ),
      },
      {
        key: 'deal',
        header: 'On-air deal',
        sortValue: (r) => (r.gotDealOnAir ? r.dealClosed ?? 'deal' : 'zz'),
        render: (r) =>
          r.gotDealOnAir ? (
            <Badge tone={DEAL_CLOSED_TONE[r.dealClosed ?? ''] ?? 'amber'}>
              {r.dealClosed ? `Deal ${r.dealClosed}` : 'Deal on air'}
            </Badge>
          ) : (
            <Badge tone="neutral">No deal</Badge>
          ),
      },
      {
        key: 'status',
        header: 'Status',
        sortValue: (r) => r.status ?? 'zz',
        render: (r) => (
          <Badge tone={STATUS_TONE[r.status ?? ''] ?? 'neutral'}>
            {r.status ?? 'unknown'}
          </Badge>
        ),
      },
      {
        key: 'sharks',
        header: 'Sharks',
        sortValue: (r) => r.sharks.join(', '),
        render: (r) => (
          <span className="line-clamp-2 max-w-[160px] text-xs text-[#475569]">
            {r.sharks.length > 0 ? r.sharks.join(', ') : '—'}
          </span>
        ),
      },
      {
        key: 'valuation',
        header: 'Valuation',
        align: 'right',
        sortValue: (r) => r.valuationOnShowCr ?? -1,
        render: (r) => (
          <span className="tabular-nums whitespace-nowrap font-semibold text-[#0f172a]">
            {formatCrore(r.valuationOnShowCr)}
          </span>
        ),
      },
      {
        key: 'update',
        header: 'Latest update',
        sortValue: (r) => r.latestUpdateDate ?? '',
        render: (r) => (
          <div className="line-clamp-2 max-w-[260px] text-xs leading-relaxed text-[#475569]">
            {r.latestUpdate ?? r.description ?? '—'}
          </div>
        ),
      },
    ],
    []
  );
  const hasActiveFilters =
    query !== '' ||
    seasonFilter !== 'all' ||
    statusFilter !== 'all' ||
    dealFilter !== 'all' ||
    categoryFilter !== 'all' ||
    sharkFilter !== 'all' ||
    linkedinOnly;

  const resetFilters = () => {
    setQuery('');
    setSeasonFilter('all');
    setStatusFilter('all');
    setDealFilter('all');
    setCategoryFilter('all');
    setSharkFilter('all');
    setLinkedinOnly(false);
    setLimit(PAGE_SIZE);
  };

  const handleExport = () => {
    downloadCsv(
      'shark-tank-india-filtered.csv',
      [
        'Company',
        'Season',
        'Episode',
        'Category',
        'City',
        'Got Deal On Air',
        'Deal Closed',
        'Deal Terms',
        'Valuation (INR Cr)',
        'Sharks',
        'Status',
        'Acquired By',
        'Founders',
        'Latest Update',
        'Source URL',
      ],
      filtered.map((r) => [
        r.company,
        r.season,
        r.episode,
        r.category,
        r.city,
        r.gotDealOnAir,
        r.dealClosed,
        r.dealTerms,
        r.valuationOnShowCr,
        r.sharks.join('; '),
        r.status,
        r.acquiredBy,
        r.founders.map((f) => f.name).join('; '),
        r.latestUpdate,
        r.sourceUrl,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <StatsBar items={stats} />

      <SharkTankCharts
        seasonData={seasonChartData}
        sharkData={sharkChartData}
        statusData={statusPieData}
        totalPitches={data.length}
        onSelectShark={(name) => {
          setSharkFilter((prev) => (prev === name ? 'all' : name));
          setLimit(PAGE_SIZE);
        }}
        onSelectStatus={(st) => {
          setStatusFilter((prev) => (prev === st ? 'all' : st));
          setLimit(PAGE_SIZE);
        }}
      />

      <FilterBar
        query={query}
        onQueryChange={(val) => {
          setQuery(val);
          setLimit(PAGE_SIZE);
        }}
        placeholder="Search company, founder, city, or update…"
        controls={
          <>
            <Dropdown
              ariaLabel="Filter by season"
              value={seasonFilter}
              onChange={(val) => {
                setSeasonFilter(val);
                setLimit(PAGE_SIZE);
              }}
              options={[
                { value: 'all', label: 'All seasons' },
                ...seasons.map((s) => ({ value: String(s), label: `Season ${s}` })),
              ]}
            />

            <Dropdown
              ariaLabel="Filter by status"
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val);
                setLimit(PAGE_SIZE);
              }}
              options={[
                { value: 'all', label: 'Any status' },
                ...statuses.map((st) => ({ value: st, label: st })),
              ]}
            />

            <Dropdown
              ariaLabel="Filter by deal outcome"
              value={dealFilter}
              onChange={(val) => {
                setDealFilter(val);
                setLimit(PAGE_SIZE);
              }}
              options={[
                { value: 'all', label: 'Any deal' },
                { value: 'deal', label: 'Got deal on air' },
                { value: 'no-deal', label: 'No deal on air' },
                { value: 'confirmed', label: 'Confirmed closed' },
                { value: 'fell-through', label: 'Fell through' },
              ]}
            />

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
          </>
        }
        toggles={
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#475569]">
            <input
              type="checkbox"
              checked={linkedinOnly}
              onChange={(e) => {
                setLinkedinOnly(e.target.checked);
                setLimit(PAGE_SIZE);
              }}
              className="h-3.5 w-3.5 accent-[#1d4ed8]"
            />
            Has founder LinkedIn
          </label>
        }
        sortControl={
          <Dropdown
            ariaLabel="Sort companies"
            value={sortBy}
            onChange={(val) => setSortBy(val as SortKey)}
            options={[
              { value: 'season', label: 'Season & episode' },
              { value: 'valuation', label: 'Highest valuation' },
              { value: 'newest', label: 'Most recent update' },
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
        getRowKey={(row) => row.companyId}
        onRowClick={(row) => setSelected(row)}
        emptyMessage="No pitches match those filters."
        onResetFilters={resetFilters}
      />

      <DossierDrawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        eyebrow={
          selected
            ? `Season ${selected.season ?? '?'}, Episode ${selected.episode ?? '?'}${
                selected.city ? ` — ${selected.city}` : ''
              }`
            : undefined
        }
        title={selected?.company ?? ''}
        subtitle={selected?.description ?? undefined}
        footer={
          selected ? (
            <div className="flex flex-wrap items-center gap-2">
              {safeUrl(selected.website) ? (
                <a
                  href={safeUrl(selected.website)!}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary"
                >
                  Open website
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : null}
              {safeUrl(selected.sourceUrl) ? (
                <a
                  href={safeUrl(selected.sourceUrl)!}
                  target="_blank"
                  rel="noreferrer"
                  className="btn"
                >
                  Read source
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : null}
            </div>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              <Badge tone={STATUS_TONE[selected.status ?? ''] ?? 'neutral'}>
                {selected.status ?? 'unknown'}
              </Badge>
              {selected.gotDealOnAir ? (
                <Badge tone={DEAL_CLOSED_TONE[selected.dealClosed ?? ''] ?? 'amber'}>
                  {selected.dealClosed ? `Deal ${selected.dealClosed}` : 'Got deal on air'}
                </Badge>
              ) : (
                <Badge tone="neutral">No deal on air</Badge>
              )}
              {selected.acquiredBy ? (
                <Badge tone="sky">Acquired by {selected.acquiredBy}</Badge>
              ) : null}
            </div>

            {selected.latestUpdate ? (
              <div className="rounded-xl border border-[#e2e8f0] bg-[#f8f9fb] p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
                  <span>Latest update</span>
                  <span className="tabular-nums text-[#64748b]">{selected.latestUpdateDate ?? ''}</span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[#0f172a]">
                  {selected.latestUpdate}
                </p>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-5">
              <DrawerField label="Valuation on show">
                <span className="tabular-nums">{formatCrore(selected.valuationOnShowCr)}</span>
              </DrawerField>
              <DrawerField label="Category">{selected.category ?? '—'}</DrawerField>
              <DrawerField label="Deal terms">{selected.dealTerms ?? 'No on-air deal'}</DrawerField>
              <DrawerField label="Sharks">
                {selected.sharks.length > 0 ? selected.sharks.join(', ') : '—'}
              </DrawerField>
              <DrawerField label="Funding after show">{selected.fundingAfterShow ?? '—'}</DrawerField>
              <DrawerField label="Latest revenue">{selected.latestRevenue ?? '—'}</DrawerField>
              {selected.mcaStatus || selected.lastAgm ? (
                <>
                  <DrawerField label="MCA status">{selected.mcaStatus ?? '—'}</DrawerField>
                  <DrawerField label="Last AGM">
                    <span className="tabular-nums">{selected.lastAgm ?? '—'}</span>
                  </DrawerField>
                </>
              ) : null}
            </div>

            <div>
              <div className="text-xs font-semibold text-[#475569]">Founders</div>
              <div className="mt-2 space-y-2">
                {selected.founders.map((f) => {
                  const link = safeUrl(f.linkedinUrl);
                  return (
                    <div
                      key={f.name}
                      className="flex items-center justify-between rounded-lg border border-[#e2e8f0] bg-[#f8f9fb] px-3.5 py-2.5"
                    >
                      <span className="text-sm font-medium text-[#0f172a]">{f.name}</span>
                      {link ? (
                        <a
                          href={link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d4ed8] hover:underline"
                        >
                          <Linkedin className="h-3.5 w-3.5" />
                          LinkedIn
                        </a>
                      ) : (
                        <span className="text-xs text-[#64748b]">No link</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}
      </DossierDrawer>
    </div>
  );
}

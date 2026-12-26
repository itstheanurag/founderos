import { useDeferredValue, useMemo, useState } from 'react';
import { ExternalLink, TrendingDown, TrendingUp } from 'lucide-react';
import type { StartupDirectory } from '../../types/radar';
import {
  downloadCsv,
  formatCompact,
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
import { DirectoriesCharts } from '../charts/RadarCharts';

interface DirectoriesTrackerProps {
  data: StartupDirectory[];
}

type SortKey = 'visits' | 'dr' | 'trend' | 'ai';

const PAGE_SIZE = 48;

function SparkBars({
  a,
  b,
  c,
  positive,
}: {
  a: number | null;
  b: number | null;
  c: number | null;
  positive: boolean;
}) {
  const vals = [a ?? 0, b ?? 0, c ?? 0];
  const max = Math.max(...vals, 1);
  return (
    <div className="inline-flex h-4 items-end gap-[3px]" aria-hidden="true">
      {vals.map((v, i) => (
        <span
          key={i}
          className={`w-[4px] rounded-[1px] ${
            i === 2
              ? positive
                ? 'bg-[#059669]'
                : 'bg-[#e11d48]'
              : 'bg-[#cbd5e1]'
          }`}
          style={{ height: `${Math.max(22, Math.round((v / max) * 100))}%` }}
        />
      ))}
    </div>
  );
}

export function DirectoriesTracker({ data }: DirectoriesTrackerProps) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [minDr, setMinDr] = useState(0);
  const [dofollowOnly, setDofollowOnly] = useState(false);
  const [freeOnly, setFreeOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('visits');
  const [, setLimit] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<StartupDirectory | null>(null);

  const categories = useMemo(() => uniqueSorted(data.map((d) => d.category)), [data]);

  const stats = useMemo(() => {
    const drs = data.map((d) => d.domainRating).filter((n): n is number => n !== null);
    const avgDr = drs.length ? Math.round(drs.reduce((s, n) => s + n, 0) / drs.length) : 0;
    const growing = data.filter((d) => (d.trafficTrendPct ?? 0) > 0).length;
    const top = data.reduce((m, d) => Math.max(m, d.monthlyVisits ?? 0), 0);
    return [
      { label: 'Directories', value: data.length.toLocaleString(), detail: 'Ready to submit to' },
      { label: 'Average DR', value: String(avgDr), detail: 'Ahrefs Domain Rating', tone: 'blue' as const },
      { label: 'Growing traffic', value: growing.toLocaleString(), detail: 'Positive MoM trend', tone: 'green' as const },
      { label: 'Peak monthly visits', value: formatCompact(top), detail: 'Highest reach site' },
    ];
  }, [data]);

  const categoryChartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of data) {
      const cat = row.category;
      if (!cat) continue;
      map.set(cat, (map.get(cat) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [data]);

  const scatterChartData = useMemo(() => {
    return data
      .filter(
        (d) =>
          d.domainRating !== null &&
          d.monthlyVisits !== null &&
          d.monthlyVisits > 0
      )
      .sort((a, b) => (b.monthlyVisits ?? 0) - (a.monthlyVisits ?? 0))
      .slice(0, 180)
      .map((d) => ({
        name: d.name,
        dr: d.domainRating!,
        visits: d.monthlyVisits!,
        category: d.category ?? 'Directory',
      }));
  }, [data]);

  const drBuckets = useMemo(() => {
    const buckets = [
      { bucket: '0–19', min: 0, max: 19, count: 0 },
      { bucket: '20–39', min: 20, max: 39, count: 0 },
      { bucket: '40–59', min: 40, max: 59, count: 0 },
      { bucket: '60–79', min: 60, max: 79, count: 0 },
      { bucket: '80+', min: 80, max: 100, count: 0 },
    ];
    for (const d of data) {
      if (d.domainRating === null) continue;
      const b = buckets.find((x) => d.domainRating! >= x.min && d.domainRating! <= x.max);
      if (b) b.count += 1;
    }
    return buckets.map(({ bucket, count }) => ({ bucket, count }));
  }, [data]);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const words = q ? q.split(/\s+/) : [];
    const list = data.filter((row) => {
      if (categoryFilter !== 'all' && row.category !== categoryFilter) return false;
      if (minDr > 0 && (row.domainRating ?? 0) < minDr) return false;
      if (dofollowOnly && (row.dofollow ?? '').toLowerCase() !== 'yes') return false;
      if (freeOnly) {
        const cost = (row.costToList ?? '').toLowerCase();
        if (!cost.includes('free') && cost !== '$0' && cost !== '0') return false;
      }
      if (words.length > 0) {
        const haystack = [row.name, row.domain, row.category ?? '', row.notes ?? '']
          .join(' ')
          .toLowerCase();
        if (!words.every((w) => haystack.includes(w))) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'dr') return (b.domainRating ?? -1) - (a.domainRating ?? -1);
      if (sortBy === 'trend') return (b.trafficTrendPct ?? -999) - (a.trafficTrendPct ?? -999);
      if (sortBy === 'ai') return (b.aiTrafficPct ?? -1) - (a.aiTrafficPct ?? -1);
      return (b.monthlyVisits ?? -1) - (a.monthlyVisits ?? -1);
    });
    return list;
  }, [data, deferredQuery, categoryFilter, minDr, dofollowOnly, freeOnly, sortBy]);

  const visibleRows = filtered;
  const columns = useMemo<TableColumn<StartupDirectory>[]>(
    () => [
      {
        key: 'name',
        header: 'Directory',
        sortValue: (r) => r.name,
        render: (r) => (
          <div>
            <div className="font-semibold text-[#0f172a]">{r.name}</div>
            <div className="text-[11px] text-[#64748b]">{r.domain}</div>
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
        key: 'dr',
        header: 'DR',
        align: 'right',
        sortValue: (r) => r.domainRating ?? -1,
        render: (r) => (
          <Badge tone={r.domainRating && r.domainRating >= 70 ? 'cobalt' : 'neutral'}>
            <span className="tabular-nums">{r.domainRating ?? '—'}</span>
          </Badge>
        ),
      },
      {
        key: 'visits',
        header: 'Visits / mo',
        align: 'right',
        sortValue: (r) => r.monthlyVisits ?? -1,
        render: (r) => (
          <span className="tabular-nums font-semibold text-[#0f172a]">
            {formatCompact(r.monthlyVisits)}
          </span>
        ),
      },
      {
        key: 'trend',
        header: '3-mo trend',
        align: 'right',
        sortValue: (r) => r.trafficTrendPct ?? -999,
        render: (r) => {
          const trend = r.trafficTrendPct;
          const positive = (trend ?? 0) >= 0;
          return (
            <div className="inline-flex items-center justify-end gap-2">
              <SparkBars
                a={r.twoMonthsAgoVisits}
                b={r.previousMonthVisits}
                c={r.monthlyVisits}
                positive={positive}
              />
              {trend === null ? (
                <span className="text-xs text-[#64748b]">—</span>
              ) : (
                <span
                  className={`tabular-nums inline-flex items-center gap-0.5 text-xs font-semibold ${
                    positive ? 'text-[#047857]' : 'text-[#be123c]'
                  }`}
                >
                  {positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {trend > 0 ? `+${trend}%` : `${trend}%`}
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: 'ai',
        header: 'AI share',
        align: 'right',
        sortValue: (r) => r.aiTrafficPct ?? -1,
        render: (r) => (
          <span className="tabular-nums text-xs text-[#475569]">
            {r.aiTrafficPct !== null ? `${r.aiTrafficPct}%` : '—'}
          </span>
        ),
      },
      {
        key: 'cost',
        header: 'Cost',
        sortValue: (r) => r.costToList ?? 'zz',
        render: (r) => <span className="text-xs text-[#475569]">{r.costToList ?? '—'}</span>,
      },
      {
        key: 'action',
        header: 'Submit',
        align: 'center',
        render: (r) => {
          const submit = safeUrl(r.submitUrl);
          return submit ? (
            <a
              href={submit}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="btn btn-sm !h-7"
            >
              Open
              <ExternalLink className="h-3 w-3" />
            </a>
          ) : (
            <span className="text-xs text-[#64748b]">—</span>
          );
        },
      },
    ],
    []
  );
  const hasActiveFilters =
    query !== '' || categoryFilter !== 'all' || minDr > 0 || dofollowOnly || freeOnly;

  const resetFilters = () => {
    setQuery('');
    setCategoryFilter('all');
    setMinDr(0);
    setFreeOnly(false);
    setDofollowOnly(false);
    setLimit(PAGE_SIZE);
  };

  const handleExport = () => {
    downloadCsv(
      'startup-directories-filtered.csv',
      ['Name', 'Domain', 'Category', 'DR', 'Monthly Visits', 'Trend %', 'AI Traffic %', 'Cost To List', 'Dofollow', 'Top Country', 'Submit URL'],
      filtered.map((r) => [
        r.name, r.domain, r.category, r.domainRating, r.monthlyVisits, r.trafficTrendPct,
        r.aiTrafficPct, r.costToList, r.dofollow, r.topCountry, r.submitUrl,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <StatsBar items={stats} />

      <DirectoriesCharts
        categoryData={categoryChartData}
        scatterData={scatterChartData}
        drBuckets={drBuckets}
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
        placeholder="Search directory name, domain, or notes…"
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
              ariaLabel="Minimum Domain Rating"
              value={String(minDr)}
              onChange={(val) => {
                setMinDr(Number(val));
                setLimit(PAGE_SIZE);
              }}
              options={[
                { value: '0', label: 'Any DR' },
                { value: '40', label: 'DR 40+' },
                { value: '60', label: 'DR 60+' },
                { value: '80', label: 'DR 80+' },
              ]}
            />
          </>
        }
        toggles={
          <>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#475569]">
              <input
                type="checkbox"
                checked={freeOnly}
                onChange={(e) => {
                  setFreeOnly(e.target.checked);
                  setLimit(PAGE_SIZE);
                }}
                className="h-3.5 w-3.5 accent-[#1d4ed8]"
              />
              Free / freemium
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#475569]">
              <input
                type="checkbox"
                checked={dofollowOnly}
                onChange={(e) => {
                  setDofollowOnly(e.target.checked);
                  setLimit(PAGE_SIZE);
                }}
                className="h-3.5 w-3.5 accent-[#1d4ed8]"
              />
              Dofollow only
            </label>
          </>
        }
        sortControl={
          <Dropdown
            ariaLabel="Sort directories"
            value={sortBy}
            onChange={(val) => setSortBy(val as SortKey)}
            options={[
              { value: 'visits', label: 'Monthly visits' },
              { value: 'dr', label: 'Domain Rating' },
              { value: 'trend', label: 'Traffic trend' },
              { value: 'ai', label: 'AI traffic %' },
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
        getRowKey={(row) => `${row.domain}-${row.name}`}
        onRowClick={(row) => setSelected(row)}
        emptyMessage="No directories match these filters."
        onResetFilters={resetFilters}
      />

      <DossierDrawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        eyebrow={selected?.category ?? 'Directory'}
        title={selected?.name ?? ''}
        subtitle={selected?.domain}
        footer={
          safeUrl(selected?.submitUrl) ? (
            <a
              href={safeUrl(selected?.submitUrl)!}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary"
            >
              Open submit page
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-5">
              <DrawerField label="Domain Rating">
                <span className="tabular-nums font-semibold text-[#1d4ed8]">
                  {selected.domainRating ?? '—'}
                </span>
              </DrawerField>
              <DrawerField label="Global Rank">
                <span className="tabular-nums">
                  {selected.globalRank ? `#${selected.globalRank.toLocaleString()}` : '—'}
                </span>
              </DrawerField>
              <DrawerField label="Cost to list">{selected.costToList ?? 'Not specified'}</DrawerField>
              <DrawerField label="Dofollow link">{selected.dofollow ?? 'Not specified'}</DrawerField>
              <DrawerField label="Top country">{selected.topCountry ?? '—'}</DrawerField>
              <DrawerField label="AI traffic share">
                <span className="tabular-nums">
                  {selected.aiTrafficPct !== null ? `${selected.aiTrafficPct}%` : '—'}
                </span>
              </DrawerField>
            </div>

            <div className="rounded-xl border border-[#e2e8f0] bg-[#f8f9fb] p-4">
              <div className="text-xs font-semibold text-[#475569]">
                3-month traffic ({selected.trafficMonth ?? 'latest'})
              </div>
              <div className="mt-3 grid grid-cols-3 gap-3 text-center">
                <div>
                  <div className="text-[11px] text-[#64748b]">2 months ago</div>
                  <div className="tabular-nums mt-0.5 text-sm font-semibold text-[#475569]">
                    {formatCompact(selected.twoMonthsAgoVisits)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#64748b]">Last month</div>
                  <div className="tabular-nums mt-0.5 text-sm font-semibold text-[#475569]">
                    {formatCompact(selected.previousMonthVisits)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#64748b]">Latest month</div>
                  <div className="tabular-nums mt-0.5 text-sm font-bold text-[#0f172a]">
                    {formatCompact(selected.monthlyVisits)}
                  </div>
                </div>
              </div>
            </div>

            {selected.notes ? (
              <DrawerField label="Submission notes">
                <p className="text-sm font-normal leading-relaxed text-[#475569]">
                  {selected.notes}
                </p>
              </DrawerField>
            ) : null}
          </div>
        ) : null}
      </DossierDrawer>
    </div>
  );
}
